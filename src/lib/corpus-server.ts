import { compactHeadOptions, getCompactById, searchCompact } from "@/lib/compact-corpus";
import { CURATED } from "@/lib/curated-records";
import {
  HOMEPAGE_EXAMPLES,
  confidenceFacetCounts,
  creditMakers,
  filterRecords,
  getReviewQueue,
  type MusicRecord,
} from "@/lib/record-logic";
import { scoreRecord } from "@/lib/search-rank";

/** Corpus access over static shards. Search runs on a prebuilt token
 * index and record tuples load per shard, so no page downloads the
 * corpus and no request isolate parses it. Function names keep the
 * earlier server-function shape for callers and tests. */

async function findRecord(id: string): Promise<MusicRecord | undefined> {
  return CURATED.find((r) => r.id === id) ?? (await getCompactById(id));
}

export async function searchRecordsServer({ data }: { data: { q: string; roles: string[]; confidences: string[]; lanes: string[] } }) {
  const curatedResults = filterRecords(CURATED, data);
  const compact = await searchCompact(data, 25);
  const facetCounts = confidenceFacetCounts(CURATED, { q: data.q, roles: data.roles });
  facetCounts.sourced += compact.sourcedFacet;
  const seen = new Set<string>();
  const merged = [...curatedResults, ...compact.results].filter((r) => {
    if (seen.has(r.record.id)) return false;
    seen.add(r.record.id);
    return true;
  });
  if (data.q.trim()) {
    // One relevance order across curated and corpus records: exact
    // title, title starts-with, maker, then partial.
    merged.sort(
      (a, b) =>
        scoreRecord(data.q, {
          title: b.record.title,
          artist: b.record.artist,
          makers: [...new Set(b.record.credits.flatMap(creditMakers))],
        }) -
        scoreRecord(data.q, {
          title: a.record.title,
          artist: a.record.artist,
          makers: [...new Set(a.record.credits.flatMap(creditMakers))],
        }),
    );
  }
  return {
    total: curatedResults.length + compact.total,
    results: merged.slice(0, 25),
    facetCounts,
  };
}

export async function homepageExamplesServer() {
  return (await Promise.all(HOMEPAGE_EXAMPLES.map(async (example) => {
    const record = await findRecord(example.id);
    return record ? [{ record, annotation: example.annotation }] : [];
  }))).flat();
}

export async function getRecordServer({ data }: { data: { id: string } }) {
  return (await findRecord(data.id)) ?? null;
}

export async function getRecordsByIdsServer({ data }: { data: { ids: string[] } }) {
  return (await Promise.all(data.ids.map(async (id) => {
    const record = await findRecord(id);
    return record ? [record] : [];
  }))).flat();
}

/** The re-verification queue is the curated conflict, unsourced, and
 * missing set. Queueing 180k sourced catalog records would bury the
 * records that actually need a human call. */
export async function reviewQueueServer() {
  return getReviewQueue(CURATED);
}

export async function feedbackOptionsServer({ data }: { data: { selectedId: string } }) {
  const head = CURATED.slice(0, 25).map((r) => ({ id: r.id, title: r.title, artist: r.artist }));
  if (head.length < 25) head.push(...(await compactHeadOptions(25 - head.length)));
  const selected = data.selectedId ? await findRecord(data.selectedId) : undefined;
  if (selected && !head.some((r) => r.id === selected.id)) {
    head.push({ id: selected.id, title: selected.title, artist: selected.artist });
  }
  return head;
}
