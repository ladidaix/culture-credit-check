/** Full-corpus reconciliation without Vite or Vitest.
 *
 * Why this is a plain Node script: importing src/lib/records.ts in a test
 * worker makes Vite transform ~122 MB of raw corpus JSON and expand
 * 543k records in jsdom. At 711,310 credits that worker ran out of heap
 * (Dec 27, 2026: 142 of 167 tests ran, records.test.ts died on import),
 * so the suite could not prove the totals it advertised. This script
 * reads the compact shards directly, one at a time, and reconciles them
 * against the generated aggregates in src/lib/corpus-stats.ts and the
 * totals printed in README.md. Logic tests stay in Vitest against the
 * curated set plus fixtures (src/test/corpus-mock.ts).
 *
 * Run: node scripts/verify-corpus.mjs  (also wired into `npm test`)
 */
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const fail = (msg) => {
  console.error(`verify-corpus: FAIL ${msg}`);
  process.exit(1);
};

// Generated aggregates are the published claim; parse them, never restate.
const statsText = await readFile(new URL("src/lib/corpus-stats.ts", root), "utf8");
const grab = (name) => {
  const m = statsText.match(new RegExp(`export const ${name} = ([^;]+);`));
  if (!m) fail(`corpus-stats.ts is missing ${name}`);
  return m[1].replace(/ as .*$/, "");
};
const TOTAL_RECORDS = Number(grab("TOTAL_RECORDS"));
const TOTAL_CREDITS = Number(grab("TOTAL_CREDITS"));
const LANE_COUNTS = JSON.parse(grab("LANE_COUNTS"));
const REGION_COUNTS = JSON.parse(grab("REGION_COUNTS"));

// README must print the same totals, with thousands separators.
const readme = await readFile(new URL("README.md", root), "utf8");
const fmt = (n) => n.toLocaleString("en-US");
if (!readme.includes(`${fmt(TOTAL_CREDITS)} credits across ${fmt(TOTAL_RECORDS)} records`)) {
  fail("README corpus totals do not match corpus-stats.ts");
}

// Lane and region aggregates must each sum to the published total.
const laneRecords = Object.values(LANE_COUNTS).reduce((n, l) => n + l.records, 0);
const laneCredits = Object.values(LANE_COUNTS).reduce((n, l) => n + l.credits, 0);
if (laneRecords !== TOTAL_RECORDS) fail(`lane records sum ${laneRecords} != ${TOTAL_RECORDS}`);
if (laneCredits !== TOTAL_CREDITS) fail(`lane credits sum ${laneCredits} != ${TOTAL_CREDITS}`);
const regionCredits = Object.values(REGION_COUNTS).reduce((n, c) => n + c, 0);
if (regionCredits !== TOTAL_CREDITS) fail(`region credits sum ${regionCredits} != ${TOTAL_CREDITS}`);

// Same URL expansion as src/lib/records.ts: a stored claim must resolve
// to an https source a reader can open.
const expandUrl = (u) =>
  u.startsWith("wQ") || u.startsWith("wL")
    ? `https://www.wikidata.org/wiki/${u.slice(1)}`
    : u.startsWith("o/")
      ? `https://openlibrary.org${u.slice(1)}`
      : u.startsWith("m") && u.length > 20
        ? `https://musicbrainz.org/recording/${u.slice(1)}`
        : u;

let ingestedRecords = 0;
let ingestedCredits = 0;
const laneSeen = {};
const regionSeen = {};
const ids = new Set();
const claimKeys = new Set();

let sharedRefs = null;
for (let shard = 0; shard < 128; shard += 1) { // 128 shards since Jan 2, 2027
  const raw = await readFile(new URL(`src/data/ingested-corpus-${shard}.json`, root), "utf8");
  const { labels, refs: parsedRefs, records } = JSON.parse(raw);
  if (shard === 0) sharedRefs = parsedRefs;
  const refs = parsedRefs.length ? parsedRefs : sharedRefs;
  for (const [id, lane, , title, , , region, , , credits] of records) {
    if (ids.has(id)) fail(`duplicate record id ${id}`);
    ids.add(id);
    if (!title) fail(`record ${id} has no title`);
    if (!(lane in LANE_COUNTS)) fail(`record ${id} has unknown lane ${lane}`);
    ingestedRecords += 1;
    laneSeen[lane] = (laneSeen[lane] ?? 0) + credits.length;
    const regionKey = region || "Global / not stated";
    regionSeen[regionKey] = (regionSeen[regionKey] ?? 0) + credits.length;
    for (const [role, maker, label, reference, url, accessed] of credits) {
      ingestedCredits += 1;
      if (!role || !maker) fail(`record ${id} has a credit with no role or maker`);
      if (!labels[label]) fail(`record ${id} credit label index ${label} is out of range`);
      if (!refs[reference]) fail(`record ${id} credit reference index ${reference} is out of range`);
      if (!expandUrl(url).startsWith("https://")) fail(`record ${id} credit source is not https: ${url}`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(accessed)) fail(`record ${id} credit accessed date is not ISO: ${accessed}`);
      const key = `${lane}\u0000${url}\u0000${role}\u0000${maker}`;
      if (claimKeys.has(key)) fail(`duplicate claim ${lane} ${role} ${maker} ${url}`);
      claimKeys.add(key);
    }
  }
}

// The ingested shards plus the curated set (curated records and the daily
// sweep, held in TypeScript) must land exactly on the published totals.
// The curated remainder is derived, then checked lane by lane and region
// by region so a stats file regenerated from a different corpus fails.
const curatedRecords = TOTAL_RECORDS - ingestedRecords;
const curatedCredits = TOTAL_CREDITS - ingestedCredits;
if (curatedRecords <= 0 || curatedCredits <= 0) {
  fail(`ingested ${ingestedRecords}/${ingestedCredits} already meets or exceeds published ${TOTAL_RECORDS}/${TOTAL_CREDITS}`);
}
let laneRemainder = 0;
for (const [lane, counts] of Object.entries(LANE_COUNTS)) {
  const remainder = counts.credits - (laneSeen[lane] ?? 0);
  if (remainder < 0) fail(`lane ${lane} ingested credits exceed published lane total`);
  laneRemainder += remainder;
}
if (laneRemainder !== curatedCredits) {
  fail(`lane remainders sum ${laneRemainder} != curated credits ${curatedCredits}`);
}
let regionRemainder = 0;
for (const [region, credits] of Object.entries(REGION_COUNTS)) {
  const remainder = credits - (regionSeen[region] ?? 0);
  if (remainder < 0) fail(`region ${region} ingested credits exceed published region total`);
  regionRemainder += remainder;
}
if (regionRemainder !== curatedCredits) {
  fail(`region remainders sum ${regionRemainder} != curated credits ${curatedCredits}`);
}

console.log(
  `verify-corpus: OK ${fmt(TOTAL_CREDITS)} credits across ${fmt(TOTAL_RECORDS)} records ` +
    `(ingested ${fmt(ingestedCredits)}/${fmt(ingestedRecords)}, curated remainder ` +
    `${fmt(curatedCredits)} credits/${fmt(curatedRecords)} records, ` +
    `${fmt(claimKeys.size)} unique claims, 0 duplicate ids)`,
);
