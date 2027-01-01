# Performance: corpus bundle, Dec 25 2026

Historical snapshot. Current corpus: 1,734,520 credits across 1,298,305 records (Dec 29, 2026). The 9,018-record figure below was the Dec 25 total, not the current count.

## What was wrong

`src/lib/records.ts` statically imports `src/data/ingested-corpus.json`
(5,766,524 bytes, 8,993 ingested records, 10,410 ingested credits; 10,627
credits across 9,018 records with the curated set). Before this change the
corpus landed in the client **entry** chunk, so every page paid for it,
including pages that never touch a record:

| Build | Entry chunk `index-*.js` | Gzip |
| --- | --- | --- |
| Before (Dec 25, 08:32 output) | 6,091,626 B | 576,600 B |
| After (Dec 25, this change) | 285,139 B | 89,680 B (Vite report) |

The corpus now ships as its own lazy chunk, `records-*.js`
(5,806,175 B, 491,460 B gzip per Vite), loaded only by routes that use it:
search (`routes-*.js`), record content, methodology, commons, scope,
feedback, and queue. The link checker route (`check-*.js`, 10,881 B) imports
only the entry chunk, so `/check` no longer downloads the corpus at all.
That matters because `/check` is the shareable surface for the
politics/science/news checker tiers, where a first-time visitor has no
reason to download a cultural-credits corpus.

## Why the corpus was in the entry chunk

Four entry-level import chains pulled `records.ts` in, none of them for
record data:

1. `__root.tsx` → `session-store.tsx` → `feedback.ts` → `records.ts`
   (`getRecord` for the packet builder), and `device-storage.ts` →
   `correction-packet.ts` → `records.ts` the same way.
2. `site-header.tsx` / `site-footer.tsx` imported `APP_NAME` and friends
   from `records.ts`.
3. `routes/index.tsx` → `home-search.ts` imported `CONFIDENCES` and
   `ROLES` from `records.ts` for search-param parsing, which runs at
   route-definition time.
4. `routes/records.$recordId.tsx` imported `getRecord` at module level for
   its loader, even though `beforeLoad` currently redirects every visit to
   `/?record=`.

## What changed (low-risk split, no behavior change)

New corpus-free modules, with `records.ts` / `feedback.ts` /
`correction-packet.ts` re-exporting every moved name so existing imports
and tests keep working unchanged:

- `src/lib/app-meta.ts`: `APP_NAME`, `APP_SUBTITLE`, `CORPUS_SEED_DATE`,
  `DATASET_NOTE`, `MONTHS`, `formatReceiptDate`.
- `src/lib/credit-constants.ts`: `LANES`, `LANE_LABEL`, `ROLES`,
  `CONFIDENCES`, `CONFIDENCE_LABEL`, `LABEL_STATES`, `labelState`,
  `SOURCE_CLASS_LABEL`, and their types.
- `src/lib/feedback-draft.ts`: feedback draft type, empty draft, parsing,
  options, and questions. `feedback.ts` keeps only the packet builder.
- `src/lib/correction-draft.ts`: correction draft type, empty draft,
  parsing, and validation. `correction-packet.ts` keeps only the builder.

Import updates: header, footer, and the check/feedback/queue/scope routes
read app identity from `app-meta`; `home-search.ts` and
`confidence-badge.tsx` read constants from `credit-constants`;
`session-store.tsx` and `device-storage.ts` read drafts from the draft
modules. The record route's loader now dynamic-imports `records.ts`, so
the corpus stays out of the entry bundle while the loader keeps working if
the `beforeLoad` redirect ever comes off.

Verified Dec 25: `npm run build` succeeds, `npx tsc --noEmit` is clean,
and `npx vitest run` passes 82 of 82 tests in 11 files. Nothing was
committed, pushed, or deployed.

## What this does not fix, and the plan for it

The homepage search, record pages, methodology, commons, scope, feedback,
and queue still download the full 491 kB gzip corpus chunk, because search
filtering, `getRecord`, lane counts, and corpus status are synchronous
client-side reads of `RECORDS` today. Lazy-loading the corpus behind those
screens without a server boundary would mean async loading states on the
core deadline workflow, empty server-rendered record pages, and a rewrite
of every synchronous consumer (`search-view`, `record-query-view`,
`feedback-form`, `demo`, `commons`, `scope`, methodology). That is not a
low-risk change before the Dec 27 pressure test, so it was not attempted.

Recommended next steps, in order:

1. **Precompute aggregates.** Lane counts, region counts, totals, source
   inventory, audit sample, and corpus status are the only corpus reads on
   methodology, commons, and scope. Generate them into a small constants
   module at ingest time, with a test asserting the generated values match
   the live corpus, and those three pages drop the corpus chunk entirely.
2. **Server-side record lookup and search.** Move `getRecord` and
   `filterRecords` behind TanStack server functions (the pattern
   `source-check-server.ts` already uses), returning one record or one
   page of results. The corpus then lives only on the server, record
   pages keep server-rendered content, and the client bundle loses the
   491 kB gzip chunk on every route. This needs loading and error states
   in search, plus tests for the server boundary, so it is fellowship
   work, not a pre-pressure-test change.
3. **Cache the corpus chunk hard in the meantime.** It is content-hashed
   and changes only on re-ingest, so repeat visits should already reuse
   it; confirm the deployed cache headers say so before optimizing
   further.
4. **Watch corpus growth.** Every ingest adds bytes to every corpus route
   until step 2 lands. Re-check this file's numbers after each ingest,
   and treat a gzip size past roughly 750 kB as the trigger to do step 2
   before adding more records.

## Dec 26, 2026 scale pass

The corpus grew from 20,763 to 73,645 credits. It now ships in a compact
encoding (dictionary-coded source labels and references, shortened source
URLs, decoded in `src/lib/records.ts` to the exact record shape): 12 MB
JSON, about 2.5 MB gzip, still one lazy chunk outside the entry bundle, so
`/check` and first paint do not pay for it. Search routes do. That is the
honest tradeoff of this increment, and it sets the next architecture step:
before growing past roughly 100,000 credits, split the corpus into
per-lane shards loaded on demand or move search and record lookup behind
server functions, per the plan above. At 250,000 credits the single chunk
would be roughly 8 to 9 MB gzip, which must not ship to a deadline phone.

## Dec 26, 2026 server-side corpus

Before growing past 100,000 credits, the corpus moved server-side.
Pure types and functions live in `src/lib/record-logic.ts`; the corpus
itself lives only in `src/lib/records.ts`, imported by server functions
in `src/lib/corpus-server.ts` and by tests. Homepage search, record
lookup, saved-record lookup, the review queue, and feedback options all
call server functions and receive one page or one record. Aggregates
(totals, lane and region counts, corpus status, source inventory, audit)
are precomputed into `src/lib/corpus-stats.ts` by
`bun scripts/generate-stats.ts` after every ingest, with tests
reconciling them against the corpus.

Measured Dec 26, 2026 at 73,645 credits: client entry chunk 250,517 B
(79.32 kB gzip), `/check` chunk 7,424 B, and no corpus chunk in the
client bundle at all. The corpus ships only in the server bundle.

## Dec 26, 2026 static sharded corpus (287,162 credits after the climate pass)

Server-side search over the full corpus timed out in the hosted request
isolate at 180,976 records, first decoding records, then scanning compact
tuples, then parsing a monolithic token index. The shipped architecture
is static shards plus client token search: a prebuilt token index sharded
by two-letter prefix under public/data, record tuples in 16 corpus shards
by id hash, and a 2.5 MB search meta file. Search fetches the meta file
once, one small index shard per query token, and only the corpus shards
holding the page of results. Entry chunk 329,774 B (gzip 105.88 kB),
/check chunk 7,424 B, server bundle 2.1 MB, no corpus in any JS bundle.
Rebuild shards after every ingest: node scripts/build-search-index.mjs.

## Dec 29, 2026 re-shard (1,554,285 credits)

At 1,140,198 records the 16 corpus shards had reached about 31 MB
each, and every shard carried the full 12 MB refs dictionary even
though a shard's own records use only a few thousand of its 68,725
entries. A results page decodes up to 75 records scattered across
shards, so one search could pull hundreds of MB before reranking.
The corpus now ships in 1,024 shards by id hash, each carrying only
the refs its own records use, remapped to local indexes. Largest
shard 512,194 B raw (about 111 kB gzip for the largest measured),
average 329,682 B, and public/data fell from 620 MB to 455 MB with
no record or credit change. search-meta.json no longer ships
posInShard; the client derives it from shardOf in one pass, which
cut the meta file from 22,701,238 B to 17,792,342 B raw and from
about 3.23 MB to about 1.90 MB gzip. Shard count lives in both
scripts/build-search-index.mjs and src/lib/compact-corpus.ts, with a
test asserting they agree. Rebuild after every ingest:
node scripts/build-search-index.mjs.
