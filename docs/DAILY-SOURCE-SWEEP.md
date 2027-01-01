# Daily source sweep and region growth

Target: 100,000 sourced credits per region minimum across Africa, Asia,
Europe, North America, South America, and Oceania. A region is only
counted when the source states it, through country of origin, country,
headquarters country, or maker citizenship. A region is never guessed
from a name, a language, or a title.

## What runs daily at 7:00 AM Eastern

1. Region depth pass, one region per day on rotation, then the maker
   citizenship pass for the same region:

   `SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="region depth Africa" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

   `SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="region maker depth Africa" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

   Rotate Africa, Asia, Europe, North America, South America, Oceania.
   Raise `SCALE_OFFSET` on later rotations so capped queries page past
   rows already ingested instead of refetching the same first page.

2. News lane pass for the thinnest lane that week, same supplement mode,
   so the most important new credits and claims land daily.

3. Dedupe and merge run inside every ingest: one claim per lane, source
   page, role, and maker across the whole corpus. Duplicate claims drop
   honestly and the count falls when they do.

4. Reconcile: `bun scripts/generate-stats.ts`, rebuild the search index,
   update README, llms.txt, and DATA_SOURCES.md region counts from the
   corpus file, never from memory.

5. Verify: full test suite, production build, deploy, fetch live pages,
   confirm counts and zero internal language before reporting.

## Sources and licenses

- Wikidata structured data, CC0, cited per claim to the item page with
  the role property named. Continent selection uses country of origin
  (P495), country (P17), or citizenship (P27) joined to continent (P30):
  Africa Q15, Asia Q48, Europe Q46, North America Q49, South America
  Q18, Oceania Q55643, verified by label Dec 27, 2026.
- MusicBrainz core data, CC0, supplementary annotations excluded,
  one request per second, artist area preserved.
- Open Library public catalog metadata, author and translator fields
  only, linked per work.
- BnF, Deutsche Nationalbibliothek, and National Diet Library public
  bibliographic metadata through official SRU and OpenSearch APIs.
- No IMDb or TMDB data. No scraping. Official APIs only, identifying
  User-Agent, any HTTP 429 stops requests to that host for the run.

## Region depth two, Dec 27, 2026

New work types and occupations (paintings, sculpture, video games,
comics, manga, plays, opera, musicals, buildings, record labels,
publishing houses, magazines, television channels, festivals,
airlines, banks, NGOs, labor unions, stadiums, bridges, web series,
programming languages, podcasts, webcomics, radio stations; writers,
journalists, actors, musicians, film directors, painters,
photographers, architects, scientists, professors or teachers, chefs):

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="region depth two" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Result Dec 27, 2026: 648,995 credits across 485,210 records. North
America 105,432, past the 100,000 target. South America 81,816, Asia
78,699, Africa 77,420, Europe 76,421, Oceania 53,310, global or not
stated 175,665, curated 232.

Europe continent queries that timed out at the source even at caps of
1,000 to 2,000, to retry in rotation with smaller caps and
`SCALE_OFFSET` paging: paintings, writers, musicians, painters,
photographers, architects, professors, buildings, publishing houses,
magazines, bridges, radio stations. North America record labels,
publishing houses, and labor unions also timed out on retry. Person
queries for the other regions hit their caps, so offset paging on
writers, journalists, actors, musicians, and scientists is the next
yield for Africa, Asia, South America, and Oceania.

## Honest limits

- Country of origin is rare on albums and songs, so music enters mainly
  through performer citizenship and MusicBrainz artist area.
- Oceania and South America pools in open catalogs are far smaller than
  Europe and North America pools. Caps are samples, never a census, and
  the gap to 100,000 is reported per region after every pass.
- The global or not stated bucket stays visible until a source states a
  country. Shrinking it by guessing would inflate every region count.

## Business and economy depth, Dec 27, 2026

Thinnest-lane pass, same supplement mode:

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="business depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Result Dec 27, 2026: 660,332 credits across 494,643 records.
Business and economy 3,708 to 15,045 credits (2,845 to 12,278
records), no other lane changed, zero duplicate claims. North
America 108,489, South America 82,025, Europe 81,991, Asia 79,787,
Africa 77,585, Oceania 53,416, global or not stated 176,807,
curated 232. Occupation caps hit their samples, so offset paging on
economists, entrepreneurs, and businesspeople is the next yield for
this lane. See DATA_SOURCES.md for verified QIDs and pool sizes.

## Beauty and fashion depth, Dec 27, 2026

Thinnest-lane pass, same supplement mode, fashion and beauty separate:

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="beauty fashion depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Result Dec 27, 2026: 690,181 credits across 522,961 records.
Beauty 4,590 to 7,307 credits (4,482 to 7,155 records); fashion
6,730 to 33,862 credits (6,527 to 32,172 records); zero duplicate
claims corpus-wide. North America 111,093, Europe 91,013, Asia
82,791, South America 82,287, Africa 77,862, Oceania 53,839,
global or not stated 191,064, curated 232. A fashion-industry
company-subclasses query timed out at the source and retries in
the daily rotation with a smaller cap. Model and occupation caps
hit their samples, so offset paging is the next yield. See
DATA_SOURCES.md for verified QIDs and pool sizes.

Researcher pass, Dec 27, 2026: Researcher role and filter added,
researcher occupation Q1650915 verified by label, per-region stated
citizenship plus global, science and health sector. Result: 711,310
credits across 543,708 records, science and health 48,186 to 69,315
credits, zero duplicate claims added by the dedupe key. North
America 115,792, Europe 91,013, Asia 87,590, South America 87,155,
Africa 82,666, Oceania 55,798, global or not stated 191,064,
curated 232.

## Technology and AI depth, Dec 27, 2026

Thinnest-sector pass, same supplement mode:

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="technology depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Result Dec 27, 2026: 741,795 credits across 570,820 records.
Technology and AI 6,068 to 36,553 credits (5,214 to 32,326 records),
no other sector changed, zero duplicate claims. North America
121,506, Europe 98,270, Asia 90,002, South America 87,467, Africa
83,017, Oceania 56,100, global or not stated 205,201, curated 232.
Subclass and occupation caps hit their samples, so offset paging is
the next yield for this sector. Beauty is now the thinnest sector,
then climate and environment. See DATA_SOURCES.md for verified QIDs
and pool sizes.

## Climate and environment depth two, Dec 28, 2026

Thinnest news sector pass, same supplement mode:

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="climate depth two" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Result Dec 28, 2026: 768,381 credits across 596,910 records.
Climate and environment 7,756 to 34,342 credits (7,196 to 33,286
records), no other sector changed, zero duplicate claims. North
America 127,148, Europe 110,440, Asia 91,668, South America 88,137,
Africa 83,239, Oceania 56,711, global or not stated 210,806, curated
232. Subclass and occupation caps hit their samples, so offset paging
is the next yield for this sector. Beauty is now the thinnest sector,
then sports. See DATA_SOURCES.md for verified QIDs and pool sizes.

## Sports depth, Dec 28, 2026

Thinnest news sector pass, same supplement mode:

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="sports depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Result Dec 28, 2026: 809,539 credits across 634,925 records.
Sports 9,042 to 50,200 credits (8,852 to 46,867 records), no other
sector changed, zero duplicate claims. North America 135,449,
Europe 132,939, Asia 96,079, South America 89,501, Africa 84,253,
Oceania 58,004, global or not stated 213,082, curated 232.
Occupation and subclass caps hit their samples, so offset paging is
the next yield for this sector. Beauty is now the thinnest sector
overall, then world. Athletics written works by main subject
returned rows with no maker labels and ingested zero; retry in
rotation. See DATA_SOURCES.md for verified QIDs and pool sizes.

## World depth, Dec 28, 2026

Daily 7:00 AM Eastern sweep pass, same supplement mode. Beauty stayed
thinnest overall with its open-catalog pools mostly exhausted by the
Dec 27 beauty and fashion pass, so the sweep took world, the second
thinnest sector:

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="world depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Result Dec 28, 2026: 848,309 credits across 668,894 records.
World 11,314 to 50,084 credits (8,328 to 42,297 records), no other
sector changed, zero duplicate claims. Europe 151,508, North America
139,461, Asia 100,399, South America 90,319, Africa 86,291, Oceania
58,451, global or not stated 221,648, curated 232. Asia passed the
100,000 region target. Occupation and subclass caps hit their
samples, so offset paging is the next yield for this sector. Beauty
is now the thinnest sector overall, then education. See
DATA_SOURCES.md for verified QIDs and pool sizes.

## Offset depth (beauty, education, business), Dec 28, 2026

Three thinnest sectors pass, same supplement mode. Per-query offset
paging past the capped first samples, with a deterministic ORDER BY
added to the scale ingest when an offset is set:

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="offset depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Result Dec 28, 2026: 900,070 credits across 718,728 records.
Beauty 7,307 to 7,735 credits (7,155 to 7,577 records), education
12,687 to 33,180 (12,356 to 31,634), business and economy 15,045 to
45,885 (12,278 to 42,412), no other sector changed, zero duplicate
claims. Europe 171,052, North America 145,293, Asia 105,141, South
America 91,703, Africa 88,419, Oceania 59,283, global or not stated
238,947, curated 232. Beauty pools are mostly exhausted in the open
catalog, so beauty stays thinnest overall, then crime and courts.
Three ordered page-two queries timed out at the source (professors
and teachers, businesspeople, businesses) and one pool count
returned HTTP 429 (secondary schools); retry in rotation at smaller
caps. See DATA_SOURCES.md for verified QIDs and pool sizes.

## Internet depth, Dec 28, 2026

Thinnest buildable sector pass, same supplement mode. Per-query
offset paging past the capped first samples, plus adjacent
occupations and work types:

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="internet depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Result Dec 28, 2026: 987,740 credits across 798,120 records.
Internet culture 27,956 to 74,060 credits (22,975 to 66,053
records), no other sector changed, zero duplicate claims. Europe
200,756, North America 157,717, Asia 114,930, South America 93,188,
Africa 92,956, Oceania 60,099, global or not stated 267,862, curated
232. The podcast show pool is 13 credit rows, so podcast episodes
carry the format. Beauty stays thinnest overall because its pools
are mostly exhausted, then education, which is the next offset
target. See DATA_SOURCES.md for verified QIDs and pool sizes.

## Thin sectors depth, Dec 28, 2026

Four thinnest buildable sectors pass, same supplement mode. Beauty
stayed thinnest overall with its open-catalog pools mostly exhausted,
so the pass paged education, fashion, climate and environment, and
technology and AI past their capped samples at smaller caps:

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="thin sectors depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Result Dec 28, 2026: 1,022,432 credits across 831,623 records, past
one million. Education 33,180 to 46,647 credits (31,634 to 44,678
records), fashion 33,862 to 39,459 (32,172 to 37,287), climate and
environment 34,342 to 43,079 (33,286 to 41,978), technology and AI
36,553 to 43,444 (32,326 to 38,978), no other sector changed, zero
duplicate claims. Europe 210,226, North America 161,433, Asia
119,008, Africa 94,908, South America 93,631, Oceania 60,668, global
or not stated 282,326, curated 232. Fashion designers, jewelry
designers, fashion models, tailors, and marine biologists page-two
offsets returned zero rows; those pools are exhausted at the stated
caps. Professors and teachers page three timed out at the source and
stays in the rotation at a smaller cap. Beauty stays thinnest
overall, then fashion, which is the next depth target. See
DATA_SOURCES.md for verified QIDs and pool sizes.

## Daily sweep, Dec 29, 2026

Sixteen curated news records (26 credits) across the sweep
categories for Dec 28-29, 2026, plus the travel and hospitality
depth pass, the thinnest buildable sector:

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="travel depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Result Dec 29, 2026: 1,554,285 credits across 1,140,198 records.
Travel and hospitality 14,764 to 50,370 credits (13,933 to 45,930
records), zero duplicate claims. Europe 286,813, North America
219,468, Asia 158,646, Africa 96,808, South America 96,685, Oceania
63,983, global or not stated 631,650, curated 232. Beauty stays
thinnest overall with its pools mostly exhausted, then food and
agriculture, which is the next depth target. Books, fashion, beauty,
and crime and courts news was holiday-thin and the records say so.
See DATA_SOURCES.md for verified QIDs and the curated source list.

## Daily sweep, Dec 30, 2026

Eighteen curated news records (32 credits) across the sixteen sweep
categories plus health and medicine separately and everyday life, for
Dec 29-30, 2026, in src/lib/daily-sweep-records.ts as
DAILY_SWEEP_DEC30. No supplement depth pass this run: the hourly
open-catalog tranches merged 65,854 credits the same morning and a
full supplement ingest would collide with that cadence. Result Dec
30, 2026: 3,626,884 credits across 2,645,534 records, zero duplicate
claims, totals reconciled across the site, README, and llms.txt
(llms.txt had lagged at the Dec 29 total and was brought current).
Beauty stays thinnest overall at 7,772 credits with its open-catalog
pools exhausted, then food and agriculture. The music record is
sourced to the label release on PR Newswire and labeled an
interested-party statement; chart and streaming figures in it are
label-reported, not independently verified.

## Daily sweep, Dec 31, 2026

Eighteen curated news records (33 credits) across the sixteen sweep
categories plus health and medicine separately and everyday life, for
Dec 30-31, 2026, in src/lib/daily-sweep-records.ts as
DAILY_SWEEP_DEC31. No supplement depth pass this run: the hourly
open-catalog tranches merged 55,715 credits the same morning and a
full supplement ingest would collide with that cadence. Result Dec
31, 2026: 4,321,612 credits across 3,327,653 records, zero duplicate
claims, totals reconciled across the site, README (the credits badge
had lagged at an older total and was brought current), and llms.txt.
Beauty stays thinnest overall with its open-catalog pools exhausted.
Books and beauty news was holiday-thin and the records say so. The
science record is the Apollo 8 photo discovery rather than a repeat
of the Dec 30 ISS spacewalk, and the business record credits the
released FOMC minutes rather than the pre-release report.
