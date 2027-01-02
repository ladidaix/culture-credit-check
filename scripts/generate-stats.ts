/** Precompute corpus aggregates so aggregate pages and the homepage
 * never download the corpus. Run after every ingest: bun scripts/generate-stats.ts
 *
 * Streaming, Dec 29, 2026: importing src/lib/records.ts expands every
 * ingested record into objects, which OOM-killed this script at
 * 2.57 million credits. This version aggregates the compact shards one
 * at a time and only loads the curated set, producing the same output.
 * Record order is curated first, then ingested in shard order, matching
 * RECORDS in src/lib/records.ts; ingested ids colliding with curated
 * ids are excluded, as there. */
import { readFile, writeFile } from "node:fs/promises";
import { LANES, type Lane } from "../src/lib/credit-constants";
import { CURATED } from "../src/lib/curated-records";

type CompactCredit = [string, string, number, number, string, string];
type CompactRecord = [string, Lane, string, string, string, number, string, string, string, CompactCredit[]];

const curatedIds = new Set(CURATED.map((r) => r.id));
const laneCounts = Object.fromEntries(
  LANES.map((lane) => [lane, { records: 0, credits: 0 }]),
) as Record<Lane, { records: number; credits: number }>;
const regionCounts: Record<string, number> = {};
const inventory = new Map<string, { credits: number; countries: Set<string>; languages: Set<string> }>();
const claims = { sourced: 0, conflicting: 0, unsourced: 0, missing: 0 };
let totalRecords = 0, totalCredits = 0, cases = 0, controls = 0, conflicts = 0, claimsWithSourceUrl = 0;

const expandUrl = (u: string) =>
  u.startsWith("wQ") || u.startsWith("wL") ? `https://www.wikidata.org/wiki/${u.slice(1)}`
  : u.startsWith("o/") ? `https://openlibrary.org${u.slice(1)}`
  : u.startsWith("m") && u.length > 20 ? `https://musicbrainz.org/recording/${u.slice(1)}` : u;

function addSource(label: string, country: string, language: string) {
  const e = inventory.get(label) || { credits: 0, countries: new Set<string>(), languages: new Set<string>() };
  e.credits++;
  if (country) e.countries.add(country);
  if (language) e.languages.add(language);
  inventory.set(label, e);
}

for (const r of CURATED) {
  totalRecords++; totalCredits += r.credits.length;
  if (r.kind === "case") cases++; else controls++;
  laneCounts[r.lane].records++; laneCounts[r.lane].credits += r.credits.length;
  const region = r.region || "Global / not stated";
  regionCounts[region] = (regionCounts[region] || 0) + r.credits.length;
  for (const c of r.credits) {
    const s = "source" in c ? c.source : c.confidence === "conflicting" ? c.claims[0].source : null;
    if (s) addSource(s.label, r.country, r.language);
    if (c.confidence === "sourced") { claims.sourced++; if (c.source.url.startsWith("https://")) claimsWithSourceUrl++; }
    else if (c.confidence === "conflicting") {
      claims.conflicting += 2; conflicts++;
      for (const claim of c.claims) if (claim.source.url.startsWith("https://")) claimsWithSourceUrl++;
    } else if (c.confidence === "unsourced") claims.unsourced++;
    else claims.missing++;
  }
}

async function eachShard(fn: (labels: string[], records: CompactRecord[]) => void) {
  for (let shard = 0; shard < 128; shard++) { // 128 shards since Jan 2, 2027
    const raw = JSON.parse(await readFile(new URL(`../src/data/ingested-corpus-${shard}.json`, import.meta.url), "utf8")) as { labels: string[]; records: CompactRecord[] };
    fn(raw.labels, raw.records);
  }
}

await eachShard((labels, records) => {
  for (const [id, lane, , , , , region, country, language, credits] of records) {
    if (curatedIds.has(id)) continue;
    totalRecords++; totalCredits += credits.length; controls++;
    laneCounts[lane].records++; laneCounts[lane].credits += credits.length;
    const regionKey = region || "Global / not stated";
    regionCounts[regionKey] = (regionCounts[regionKey] || 0) + credits.length;
    claims.sourced += credits.length;
    for (const [, , label, , url] of credits) {
      addSource(labels[label] ?? "", country, language);
      if (expandUrl(url).startsWith("https://")) claimsWithSourceUrl++;
    }
  }
});

const sourceInventory = [...inventory]
  .map(([label, e]) => ({ label, credits: e.credits, countries: e.countries.size, languages: e.languages.size }))
  .sort((a, b) => b.credits - a.credits);

// Audit sample, same selection as before: per lane in LANES order, every
// step-th credit of that lane (curated lane credits first), stopping a
// lane at each 50 sampled and the whole sample at 300.
const audit = await (async () => {
  let sampled = 0, https = 0, maker = 0, dated = 0;
  const wanted = new Map<Lane, Set<number>>();
  for (const lane of LANES) {
    if (sampled >= 300) break;
    const total = laneCounts[lane].credits;
    const step = Math.max(1, Math.floor(total / 50));
    const set = new Set<number>();
    for (let i = 0; i < total && sampled < 300; i += step) {
      set.add(i); sampled++;
      if (sampled % 50 === 0) break;
    }
    wanted.set(lane, set);
  }
  sampled = 0;
  const index = new Map<Lane, number>([...wanted.keys()].map((lane) => [lane, 0]));
  const check = (lane: Lane, isHttps: boolean, hasMaker: boolean, hasDate: boolean) => {
    const i = index.get(lane)!;
    index.set(lane, i + 1);
    if (!wanted.get(lane)!.has(i)) return;
    sampled++; if (isHttps) https++; if (hasMaker) maker++; if (hasDate) dated++;
  };
  for (const r of CURATED) {
    if (!wanted.has(r.lane)) continue;
    for (const c of r.credits) {
      const s = c.confidence === "sourced" ? c.source : c.confidence === "conflicting" ? c.claims[0].source : null;
      check(r.lane, Boolean(s?.url.startsWith("https://")), ("maker" in c && Boolean(c.maker)) || c.confidence === "conflicting", Boolean(s?.accessed));
    }
  }
  await eachShard((_labels, records) => {
    for (const [id, lane, , , , , , , , credits] of records) {
      if (!wanted.has(lane) || curatedIds.has(id)) continue;
      for (const [, makerName, , , url, accessed] of credits) {
        check(lane, expandUrl(url).startsWith("https://"), Boolean(makerName), Boolean(accessed));
      }
    }
  });
  return { sampled, https, maker, dated, date: "2026-12-24" };
})();

const totalClaims = claims.sourced + claims.conflicting + claims.unsourced + claims.missing;
const status = {
  records: totalRecords, cases, controls, claims, totalClaims, conflicts, claimsWithSourceUrl,
  sourceUrlShare: totalClaims === 0 ? 0 : Math.round((claimsWithSourceUrl / totalClaims) * 100),
};

const out = `/** Generated by scripts/generate-stats.ts. Do not edit by hand.
 * Precomputed aggregates so no client page downloads the corpus. */
import type { Lane } from "@/lib/credit-constants";
import type { CorpusStatus } from "@/lib/record-logic";

export const TOTAL_RECORDS = ${totalRecords};
export const TOTAL_CREDITS = ${totalCredits};
export const LANE_COUNTS = ${JSON.stringify(laneCounts)} as Record<Lane, { records: number; credits: number }>;
export const REGION_COUNTS = ${JSON.stringify(regionCounts)} as Record<string, number>;
export const CORPUS_STATUS = ${JSON.stringify(status)} as CorpusStatus;
export const SOURCE_INVENTORY = ${JSON.stringify(sourceInventory)} as { label: string; credits: number; countries: number; languages: number }[];
export const AUDIT = ${JSON.stringify(audit)} as { sampled: number; https: number; maker: number; dated: number; date: string };
`;
await writeFile(new URL("../src/lib/corpus-stats.ts", import.meta.url), out);
console.log("stats", totalRecords, totalCredits);
