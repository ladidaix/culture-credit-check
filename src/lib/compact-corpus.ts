import type { Lane, MusicRecord, Role } from "@/lib/record-logic";
import { scoreRecord, tokensMatch } from "@/lib/search-rank";

/** Client-side corpus access over static shards. Search runs on a
 * prebuilt token index fetched per query token; record tuples live in
 * 1,024 corpus shards fetched on demand, each carrying only the refs
 * its own records use. No page downloads the corpus. */

// Must match CORPUS_SHARD_COUNT in scripts/build-search-index.mjs; a
// test asserts the two agree. Raised from 16 on Dec 29, 2026, when
// each shard had reached about 31 MB.
export const CORPUS_SHARD_COUNT = 1024;

type CompactCredit = [Role, string, number, number, string, string];
type CompactRecord = [string, Lane, string, string, string, number, string, string, string, CompactCredit[]];
type CompactCorpus = { format: string; labels: string[]; refs: string[]; records: CompactRecord[] };
// roleMasks holds roleMaskWords 32-bit words per record, flat
// (three since Dec 29, 2026, when Labor professional became the 65th
// role; older meta without the field used two). posInShard is no
// longer shipped; it is derived from shardOf on load, since records
// sit in each shard in global-index order.
type SearchMeta = { roles: string[]; lanes: string[]; roleMasks: number[]; roleMaskWords?: number; laneIdx: number[]; shardOf: number[]; shardCount?: number; posInShard: number[] };

export function derivePosInShard(shardOf: number[]): number[] {
  const seen = new Map<number, number>();
  return shardOf.map((shard) => {
    const pos = seen.get(shard) ?? 0;
    seen.set(shard, pos + 1);
    return pos;
  });
}

let metaPromise: Promise<SearchMeta> | null = null;
function loadMeta(): Promise<SearchMeta> {
  metaPromise ??= fetch("/data/search-meta.json")
    .then((r) => r.json() as Promise<SearchMeta>)
    .then((meta) => {
      meta.posInShard ??= derivePosInShard(meta.shardOf);
      return meta;
    });
  return metaPromise;
}

const shardCache = new Map<number, Promise<CompactCorpus>>();
function loadShard(shard: number): Promise<CompactCorpus> {
  let cached = shardCache.get(shard);
  if (!cached) {
    cached = fetch(`/data/corpus-shard-${shard}.json`).then((r) => r.json() as Promise<CompactCorpus>);
    shardCache.set(shard, cached);
  }
  return cached;
}

const indexShardCache = new Map<string, Promise<Record<string, number[]>>>();
function loadIndexShard(key: string): Promise<Record<string, number[]>> {
  let cached = indexShardCache.get(key);
  if (!cached) {
    cached = fetch(`/data/index-shard-${key}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<Record<string, number[]>>) : {}))
      .catch(() => ({}));
    indexShardCache.set(key, cached);
  }
  return cached;
}

const expandUrl = (u: string) =>
  u.startsWith("wQ") || u.startsWith("wL") ? `https://www.wikidata.org/wiki/${u.slice(1)}`
  : u.startsWith("o/") ? `https://openlibrary.org${u.slice(1)}`
  : u.startsWith("m") && u.length > 20 ? `https://musicbrainz.org/recording/${u.slice(1)}`
  : u;

function decodeTuple(corpus: CompactCorpus, tuple: CompactRecord): MusicRecord {
  const [id, lane, type, title, artist, year, region, country, language, credits] = tuple;
  return {
    id, lane, type, title, artist, year, region, country, language, kind: "control" as const, notes: [],
    credits: credits.map(([role, maker, label, reference, url, accessed], i) => ({
      id: `${id}-${i + 1}`, role, confidence: "sourced" as const, maker,
      source: { label: corpus.labels[label] ?? "", reference: corpus.refs[reference] ?? "", url: expandUrl(url), sourceClass: "open-catalog" as const, accessed },
    })),
  };
}

async function decodeGlobal(meta: SearchMeta, globalIdx: number): Promise<MusicRecord> {
  const corpus = await loadShard(meta.shardOf[globalIdx]!);
  return decodeTuple(corpus, corpus.records[meta.posInShard[globalIdx]!]!);
}

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export type CompactSearch = {
  total: number;
  results: { record: MusicRecord; matchedMakers: string[] }[];
  sourcedFacet: number;
};

export async function searchCompact(
  data: { q: string; roles: string[]; confidences: string[]; lanes: string[] },
  limit: number,
): Promise<CompactSearch> {
  const meta = await loadMeta();
  const queryTokens = fold(data.q.trim()).match(/[a-z0-9]+/g) || [];
  let candidates: number[] | null = null;
  // Exact token hits outrank prefix hits before decoding, so the
  // decode pool below holds the most promising records first.
  const tokenScore = new Map<number, number>();
  for (const qt of queryTokens) {
    const hits = new Set<number>();
    const bestForToken = new Map<number, number>();
    const shardTokens = await loadIndexShard(qt.slice(0, 2));
    for (const [token, postings] of Object.entries(shardTokens)) {
      if (!token.startsWith(qt)) continue;
      const weight = token === qt ? 2 : 1;
      for (const p of postings) {
        hits.add(p);
        if (weight > (bestForToken.get(p) ?? 0)) bestForToken.set(p, weight);
      }
    }
    for (const [p, weight] of bestForToken) {
      tokenScore.set(p, (tokenScore.get(p) ?? 0) + weight);
    }
    candidates = candidates === null ? [...hits] : candidates.filter((c) => hits.has(c));
    if (!candidates.length) break;
  }
  const pool = candidates === null
    ? Array.from({ length: meta.laneIdx.length }, (_, i) => i)
    : candidates.sort(
        (a, b) => (tokenScore.get(b) ?? 0) - (tokenScore.get(a) ?? 0) || a - b,
      );
  const maskWords = meta.roleMaskWords ?? 2;
  const want = new Array<number>(maskWords).fill(0);
  for (const role of data.roles) {
    const i = meta.roles.indexOf(role);
    if (i >= 0 && Math.floor(i / 32) < maskWords) want[Math.floor(i / 32)]! |= 1 << (i % 32);
  }
  let total = 0;
  let sourcedFacet = 0;
  // Decode a wider pool than the page when searching, then rerank by
  // field: exact title, title starts-with, maker, partial. Decoding
  // is a tuple lookup once a shard is cached, and the page already
  // touches scattered shards.
  const decodeLimit = queryTokens.length ? Math.max(limit * 3, limit) : limit;
  const page: number[] = [];
  for (const i of pool) {
    const roleMatch = data.roles.length === 0 || want.some((w, k) => (meta.roleMasks[maskWords * i + k]! & w) !== 0);
    if (roleMatch) sourcedFacet++;
    if (data.lanes.length && !data.lanes.includes(meta.lanes[meta.laneIdx[i]!]!)) continue;
    if (!roleMatch) continue;
    if (data.confidences.length && !data.confidences.includes("sourced")) continue;
    total++;
    if (page.length < decodeLimit) page.push(i);
  }
  const q = fold(data.q.trim());
  const decoded = await Promise.all(page.map(async (i, poolOrder) => {
    const record = await decodeGlobal(meta, i);
    const makers = [...new Set(record.credits.map((c) => ("maker" in c ? c.maker : "")))].filter(Boolean);
    const matchedMakers = q
      ? makers.filter((m) => fold(m).includes(q) || tokensMatch(queryTokens, m))
      : [];
    const score = q
      ? scoreRecord(data.q, {
          title: record.title,
          artist: record.artist,
          makers,
          extra: `${record.type} ${record.lane} ${record.region} ${record.country}`,
        })
      : 0;
    return { record, matchedMakers, score, poolOrder };
  }));
  if (q) decoded.sort((a, b) => b.score - a.score || a.poolOrder - b.poolOrder);
  const results = decoded.slice(0, limit).map(({ record, matchedMakers }) => ({ record, matchedMakers }));
  return { total, results, sourcedFacet };
}

const hashId = (id: string) => {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return h % CORPUS_SHARD_COUNT;
};

export async function getCompactById(id: string): Promise<MusicRecord | undefined> {
  const corpus = await loadShard(hashId(id));
  const tuple = corpus.records.find((r) => r[0] === id);
  return tuple ? decodeTuple(corpus, tuple) : undefined;
}

export async function compactHeadOptions(count: number): Promise<{ id: string; title: string; artist: string }[]> {
  const corpus = await loadShard(0);
  return corpus.records.slice(0, count).map((t) => ({ id: t[0], title: t[3], artist: t[4] }));
}
