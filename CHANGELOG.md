# Changelog

## Jan 2, 2027

0. Morning tranche, Jan. 2, 2027: current imports half, backlog
   depth half, and the corpus re-sharded from 64 to 128 ingested
   shards (largest shard 89.6 MB, near the 90 MiB gate ceiling).
   ClinicalTrials.gov facility field: the 2025 to 2026 start-year
   axis closed at page 83 (no page 84), so the current half pivoted
   to trials starting 2021, pages 1 to 6 at pageSize 1000, 27,850
   new facility credits with stated location country (a facility
   credit is a trial site credit, not sponsor or investigator
   credit). Open Library author and translator fields for food and
   agriculture subjects at offsets 2,400 to 3,100 and for games,
   internet culture, and climate and environment subjects at
   offsets 0 to 700, 26,106 new credits after an any-sector overlap
   filter dropped 3,124 candidates already credited in some sector;
   catalog language tags and original titles kept, country never
   guessed. Beauty stays thinnest; its book-subject pool is
   exhausted and needs a fresh pool beyond book subjects. Zero
   duplicate claims. Corpus at 5,373,381 credits across 4,320,727
   records. Next: facility pages 7 and on for 2021 starts, then
   2020 and earlier; food subjects at offsets 3,200 and on; games,
   internet culture, and climate subjects deeper.

0. Daily source sweep, Jan. 2, 2027: 27 publisher RSS headline and
   byline metadata records, one for each of the 25 sectors plus local
   and international hubs, from vetted publisher feeds. Metadata only,
   headline claims not independently verified, country never guessed,
   zero duplicate claims. Corpus at 5,319,425 credits across
   4,268,039 records.

0. Overnight tranche, Jan. 2, 2027: current imports half, backlog
   depth half. ClinicalTrials.gov facility field for trials starting
   2025 to 2026, pages 76 to 83 at pageSize 1000, 24,648 new facility
   credits with stated location country (a facility credit is a trial
   site credit, not sponsor or investigator credit). Open Library
   author fields for food and agriculture subjects at offsets 1,600
   to 2,300 and beauty subjects at offsets 800 to 1,500, 14,698 new
   credits after an any-sector overlap filter dropped 3,132
   candidates already credited in some sector; catalog language tags
   and original titles kept, country never guessed. Beauty gained
   only 2 credits and stays thinnest at 29,348 credits: its Open
   Library subject pool is effectively exhausted and needs a fresh
   pool beyond book subjects. Food and agriculture rises to 80,598
   credits. Zero duplicate claims. Corpus at 5,319,398 credits across
   4,268,012 records. Next: facility pages 84 and on for 2025 to 2026
   starts, then start year 2021 and earlier; food subjects at offsets
   2,400 and on.

## Jan 1, 2027

0. Evening tranche, Jan. 1, 2027: ClinicalTrials.gov facility field
   for trials starting 2025 to 2026, pages 68 to 75, 26,469 new
   facility credits with stated location country (a facility credit
   is a trial site credit, not sponsor or investigator credit); Open
   Library author and translator fields for food and agriculture
   subjects at offsets 800 to 1,500 and additional beauty subjects,
   14,795 new credits after any-sector overlap filtering. Food and
   agriculture rises to 65,902 credits; beauty stays
   thinnest at 29,346 credits, because most beauty-subject
   catalog rows were already credited in another sector and were
   dropped, not double-counted. Country and language never guessed;
   identity never inferred. Zero duplicate claims. Corpus at
   5,154,401 credits across 4,118,988 records. Live GitHub links now
   point at the renamed public repository,
   ladidaix/culture-credit-check.

0. Sector copy correction, Jan. 1, 2027: verified 25 live sectors and
   counting, culture first, across taxonomy, scope, browse, guide,
   related-source divisions, README, llms.txt, and application docs.
   Fashion and beauty stay separate. Local and international are
   geographic hubs across sectors, not sectors of their own. Scope and
   related-source lists now follow taxonomy order.

0. Coverage tranche, Jan. 1, 2027: merged the clean coverage prep
   only, 96,814 new credits (90,408 new records, 5,568 credits
   appended to existing records) from Wikidata stated relations and
   occupations, Open Library and Internet Archive catalog metadata,
   and publisher RSS headline metadata. Beauty rises to 29,296
   credits and food and agriculture to 51,157 credits; beauty stays
   thinnest. One fictional-universe row was excluded before merge.
   The flagged birthplace, filming-country, and catalog place-subject
   pools (about 38.4k rows) were not merged, because their country
   field does not mean citizenship or origin. Country and language
   are credited only as stated; identity is never inferred. Zero
   duplicate claims. Corpus at 5,113,137 credits across 4,079,827
   records.


0. Corpus tranche, Jan. 1, 2027: ClinicalTrials.gov facility field
   for trials starting 2022, 2023, and 2024, complete year slices,
   469,535 new facility credits carrying the stated location country
   (a facility credit is a trial site credit, not sponsor or
   investigator credit); Open Library work-author fields at shallow
   subject offsets 114,000 to 124,000, 15,554 new credits with
   catalog language tags and original titles kept; Wikidata cited
   occupation statements for thin sectors, 8,314 new credits; Met
   Open Access constituents, 6,879 new credits with attribution
   wording preserved; Crossref bounded culture slices, 4,069 new
   credits; MusicBrainz CC0 recording artist credits, 1,038 new
   credits. Country and language never guessed; identity never
   inferred. Zero duplicate claims. Corpus at 5,016,323 credits
   across 3,989,419 records.

0. License change, Jan 1, 2027: future Culture Credit Check code is
   licensed under AGPL-3.0-or-later instead of MIT, so anyone who runs
   a modified version as a network service must offer its users the
   corresponding source. Original human-reviewed data stays CC BY 4.0,
   upstream records keep their own terms, and the name and logo policy
   is unchanged. Copies already received under MIT keep those MIT
   rights, because that grant is irrevocable for those copies.

## Dec 31, 2026

0. Evening build tranche, Dec 31, 2026: current imports half,
   backlog depth half. ClinicalTrials.gov facility field for
   trials starting 2025 to 2026, pages 61 to 67 at pageSize 1000,
   22,996 new facility credits, now carrying the stated location
   country from the registry (124 stated countries in this
   tranche, country never guessed; a facility credit is a trial
   site credit, not sponsor or investigator credit). Open Library
   work-author fields at shallow subject offsets 102,000 to
   112,000, 16,035 new credits with catalog language tags and
   original titles kept. Zero duplicate claims. Corpus at
   4,510,934 credits across 3,510,758 records. Next: facility
   pages 68 and on for 2025 to 2026 starts, then earlier start
   years; Open Library shallow offsets 114,000 and on. Beauty
   stays thinnest at 25,732 credits, then food and agriculture.

0. Country and language coverage, Dec 31, 2026: audited stated
   country against all 193 UN member states plus Holy See and
   State of Palestine; none at zero, Denmark present as Denmark
   and Kingdom of Denmark, 33 countries under 100 stated-country
   credits and 93 under 600 before the tranche. Imported thin-
   country Wikidata citizenship and occupation credits and works
   with stated country of origin, creator, and language, plus
   Open Library catalog works in historical, Indigenous, minority,
   and official languages with original titles and stated language
   codes. Country and language never guessed; identity never
   inferred. Corpus at 4,471,903 credits across 3,473,244 records.
   See docs/COUNTRY-LANGUAGE-AUDIT-2026-12-31.md.

0. Beauty focus, Dec 31, 2026: beauty was the thinnest sector at
   about 7.8 thousand credits, almost all Wikidata beauty
   professionals, with language unstated throughout. Added 17,825
   credits through the dedupe gate: Wikidata beauty pageant
   contestants and winners, cosmetics and perfume brand founders,
   and hair salons; Open Library written works under specific
   beauty subjects (cosmetics, makeup, hairdressing, barbering,
   perfumes, skin care, beauty culture, tattooing, drag queens,
   beauty contests, wigs, and esthetics, among others) with catalog
   language tags and original titles; and current Allure, Vogue, and
   Guardian Fashion RSS headline, byline, date, and link metadata
   only, labeled live leads for article claims, with no paywall
   bypass and no article body used. Candidates already credited in
   any sector (2,941, including most drag performers, perfume
   founders, and cosmetic product creators) were dropped rather
   than double-counted. Identity is never inferred: pageant and
   drag rows credit stated occupation, participation, or wins only,
   with no race, gender, or sexual orientation fields created and
   no browse-by-identity surface. Beauty at 25,600 credits across
   25,164 records. Corpus at 4,392,568 credits across 3,395,865
   records, zero duplicate claims.

0. Hourly build tranche: ClinicalTrials.gov facility field for
   trials starting 2025 to 2026, pages 46 to 60, 48,019 new facility
   credits (a trial site credit, not sponsor or investigator
   credit); Open Library shallow subject offsets 98k and 100k, 5,112
   new credits. Zero duplicate claims. Corpus at
   4,374,743 credits across 3,378,317 records.

0. Daily source sweep, Dec 31, 2026: eighteen curated records, one
   per sweep category plus health and medicine separately and
   everyday life, for the most important news of Dec 30-31 (AMIT's
   3⁰, the Twitch LUL emote removal, Ann Patchett's Whistler, We
   Live in Nanjing, the Gucci CEO apology, SkinBerry, the Chinese
   car ban law, the Apollo 8 nuclear photo discovery, Kladglo, the
   released FOMC minutes, Argentina heat deaths, the Anthropic
   hacking attempts, Florida education results, the Martinelli
   sentence, the Kucherov suspension, Queens Bus Rapid Transit,
   the Russia-Ukraine POW exchange, and the Point Reyes cheese
   recall), 33 sourced credits with honest gaps, zero duplicate
   claims. Corpus at 4,321,612 credits across 3,327,653 records,
   totals reconciled across the site, README (badge included), and
   llms.txt. No supplement depth pass this run; the hourly
   open-catalog tranches are carrying catalog growth, and beauty
   stays thinnest with its pools exhausted.

0. Hourly build tranche: ClinicalTrials.gov facility field for
   trials starting 2025 to 2026, pages 31 to 45, 49,919 new facility
   credits (a trial site credit, not sponsor or investigator
   credit); Open Library shallow subject offsets 94k and 96k, 5,796
   new credits. Zero duplicate claims. Corpus at
   4,321,579 credits across 3,327,635 records.

## Dec 30, 2026

0. Hourly build tranche: ClinicalTrials.gov facility field for
   trials starting 2025 to 2026, pages 16 to 30, 50,425 new facility
   credits (a trial site credit, not sponsor or investigator
   credit); Open Library shallow subject offsets 90k and 92k, 6,030
   new credits. Zero duplicate claims. Corpus at
   4,265,864 credits across 3,274,484 records.

0. Hourly build tranche: ClinicalTrials.gov facility field for
   trials starting 2025 to 2026, pages 1 to 15, 51,522 new facility
   credits (a trial site credit, not sponsor or investigator
   credit); Open Library shallow subject offsets 86k and 88k, 6,537
   new credits. Corpus re-sharded from 32 files to 64, with the
   42 MB reference dictionary now carried only in shard 0 instead of
   duplicated in every shard, so the stored corpus fell from about
   3.8 GB to about 1.1 GB with no record or credit changed by the
   re-shard itself. Zero duplicate claims. Corpus at
   4,209,409 credits across 3,220,752 records.

0. Hourly build tranche: ClinicalTrials.gov collaborator field for
   trials starting 1999 to 2000, complete at 5 pages, 2,565 new
   collaborator credits, closing the collaborator axis back to the
   registry start; Open Library shallow subject offsets 82k and
   84k, 7,031 new credits. Zero duplicate claims. Corpus at
   4,151,350 credits across 3,165,016 records.

0. Hourly build tranche: ClinicalTrials.gov collaborator field for
   trials starting 2009 to 2010, complete at 34 pages, 19,120 new
   collaborator credits; Open Library shallow subject offsets 62k
   and 64k, 9,962 new credits. Zero duplicate claims. Corpus at
   4,069,861 credits across 3,085,157 records.

0. Hourly build tranche: ClinicalTrials.gov collaborator field for
   trials starting 2011 to 2012, complete at 38 pages, 21,755 new
   collaborator credits; Open Library shallow subject offsets 58k
   and 60k, 9,894 new credits. Zero duplicate claims. Corpus at
   4,040,779 credits across 3,056,395 records.

0. Hourly build tranche: ClinicalTrials.gov collaborator field for
   trials starting 2013 to 2014, complete at 44 pages, 25,604 new
   collaborator credits; Open Library shallow subject offsets 54k
   and 56k, 10,389 new credits. Zero duplicate claims. Corpus at
   4,009,130 credits across 3,025,033 records, past four million
   credits and three million records.

0. Hourly build tranche: ClinicalTrials.gov collaborator field for
   trials starting 2015 to 2016, complete at 51 pages, 32,903 new
   collaborator credits; Open Library shallow subject offsets 50k
   and 52k, 10,639 new credits. Zero duplicate claims. Corpus at
   3,973,137 credits across 2,989,339 records.

0. Hourly build tranche: ClinicalTrials.gov collaborator field for
   trials starting 2023 to 2024, complete at 81 pages, 45,999 new
   collaborator credits; Open Library deeper subject offsets
   (deep subjects at 184k to 208k, shallow at 34k and 36k), 18,259
   new credits. Zero duplicate claims. Corpus at 3,754,875 credits
   across 2,772,484 records.

0. Hourly build tranche: ClinicalTrials.gov collaborator field for
   trials starting 2025 to 2026, complete at 83 pages, 44,103 new
   collaborator credits (a new credit axis now that start-date
   slices are exhausted); Open Library deeper subject offsets
   (deep subjects at 152k to 176k, shallow at 30k and 32k), 19,613
   new credits; Met Open Access indices 198,500 to 216,499 yielded
   only 17 new credits, that range is already in the corpus, so
   the Met lane is deprioritized. Zero duplicate claims. Corpus at
   3,690,617 credits across 2,708,813 records.

0. Daily source sweep, Dec 30, 2026: eighteen curated records, one
   per sweep category plus health and medicine separately and
   everyday life, for the most important news of Dec 29-30 (Zhou
   Shen's SHEN, Greece's under-15 social media ban, What Light
   Breaks, the Spider-Man: Brand New Day extended cut on Netflix,
   Kim Bekker's Isabel Marant exit, the Philippines mercury-cream
   bans, the Cuba strikes at the Security Council, the ISS cooling
   spacewalk, the PrecivityAD2 Alzheimer blood-test study, the Fed
   minutes inflation debate, the methane-rollback deaths analysis,
   the Google Gemini code theft, the ABA accreditor restoration,
   Elizabeth Holmes's conviction challenge, Leeds at Hull, the New
   York City property tax decision, the Russia-Ukraine prisoner
   exchange, and the Novacab cake recall), 32 sourced credits with
   honest gaps, zero duplicate claims. Corpus at 3,626,884 credits
   across 2,645,534 records, totals reconciled across the site,
   README, and llms.txt. No supplement depth pass this run; the
   hourly open-catalog tranches are carrying catalog growth, and
   beauty stays thinnest with its pools exhausted.

0. Hourly build tranche: ClinicalTrials.gov start-date slices
   2017 to 2018, 2019 to 2020, 2021 to 2022, and 2023 to 2024,
   each complete, 131,157 new credits after the dedupe gate
   dropped overlap with pages already ingested; Met Open Access
   objects 162,500 to 180,499, 14,858 new credits; Open Library
   work-author fields, remaining subject-offset tasks 200 to 356,
   8,131 new credits. MusicBrainz returned HTTP 503 again and was
   not retried. Corpus at 3,560,998 credits across 2,593,715
   records, zero duplicate claims, past the 3.5 million mark.

0. Hourly build tranche: ClinicalTrials.gov start-date slices
   2008 to 2010, 2011 to 2012, 2013 to 2014, and 2015 to 2016,
   each complete, 96,760 new credits after the dedupe gate
   dropped overlap with pages already ingested; Open Library
   work-author fields at deeper subject offsets, 14,215 new
   credits; Met Open Access objects 150,500 to about 162,499
   and beyond, 15,080 new credits. MusicBrainz returned HTTP
   503 again and was not retried. Corpus at 3,406,852 credits
   across 2,493,551 records, zero duplicate claims.

0. Hourly build tranche: ClinicalTrials.gov start-date slice
   1999 to 2007, complete at 57,924 studies, 31,647 new credits
   after the dedupe gate dropped overlap with pages already
   ingested; Open Library work-author fields at deeper subject
   offsets, 11,995 new credits; Met Open Access objects 140,500
   to about 150,499, 523 new credits; MusicBrainz 2010 to 2014
   recordings, 86 new credits before HTTP 503 stopped the lane
   again. Corpus at 3,280,797 credits across 2,411,356 records,
   zero duplicate claims. The ingested corpus re-sharded from 16
   files to 32 after the largest shard reached about 96 MB, near
   GitHub's 100 MB limit.

0. Hourly build tranche: ClinicalTrials.gov pages 421 to 521,
   162,137 new credits; Open Library work-author fields at deeper
   subject offsets, 44,750 new credits; Met Open Access objects
   122,500 to about 140,499, 2,606 new credits. Corpus at
   3,236,546 credits across 2,380,846 records, zero duplicate
   claims. MusicBrainz returned HTTP 503 and was not retried.

0. Overnight parallel prep merge, past three million: four
   license-checked sources fetched in parallel into JSONL prep
   files, merged through the same dedupe gate as every other
   source. ClinicalTrials.gov pages 301 to 420 (120,000 more
   studies; principal investigator, overall official, and lead
   sponsor credits): 192,541 new credits. Open Library work-author
   and translator fields, sixteen deep subjects at offsets 16,000
   to 32,000 plus ninety-eight subjects at offsets 6,000 to
   10,000: 57,551 new credits. Met Open Access objects 82,500 to
   122,499, attribution wording preserved: 24,859 new credits.
   Wikidata CC0 thin-sector depth (climate and environment to
   58,225 credits, education to 75,873, fashion to 61,462,
   business and economy to 75,120, comics and graphic
   storytelling to 63,165, sports to 130,327, travel and
   hospitality to 56,266): 179,855 new credits. Corpus at
   3,027,053 credits across 2,234,726 records, zero duplicate
   claims, totals reconciled across the site and docs. The prep
   merge now streams the compact shards (scripts/merge-prep.mjs)
   after the expanded-corpus merge ran out of memory at this
   size, with per-file new-credit counts matching the old merge
   exactly, and the search role mask widened to four words at
   104 roles. Beauty stays thinnest at 7,772 credits because its
   open-catalog pools are exhausted; food and agriculture is
   next at 32,863.

## Dec 29, 2026

0. Sector expansion: twenty-five sectors, culture first, each with at
   most eight named subsectors. Science and space split from health and
   medicine. New sectors: art, design and architecture; theater and
   dance; comics and graphic storytelling; games; food and agriculture;
   travel and hospitality; housing and cities; labor and work; and
   journalism, media and advertising. Local and international are
   geographic hubs in browse, not sectors, and old sector slugs resolve
   as aliases. First sources added: Met Open Access CC0 slice,
   ClinicalTrials.gov trial lead and sponsor credits, and NASA NTRS
   author credits. Corpus at 1,503,273 credits across 1,095,793 records.

1. Related-source divisions now match the twenty-five sectors,
   culture first, plus the Local hub and International hub labeled
   as hubs, not sectors. Science and space split from health and
   medicine, and labor and work, food and agriculture, travel and
   hospitality, housing and cities, journalism, media and
   advertising, philosophy, religion and spirituality, and the ten
   culture sectors each detect from weighted patterns with
   primary-source guidance. Astrology guidance keeps it a sourced
   belief, never a verified prediction.
2. Labor and work depth pass: the thinnest buildable sector went
   from 8,194 to 23,574 credits across 20,147 records (written
   works and scholarly articles by main subject from the labor
   movement and trade unionism to occupational safety, minimum
   wage, collective bargaining, labor law, and the working class;
   trade union federations and employers' organizations; strikes
   and labor disputes; trade unionists and labor leaders page two;
   union organizers and labor economists; and miners, construction
   workers, electricians, carpenters, plumbers, welders, machinists,
   truck drivers, stevedores, railway workers, steelworkers,
   factory, mill, and textile workers, mechanics, blacksmiths,
   ironworkers, pipefitters, and boilermakers under a new Labor
   professional role). The role mask widened from two 32-bit words
   to three for the 65th role. Corpus at 1,518,653 credits across
   1,108,185 records, zero duplicate claims, totals reconciled
   across the site and docs. Beauty at 7,735 credits is now the
   thinnest sector, then travel and hospitality.

3. Daily source sweep, Dec 29, 2026: sixteen curated records, one per
   sweep category, for the most important news of Dec 28-29 (Frank
   Ocean's untitled song, Anthropic's Claude fraud-test removal, The
   Good Earth entering the US public domain Jan 1, 2027, Avengers:
   Doomsday's second weekend, the BHV Marais closure, the FDA Shark
   CryoGlow evaluation, US strikes on Havana and Cuba's suspension of
   diplomatic relations, the Artemis III SLS rollout, US futures and
   yields, World Weather Attribution's 2026 report, China's draft AI
   law first reading, the proposed Equity in IDEA rescission, State v.
   Monroe, Lions over Giants, and the New York City homeless-outreach
   contract), 26 sourced credits with honest gaps. Travel and
   hospitality depth pass: the thinnest buildable sector went from
   14,764 to 50,370 credits across 45,930 records (tourism, travel,
   hospitality, and aviation written works and scholarly articles by
   main subject; guide books; travel agencies; tourist attractions;
   cruise ships; railway stations; airport terminals and bus
   stations; ports; resorts, hostels, motels, and bed and breakfasts;
   hotel chains; hotels, airlines, and airports page two; travel
   writers, explorers, tour guides, hotel managers, concierges,
   flight attendants, airline pilots, sea captains, sailors,
   mountaineers, and travel bloggers). Corpus at 1,554,285 credits
   across 1,140,198 records, zero duplicate claims, totals reconciled
   across the site and docs. Beauty at 7,736 credits is the thinnest
   sector, then food and agriculture.

4. Corpus re-shard: 16 shards to 1,024, each carrying only the refs
   its own records use instead of the full 12 MB refs dictionary.
   Largest shard fell from about 38 MB to 512,194 B raw, public/data
   from 620 MB to 455 MB, and search-meta.json from 22,701,238 B to
   17,792,342 B raw (posInShard is now derived client-side). No
   record or credit change: 1,554,285 credits across 1,140,198
   records, shard totals verified record by record with zero bad
   refs. This clears the re-shard gate that was due before 1.5
   million credits, so corpus growth can continue toward 2.5
   million without a search page pulling hundreds of MB.

5. Food and agriculture and housing and cities depth pass: food and
   agriculture went from 15,277 to 27,032 credits across 25,691
   records and housing and cities from 15,575 to 56,276 credits
   across 55,574 records (Wikidata CC0 statement credits: written
   works and scholarly articles by main subject; cookbooks, dishes,
   wineries, breweries, bakeries, cafes, farms, restaurant chains,
   agricultural cooperatives, and farmers markets; farmers page two;
   restaurateurs, sommeliers, bartenders, cookbook writers, food
   critics, butchers, beekeepers, winegrowers, horticulturists, and
   fishers under a new Food professional role; houses, apartment
   buildings, skyscrapers, bridges, dams, parks, public housing,
   neighborhoods, and architectural firms; architects; civil
   engineers, surveyors, developers, carpenters, and construction
   workers under a new Housing professional role; architect credit
   stays separate from developer and operator credit). Restaurants,
   chefs, and urban planners page-two offsets returned zero rows and
   the buildings page-three query timed out at the source; all stay
   in the rotation. Corpus at 1,606,741 credits across 1,191,443
   records, zero duplicate claims, totals reconciled across the site
   and docs. Beauty at 7,736 credits is the thinnest sector, then
   labor and work.
6. Parallel source prep merge: four license-checked sources fetched
   in parallel into JSONL prep files, then merged sequentially
   through the same dedupe gate as every other source
   (PREP_FILES in scripts/ingest.mjs). Open Library work-author
   tranche, next subject pages at limit 1000 plus sixty new
   subjects: 79,780 new credits. Wikidata cited-statement deeper
   pages, thin sectors first: 44,015 new credits. Met Open Access
   objects 30,000 to 42,499, attribution wording preserved: 2,801
   new credits. MusicBrainz core CC0, 2010 to 2014 month-partitioned
   recordings (search retrieval caps at 500 results per query, so
   deep offsets are unreachable): 1,183 new credits. Corpus at
   1,734,520 credits across 1,298,305 records, zero duplicate
   claims, totals reconciled across the site and docs.

7. NIH RePORTER fiscal year 2025 merge: principal investigator and
   organization credits for 62,382 funded projects, fetched through
   the official RePORTER API v2 sliced by organization state (the
   API caps offset at 15,000), one fiscal year only with subprojects
   excluded so no award is re-credited per year. 147,673 new
   credits, all in health and medicine (318,605 credits), merged in
   two halves through the prep dedupe gate after the full-file merge
   ran out of memory. Corpus at 1,882,193 credits across 1,357,273
   records, zero duplicate claims, totals reconciled across the
   site and docs.

8. Evening parallel prep merge: three license-checked sources fetched
   in parallel into JSONL prep files, merged sequentially through the
   prep dedupe gate. ClinicalTrials.gov pages 91 to 180 (90,000 more
   studies; principal investigator, overall official, and lead sponsor
   credits, trial lead on file never proof a treatment works):
   143,971 new credits. Open Library work-author fields across 48 new
   subjects at limit 1000, offsets 0 and 1000: 70,406 new credits.
   Wikidata CC0 thin-sector depth (theater and dance, journalism,
   media and advertising, philosophy, religion and spirituality,
   comics and graphic storytelling, labor and work; beauty pools
   confirmed exhausted at deeper offsets, 66 new credits from new
   micro-occupations): 190,522 new credits. Corpus past two million
   at 2,287,092 credits across 1,695,923 records, zero duplicate
   claims, totals reconciled across the site and docs. Beauty stays
   thinnest at 7,772 credits because its open-catalog pools are
   exhausted; food and agriculture is next.

9. Night parallel prep merge, past 2.5 million: four license-checked
   sources fetched in parallel into JSONL prep files, merged
   sequentially through the prep dedupe gate. ClinicalTrials.gov
   pages 181 to 300 (120,000 more studies; principal investigator,
   overall official, and lead sponsor credits): 192,066 new credits.
   Open Library work-author and translator fields, sixteen deep
   subjects at offsets 6,000 to 14,000 plus ninety-eight subjects at
   offsets 0 to 5,000: 46,501 new credits. Wikidata CC0 thin-sector
   depth (food and agriculture to 32,863 credits, internet culture
   to 44,972, games to 52,064, crime and courts to 58,456): 38,376
   new credits. Met Open Access objects 42,500 to 82,499, attribution
   wording preserved: 8,212 new credits. Corpus at 2,572,247 credits
   across 1,903,419 records, zero duplicate claims, totals reconciled
   across the site and docs. The stats generator now streams the
   compact shards one at a time after the expanded-corpus version ran
   out of memory at this size. Beauty stays thinnest at 7,772 credits
   because its open-catalog pools are exhausted; food and agriculture
   is next.

## Dec 28, 2026

0. Retractions, corrections, and product recalls: newest 8,000
   Retraction Watch notices via Crossref with the stated reason
   verbatim and a note that a retraction is not by itself a finding
   of fraud (science and health 85,170 to 131,660 credits), plus
   CPSC, openFDA, and NHTSA product and vehicle recalls with date,
   lot or model scope, and status (business and economy 48,462 to
   53,266). Receipts now state what a record shows and does not
   show. Corpus at 1,158,307 credits across 884,167 records.

1. Climate and environment depth pass two: the thinnest news sector
   went from 7,756 to 34,342 credits (botanical gardens, zoos, public
   aquariums, biosphere and marine protected areas, wildlife refuges,
   dams, geothermal and biomass and tidal and nuclear power plants,
   weather stations, wastewater and desalination plants, conservation
   and animal welfare organizations, nature centers, protected area
   and national park subclasses, clean energy and waste industry
   companies, written works by main subject from renewable energy to
   endangered species, and 22 environmental occupations from
   meteorologists and botanists to landscape architects). Corpus at
   768,381 credits across 596,910 records, zero duplicate claims,
   totals reconciled across the site and docs. Beauty is now the
   thinnest sector, then sports.
2. Sports depth pass: the thinnest news sector went from 9,042 to
   50,200 credits (leagues, clubs, governing bodies, venue subclasses,
   competitions, sporting events, championships, golf courses, race
   tracks, velodromes, ice rinks, ski resorts, written works by main
   subject from sport and football to the Olympic Games, athletes by
   36 sport-specific occupations from footballers and basketball
   players to jockeys and skateboarders, and a new Sports professional
   role for coaches, referees, sports journalists and commentators,
   agents, executives, athletic directors, and officials). Corpus at
   809,539 credits across 634,925 records, zero duplicate claims,
   totals reconciled across the site and docs. Beauty is now the
   thinnest sector overall, then world. One query, athletics written
   works by main subject, returned rows with no maker labels and
   ingested zero credits; it stays in the rotation to retry.

3. World depth pass: the second thinnest sector went from 11,314 to
   50,084 credits (embassies, consulates, consulates general,
   diplomatic missions, intergovernmental organizations,
   non-governmental organization subclasses, aid agencies, military
   alliances, international courts, peace treaties, armistices,
   international organization and treaty subclasses, written works by
   main subject from international relations and diplomacy to human
   rights and geopolitics, diplomats, ambassadors, consuls, and
   foreign ministers, and a new World professional role for
   humanitarians, interpreters, geographers, cartographers, explorers,
   linguists, and human rights defenders). Corpus at 848,309 credits
   across 668,894 records, zero duplicate claims, totals reconciled
   across the site and docs. Beauty is now the thinnest sector
   overall, then education. Asia passed 100,000 region credits.

4. Offset depth pass (beauty, education, business): the three
   thinnest sectors paged past their capped first samples with a
   per-query offset and deterministic ordering, plus adjacent types
   and occupations (tattoo artists, beauty contests, and
   beauty-industry companies; academics, librarians, head teachers, a
   new Education professional role, educational institutions,
   colleges, academies, schools, and textbooks; economists,
   entrepreneurs, chief executives, bankers, and public companies
   page two, plus merchants, managers, accountants, and traders).
   Beauty 7,307 to 7,735 credits, education 12,687 to 33,180,
   business and economy 15,045 to 45,885. Corpus at 900,070 credits
   across 718,728 records, zero duplicate claims, totals reconciled
   across the site and docs. Beauty stays thinnest overall because
   its open-catalog pools are mostly exhausted. Three ordered
   page-two queries timed out at the source (professors and
   teachers, businesspeople, businesses) and stay in the daily
   rotation at smaller caps.

5. News depth two (politics and crime): the two thinnest news sectors
   paged past their capped first samples with per-query offsets, plus
   adjacent occupations (civil servants, mayors, ministers, governors,
   senators, members of parliament, political activists, and campaign
   managers under a new Government professional role; detectives,
   police officers, and sheriffs under a new Law enforcement
   professional role; criminologists, forensic scientists, public
   defenders, attorneys general, solicitors, barristers, and
   notaries). Politics and government 28,683 to 49,270 credits, crime
   and courts 21,533 to 42,512. Corpus at 941,636 credits across
   755,042 records, zero duplicate claims, totals reconciled across
   the site and docs. Science and health already held 69,315 credits.
   Beauty stays thinnest overall, then internet culture. Legislatures,
   politics written works, courts, and law written works page-two
   offsets returned zero rows; those pools are exhausted at the caps.

6. Internet depth pass: the thinnest buildable sector paged past its
   capped first samples with per-query offsets, plus adjacent
   occupations and work types (content creators, digital creators,
   TikTokers, VTubers, and vloggers; professional gamers and
   speedrunners; video game designers, developers, artists, level
   designers, game programmers, and modders under a new Video game
   professional role; esports commentators, video game journalists,
   community and social media managers, and webmasters; photographers
   page two; video games pages two through four, podcast episodes,
   web series and webcomics page two, YouTube channels, blogs,
   internet memes, viral videos, video game series, online, browser,
   and mobile games, alternate reality games, video game mods, wikis,
   internet forums, and vlogs). Internet culture 27,956 to 74,060
   credits. Corpus at 987,740 credits across 798,120 records, zero
   duplicate claims, totals reconciled across the site and docs. The
   podcast show pool in the open catalog is 13 credit rows, so
   episodes carry the format. Beauty stays thinnest overall because
   its pools are mostly exhausted, then education.
7. Search feels instant now. The main search suggests record titles
   and makers as you type, from a lightweight prebuilt suggestion
   index sharded by two-letter prefix (180,859 labels kept of
   1,313,122 distinct, capped per shard, about 8.7 MB total, one
   small shard per query), with full keyboard navigation. Results
   rank by relevance: exact title, title starts-with, maker, then
   partial. A zero-result search offers closest spellings in the
   corpus, labeled as near spellings to try next and never as
   matches, plus a request-this-record path, so a search no longer
   dead-ends. Labels and verdicts are unchanged by ranking.
8. Thin sectors depth pass: the four thinnest buildable sectors paged
   past their capped samples at smaller caps, after the offset pass's
   8,000-row ordered professors and teachers query timed out
   (professors and teachers retry page two, academics pages three and
   four, librarians and head teachers page two, educational
   institutions page three; models, costume designers, garments, and
   goldsmiths page two; protected areas, botanists, meteorologists,
   zoologists, foresters, geologists, entomologists, and landscape
   architects page two; software, computer scientists, programmers,
   websites, and application software page two). Education 33,180 to
   46,647 credits, fashion 33,862 to 39,459, climate and environment
   34,342 to 43,079, technology and AI 36,553 to 43,444. Corpus past
   one million at 1,022,432 credits across 831,623 records, zero
   duplicate claims, totals reconciled across the site and docs.
   Fashion designers, jewelry designers, fashion models, tailors, and
   marine biologists page-two offsets returned zero rows, so those
   pools are exhausted at the stated caps; professors and teachers
   page three timed out at the source and stays in the rotation.
   Beauty stays thinnest overall because its pools are mostly
   exhausted, then fashion.
9. arXiv is a vetted source now: official export.arxiv.org API,
   metadata only (title, authors, primary category, year, abstract
   page link, accessed date), one request at a time with 3.1 seconds
   between requests, preprints labeled preprints and never
   peer-reviewed, papers over 50 authors skipped whole rather than
   truncated. Bounded recent samples from 23 categories, sector from
   primary category: technology and AI 43,444 to 71,153 credits,
   science and health 69,315 to 85,170, internet culture 74,060 to
   78,008, business and economy 45,885 to 48,462, climate and
   environment 43,079 to 46,139. Corpus at 1,075,581 credits across
   843,735 records, zero duplicate claims, totals reconciled across
   the site and docs. JSTOR checked and not ingested: no public API,
   metadata only through a free account with a terms agreement, full
   text by dataset request, never scraped.

10. Philosophy, religion, and spirituality is a live sector, after
   world, with culture still first: twelve news divisions, seventeen
   sectors. Philosophers, theologians, clergy and religious leaders,
   astrologers, religious organizations, places of worship, sacred
   and religious texts, denominations and movements, and philosophy,
   theology, religious studies, and astrology-history scholarship
   from Wikidata and Crossref metadata. Astrology is a sub-lane
   inside the sector, sourced as belief and practice, never as
   verified fact; sourced means a source supports the credit, not
   that a belief is true. Sector at 31,432 credits across 28,262
   records. Corpus at 1,107,013 credits across 871,997 records, zero
   duplicate claims, totals reconciled across the site and docs.

## Dec 27, 2026

0. Every credit now carries a literal flag. Missing and unsourced credits
   invite adding a source; sourced and conflicting credits invite a
   correction. A source link is required, the three-independent-source
   vet runs live as sources are typed, and flags are sent for human
   review and queued on the device as pending. The correction packet is
   no longer buried in a collapsed section.

1. Corpus at 660,332 credits across 494,643 records, with duplicate
   claims removed and totals reconciled across the site and docs.
2. Corrections, stated plainly: an internal editorial note was briefly
   public on the methodology page and was removed the same day, the
   "peer-reviewed" and "ready to publish" claims were corrected to
   scholarly research (check the venue) and sourced credits on file, and
   a stale homepage count was replaced with generated, test-reconciled
   totals. Git history was not rewritten.
3. Safe code cleanup: 40 unused template interface components, one
   orphaned hook, and 33 unused dependencies removed, with lint and
   format tools taught to ignore generated and data files. Details and
   the full corrections record live in docs/CODE-CLEANUP-2026-12-27.md.
4. Technology and AI depth pass: the thinnest sector went from 6,068 to
   36,553 credits (software subclasses, apps, operating systems,
   browsers, programming languages, platforms, technology companies,
   AI and computer science written works, and technology
   professionals). Corpus at 741,795 credits across 570,820 records,
   zero duplicate claims, totals reconciled across the site and docs.
   Beauty is now the thinnest sector, then climate and environment.
5. Test suite repair: at 711,310 credits the Vitest worker that
   imported the full corpus ran out of heap and only 142 of 167 tests
   ran. Logic tests now run on the curated set plus fixtures, and
   scripts/verify-corpus.mjs reconciles every ingested shard against
   the published totals in plain Node as part of `npm test`.

## Dec 25, 2026

1. News-division lanes, stronger related sources, and lazy corpus loading.
2. Health recency rules keyed to the claim, with current-guidance labels.
3. Open-source readiness pack: license, contributing, security, citation,
   newsroom guide, accessibility, corrections, governance, sustainability,
   self-host, beta evidence, and fellowship checklist docs.
4. Corpus at 20,763 credits across 11,146 records.
