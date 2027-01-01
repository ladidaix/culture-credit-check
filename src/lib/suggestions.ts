import {
  closestLabels,
  rankSuggestions,
  searchTokens,
  type Suggestion,
} from "@/lib/search-rank";

/** Typeahead over a lightweight prebuilt suggestion index, sharded by
 * the first two letters of each label under public/data. One small
 * shard per query prefix, cached after first fetch. The full corpus
 * never downloads for a suggestion. Entries are
 * [label, kind, recordId, subtitle, count] with kind 0 for a record
 * title and 1 for a maker. Maker entries also sit under their last
 * word, so a surname search suggests the full name. */

type RawEntry = [string, number, string, string, number];

const shardCache = new Map<string, Promise<Suggestion[]>>();

function loadShard(key: string): Promise<Suggestion[]> {
  let cached = shardCache.get(key);
  if (!cached) {
    cached = fetch(`/data/suggest-shard-${key}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<RawEntry[]>) : []))
      .then((raw) =>
        raw.map(([label, kind, recordId, subtitle, count]) => ({
          label,
          kind: kind === 0 ? ("title" as const) : ("maker" as const),
          recordId,
          subtitle,
          count,
        })),
      )
      .catch(() => []);
    shardCache.set(key, cached);
  }
  return cached;
}

const shardKey = (token: string) => token.slice(0, 2);

export async function fetchSuggestions(query: string): Promise<Suggestion[]> {
  const tokens = searchTokens(query);
  const first = tokens[0];
  if (!first || first.length < 2) return [];
  const entries = await loadShard(shardKey(first));
  return rankSuggestions(query, entries, 8);
}

/** Closest labels for a zero-result search. Checks the shard for each
 * typed token, so a misspelled surname still finds its maker. */
export async function fetchClosest(query: string): Promise<Suggestion[]> {
  const tokens = [...new Set(searchTokens(query).filter((t) => t.length >= 2))].slice(0, 3);
  if (!tokens.length) return [];
  const shards = await Promise.all(tokens.map((t) => loadShard(shardKey(t))));
  return closestLabels(query, shards.flat(), 5);
}
