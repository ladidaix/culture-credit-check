import { readFile, writeFile, rm } from "node:fs/promises";
/**
 * Corpus storage: the compact corpus is sharded across
 * src/data/ingested-corpus-<n>.json so no single file crosses
 * GitHub's 100 MB limit as the catalog grows toward 100,000 credits
 * per region. Shard 0 carries the labels/refs dictionaries (refs alone
 * reached 42 MB on Dec 30, 2026, so other shards carry an empty refs list);
 * records are split in order. Readers merge shards back into one
 * compact corpus object. A legacy single ingested-corpus.json is
 * still read if present, and removed on the next write.
 */
export const CORPUS_SHARDS = 128; // 64 until Jan 2, 2027, when the largest shard reached 89.6 MB
const shardUrl = (i) => new URL(`../src/data/ingested-corpus-${i}.json`, import.meta.url);
const legacyUrl = new URL("../src/data/ingested-corpus.json", import.meta.url);

export async function readCorpus() {
  try {
    const first = JSON.parse(await readFile(shardUrl(0), "utf8"));
    let records = first.records;
    for (let i = 1; i < CORPUS_SHARDS; i++) {
      let shard;
      try { shard = JSON.parse(await readFile(shardUrl(i), "utf8")); }
      catch { continue; }
      // Concat, not spread-push: a shard past about 123,000 records
      // overflowed the call stack on Dec 27, 2026.
      records = records.concat(shard.records);
    }
    return { format: first.format, labels: first.labels, refs: first.refs, records };
  } catch {
    return JSON.parse(await readFile(legacyUrl, "utf8"));
  }
}

export async function writeCorpus(compact) {
  const per = Math.ceil(compact.records.length / CORPUS_SHARDS);
  for (let i = 0; i < CORPUS_SHARDS; i++) {
    const shard = {
      format: compact.format,
      labels: compact.labels,
      refs: i === 0 ? compact.refs : [],
      records: compact.records.slice(i * per, (i + 1) * per),
    };
    await writeFile(shardUrl(i), JSON.stringify(shard));
  }
  await rm(legacyUrl, { force: true });
}
