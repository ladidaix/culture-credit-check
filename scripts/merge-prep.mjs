import { createReadStream } from "node:fs";
import { readFile, writeFile, rename, unlink } from "node:fs/promises";
import { createInterface } from "node:readline";
/**
 * Streaming prep merge, Dec 30, 2026.
 *
 * Why this exists: the PREP_FILES path in scripts/ingest.mjs expands the
 * whole corpus into record objects before merging. At 2,572,247 credits
 * that merge was OOM-killed twice on Dec 30, 2026 (3 GB heap limit, then
 * the 6 GB cell limit during writeCorpus, after writing 2 of 16 shards).
 * This script keeps the exact add() semantics of ingest.mjs (same slug,
 * same lane migration, same one-claim-per-lane/source-page/role/maker
 * dedupe, same region/country/language fill rules, same compact encoding)
 * while never holding expanded records:
 *
 *   Pass 1 streams the 16 compact shards one at a time and builds only
 *   the claim index (claim key -> record index), the id index, and the
 *   region/country/language columns the fill rules can mutate.
 *   Prep JSONL files then stream line by line; new records stay compact,
 *   credits appended to existing records collect in a side map.
 *   Pass 2 streams the shards again, applies fills/appends/lane fixes,
 *   redistributes records across 16 shards in order (existing order
 *   first, then new records in prep order, matching ingest.mjs Map
 *   insertion order), and writes each output shard to a temp file.
 *   Temp shards rename over the live shards only after every shard is
 *   written, so a killed merge leaves the previous corpus intact.
 *
 * Usage:
 *   PREP_FILES=a.jsonl,b.jsonl node scripts/merge-prep.mjs
 * Then: bun scripts/generate-stats.ts && node scripts/build-search-index.mjs
 */
const TODAY = new Date().toISOString().slice(0, 10);
const EXISTING_SHARDS = 128; // corpus on disk since the Jan 2, 2027 re-shard from 64
const SHARDS = 128; // output shards: largest of 64 reached 89.6 MB on Jan 2, 2027, near the 90 MiB gate ceiling
const shardPath = (i) =>
  new URL(`../src/data/ingested-corpus-${i}.json`, import.meta.url);
const tmpPath = (i) =>
  new URL(`../src/data/.tmp-merge-${i}.json`, import.meta.url);

const slug = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70) || "record";

// Copied verbatim from scripts/ingest.mjs so prep rows land in the same
// sector the ingest merge would have put them in.
function migrateLane(lane, type, sourceLabel = "") {
  if (lane === "science-health")
    return type === "Hospital" ? "health-medicine" : "science-space";
  if (lane === "world") return "politics-government";
  if (lane === "local-community") {
    if (["Journalist", "Newspaper", "Magazine", "Radio station"].includes(type))
      return "journalism-media-advertising";
    if (["Architect", "Building", "Bridge"].includes(type))
      return "housing-cities";
    if (type === "Museum") return "art-design-architecture";
    if (type === "Library") return "education";
    if (type === "Chef") return "food-agriculture";
    return "journalism-media-advertising";
  }
  if (lane === "books") {
    if (["Painting", "Painter", "Sculpture"].includes(type))
      return "art-design-architecture";
    if (["Comic", "Manga"].includes(type)) return "comics-graphic-storytelling";
    if (type === "Play") return "theater-dance";
  }
  if (lane === "internet-culture") {
    if (type.startsWith("Video game") || type === "Alternate reality game")
      return "games";
    if (type === "Photographer") return "art-design-architecture";
    if (type === "Webcomic") return "comics-graphic-storytelling";
  }
  if (lane === "music" && type === "Opera") return "theater-dance";
  if (lane === "business-economy") {
    if (type === "Labor union") return "labor-work";
    if (type === "Airline") return "travel-hospitality";
    if (type === "Product recall" && /food/i.test(sourceLabel))
      return "food-agriculture";
    if (type === "Product recall" && /drug|device/i.test(sourceLabel))
      return "health-medicine";
  }
  if (lane === "technology-ai" && type === "Video game developer")
    return "games";
  return lane;
}

const expandUrl = (u) =>
  u.startsWith("wQ") || u.startsWith("wL")
    ? `https://www.wikidata.org/wiki/${u.slice(1)}`
    : u.startsWith("o/")
      ? `https://openlibrary.org${u.slice(1)}`
      : u.startsWith("m") && u.length > 20
        ? `https://musicbrainz.org/recording/${u.slice(1)}`
        : u;
const shrinkUrl = (u) =>
  u
    .replace("https://www.wikidata.org/wiki/", "w")
    .replace("https://openlibrary.org", "o")
    .replace("https://musicbrainz.org/recording/", "m");

const files = (process.env.PREP_FILES || "")
  .split(",")
  .map((x) => x.trim())
  .filter(Boolean);
if (!files.length) {
  console.error("PREP_FILES is required");
  process.exit(1);
}

// ---- Pass 1: index the existing corpus, one shard at a time. ----
let labels = null;
let refs = null;
const claimIndex = new Map(); // lane|url|role|maker -> record index
const idIndex = new Map(); // record id -> record index
const regions = [];
const countries = [];
const languages = [];
const laneFix = new Map(); // record index -> migrated lane, when it differs
const laneCredits = {};
let existingRecords = 0;
let existingCredits = 0;
let duplicateExistingClaims = 0;
let duplicateExistingIds = 0;

for (let i = 0; i < EXISTING_SHARDS; i++) {
  const shard = JSON.parse(await readFile(shardPath(i), "utf8"));
  if (labels === null) {
    labels = shard.labels;
    refs = shard.refs;
  } else if (
    JSON.stringify(shard.labels) !== JSON.stringify(labels) ||
    (shard.refs.length && JSON.stringify(shard.refs) !== JSON.stringify(refs))
  ) {
    console.error(`shard ${i} labels/refs differ from shard 0; aborting`);
    process.exit(1);
  }
  for (const r of shard.records) {
    const idx = existingRecords++;
    const [id, lane, type, , , , region, country, language, credits] = r;
    const firstLabel = credits.length ? labels[credits[0][2]] : "";
    const migrated = migrateLane(lane, type, firstLabel);
    if (migrated !== lane) laneFix.set(idx, migrated);
    if (idIndex.has(id)) duplicateExistingIds++;
    else idIndex.set(id, idx);
    regions.push(region);
    countries.push(country);
    languages.push(language);
    laneCredits[migrated] = (laneCredits[migrated] || 0) + credits.length;
    existingCredits += credits.length;
    for (const [role, maker, , , url] of credits) {
      const key = `${migrated}|${expandUrl(url)}|${role}|${maker}`;
      if (claimIndex.has(key)) duplicateExistingClaims++;
      else claimIndex.set(key, idx);
    }
  }
  console.log(
    `pass1 shard ${i}: ${existingRecords} records, ${existingCredits} credits so far`,
  );
}
console.log(
  `Seeded existing ${existingRecords} records, ${existingCredits} credits, ` +
    `${claimIndex.size} unique claims, ${duplicateExistingClaims} duplicate claims, ` +
    `${duplicateExistingIds} duplicate ids, ${laneFix.size} lane fixes`,
);
if (duplicateExistingIds) {
  console.error("duplicate record ids in existing corpus; aborting");
  process.exit(1);
}

const labelId = new Map(labels.map((v, i) => [v, i]));
const refId = new Map(refs.map((v, i) => [v, i]));
const code = (arr, map, v) => {
  if (!map.has(v)) {
    map.set(v, arr.length);
    arr.push(v);
  }
  return map.get(v);
};

// ---- Prep rows: same add() semantics, compact storage. ----
const newRecords = []; // compact records, in prep order
const appends = new Map(); // existing record index -> compact credits
let fills = 0;
let appendedToExisting = 0;
const perFile = [];

function fillSeen(idx, region, country) {
  if (regions[idx].startsWith("Global") && region && !region.startsWith("Global")) {
    regions[idx] = region;
    fills++;
  }
  if (!countries[idx] && country) {
    countries[idx] = country;
    fills++;
  }
}

for (const file of files) {
  let rows = 0;
  let kept = 0;
  let skippedInvalid = 0;
  const rl = createInterface({
    input: createReadStream(file, "utf8"),
    crlfDelay: Infinity,
  });
  for await (const line of rl) {
    if (!line.trim()) continue;
    rows++;
    let r;
    try {
      r = JSON.parse(line);
    } catch {
      skippedInvalid++;
      continue;
    }
    const lane = migrateLane(r.lane, r.type, r.sourceLabel || "");
    const region = r.region || "Global / not stated";
    const country = r.country || "";
    const language = r.language || "";
    const year = Number(r.year) || 0;
    if (!r.title || !r.maker || !r.role || !r.sourceLabel || !r.sourceUrl?.startsWith("https://")) {
      skippedInvalid++;
      continue;
    }
    const claimKey = `${lane}|${r.sourceUrl}|${r.role}|${r.maker}`;
    const seen = claimIndex.get(claimKey);
    if (seen !== undefined) {
      fillSeen(seen, region, country);
      continue;
    }
    const id = `${lane}-${slug(r.title)}-${slug(r.artist || r.maker)}-${year || "nd"}`;
    let idx = idIndex.get(id);
    const credit = [
      r.role,
      r.maker,
      code(labels, labelId, r.sourceLabel),
      code(refs, refId, r.reference || `${r.role} credit`),
      shrinkUrl(r.sourceUrl),
      TODAY,
    ];
    if (idx === undefined) {
      idx = existingRecords + newRecords.length;
      idIndex.set(id, idx);
      newRecords.push([
        id,
        lane,
        r.type,
        r.title,
        r.artist || r.maker,
        year,
        region,
        country,
        language,
        [credit],
      ]);
      regions.push(region);
      countries.push(country);
      languages.push(language);
    } else {
      // Append path fills language too; the seen path above does not.
      fillSeen(idx, region, country);
      if (!languages[idx] && language) {
        languages[idx] = language;
        fills++;
      }
      if (idx < existingRecords) {
        if (!appends.has(idx)) appends.set(idx, []);
        appends.get(idx).push(credit);
        appendedToExisting++;
      } else {
        newRecords[idx - existingRecords][9].push(credit);
      }
    }
    claimIndex.set(claimKey, idx);
    laneCredits[lane] = (laneCredits[lane] || 0) + 1;
    kept++;
  }
  perFile.push({ file, rows, newCredits: kept, skippedInvalid });
  console.log(`Prep merge ${file} rows ${rows} new credits ${kept} invalid ${skippedInvalid}`);
}

const totalRecords = existingRecords + newRecords.length;
const totalCredits =
  existingCredits + perFile.reduce((n, f) => n + f.newCredits, 0);
console.log(
  `Merged: ${totalRecords} records, ${totalCredits} credits ` +
    `(${newRecords.length} new records, ${appendedToExisting} credits appended to existing records, ${fills} fills)`,
);

// Free the claim index before pass 2 allocates shard buffers.
claimIndex.clear();
idIndex.clear();

// ---- Pass 2: apply and redistribute into temp shards. ----
const per = Math.ceil(totalRecords / SHARDS);
const regionCredits = {};
let outShard = 0;
let outBuffer = [];
let written = 0;

async function flushShard() {
  const shard = { format: "compact-v1", labels, refs: outShard === 0 ? refs : [], records: outBuffer };
  await writeFile(tmpPath(outShard), JSON.stringify(shard));
  console.log(`pass2 wrote temp shard ${outShard}: ${outBuffer.length} records`);
  outShard++;
  outBuffer = [];
}
async function emit(record, idx) {
  record[6] = regions[idx];
  record[7] = countries[idx];
  record[8] = languages[idx];
  regionCredits[record[6]] = (regionCredits[record[6]] || 0) + record[9].length;
  outBuffer.push(record);
  written++;
  if (outBuffer.length >= per && outShard < SHARDS - 1) await flushShard();
}

let idx = 0;
for (let i = 0; i < EXISTING_SHARDS; i++) {
  const shard = JSON.parse(await readFile(shardPath(i), "utf8"));
  for (const record of shard.records) {
    if (laneFix.has(idx)) record[1] = laneFix.get(idx);
    const extra = appends.get(idx);
    if (extra) record[9].push(...extra);
    await emit(record, idx);
    idx++;
  }
}
for (const record of newRecords) {
  await emit(record, idx);
  idx++;
}
if (outBuffer.length || outShard < SHARDS) await flushShard();
while (outShard < SHARDS) {
  // Keep all shard files present even if the corpus ever shrinks.
  await writeFile(
    tmpPath(outShard),
    JSON.stringify({ format: "compact-v1", labels, refs: outShard === 0 ? refs : [], records: [] }),
  );
  outShard++;
}
if (written !== totalRecords) {
  console.error(`wrote ${written} records, expected ${totalRecords}; not renaming`);
  process.exit(1);
}
for (let i = 0; i < SHARDS; i++) await rename(tmpPath(i), shardPath(i));

console.log(
  JSON.stringify(
    {
      records: totalRecords,
      credits: totalCredits,
      existingRecords,
      existingCredits,
      newRecords: newRecords.length,
      appendedToExisting,
      fills,
      perFile,
      laneCredits,
      regionCredits,
    },
    null,
    2,
  ),
);
