# International and language audit, Jan. 1, 2027 evening ET

Base: evening tranche commit c7aba95, README/llms 5,154,401 credits across 4,118,988 records. Ingested shards audited directly: 5,154,057 credits across 4,118,892 records; difference is curated records outside ingested shards.

## Stated fields only, never guessed

- Country stated: 2,148,876 credits, 41.7%.
- Stated non-United States country: 1,595,906 credits, 31.0% of all credits.
- United States stated: 552,970 credits, 10.7%.
- Language stated: 683,266 credits, 13.3%.
- Non-English language tag present: 235,923 credits, 4.6%.
- English-only tag: 447,343 credits.
- International-or-non-English (stated non-US country OR non-English tag): 1,822,230 credits, 35.4%. This already clears one-third under that combined definition.
- Strict non-English share is only 4.6%; that is the real gap. Most credits have no language field, so English-heavy appearance is partly missing metadata, not proof works are English.
- Distinct stated country strings: 2,104 (includes historical states and variants; not 2,104 modern countries).
- Distinct language tags: 456 (includes codes, names, und/mul; not a clean language count).
- Region not stated/global: 3,614,598 credits, 70.1%. Region field lags country field and should not be used as international share.

Top stated countries after United States: Japan, Germany, France, Canada, Australia, United Kingdom, Brazil, China, Spain, Italy, India.
Top non-English tags: ger, fre, spa, ita, rus, chi, jpn, por, heb, pol, dut, Japanese, lat, ara, kor, tur, ind, swe, gre, cze, per, fin, dan, cat, vie, hun, ukr, grc, rum, wel, hin, may, nor, san, gle, yid.

## Monday 10 million math, plain English

- From 5.15M to 10M stored clean credits needs about +4.85M net new deduplicated credits in about 2.5 days, roughly 1.9M per day.
- Recent gated tranches add roughly 35k-45k per 6 hours, about 140k-180k per day. That path lands near 5.5M-5.6M by Monday, not 10M.
- Bulk language lanes can raise the rate, but 10M stored by Monday would require dumping overlapping catalogs (OpenAlex/Crossref/PubMed-style author rows), weakening sector balance, and risking duplicates. That is count inflation and should not be claimed.
- Honest Monday target: maximize clean international/non-English tranches, keep international-or-non-English above one-third, push strict non-English-tagged share up materially, and present 10M+ as federated vetted records reachable through live/catalog federation during fellowship, separate from stored credits.
- If total reaches 10M later, one-third international-or-non-English means at least 3.33M such credits; current 1.82M, gap 1.51M even before total growth. Strict one-third non-English-tagged at 10M means 3.33M non-English credits; current 0.24M, gap 3.10M. The strict version is a fellowship-scale build, not a weekend claim.

## Bulk lanes running

1. Open Library language queries: original titles, catalog language tags, author/translator roles, no country guessing.
2. Wikidata P407 language of work: creator props, stated country only, culture lanes first, no scholarly/health dump.
3. National libraries/catalogs: BnF, DNB, NDL and other public SRU/API catalogs where metadata terms allow, original title/language/creator stated.

All lanes prep JSONL only, merge sequentially through scripts/merge-prep.mjs dedupe gate, then generate-stats, build-search-index, gate:full, commit, push only if green and no concurrent tranche conflict.

## Tranche result

Candidates: Open Library languages 72,860 rows across 249 codes; Wikidata P407 54,169 rows across 284 languages; national catalogs 42,421 rows. Normalized 169,346 candidates. Dedupe gate kept 125,651 new credits and 111,342 new records; 1,633 credits appended to existing records.

Corpus after: 5,280,052 credits across 4,230,330 records including curated records. Ingested shards: 5,279,708 credits across 4,230,234 records.

Stated-field shares after, ingested shards: country stated 40.8%; stated non-United States 30.4%; language stated 15.3%; non-English tag 6.9% (up from 4.6%); international-or-non-English 36.9% (up from 35.4%); distinct language tags 711 (up from 456, includes code/name variants and und/mul).

National-catalog country was catalog source country, not asserted work origin, so it was not stored as work country. Language and creator are as cataloged. Wikidata execution used QLever mirror after official WDQS 429/500 outage; source URLs point to wikidata.org. Open Library query excluded eng-tagged works to avoid English-canonical works with a translated edition; some rows may still be translations into the tagged language.

Gate full passed after updating hardcoded reconciled totals in tests.
