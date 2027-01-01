import { createWriteStream } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, unlink, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { once } from "node:events";
import { CORPUS_SHARDS } from "./corpus-io.mjs";

/**
 * Streaming search-index builder, Dec 30, 2026.
 *
 * The previous builder held every parsed record beside the token
 * index, then beside the 4.3M-entry suggest-label map, and was
 * OOM-killed at 4.13M credits (5 GB heap, 6 GB cell). This version
 * parses one corpus shard at a time in three passes (roles/lanes,
 * tokens/meta, suggest labels plus a corpus spill to temp files),
 * so peak memory is the largest single structure, never records
 * plus a structure. Output files and their ordering match the
 * previous builder: token postings in record order, suggest entry
 * first occurrence and counts, corpus shards in record order.
 */
const dataDir = new URL("../public/data/", import.meta.url);
await mkdir(dataDir, { recursive: true });
const fold = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Role masks are four 32-bit words per record (flat quads in
// roleMasks, widened from two to three Dec 29, 2026 when Labor
// professional became the 65th role, and to four Dec 30, 2026 when
// the thin-sector Wikidata tranche took the corpus to 104 roles);
// a 129th role would silently alias, so fail loudly. The client
// reads roleMaskWords from search-meta, so widening is builder-only.
const ROLE_MASK_WORDS = 4;
const CORPUS_SHARD_COUNT = 1024;
const hashId = (id) => { let h = 0; for (const ch of id) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h % CORPUS_SHARD_COUNT; };

const shardUrl = (i) => new URL(`../src/data/ingested-corpus-${i}.json`, import.meta.url);
const legacyUrl = new URL("../src/data/ingested-corpus.json", import.meta.url);

async function* corpusShards() {
  let first;
  try {
    first = JSON.parse(await readFile(shardUrl(0), "utf8"));
  } catch {
    yield JSON.parse(await readFile(legacyUrl, "utf8"));
    return;
  }
  yield first;
  for (let i = 1; i < CORPUS_SHARDS; i++) {
    try {
      yield JSON.parse(await readFile(shardUrl(i), "utf8"));
    } catch {
      continue;
    }
  }
}

// Pass A: roles and lanes in first-appearance order, record count,
// and the format/labels/refs dictionaries from the first shard.
const roles = [];
const roleIndex = new Map();
const lanes = [];
const laneIndex = new Map();
let recordCount = 0;
let format;
let labels;
let refs;
for await (const shard of corpusShards()) {
  if (format === undefined) {
    format = shard.format;
    labels = shard.labels;
    refs = shard.refs;
  }
  for (const r of shard.records) {
    recordCount++;
    if (!laneIndex.has(r[1])) {
      laneIndex.set(r[1], lanes.length);
      lanes.push(r[1]);
    }
    for (const c of r[9]) {
      if (!roleIndex.has(c[0])) {
        roleIndex.set(c[0], roles.length);
        roles.push(c[0]);
      }
    }
  }
}
if (roles.length > ROLE_MASK_WORDS * 32) throw new Error(`role mask overflow: ${roles.length} roles, max ${ROLE_MASK_WORDS * 32}; widen the mask before adding a role`);

// Pass B: token postings plus the search-meta arrays. Int32 for the
// masks so bit 31 keeps the signed value JSON.stringify produced
// from plain JS numbers in the previous builder.
const tokens = Object.create(null);
const roleMasks = new Int32Array(recordCount * ROLE_MASK_WORDS);
const laneIdx = new Uint16Array(recordCount);
const shardOf = new Uint16Array(recordCount);
{
  let i = 0;
  for await (const shard of corpusShards()) {
    for (const r of shard.records) {
      for (const c of r[9]) {
        const role = roleIndex.get(c[0]);
        roleMasks[i * ROLE_MASK_WORDS + Math.floor(role / 32)] |= 1 << (role % 32);
      }
      laneIdx[i] = laneIndex.get(r[1]);
      shardOf[i] = hashId(r[0]);
      const text = fold([r[3], r[4], r[1], r[2], r[6], r[7], r[8], ...r[9].map((c) => c[1])].join(" "));
      for (const tok of new Set(text.match(/[a-z0-9]+/g) || [])) {
        if (tok.length < 2) continue;
        (tokens[tok] ||= []).push(i);
      }
      i++;
    }
  }
}
const tokenCount = Object.keys(tokens).length;

// Drop stale shards first, so a prefix that empties out never keeps
// serving last ingest's entries.
for (const name of await readdir(dataDir)) {
  if (/^(index|suggest)-shard-.*\.json$/.test(name)) await unlink(new URL(name, dataDir));
}
{
  const byPrefix = new Map();
  for (const token of Object.keys(tokens)) {
    const key = token.slice(0, 2);
    if (!byPrefix.has(key)) byPrefix.set(key, []);
    byPrefix.get(key).push(token);
  }
  for (const [key, shardTokens] of byPrefix) {
    const shard = {};
    for (const token of shardTokens) {
      shard[token] = tokens[token];
      delete tokens[token];
    }
    await writeFile(new URL(`index-shard-${key}.json`, dataDir), JSON.stringify(shard));
  }
}

// search-meta, streamed so the flat arrays never become one huge
// string beside the token index.
{
  const out = createWriteStream(new URL("search-meta.json", dataDir));
  const write = async (chunk) => {
    if (!out.write(chunk)) await once(out, "drain");
  };
  const writeArray = async (arr) => {
    await write("[");
    const CHUNK = 65536;
    for (let start = 0; start < arr.length; start += CHUNK) {
      const part = Array.prototype.join.call(arr.subarray(start, Math.min(start + CHUNK, arr.length)), ",");
      await write((start ? "," : "") + part);
    }
    await write("]");
  };
  await write(`{"roles":${JSON.stringify(roles)},"lanes":${JSON.stringify(lanes)},"roleMasks":`);
  await writeArray(roleMasks);
  await write(`,"roleMaskWords":${ROLE_MASK_WORDS},"laneIdx":`);
  await writeArray(laneIdx);
  await write(`,"shardOf":`);
  await writeArray(shardOf);
  await write(`,"shardCount":${CORPUS_SHARD_COUNT}}`);
  out.end();
  await once(out, "finish");
}

// Pass C: suggest labels, spilling each record as a JSON line to
// one of 64 temp group files (by output corpus shard) for the
// corpus-shard phase, so records are never all held at once.
// Lightweight typeahead index: distinct record titles and makers,
// sharded by the first two letters of the label, capped per shard by
// how often the label appears in the corpus. Maker entries also sit
// under their last word, so a surname search suggests the full name.
// Entry shape: [label, kind, recordId, subtitle, count], kind 0 for a
// title (recordId opens the record) and 1 for a maker.
const SUGGEST_CAP = 600;
const SPILL_GROUPS = 64;
// Spill beside the repo, not os.tmpdir(): /tmp here is a 512 MB
// tmpfs and the corpus spill is over 2 GB (ENOSPC, Dec 30, 2026).
const tempDir = await mkdtemp(path.join(fileURLToPath(new URL("../", import.meta.url)), ".ccc-index-"));
try {
  const spill = Array.from({ length: SPILL_GROUPS }, (_, g) => {
    const stream = createWriteStream(path.join(tempDir, `group-${g}.jsonl`));
    return { stream, buf: "" };
  });
  const spillPush = (g, line) => {
    const w = spill[g];
    w.buf += line;
    if (w.buf.length < 1 << 20) return undefined;
    const chunk = w.buf;
    w.buf = "";
    return w.stream.write(chunk) ? undefined : once(w.stream, "drain");
  };

  const suggestLabels = new Map();
  const addLabel = (label, kind, recordId, subtitle) => {
    if (!label || label.length < 2) return;
    const key = `${kind}|${fold(label)}`;
    const existing = suggestLabels.get(key);
    if (existing) existing[4]++;
    else suggestLabels.set(key, [label, kind, recordId, subtitle, 1]);
  };
  {
    let i = 0;
    for await (const shard of corpusShards()) {
      for (const r of shard.records) {
        const pending = spillPush(shardOf[i] % SPILL_GROUPS, JSON.stringify(r) + "\n");
        if (pending) await pending;
        addLabel(r[3], 0, r[0], r[4]);
        if (r[4]) addLabel(r[4], 1, "", r[2]);
        for (const c of r[9]) addLabel(c[1], 1, "", c[0]);
        i++;
      }
    }
  }
  for (const w of spill) {
    if (w.buf) w.stream.write(w.buf);
    w.stream.end();
    await once(w.stream, "finish");
  }

  const suggestShards = new Map();
  const putSuggest = (key, entryKey, entry) => {
    if (key.length < 2) return;
    if (!suggestShards.has(key)) suggestShards.set(key, new Map());
    suggestShards.get(key).set(entryKey, entry);
  };
  const suggestLabelCount = suggestLabels.size;
  for (const [entryKey, entry] of suggestLabels) {
    suggestLabels.delete(entryKey);
    const words = fold(entry[0]).match(/[a-z0-9]+/g) || [];
    if (!words.length) continue;
    putSuggest(words[0].slice(0, 2), entryKey, entry);
    const last = words[words.length - 1];
    if (entry[1] === 1 && words.length > 1 && last.length >= 3) {
      putSuggest(last.slice(0, 2), entryKey, entry);
    }
  }
  let suggestKept = 0;
  const suggestShardCount = suggestShards.size;
  for (const [key, byLabel] of suggestShards) {
    suggestShards.delete(key);
    const entries = [...byLabel.values()]
      .sort((a, b) => b[4] - a[4] || a[0].length - b[0].length || a[0].localeCompare(b[0]))
      .slice(0, SUGGEST_CAP);
    suggestKept += entries.length;
    await writeFile(new URL(`suggest-shard-${key}.json`, dataDir), JSON.stringify(entries));
  }
  console.log("suggest labels", suggestLabelCount, "kept", suggestKept, "shards", suggestShardCount);

  // Corpus shards, Dec 29, 2026: 1,024 shards, up from 16. At 1.55
  // million credits each of the 16 shards was about 31 MB and carried
  // the full 12 MB refs dictionary, so a results page touching
  // scattered shards could pull hundreds of MB. Each shard now carries
  // only the refs its own records use, remapped to local indexes, and
  // search-meta no longer ships posInShard (the client derives it from
  // shardOf in one pass). CORPUS_SHARD_COUNT must match
  // src/lib/compact-corpus.ts; a test asserts the two agree.
  // Drop stale corpus shards first, so a shard-count change never keeps
  // serving last ingest's files beside the new set.
  for (const name of await readdir(dataDir)) {
    if (/^corpus-shard-.*\.json$/.test(name)) await unlink(new URL(name, dataDir));
  }
  let largestShard = 0;
  const shardsPerGroup = CORPUS_SHARD_COUNT / SPILL_GROUPS;
  for (let g = 0; g < SPILL_GROUPS; g++) {
    const body = await readFile(path.join(tempDir, `group-${g}.jsonl`), "utf8");
    const shardRecords = Array.from({ length: shardsPerGroup }, () => []);
    for (const line of body.split("\n")) {
      if (!line) continue;
      const r = JSON.parse(line);
      shardRecords[Math.floor(hashId(r[0]) / SPILL_GROUPS)].push(r);
    }
    for (let s = 0; s < shardsPerGroup; s++) {
      const shard = s * SPILL_GROUPS + g;
      const localRefs = [];
      const localRefIndex = new Map();
      const records = shardRecords[s].map((r) => {
        const credits = r[9].map((c) => {
          let local = localRefIndex.get(c[3]);
          if (local === undefined) {
            local = localRefs.length;
            localRefIndex.set(c[3], local);
            localRefs.push(refs[c[3]] ?? "");
          }
          return [c[0], c[1], c[2], local, c[4], c[5]];
        });
        return [r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], credits];
      });
      const shardBody = JSON.stringify({ format, labels, refs: localRefs, records });
      largestShard = Math.max(largestShard, shardBody.length);
      await writeFile(new URL(`corpus-shard-${shard}.json`, dataDir), shardBody);
    }
  }
  console.log("index tokens", tokenCount, "records", recordCount, "corpus shards", CORPUS_SHARD_COUNT, "largest shard bytes", largestShard);
} finally {
  await rm(tempDir, { recursive: true, force: true });
}
