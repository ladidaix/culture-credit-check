import { CURATED } from "@/lib/curated-records";
import corpusShard0Raw from "@/data/ingested-corpus-0.json?raw";
import corpusShard1Raw from "@/data/ingested-corpus-1.json?raw";
import corpusShard2Raw from "@/data/ingested-corpus-2.json?raw";
import corpusShard3Raw from "@/data/ingested-corpus-3.json?raw";
import corpusShard4Raw from "@/data/ingested-corpus-4.json?raw";
import corpusShard5Raw from "@/data/ingested-corpus-5.json?raw";
import corpusShard6Raw from "@/data/ingested-corpus-6.json?raw";
import corpusShard7Raw from "@/data/ingested-corpus-7.json?raw";
import corpusShard8Raw from "@/data/ingested-corpus-8.json?raw";
import corpusShard9Raw from "@/data/ingested-corpus-9.json?raw";
import corpusShard10Raw from "@/data/ingested-corpus-10.json?raw";
import corpusShard11Raw from "@/data/ingested-corpus-11.json?raw";
import corpusShard12Raw from "@/data/ingested-corpus-12.json?raw";
import corpusShard13Raw from "@/data/ingested-corpus-13.json?raw";
import corpusShard14Raw from "@/data/ingested-corpus-14.json?raw";
import corpusShard15Raw from "@/data/ingested-corpus-15.json?raw";
import corpusShard16Raw from "@/data/ingested-corpus-16.json?raw";
import corpusShard17Raw from "@/data/ingested-corpus-17.json?raw";
import corpusShard18Raw from "@/data/ingested-corpus-18.json?raw";
import corpusShard19Raw from "@/data/ingested-corpus-19.json?raw";
import corpusShard20Raw from "@/data/ingested-corpus-20.json?raw";
import corpusShard21Raw from "@/data/ingested-corpus-21.json?raw";
import corpusShard22Raw from "@/data/ingested-corpus-22.json?raw";
import corpusShard23Raw from "@/data/ingested-corpus-23.json?raw";
import corpusShard24Raw from "@/data/ingested-corpus-24.json?raw";
import corpusShard25Raw from "@/data/ingested-corpus-25.json?raw";
import corpusShard26Raw from "@/data/ingested-corpus-26.json?raw";
import corpusShard27Raw from "@/data/ingested-corpus-27.json?raw";
import corpusShard28Raw from "@/data/ingested-corpus-28.json?raw";
import corpusShard29Raw from "@/data/ingested-corpus-29.json?raw";
import corpusShard30Raw from "@/data/ingested-corpus-30.json?raw";
import corpusShard31Raw from "@/data/ingested-corpus-31.json?raw";
import corpusShard32Raw from "@/data/ingested-corpus-32.json?raw";
import corpusShard33Raw from "@/data/ingested-corpus-33.json?raw";
import corpusShard34Raw from "@/data/ingested-corpus-34.json?raw";
import corpusShard35Raw from "@/data/ingested-corpus-35.json?raw";
import corpusShard36Raw from "@/data/ingested-corpus-36.json?raw";
import corpusShard37Raw from "@/data/ingested-corpus-37.json?raw";
import corpusShard38Raw from "@/data/ingested-corpus-38.json?raw";
import corpusShard39Raw from "@/data/ingested-corpus-39.json?raw";
import corpusShard40Raw from "@/data/ingested-corpus-40.json?raw";
import corpusShard41Raw from "@/data/ingested-corpus-41.json?raw";
import corpusShard42Raw from "@/data/ingested-corpus-42.json?raw";
import corpusShard43Raw from "@/data/ingested-corpus-43.json?raw";
import corpusShard44Raw from "@/data/ingested-corpus-44.json?raw";
import corpusShard45Raw from "@/data/ingested-corpus-45.json?raw";
import corpusShard46Raw from "@/data/ingested-corpus-46.json?raw";
import corpusShard47Raw from "@/data/ingested-corpus-47.json?raw";
import corpusShard48Raw from "@/data/ingested-corpus-48.json?raw";
import corpusShard49Raw from "@/data/ingested-corpus-49.json?raw";
import corpusShard50Raw from "@/data/ingested-corpus-50.json?raw";
import corpusShard51Raw from "@/data/ingested-corpus-51.json?raw";
import corpusShard52Raw from "@/data/ingested-corpus-52.json?raw";
import corpusShard53Raw from "@/data/ingested-corpus-53.json?raw";
import corpusShard54Raw from "@/data/ingested-corpus-54.json?raw";
import corpusShard55Raw from "@/data/ingested-corpus-55.json?raw";
import corpusShard56Raw from "@/data/ingested-corpus-56.json?raw";
import corpusShard57Raw from "@/data/ingested-corpus-57.json?raw";
import corpusShard58Raw from "@/data/ingested-corpus-58.json?raw";
import corpusShard59Raw from "@/data/ingested-corpus-59.json?raw";
import corpusShard60Raw from "@/data/ingested-corpus-60.json?raw";
import corpusShard61Raw from "@/data/ingested-corpus-61.json?raw";
import corpusShard62Raw from "@/data/ingested-corpus-62.json?raw";
import corpusShard63Raw from "@/data/ingested-corpus-63.json?raw";
import { HOMEPAGE_EXAMPLES, LANES, type Lane, type MusicRecord } from "@/lib/record-logic";
export * from "@/lib/record-logic";
export { CURATED };
const curatedIds = new Set(CURATED.map((r) => r.id));
/** Full decoded corpus for tests and stats generation. Server request
 * handlers must use compact-corpus instead; decoding 180k records per
 * isolate is too heavy for deadline search. */
type CompactCorpus = { labels: string[]; refs: string[]; records: [string, Lane, string, string, string, number, string, string, string, [string, string, number, number, string, string][]][] };
const corpusShards = [corpusShard0Raw, corpusShard1Raw, corpusShard2Raw, corpusShard3Raw, corpusShard4Raw, corpusShard5Raw, corpusShard6Raw, corpusShard7Raw, corpusShard8Raw, corpusShard9Raw, corpusShard10Raw, corpusShard11Raw, corpusShard12Raw, corpusShard13Raw, corpusShard14Raw, corpusShard15Raw, corpusShard16Raw, corpusShard17Raw, corpusShard18Raw, corpusShard19Raw, corpusShard20Raw, corpusShard21Raw, corpusShard22Raw, corpusShard23Raw, corpusShard24Raw, corpusShard25Raw, corpusShard26Raw, corpusShard27Raw, corpusShard28Raw, corpusShard29Raw, corpusShard30Raw, corpusShard31Raw, corpusShard32Raw, corpusShard33Raw, corpusShard34Raw, corpusShard35Raw, corpusShard36Raw, corpusShard37Raw, corpusShard38Raw, corpusShard39Raw, corpusShard40Raw, corpusShard41Raw, corpusShard42Raw, corpusShard43Raw, corpusShard44Raw, corpusShard45Raw, corpusShard46Raw, corpusShard47Raw, corpusShard48Raw, corpusShard49Raw, corpusShard50Raw, corpusShard51Raw, corpusShard52Raw, corpusShard53Raw, corpusShard54Raw, corpusShard55Raw, corpusShard56Raw, corpusShard57Raw, corpusShard58Raw, corpusShard59Raw, corpusShard60Raw, corpusShard61Raw, corpusShard62Raw, corpusShard63Raw].map((raw) => JSON.parse(raw) as CompactCorpus);
const compact: CompactCorpus = { labels: corpusShards[0]?.labels ?? [], refs: corpusShards[0]?.refs ?? [], records: corpusShards.flatMap((shard) => shard.records) };
const expandUrl = (u: string) => u.startsWith("wQ") || u.startsWith("wL") ? `https://www.wikidata.org/wiki/${u.slice(1)}` : u.startsWith("o/") ? `https://openlibrary.org${u.slice(1)}` : u.startsWith("m") && u.length > 20 ? `https://musicbrainz.org/recording/${u.slice(1)}` : u;
const ingested: MusicRecord[] = compact.records.map(([id, lane, type, title, artist, year, region, country, language, credits]) => ({
  id, lane, type, title, artist, year, region, country, language, kind: "control" as const, notes: [],
  credits: credits.map(([role, maker, label, reference, url, accessed], i) => ({
    id: `${id}-${i + 1}`, role: role as MusicRecord["credits"][number]["role"], confidence: "sourced" as const, maker,
    source: { label: compact.labels[label] ?? "", reference: compact.refs[reference] ?? "", url: expandUrl(url), sourceClass: "open-catalog" as const, accessed },
  })),
}));
export const RECORDS: MusicRecord[] = [...CURATED, ...ingested.filter((r) => !curatedIds.has(r.id))];
export const LANE_COUNTS = Object.fromEntries(LANES.map((lane) => [lane, { records: RECORDS.filter((r) => r.lane === lane).length, credits: RECORDS.filter((r) => r.lane === lane).reduce((n, r) => n + r.credits.length, 0) }])) as Record<Lane, { records: number; credits: number }>;
export const REGION_COUNTS = RECORDS.reduce<Record<string, number>>((acc, r) => { acc[r.region || "Global / not stated"] = (acc[r.region || "Global / not stated"] || 0) + r.credits.length; return acc; }, {});
export function getRecord(id: string): MusicRecord | undefined { return RECORDS.find((r) => r.id === id); }
export function homepageExamples(): { record: MusicRecord; annotation: string }[] {
  return HOMEPAGE_EXAMPLES.flatMap((example) => {
    const record = getRecord(example.id);
    return record ? [{ record, annotation: example.annotation }] : [];
  });
}
