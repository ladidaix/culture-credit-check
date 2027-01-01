import { CURATED } from "@/lib/curated-records";
import {
  HOMEPAGE_EXAMPLES,
  confidenceFacetCounts,
  filterRecords,
  getReviewQueue,
  type MusicRecord,
} from "@/lib/record-logic";
import fixtures from "./fixtures.json";

/** UI and logic tests run against the curated set plus fixtures. The full
 * corpus is reconciled by scripts/verify-corpus.mjs in plain Node;
 * importing it into a Vitest worker made the suite time out under
 * parallel load (Dec 26, 2026) and then run out of heap outright at
 * 711,310 credits (Dec 27, 2026). */
const curatedIds = new Set(CURATED.map((r) => r.id));
/** Curated records plus 25 real ingested fixtures (homepage examples and
 * the "vibrations" search set), extracted verbatim from the corpus. */
export const TEST_RECORDS: MusicRecord[] = [
  ...CURATED,
  ...(fixtures as MusicRecord[]).filter((r) => !curatedIds.has(r.id)),
];
export const getCuratedRecord = (id: string) => TEST_RECORDS.find((r) => r.id === id);

export function corpusServerMock() {
  return {
    searchRecordsServer: async ({
      data,
    }: {
      data: { q: string; roles: string[]; confidences: string[]; lanes: string[] };
    }) => {
      const results = filterRecords(TEST_RECORDS, data);
      return {
        total: results.length,
        results: results.slice(0, 25),
        facetCounts: confidenceFacetCounts(TEST_RECORDS, { q: data.q, roles: data.roles }),
      };
    },
    homepageExamplesServer: async () =>
      HOMEPAGE_EXAMPLES.flatMap((example) => {
        const record = getCuratedRecord(example.id);
        return record ? [{ record, annotation: example.annotation }] : [];
      }),
    getRecordServer: async ({ data }: { data: { id: string } }) =>
      getCuratedRecord(data.id) ?? null,
    getRecordsByIdsServer: async ({ data }: { data: { ids: string[] } }) =>
      data.ids.flatMap((id) => {
        const r = getCuratedRecord(id);
        return r ? [r] : [];
      }),
    reviewQueueServer: async () => getReviewQueue(CURATED),
    feedbackOptionsServer: async ({ data }: { data: { selectedId: string } }) => {
      const head = CURATED.slice(0, 25);
      const sel = data?.selectedId ? getCuratedRecord(data.selectedId) : undefined;
      const opts = sel && !head.some((r) => r.id === sel.id) ? [...head, sel] : head;
      return opts.map((r) => ({ id: r.id, title: r.title, artist: r.artist }));
    },
  };
}
