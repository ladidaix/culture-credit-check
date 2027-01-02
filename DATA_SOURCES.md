# Data sources and licenses

Ingestion: `node scripts/ingest.mjs` writes `src/data/ingested-corpus.json`.
Every sourced claim carries source label, URL, class, reference, and
retrieval (accessed) date. Records merge per source entity (same lane,
title, year, and source page), and credits dedupe by role, maker, and
source URL within the merged record.

Modes:

- Full run: category discovery, SPARQL selection, MusicBrainz, Open
  Library, and the regional national catalogs below.
- `SUPPLEMENT=1`: seeds from the existing corpus (ids preserved), then adds
  only the SPARQL depth/division queries, African MusicBrainz artists, and
  African Open Library subjects. `SUPPLEMENT_ONLY="Scholarly,Sports teams"`
  limits the SPARQL queries by label; `SUPPLEMENT_MB=1` forces the
  MusicBrainz phase during a limited run; `MERGE_ONLY=1` runs only the
  per-entity merge over the existing corpus.
- `SUPPLEMENT=1 SCALE=1`: global scale pass toward 250,000 sourced
  credits (Dec 26, 2026 caps raised roughly fourfold, climate depth
  queries added, Open Library subjects deepened). After ingest, run
  `bun scripts/generate-stats.ts` to refresh precomputed aggregates.
  The corpus is server-side only; see docs/PERFORMANCE.md. One SPARQL row per credit
  (item, role property, maker) across all 16 lanes, with labels from the
  SPARQL label service in the same request, because full-claims fetches
  are the bottleneck at scale and wbgetentities label batches fail
  silently under maxlag (HTTP 200 with an error body). Plus
  MusicBrainz recordings by date range at one request per second and
  paginated Open Library subjects. Any HTTP 429 stops requests to that host
  for the rest of the run. The corpus ships in a compact encoding
  (dictionary-coded source labels and references, shortened source URLs);
  decoding restores the exact record shape and every source URL.

Sources, license-checked:

- Wikidata structured data: CC0. Claims are read from entity statements
  (director, author, performer, founder, designer, developer, judge,
  signatory, elected candidate, occupation, and the other role properties
  in `scripts/ingest.mjs`) and cited per claim to the entity page with the
  property named in the reference. Selection is by official SPARQL
  endpoint for Africa depth, fashion/beauty/internet depth, and the
  news-division lanes, and by category membership on full runs (the
  category only discovers the entity; the credit itself is the Wikidata
  statement). Region comes from the selecting query's country (country of
  origin, or maker citizenship where the query says so), else country of
  origin (P495), country (P17), citizenship (P27), or headquarters (P159)
  resolved to its country. A region is never guessed from a name.
  https://www.wikidata.org/wiki/Wikidata:Licensing
- MusicBrainz core data: CC0; supplementary user annotations excluded.
  Supplement runs take top artists by African area and their recordings
  with artist credits. https://musicbrainz.org/doc/About/Data_License
- Open Library catalog metadata: public catalog fields only, linked per
  work. Supplement runs use African fiction/poetry/drama subjects; the
  subject is named in each claim's reference.
  https://openlibrary.org/developers/api
- Bibliothèque nationale de France SRU, Deutsche Nationalbibliothek SRU,
  National Diet Library Search OpenSearch: public bibliographic metadata,
  linked per record, multilingual titles and names preserved. Full runs
  only; the Dec 25, 2026 supplement did not use them.
- arXiv bibliographic metadata: official API at export.arxiv.org,
  metadata only (title, author names, primary category, published year,
  abstract-page link, accessed date). Abstracts, PDFs, and full text are
  never stored, and a preprint is labeled a preprint, never
  peer-reviewed. Terms respected in code: one request at a time, at
  least 3.1 seconds between requests, identifying User-Agent, any
  HTTP 429 stops requests to the host for the run. Sector comes from
  the primary category (computer science and electrical engineering to
  technology and AI; social and information networks, human-computer
  interaction, and computers and society to internet culture;
  quantitative biology, physics, astrophysics, mathematics, and
  statistics to science and health; atmospheric and oceanic and
  geophysics to climate and environment; economics and quantitative
  finance to business and economy). Papers with more than 50 authors
  are skipped whole rather than truncated. Selection is a bounded
  recent sample per category, never a census; `ARXIV_START` pages past
  earlier samples. https://info.arxiv.org/help/api/index.html
- JSTOR: not ingested. JSTOR has no public API for this use.
  Bibliographic metadata is available as JSONL through a free JSTOR
  account with a terms agreement, and full text only by dataset
  request. No JSTOR account has been created, no terms agreed, and
  JSTOR is never scraped. Revisit only with an explicit account and
  terms decision.
 - Crossref bibliographic metadata: official api.crossref.org,
  metadata only (title, author names, year, container title, DOI link,
  accessed date). Abstracts and full text are never stored. Used for
  philosophy, theology, religious studies, and astrology-history
  scholarship in the philosophy, religion, and spirituality sector; a
  work is kept only when the query term appears in its title or
  container title. An astrology-history author credit says who wrote
  the work, never that astrology is verified fact.
- Europeana and British Library: not ingested without a verified API key
  and dataset-level rights statement; documented as next regional sources,
  never scraped.
- No IMDb or TMDB data or identifiers. No prohibited scraping: official
  APIs only, rate-limited, identifying User-Agent. No invented credits;
  missing and conflicting states stay explicit.

## Corpus state, Dec 27, 2026 politics and government depth pass

Ingested corpus: 197,384 records, 301,802 credits (49 MB compact JSON).
With the 25 curated records, the catalog is 197,409 records and 302,019
credits. Before this pass it was 192,741 records and 295,180 credits.
Search runs over static shards under public/data; no page downloads the
corpus (see docs/PERFORMANCE.md).

Credits by lane: music 80,522; internet culture 5,546; books 67,511; TV
and film 43,295; fashion 5,418; beauty 4,375; politics and government
13,433; science and health 38,455; business and economy 3,322; climate
and environment 7,755; technology and AI 6,006; education 1,659; crime
and courts 9,549; sports 3,772; local and community 6,895; world 4,506.
Fashion and beauty stay separate lanes. Education is now the thinnest
lane, then business and economy; crime and courts is no longer the gap
it was at 1,531 credits before this pass.

Credits by region: Europe 42,990; North America 43,011; Africa 9,027;
Asia 12,422; South America 3,623; Oceania 2,234; global or not stated
188,495; curated beta corpus 217. A region is never guessed from a name,
so the global bucket stays honest.

Climate pass notes, Dec 26, 2026: supplement only
(`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY=climate SKIP_MB=1 SKIP_OL=1`),
seeded from the existing corpus with every existing id preserved and no
other lane changed. Narrow, bounded Wikidata (CC0) SPARQL queries, each
at most 1,500 rows: environmental organizations including subclasses
(founder, chairperson, director or manager), written works, scholarly
articles, reports, and films selected by main subject climate change,
global warming, or environmental protection, protected areas, national
parks, nature reserves, wind farms, solar power plants, and
hydroelectric power stations (operator, founder), solar-energy
companies by industry (founder, chief executive), and environmental
professionals by occupation (environmentalist, conservationist,
ecologist, climatologist, climate activist, environmental scientist,
environmental journalist). The earlier climate scale queries were
replaced, not retried at larger caps: two were malformed (industry set
to a Wikipedia category, movement set to global warming), and the
wbgetentities label batches behind them fail silently under maxlag, so
rows returned while zero credits ingested. Scale credits now take
labels from the SPARQL label service, a rows-but-zero-credits query
throws instead of checkpointing, country and year come from COALESCE
over distinct variables, and one claim per lane, source page, role, and
maker is enforced so multi-date items cannot duplicate their credits.
Climate went from 115 records and 237 credits to 7,195 records and
7,755 credits, recounted from the corpus file, with zero duplicate
claims in the lane. Occupation and main-subject selection is bounded by
the stated caps, so the lane is a sourced sample, not a census.

Crime and courts pass notes, Dec 26, 2026: supplement only
(`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="courts depth" SKIP_MB=1
SKIP_OL=1`), seeded from the existing corpus with every existing id
preserved and no other lane changed, recounted lane by lane. Narrow,
bounded Wikidata (CC0) SPARQL queries, each at most 2,500 rows, with
instance and main-subject QIDs verified by label the same day (court
Q41487, legal case Q2334719, constitution Q7755, statute Q820655,
prison Q40357, police Q35535, law Q7748, crime Q83267) and pool sizes
counted before capping: courts including subclasses (founder,
chairperson, director or manager), legal cases including subclasses
(judge), constitutions and statutes (author, signatory), prisons
(operator, founder, architect), police forces including subclasses
(founder, director or manager), written works by main subject law or
crime (author), and legal professionals by occupation (judge, lawyer,
prosecutor, jurist, chief justice), a new search-filter role. Crime
and courts went from 687 records and 1,531 credits to 5,372 records
and 9,549 credits. The pass added zero duplicate claims; 41 duplicate
claims already in the lane before the pass remain, as do duplicates in
other lanes, and a corpus-wide claim dedupe is still owed. Occupation
and case selection is bounded by the stated caps, so the lane is a
sourced sample, not a census. The search role mask is 32-bit and now
holds 32 roles; the index builder throws instead of aliasing if a
33rd role appears.

## Corpus state, Dec 27, 2026 region depth two pass

Target: 100,000 sourced credits per region minimum. Region depth,
region maker depth, and region depth two passes (Wikidata CC0,
continent selection by country of origin, country, or maker
citizenship, verified continent QIDs in scripts/ingest.mjs; depth two
added paintings, sculpture, video games, comics, manga, plays, opera,
musicals, buildings, record labels, publishing houses, magazines,
television channels, festivals, airlines, banks, NGOs, labor unions,
stadiums, bridges, web series, programming languages, podcasts,
webcomics, radio stations, and writer, journalist, actor, musician,
film director, painter, photographer, architect, scientist, professor
or teacher, and chef occupation credits) plus corpus-wide claim
dedupe. Catalog: 648,995 credits across 485,210 records, including
232 curated credits and 21 daily sweep credits from Dec 27, 2026, one
record per lane, in src/lib/daily-sweep-records.ts.

Credits by region: North America 105,432; South America 81,816; Asia
78,699; Africa 77,420; Europe 76,421; Oceania 53,310; global or not
stated 175,665; curated records 232. North America is past the
100,000 target. Gap to 100,000 per remaining region: South America
18,184; Asia 21,301; Africa 22,580; Europe 23,579; Oceania 46,690.
Some Europe continent queries timed out at the source even at small
caps (paintings, writers, musicians, painters, photographers,
architects, professors, buildings, publishing houses, magazines,
bridges, radio stations) and retry in the daily rotation with smaller
caps and offsets; see docs/DAILY-SOURCE-SWEEP.md. A region is never
guessed from a name.

## Corpus state, Dec 27, 2026 business and economy depth pass

Business and economy pass notes, Dec 27, 2026: supplement only
(`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="business depth" SKIP_MB=1
SKIP_OL=1`), seeded from the existing corpus with every existing id
preserved and no other lane changed, recounted lane by lane. Narrow,
bounded Wikidata (CC0) SPARQL queries, each at most 2,500 rows, with
instance, main-subject, and occupation QIDs verified by label the
same day (business Q4830453, public company Q891723, privately held
company Q1589009, holding company Q219577, multinational corporation
Q161726, state-owned enterprise Q270791, subsidiary company Q658255,
cooperative Q4539, investment company Q1752459, credit union
Q745877, hedge fund Q105611, private equity firm Q5418962, venture
capital firm Q3487908, bank Q22687, central bank Q66344, stock
exchange Q11691, insurance company Q2143354, airline Q46970, labor
union Q178790, trade association Q2178147, economics Q8134;
economist Q188094, entrepreneur Q131524, businessperson Q43845,
chief executive officer Q484876, banker Q806798, investor Q557880)
and pool sizes counted before capping (businesses 28,241 rows,
public companies 3,795, other company types about 2,242 combined,
bank subclasses 305, central banks 189, stock exchanges 51,
insurance companies 159, airlines 278, labor unions 822, trade
associations 329, economics works 908, business works 560,
economists 81,064, entrepreneurs 56,265, businesspeople 96,225,
chief executives 6,688, bankers 15,165, investors 1,334): businesses
and public companies (founder, chief executive), other named company
types (founder, chief executive), bank subclasses and central banks
(founder, chief executive, chairperson), stock exchanges (founder,
chief executive, chairperson), insurance companies and airline
subclasses (founder, chief executive), labor unions and trade
associations including subclasses (founder, chairperson, director or
manager), written works by main subject economics or business
(author), and business professionals by occupation (economist,
entrepreneur, businessperson, chief executive, banker, investor), a
new search-filter role. A companies-including-all-subclasses query
timed out at the source (HTTP 500) and was narrowed to the named
company types above instead of retried broad; plain company and bank
instances were already covered by the scale queries. Business and
economy went from 2,845 records and 3,708 credits to 12,278 records
and 15,045 credits, with zero duplicate claims in the lane and zero
corpus-wide, recounted from the corpus file. Occupation and company
selection is bounded by the stated caps, so the lane is a sourced
sample, not a census. Beauty is now the thinnest lane, then fashion;
business and economy is no longer the gap it was. The search role
mask is two 32-bit words and now holds 46 roles; the index builder
throws instead of aliasing if a 65th role appears.

Catalog: 660,332 credits across 494,643 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

Credits by lane: music 115,750; books 164,751; TV and film 137,821;
science and health 48,186; local and community 42,420; politics and
government 28,683; internet culture 27,956; crime and courts 21,533;
business and economy 15,045; education 12,687; world 11,314; sports
9,042; climate and environment 7,756; fashion 6,730; technology and
AI 6,068; beauty 4,590. Fashion and beauty stay separate lanes.

Credits by region: North America 108,489; South America 82,025; Asia
79,787; Africa 77,585; Europe 81,991; Oceania 53,416; global or not
stated 176,807; curated records 232. Gap to 100,000 per remaining
region: South America 17,975; Asia 20,213; Africa 22,415; Europe
18,009; Oceania 46,584. A region is never guessed from a name.

## Corpus state, Dec 27, 2026 beauty and fashion depth pass

Beauty and fashion pass notes, Dec 27, 2026: supplement only
(`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="beauty fashion depth"
SKIP_MB=1 SKIP_OL=1`), seeded from the existing corpus with every
existing id preserved and no other lane changed, recounted lane by
lane. Narrow, bounded Wikidata (CC0) SPARQL queries with instance
and occupation QIDs verified by label the same day and pool sizes
counted before capping (see scripts/ingest.mjs): perfumes,
cosmetics, beauty salons, and cosmetics written works (creator,
founder, author); beauty professionals by occupation (aesthetician,
visagiste, make-up artist, hairdresser, perfumer, cosmetologist,
barber, nail technician); fashion houses, textile companies,
fashion magazines, fashion written works, garments, and
fashion-industry companies (founder, designer, editor, author,
creator); fashion, textile, jewelry, shoe, and costume designers;
models and fashion models, a new Model search-filter role; and
fashion professionals by occupation (tailor, seamster, hatter,
cobbler, jeweler, goldsmith, weaver, embroiderer, modiste), a new
Fashion professional search-filter role. A fashion-industry
company-subclasses query timed out at the source and was left for
the daily rotation at a smaller cap instead of retried broad.
Beauty went from 4,482 records and 4,590 credits to 7,155 records
and 7,307 credits. Fashion went from 6,527 records and 6,730
credits to 32,172 records and 33,862 credits, with zero duplicate
claims corpus-wide, recounted from the corpus file. Occupation and
model selection is bounded by the stated caps, so the lanes are
sourced samples, not a census. Technology and AI is now the
thinnest lane, then beauty; fashion and beauty stay separate
lanes. The search role mask is two 32-bit words and now holds 48
roles; the index builder throws instead of aliasing if a 65th
role appears.

Catalog: 711,310 credits across 543,708 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

Credits by sector: books 164,751; TV and film 137,821; music
115,750; science and health 69,315; local and community 42,420;
fashion 33,862; politics and government 28,683; internet culture
27,956; crime and courts 21,533; business and economy 15,045;
education 12,687; world 11,314; sports 9,042; climate and
environment 7,756; beauty 7,307; technology and AI 6,068.
Fashion and beauty stay separate sectors.

Credits by region: North America 115,792; Europe 91,013; Asia
87,590; South America 87,155; Africa 82,666; Oceania 55,798;
global or not stated 191,064; curated records 232. Gap to
100,000 per remaining region: Europe 8,987; Asia 12,410; South
America 12,845; Africa 17,334; Oceania 44,202. A region is never
guessed from a name.

Researcher pass, Dec 27, 2026: Researcher is now a role and a search
filter. Occupation researcher Q1650915, verified by label Dec 27,
2026, ingested per region by stated citizenship plus a global pass,
science and health sector, Wikidata CC0, one claim per sector, source
page, role, and maker, deduped corpus-wide. Science and health went
from 48,186 to 69,315 credits. Catalog: 711,310 credits across
543,708 records. The search role mask now holds 49 roles.

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="researcher depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

## Corpus state, Dec 27, 2026 technology and AI depth pass

Technology and AI pass notes, Dec 27, 2026: supplement only
(`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="technology depth" SKIP_MB=1
SKIP_OL=1`), seeded from the existing corpus with every existing id
preserved and no other sector changed, recounted sector by sector.
Narrow, bounded Wikidata (CC0) SPARQL queries with instance, industry,
main-subject, and occupation QIDs verified by label the same day and
pool sizes counted before capping (see scripts/ingest.mjs): software
subclasses, application software, mobile apps, operating systems, web
browsers, and programming languages (developer, creator, designer);
website subclasses, search engines, and social networking services
(founder, developer, creator); technology companies, IT and software
industry companies, and video game developer organizations (founder,
chief executive); computers and robots (creator, founder); written
works by main subject artificial intelligence, machine learning, and
computer science (author); and technology professionals by occupation
(computer scientist, software engineer, programmer, software
developer, artificial intelligence researcher, data scientist, web
developer, computer engineer, electrical engineer, inventor,
roboticist, cryptographer), a new Technology professional
search-filter role. Smartphones returned zero rows with a creator or
founder statement, so no smartphone query shipped. Technology and AI
went from 5,214 records and 6,068 credits to 32,326 records and
36,553 credits, with zero duplicate claims corpus-wide, recounted
from the corpus file. Occupation and subclass selection is bounded by
the stated caps, so the sector is a sourced sample, not a census.
Beauty is now the thinnest sector, then climate and environment;
technology and AI is no longer the gap it was. The search role mask
is two 32-bit words and now holds 50 roles; the index builder throws
instead of aliasing if a 65th role appears.

Catalog: 741,795 credits across 570,820 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

Credits by sector: books 164,751; TV and film 137,821; music
115,750; science and health 69,315; local and community 42,420;
technology and AI 36,553; fashion 33,862; politics and government
28,683; internet culture 27,956; crime and courts 21,533; business
and economy 15,045; education 12,687; world 11,314; sports 9,042;
climate and environment 7,756; beauty 7,307. Fashion and beauty stay
separate sectors.

Credits by region: North America 121,506; Europe 98,270; Asia
90,002; South America 87,467; Africa 83,017; Oceania 56,100; global
or not stated 205,201; curated records 232. Gap to 100,000 per
remaining region: Europe 1,730; Asia 9,998; South America 12,533;
Africa 16,983; Oceania 43,900. A region is never guessed from a
name.

## Corpus state, Dec 28, 2026 climate and environment depth pass two

Climate and environment pass notes, Dec 28, 2026: supplement only
(`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="climate depth two" SKIP_MB=1
SKIP_OL=1`), seeded from the existing corpus with every existing id
preserved and no other sector changed, recounted sector by sector.
Narrow, bounded Wikidata (CC0) SPARQL queries with instance, industry,
main-subject, and occupation QIDs verified by label the same day and
pool sizes counted before capping (see scripts/ingest.mjs). New types
only, none of the Dec 26 climate queries rerun: botanical gardens,
zoos, and public aquariums (founder, operator, chairperson, director
or manager); biosphere reserves, marine protected areas, and wildlife
refuges (operator, founder); dams (operator, founder, architect);
geothermal, biomass-fired, tidal, and nuclear power plants (operator,
founder); weather stations, wastewater treatment plants, and
desalination plants (operator, founder); conservation organizations,
animal welfare organizations, and nature centers (founder, chairperson,
director or manager, operator); protected area and national park
subclasses (operator, founder, architect); clean energy and waste
industry companies by industry (wind power, renewable energy, waste
management, recycling, hydro power; founder, chief executive); written
works by main subject renewable energy, biodiversity, sustainability,
pollution, ecology, conservation biology, deforestation, and
endangered species (author); and environmental professionals by 22
new occupations (meteorologist, botanist, zoologist, marine biologist,
ornithologist, oceanographer, hydrologist, glaciologist,
environmental engineer, park ranger, forester, arborist, geologist,
geophysicist, agronomist, entomologist, herpetologist, ichthyologist,
mycologist, animal rights advocate, wildlife photographer, landscape
architect). Climate and environment went from 7,196 records and 7,756
credits to 33,286 records and 34,342 credits, with zero duplicate
claims corpus-wide, recounted from the corpus file. Occupation and
subclass selection is bounded by the stated caps, so the sector is a
sourced sample, not a census. Beauty is now the thinnest sector, then
sports; climate and environment is no longer the gap it was. No new
search-filter role was added; the role mask still holds 50 roles.

Catalog: 768,381 credits across 596,910 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

Credits by sector: books 164,751; TV and film 137,821; music
115,750; science and health 69,315; local and community 42,420;
technology and AI 36,553; climate and environment 34,342; fashion
33,862; politics and government 28,683; internet culture 27,956;
crime and courts 21,533; business and economy 15,045; education
12,687; world 11,314; sports 9,042; beauty 7,307. Fashion and beauty
stay separate sectors.

Credits by region: North America 127,148; Europe 110,440; Asia
91,668; South America 88,137; Africa 83,239; Oceania 56,711; global
or not stated 210,806; curated records 232. Gap to 100,000 per
remaining region: Asia 8,332; South America 11,863; Africa 16,761;
Oceania 43,289. A region is never guessed from a name.

## Corpus state, Dec 28, 2026 sports depth pass

Sports pass notes, Dec 28, 2026: supplement only
(`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="sports depth" SKIP_MB=1
SKIP_OL=1`), seeded from the existing corpus with every existing id
preserved and no other sector changed, recounted sector by sector.
Narrow, bounded Wikidata (CC0) SPARQL queries with instance, main
subject, and occupation QIDs verified by label the same day and pool
sizes counted before capping (see scripts/ingest.mjs): sports
leagues, clubs, and governing bodies (founder, chairperson, director
or manager); sports venue subclasses, golf courses, race tracks,
velodromes, ice rinks, and ski resorts (founder, operator, architect);
sports competitions, sporting events, and championships (founder,
operator, winner); written works by main subject sport, association
football, basketball, baseball, tennis, Olympic Games, boxing, golf,
ice hockey, and American football (author); athletes by 36
sport-specific occupations (association football player, basketball
player, baseball player, tennis player, ice hockey player, American
football player, cricketer, rugby union player, swimmer, athletics
competitor, sport cyclist, boxer, golfer, gymnast, alpine skier,
wrestler, racing driver, judoka, weightlifter, rower, fencer,
volleyball player, handball player, field hockey player, table
tennis player, badminton player, marathon runner, triathlete, mixed
martial arts fighter, figure skater, speed skater, snowboarder,
surfer, skateboarder, equestrian, jockey); and sports professionals
by 10 occupations (coach, association football coach, basketball
coach, referee, sports journalist, sports commentator, sports agent,
sports executive, athletic director, sports official), a new Sports
professional search-filter role. Sports went from 8,852 records and
9,042 credits to 46,867 records and 50,200 credits, with zero
duplicate claims corpus-wide, recounted from the corpus file.
Occupation and subclass selection is bounded by the stated caps, so
the sector is a sourced sample, not a census. Beauty is now the
thinnest sector overall, then world; sports is no longer the gap it
was. The search role mask is two 32-bit words and now holds 51
corpus roles; the index builder throws instead of aliasing if a 65th
role appears. One query failed honestly and ingested nothing:
athletics written works by main subject returned 28 rows with no
maker labels in the label languages, so zero credits landed and the
query stays in the rotation to retry. The sports competition
subclass count timed out at the source, so competitions and sporting
events use exact instance instead of subclasses.

Catalog: 809,539 credits across 634,925 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

Credits by sector: books 164,751; TV and film 137,821; music
115,750; science and health 69,315; sports 50,200; local and
community 42,420; technology and AI 36,553; climate and environment
34,342; fashion 33,862; politics and government 28,683; internet
culture 27,956; crime and courts 21,533; business and economy
15,045; education 12,687; world 11,314; beauty 7,307. Fashion and
beauty stay separate sectors.

Credits by region: North America 135,449; Europe 132,939; Asia
96,079; South America 89,501; Africa 84,253; Oceania 58,004; global
or not stated 213,082; curated records 232. Gap to 100,000 per
remaining region: Asia 3,921; South America 10,499; Africa 15,747;
Oceania 41,996. A region is never guessed from a name.

## Corpus state, Dec 28, 2026 world depth pass

World pass notes, Dec 28, 2026: supplement only
(`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="world depth" SKIP_MB=1
SKIP_OL=1`), seeded from the existing corpus with every existing id
preserved and no other sector changed, recounted sector by sector.
Beauty stayed thinnest overall because its open-catalog pools were
mostly exhausted by the Dec 27 beauty and fashion pass, so the daily
sweep took world, the second thinnest sector. Narrow, bounded
Wikidata (CC0) SPARQL queries with instance, main subject, and
occupation QIDs verified by label the same day and pool sizes
counted before capping (see scripts/ingest.mjs): embassies,
consulates, consulates general, and diplomatic missions (founder,
chairperson, director or manager, operator); intergovernmental
organizations, non-governmental organization subclasses, aid
agencies, military alliances, international courts, and
international organization subclasses (founder, chairperson,
director or manager); peace treaties, armistices, and treaty
subclasses (signatory); written works by main subject international
relations, diplomacy, foreign policy, international law, human
rights, globalization, and geopolitics (author); diplomats,
ambassadors, consuls, and foreign ministers; and world professionals
by 7 occupations (humanitarian, interpreter, geographer,
cartographer, explorer, linguist, human rights defender), a new
World professional search-filter role. World went from 8,328 records
and 11,314 credits to 42,297 records and 50,084 credits, with zero
duplicate claims corpus-wide, recounted from the corpus file.
Occupation and subclass selection is bounded by the stated caps, so
the sector is a sourced sample, not a census. Beauty is now the
thinnest sector overall, then education; world is no longer the gap
it was. The search role mask is two 32-bit words and now holds 52
corpus roles; the index builder throws instead of aliasing if a 65th
role appears. No query failed and no host returned HTTP 429.

Catalog: 848,309 credits across 668,894 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

Credits by sector: books 164,751; TV and film 137,821; music
115,750; science and health 69,315; sports 50,200; world 50,084;
local and community 42,420; technology and AI 36,553; climate and
environment 34,342; fashion 33,862; politics and government 28,683;
internet culture 27,956; crime and courts 21,533; business and
economy 15,045; education 12,687; beauty 7,307. Fashion and beauty
stay separate sectors.

Credits by region: Europe 151,508; North America 139,461; Asia
100,399; South America 90,319; Africa 86,291; Oceania 58,451; global
or not stated 221,648; curated records 232. Asia passed the 100,000
target in this pass. Gap to 100,000 per remaining region: South
America 9,681; Africa 13,709; Oceania 41,549. A region is never
guessed from a name.

## Corpus state, Dec 28, 2026 offset depth pass (beauty, education, business)

Offset pass notes, Dec 28, 2026: supplement only
(`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="offset depth" SKIP_MB=1
SKIP_OL=1`), seeded from the existing corpus with every existing id
preserved and no other sector changed, recounted sector by sector.
Beauty (7,307 credits), education (12,687), and business and economy
(15,045) were the three thinnest sectors after the world pass, and
their first pages were capped samples of much larger pools, so this
pass pages past those caps with a per-query offset and a deterministic
ORDER BY (added to the scale ingest only when an offset is set, so
first-page queries keep their prior behavior), plus the adjacent
types and occupations the earlier passes had not covered. Narrow,
bounded Wikidata (CC0) SPARQL queries with QIDs verified by label the
same day and pool sizes counted before capping (see
scripts/ingest.mjs): beauty professionals page two, tattoo artists,
beauty contests, hair salons, and beauty-industry companies including
subclasses; academics page two, librarians, head teachers, a new
Education professional search-filter role, educational institutions
including subclasses page two, colleges, academies, primary and high
schools, textbooks, and education written works by main subject;
economists, entrepreneurs, chief executives, bankers, and public
companies page two, plus merchants, managers, accountants, traders,
and chief financial and operating officers. Beauty went from 7,155
records and 7,307 credits to 7,577 records and 7,735 credits, a small
page because its open-catalog pools are mostly exhausted (beauty
professionals combined 5,187 rows, beauty brands by industry and
founder 404). Education went from 12,356 records and 12,687 credits
to 31,634 records and 33,180 credits. Business and economy went from
12,278 records and 15,045 credits to 42,412 records and 45,885
credits. Zero duplicate claims corpus-wide, recounted from the corpus
file. Three ordered page-two queries timed out at the source
(professors and teachers, businesspeople, businesses; the professors
retry at a 3,000-row cap also timed out) and one pool count returned
HTTP 429 (secondary schools); all four stay in the daily rotation at
smaller caps instead of being retried broad. Occupation and subclass
selection is bounded by the stated caps, so the sectors are sourced
samples, not a census. Beauty is now the thinnest sector overall by a
wide margin, then crime and courts; education and business are no
longer the gaps they were. The search role mask is two 32-bit words
and now holds 53 corpus roles; the index builder throws instead of
aliasing if a 65th role appears. Fashion and beauty stay separate
sectors.

Catalog: 900,070 credits across 718,728 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

## Corpus state, Dec 28, 2026 news depth two pass

Crime and courts (21,533 credits) and politics and government
(28,683) were the two thinnest news sectors; science and health
already held 69,315. This pass paged past their capped first samples
with per-query offsets and added adjacent occupations verified by
label Dec 28, 2026 (civil servants, mayors, ministers, governors,
senators, members of parliament, political activists, campaign
managers under a new Government professional role; detectives, police
officers, and sheriffs under a new Law enforcement professional role;
criminologists, forensic scientists, public defenders, attorneys
general, solicitors, barristers, and notaries), plus page-two
politicians, political scientists, parties, agencies, and elections,
and page-two judges, lawyers, prosecutors, jurists, legal cases, and
prisons. Politics and government went from 28,683 to 49,270 credits
and crime and courts from 21,533 to 42,512. Legislatures, politics
written works, courts, and law written works page-two offsets returned
zero rows, so those pools are exhausted at the stated caps. One
politicians page-two fetch timed out at the source on the completing
run and stays in the rotation; the checkpointed first run had already
landed that page. Beauty stays thinnest overall, then internet
culture. The search role mask now holds 55 corpus roles.

Catalog: 941,636 credits across 755,042 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

Credits by sector: books 164,751; TV and film 137,821; music
115,750; science and health 69,315; sports 50,200; world 50,084;
politics and government 49,270; business and economy 45,885; crime
and courts 42,512; local and community 42,420; technology and AI
36,553; climate and environment 34,342; fashion 33,862; education
33,180; internet culture 27,956; beauty 7,735. Fashion and beauty
stay separate sectors.

Credits by region: Europe 191,974; North America 148,545; Asia
107,653; South America 92,631; Africa 92,766; Oceania 59,972; global
or not stated 247,863; curated records 232. Gap to 100,000 per
remaining region: South America 7,369; Africa 7,234; Oceania
40,028. A region is never guessed from a name.

## Corpus state, Dec 28, 2026 internet depth pass

Internet culture (27,956 credits) was the thinnest buildable sector;
beauty pools are mostly exhausted and fashion and beauty stay
separate. This pass paged past the capped first samples with
per-query offsets (creators pages two and three, photographers page
two, video games pages two through four, web series and webcomics
page two) and added adjacent occupations and work types verified by
label Dec 28, 2026 (content creators, digital creators, TikTokers,
VTubers, vloggers, professional gamers, speedrunners, esports
commentators, video game journalists, community and social media
managers, and webmasters; video game designers, developers, artists,
level designers, game programmers, modders, and machinima makers
under a new Video game professional role; podcast episodes, YouTube
channels, blogs, internet memes, viral videos, video game series,
online, browser, and mobile games, alternate reality games, video
game mods, wikis, internet forums, and vlogs). Pool sizes were
counted before capping (existing internet occupations 20,614 people
combined, photographers 99,757, video games 47,876 credit rows
direct, podcast episodes 17,812 rows, web series 4,700, podcasts 13),
so caps are samples, never a census. The podcast show pool is 13
credit rows, which is why episodes carry the format. Internet
culture went from 27,956 to 74,060 credits, no other sector changed,
and no query timed out or returned HTTP 429. Beauty stays thinnest
overall, then education. The search role mask now holds 56 corpus
roles.

Catalog: 987,740 credits across 798,120 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

Credits by sector: books 164,751; TV and film 137,821; music
115,750; internet culture 74,060; science and health 69,315; sports
50,200; world 50,084; politics and government 49,270; business and
economy 45,885; crime and courts 42,512; local and community
42,420; technology and AI 36,553; climate and environment 34,342;
fashion 33,862; education 33,180; beauty 7,735. Fashion and beauty
stay separate sectors.

Credits by region: Europe 200,756; North America 157,717; Asia
114,930; South America 93,188; Africa 92,956; Oceania 60,099; global
or not stated 267,862; curated records 232. Gap to 100,000 per
remaining region: South America 6,812; Africa 7,044; Oceania 39,901.
A region is never guessed from a name.

## Corpus state, Dec 28, 2026 thin sectors depth pass

Education (33,180 credits), fashion (33,862), climate and
environment (34,342), and technology and AI (36,553) were the four
thinnest buildable sectors; beauty pools are mostly exhausted and
fashion and beauty stay separate. This pass paged past the capped
samples those sectors already held, at smaller caps than the offset
pass because its 8,000-row ordered professors and teachers query
timed out at the source. No new QIDs: every occupation and type was
verified by label in the Dec 27-28, 2026 passes, and pool sizes
counted then (professors and teachers 34,431, academics 41,228,
librarians 30,488, head teachers 9,194, educational institutions
9,293) mean caps are samples, never a census. Education went from
33,180 to 46,647 credits, fashion from 33,862 to 39,459, climate and
environment from 34,342 to 43,079, and technology and AI from 36,553
to 43,444; no other sector changed. Fashion designers, jewelry
designers, fashion models, tailors, and marine biologists page-two
offsets returned zero rows, so those pools are exhausted at the
stated caps, and oceanographers page two returned only 68 rows.
Professors and teachers page three timed out at the source and stays
in the rotation at a smaller cap. Beauty stays thinnest overall,
then fashion. The search role mask still holds 56 corpus roles.

Catalog: 1,022,432 credits across 831,623 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

Credits by sector: books 164,751; TV and film 137,821; music
115,750; internet culture 74,060; science and health 69,315; sports
50,200; world 50,084; politics and government 49,270; education
46,647; business and economy 45,885; technology and AI 43,444;
climate and environment 43,079; crime and courts 42,512; local and
community 42,420; fashion 39,459; beauty 7,735. Fashion and beauty
stay separate sectors.

Credits by region: Europe 210,226; North America 161,433; Asia
119,008; Africa 94,908; South America 93,631; Oceania 60,668; global
or not stated 282,326; curated records 232. Gap to 100,000 per
remaining region: Africa 5,092; South America 6,369; Oceania
39,332. A region is never guessed from a name.

## Corpus state, Dec 28, 2026 arXiv source pass

arXiv pass notes, Dec 28, 2026: supplement only
(`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY=arxiv SKIP_MB=1 SKIP_OL=1`, with
a raised Node heap for the merge at this corpus size), seeded from the
existing corpus with every existing id preserved and no other source
changed, recounted sector by sector. Official export.arxiv.org API,
metadata only, one request at a time with 3.1 seconds between
requests: the paper that prompted the source (arXiv:2612.11008,
Optimizing LLM Personas for the Two-Agent Divergent Association Task,
cs.CL) plus bounded recent samples from 23 categories (cs.AI, cs.CL,
cs.LG, cs.CV, cs.IR, cs.SI, cs.HC, cs.CY, stat.ML, eess.SP, eess.IV,
q-bio.NC, q-bio.GN, econ.EM, econ.GN, econ.TH, q-fin.ST,
physics.ao-ph, physics.geo-ph, astro-ph.GA, quant-ph,
cond-mat.mtrl-sci, math.ST). Sector comes from each paper's primary
category; papers with more than 50 authors were skipped whole (26
papers), never truncated. Technology and AI went from 43,444 to
71,153 credits, science and health from 69,315 to 85,170, internet
culture from 74,060 to 78,008, business and economy from 45,885 to
48,462, and climate and environment from 43,079 to 46,139; no other
sector changed. Zero duplicate claims corpus-wide, recounted from the
corpus file. Region is global or not stated for every arXiv credit,
because the API states no author country and a region is never
guessed from a name. Selection is a bounded recent sample per
category, never a census; `ARXIV_START` pages past it. JSTOR was
checked the same day and not ingested: no public API, metadata JSONL
only through a free account with a terms agreement, full text by
dataset request, never scraped.

Catalog: 1,075,581 credits across 843,735 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

Credits by sector: books 164,751; TV and film 137,821; music
115,750; science and health 85,170; internet culture 78,008;
technology and AI 71,153; sports 50,200; world 50,084; politics and
government 49,270; business and economy 48,462; education 46,647;
climate and environment 46,139; crime and courts 42,512; local and
community 42,420; fashion 39,459; beauty 7,735. Fashion and beauty
stay separate sectors.

Credits by region: Europe 210,226; North America 161,433; Asia
119,008; Africa 94,908; South America 93,631; Oceania 60,668; global
or not stated 335,475; curated records 232. A region is never guessed
from a name.

## Corpus state, Dec 28, 2026 philosophy, religion, and spirituality pass

One new sector, philosophy, religion, and spirituality, added after
world so culture stays first and the six culture sectors are
unchanged; twelve news divisions and seventeen sectors are live.
Philosophy, religion, theology, and astrology share the sector
because journalists check them on the same beats and the same people
and texts cross between them. Astrology is a named sub-lane in the
taxonomy, not a separate sector. Honesty rule: an astrology or
religion credit is a sourced belief, practice, role, or authorship
claim. Sourced means an inspectable source supports that credit, not
that a belief, reading, or prediction is true, and no query models a
prediction as a verified fact.

Wikidata occupation and statement credits, QIDs verified by label
Dec 28, 2026: philosophers, ethicists, logicians, and
metaphysicians; theologians and historians of religion; astrologers;
clergy and religious leaders; religious organizations; churches,
mosques, synagogues, temples, cathedrals, monasteries, and convents;
religious texts; denominations and movements; and written works and
scholarly articles by main subject (philosophy, religion, religious
studies, theology, astrology). Crossref metadata added philosophy,
theology, religious studies, and astrology-history scholarship,
kept only when the query term appears in the title or container
title. Caps are bounded samples, never a census. The combined
places-of-worship query timed out at the source and was split by
building type; philosophy journals returned zero rows and stay in
the rotation. OpenAlex returned HTTP 429 and was not retried.

Catalog: 1,158,307 credits across 884,167 records, including 232
curated credits and 21 daily sweep credits from Dec 27, 2026.

Retractions and corrections: Retraction Watch database as published
by Crossref (public CSV, updated working days; citation: Retraction
Watch, Center for Scientific Integrity, via Crossref). Newest 8,000
notices, stated reason verbatim on every record, and every record
says a retraction is not by itself a finding of fraud. Product
recalls: CPSC SaferProducts since 2023, openFDA food, drug, and
device enforcement reports (newest 1,000 each), and NHTSA recalls by
vehicle for a sample of common makes, models, and years. Recall
records carry date, lot or model scope, and status where published,
and say brand alone does not show a unit is recalled.

Credits by sector: books 164,751; TV and film 137,821; music
115,750; science and health 131,660; internet culture 78,008;
technology and AI 71,153; sports 50,200; world 50,084; politics and
government 49,270; business and economy 53,266; education 46,647;
climate and environment 46,139; crime and courts 42,512; local and
community 42,420; fashion 39,459; philosophy, religion and
spirituality 31,432; beauty 7,735. Fashion and beauty stay separate
sectors.

Credits by region: Europe 224,468; North America 163,258; Asia
120,424; Africa 95,636; South America 93,924; Oceania 60,763;
global or not stated 348,308; curated records 232. A region is
never guessed from a name.

## Corpus state, Dec 29, 2026 sector expansion

Twenty-five sectors are live, culture first, each with at most eight
named subsectors in taxonomy, scope, and browse. Culture sectors:
music; internet culture; books; TV and film; fashion; beauty; art,
design and architecture; theater and dance; comics and graphic
storytelling; games. Other sectors: politics and government; crime and
courts; education; labor and work; journalism, media, and advertising;
philosophy, religion, and spirituality; science and space; health and
medicine; climate and environment; business and economy; technology
and AI; sports; food and agriculture; travel and hospitality; housing
and cities. Science and space split from health and medicine. Local
hub and International hub are geographic hubs in browse, not sectors.
Old slugs science-health, local-community, and world resolve as aliases
to science-space, journalism-media-advertising, and
politics-government. Record IDs did not change in the migration, so
record URLs stay stable. Homepage stays search first with eight sector
shortcuts, not twenty-five cards.

Catalog: 1,503,273 credits across 1,095,793 records. Credits by
sector: health and medicine 170,932; science and space 161,017; TV and
film 137,821; music 115,735; books 114,673; art, design and
architecture 110,088; politics and government 99,052; technology and
AI 71,148; sports 50,200; business and economy 49,228; education
46,862; climate and environment 46,139; crime and courts 42,512; games
40,686; fashion 39,459; internet culture 36,718; philosophy, religion
and spirituality 31,432; journalism, media, and advertising 27,211;
theater and dance 26,241; comics and graphic storytelling 24,574;
housing and cities 15,575; food and agriculture 15,277; travel and
hospitality 14,764; labor and work 8,194; beauty 7,735.

Wikidata sector slices added playwrights, dancers, choreographers,
stage actors, theatre directors, theatres, cartoonists, comics
artists, comics, manga, video games, board games, game designers,
video game developers, restaurants, farmers, agronomists, chefs,
hotels, airlines, airports, urban planners, housing associations,
labor unions, trade unionists, labor leaders, advertising agencies,
and media proprietors. Buildings page two, journalists page two,
scholarly articles page two, researchers page two, and paintings page
two timed out at the source and stay in the rotation at smaller caps.

First sources. Met Open Access: CC0 dataset, 24,000 objects from the
public collection API, constituent credits preserved. Attribution
qualifiers such as attributed to, workshop of, circle of, follower of,
manner of, after, and school of become the Attributed maker role with
the exact wording kept in the reference, never flattened to maker.
ClinicalTrials.gov API v2: 90 pages, principal investigator and overall
official credits plus lead sponsor credits. Sponsor credit is not
investigator credit, and a trial lead on file is not proof a treatment
works. NASA NTRS OpenAPI: public citations, author credits with NASA
STI attribution in the reference; paging stops at the source cap of
10,000 results for one query. Smithsonian Open Access is CC0 but its
API requires an api.data.gov key, and Congress.gov sponsor data
requires a Congress.gov API key; both ingest paths are coded and key
gated, and both were skipped in this pass because no key was set. No
key is stored in the repo. Corpus re-sharded from four shards to eight.

## Corpus state, Dec 29, 2026 labor and work depth pass

Labor and work was the thinnest buildable sector at 8,194 credits
across 7,755 records; beauty at 7,735 credits is thinner but its
open-catalog pools are documented exhausted in the Dec 27, 2026
beauty and fashion pass. This pass adds Wikidata (CC0) statement
credits only, every label containing "labor depth" so
SUPPLEMENT_ONLY="labor depth" runs exactly it, with QIDs verified
by label via wbsearchentities on Dec 29, 2026. Written works and
scholarly articles by main subject (P921): labor movement, trade
unionism and labor union, strike, labour economics, occupational
health and safety, minimum wage, collective bargaining, wage,
salary, labor law, industrial relations, working class,
unemployment, child labour, and gig economy. Organizations and
events by instance and subclasses: trade union federations,
employers' organizations, labor unions page two, strikes, and
labor disputes. People by occupation (P106) under a new Labor
professional role: trade unionists page two, labor leaders page
two, union organizers, labor economists, miners and coal miners,
construction workers, electricians, carpenters, plumbers, welders,
machinists, truck drivers, stevedores, railway workers,
steelworkers, factory, mill, and textile workers, mechanics,
blacksmiths, ironworkers, pipefitters, and boilermakers. Caps are
bounded samples, never a census. Labor unions page two and labor
leaders page two returned zero rows at their offsets and stay in
the rotation. The search role mask widened from two 32-bit words
to three because Labor professional is the 65th role.

Catalog: 1,518,653 credits across 1,108,185 records. Labor and
work: 23,574 credits across 20,147 records, up from 8,194 credits
across 7,755 records. Every other sector count is unchanged from
the sector expansion entry above. Credits by region: Europe
273,367; North America 217,109; Asia 144,753; Africa 96,667; South
America 96,294; Oceania 63,557; global or not stated 626,674;
curated records 232. A region is never guessed from a name.

## Corpus state, Dec 29, 2026 daily source sweep

Daily 7:00 AM Eastern sweep. Sixteen curated records, one per sweep
category, for the most important news of Dec 28-29, 2026, mapped to
current sectors (local and community in journalism, media and
advertising; world in politics and government; science and health
covered by science and space this pass): 26 sourced credits from
legitimate news, primary and official records, and an open catalog,
each with source label, class, reference, URL, and Dec 29, 2026
accessed date, in src/lib/daily-sweep-records.ts. Books, fashion,
beauty, and crime and courts were holiday-thin and say so in their
record notes. The China draft AI law is sourced to the Xinhua report
on CCTV English; content-farm reprints were excluded. No social
posts as answers.

Travel and hospitality depth pass, same supplement mode, thinnest
buildable sector (beauty at 7,735 credits is thinner but its
open-catalog pools are documented exhausted):

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="travel depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Wikidata (CC0) statement credits only, QIDs verified by label via
wbsearchentities Dec 29, 2026: travel writer Q3579035, explorer
Q11900058, tour guide Q1039099, hotel manager Q1631120, flight
attendant Q101539, airline pilot Q122767683, travel agency Q217107,
tourist attraction Q570116, cruise ship Q39804, railway station
Q55488, tourism Q49389, hospitality industry Q1495452, travel
Q61509, guide book Q223638, hotel chain Q1631129, and the rest named
in scripts/ingest.mjs. Caps are bounded samples, never a census.

Catalog: 1,554,285 credits across 1,140,198 records. Travel and
hospitality: 50,370 credits across 45,930 records, up from 14,764
credits across 13,933 records. Credits by region: Europe 286,813;
North America 219,468; Asia 158,646; Africa 96,808; South America
96,685; Oceania 63,983; global or not stated 631,650; curated
records 232. A region is never guessed from a name. Zero duplicate
claims corpus-wide.

## Corpus state, Dec 29, 2026 food and housing depth pass

`SUPPLEMENT=1 SCALE=1 SUPPLEMENT_ONLY="food housing depth" SKIP_MB=1 SKIP_OL=1 node scripts/ingest.mjs`

Wikidata (CC0) statement credits only, QIDs verified by label via
wbsearchentities Dec 29, 2026, named in scripts/ingest.mjs. Caps are
bounded samples, never a census. Restaurants, chefs, and urban
planners page-two offsets returned zero rows; the buildings
page-three query timed out at the source (HTTP 500) and stays in the
rotation at a smaller cap.

Catalog: 1,606,741 credits across 1,191,443 records. Food and
agriculture: 27,032 credits across 25,691 records, up from 15,277
credits across 14,713 records. Housing and cities: 56,276 credits
across 55,574 records, up from 15,575 credits across 15,307
records. Credits by region: Europe 313,836; North America 231,422;
Asia 161,430; Africa 97,053; South America 97,319; Oceania 65,871;
global or not stated 639,578; curated records 232. A region is never
guessed from a name. Zero duplicate claims corpus-wide.

## Corpus state, Dec 29, 2026 parallel source prep merge

`SUPPLEMENT=1 SUPPLEMENT_ONLY=__prep__ PREP_FILES=openlibrary.jsonl,wikidata.jsonl,met.jsonl,musicbrainz.jsonl node scripts/ingest.mjs`

Four license-checked sources fetched in parallel into JSONL prep
files, merged sequentially through the same add() dedupe gate.
Open Library (CC0 contributions,
https://openlibrary.org/help/faq/using): work-level author fields
only, editions dropped, next subject pages at limit 1000 plus sixty
new subjects, history offset 3000 returned HTTP 503 on every attempt
and stays in the rotation; 79,780 new credits. Wikidata (CC0,
https://www.wikidata.org/wiki/Wikidata:Licensing): cited-statement
deeper offset pages, thin sectors first, every QID verified by
label; 44,015 new credits. Met Open Access (CC0,
https://metmuseum.github.io/): objects 30,000 to 42,499, next start
index 42,500, attribution wording preserved, never flattened;
2,801 new credits. MusicBrainz core data (CC0,
https://musicbrainz.org/doc/MusicBrainz_Database/Download):
2010 to 2014 month-partitioned recording artist credits; search
retrieval caps at 500 results per query, so deep offsets on broad
date ranges are unreachable and month partitioning is the route;
1,183 new credits.

Catalog: 1,734,520 credits across 1,298,305 records. Zero duplicate
claims corpus-wide. A region is never guessed from a name.

## Corpus state, Dec 29, 2026 NIH RePORTER merge

NIH RePORTER (US federal public data, https://reporter.nih.gov):
fiscal year 2025 principal investigator and organization credits
for 62,382 funded projects via the official RePORTER API v2, sliced
by organization state because the API caps offset at 15,000, one
fiscal year only and subprojects excluded so the same award is
never re-credited per year. Foreign-organization projects (about
600) and US projects with no state on file (about 3,000) are not in
this tranche. A funded project lead on file is not proof a
treatment works, and organization credit is not investigator
credit; both caveats ride in every reference. 147,673 new credits,
health and medicine at 318,605 credits.

Catalog: 1,882,193 credits across 1,357,273 records. Zero duplicate
claims corpus-wide. A region is never guessed from a name.

## Corpus state, Dec 29, 2026 evening parallel prep merge

`SUPPLEMENT=1 SUPPLEMENT_ONLY=__prep__ PREP_FILES=clinicaltrials.jsonl,openlibrary.jsonl,wikidata-thin.jsonl node scripts/ingest.mjs`

Three license-checked sources fetched in parallel into JSONL prep
files, merged sequentially through the same add() dedupe gate.
ClinicalTrials.gov API v2 pages 91 to 180 at pageSize 1000 (the first
90 pages were already in the corpus): principal investigator and
overall official credits plus lead sponsor credits for 90,000 more
studies; 143,971 new credits. Sponsor credit is not investigator
credit, and a trial lead on file is not proof a treatment works.
Open Library (CC0 contributions,
https://openlibrary.org/help/faq/using): work-level author fields
only across 48 new subjects at limit 1000, offsets 0 and 1000;
70,406 new credits. Wikidata (CC0,
https://www.wikidata.org/wiki/Wikidata:Licensing): thin-sector
depth with every QID verified by label, theater and dance,
journalism, media, and advertising, philosophy, religion and
spirituality, comics and graphic storytelling, and labor and work
paged deeper, plus new occupations; beauty deeper offsets returned
zero rows across make-up artists, hairdressers, perfumers,
cosmetologists, nail technicians, barbers, aestheticians,
visagistes, and tattoo artists, confirming those pools exhausted,
with 66 new beauty credits from wigmaker, hair colorist, fragrance
designer, and eyelash technician; 190,522 new credits. Seven
Wikidata queries timed out at the source (actor and stage actor deep
offsets, journalist deep offsets) and stay in the rotation at smaller
caps. Caps are bounded samples, never a census.

Catalog: 2,287,092 credits across 1,695,923 records. Zero duplicate
claims corpus-wide. A region is never guessed from a name.

## Corpus state, Dec 29, 2026 night parallel prep merge

`SUPPLEMENT=1 SUPPLEMENT_ONLY=__prep__ PREP_FILES=clinical3.jsonl,openlibrary3.jsonl,wikidata-thin2.jsonl,met3.jsonl node scripts/ingest.mjs`

Four license-checked sources fetched in parallel into JSONL prep
files, merged sequentially through the same add() dedupe gate.
ClinicalTrials.gov API v2 pages 181 to 300 at pageSize 1000 (the
first 180 pages were already in the corpus): principal investigator
and overall official credits plus lead sponsor credits for 120,000
more studies; 192,066 new credits. Sponsor credit is not investigator
credit, and a trial lead on file is not proof a treatment works.
Open Library (CC0 contributions,
https://openlibrary.org/help/faq/using): work-level author and
translator fields, sixteen deep subjects at offsets 6,000 to 14,000
plus ninety-eight subjects at offsets 0 to 5,000, limit 100 per page;
46,501 new credits. Wikidata (CC0,
https://www.wikidata.org/wiki/Wikidata:Licensing): thin-sector depth
with every QID verified by label across food and agriculture,
internet culture, games, and crime and courts; 38,376 new credits.
Met Open Access (CC0, https://metmuseum.github.io/): objects 42,500
to 82,499 in the collection list, constituent maker and role with
attribution wording such as attributed to, workshop of, circle of,
follower of, and manner of preserved, never flattened; 8,212 new
credits. Caps are bounded samples, never a census.

Catalog: 2,572,247 credits across 1,903,419 records. Zero duplicate
claims corpus-wide. A region is never guessed from a name.

## Corpus state, Dec 30, 2026 overnight parallel prep merge

`PREP_FILES=clinical4.jsonl,openlibrary4.jsonl,met4.jsonl,wikidata-thin3.jsonl node scripts/merge-prep.mjs`

Four license-checked sources fetched in parallel into JSONL prep
files, merged through the same add() dedupe gate, now streaming the
compact shards one at a time after the expanded-corpus merge in
scripts/ingest.mjs ran out of memory at 2,572,247 credits; per-file
new-credit counts matched the old merge exactly before it died.
ClinicalTrials.gov API v2 pages 301 to 420 at pageSize 1000 (the
first 300 pages were already in the corpus): principal investigator
and overall official credits plus lead sponsor credits for 120,000
more studies; 192,541 new credits. Sponsor credit is not
investigator credit, and a trial lead on file is not proof a
treatment works. Open Library (CC0 contributions,
https://openlibrary.org/help/faq/using): work-level author and
translator fields, sixteen deep subjects at offsets 16,000 to
32,000 plus ninety-eight subjects at offsets 6,000 to 10,000, limit
100 per page; 57,551 new credits. Met Open Access (CC0,
https://metmuseum.github.io/): objects 82,500 to 122,499 in the
collection list, constituent maker and role with attribution
wording such as attributed to, workshop of, circle of, follower of,
and manner of preserved, never flattened; 24,859 new credits.
Wikidata (CC0, https://www.wikidata.org/wiki/Wikidata:Licensing):
thin-sector depth across climate and environment, education,
fashion, business and economy, comics and graphic storytelling,
sports, and travel and hospitality; 179,855 new credits. A few
deep-offset Wikidata queries returned HTTP 500 at the source
(teachers, university teachers, businesspeople, company founders,
footballers) and stay in the rotation at smaller caps. Caps are
bounded samples, never a census.

Next slices, same licenses and attribution rules: ClinicalTrials.gov
pages 421 to 521 (principal investigator, overall official, and lead
sponsor credits), 162,137 new credits; Open Library work-author fields
at deeper subject offsets, 44,750 new credits; Met Open Access objects
122,500 to about 140,499, 2,606 new credits. MusicBrainz returned
HTTP 503 (server busy) and stays in the rotation, unretried this round.

Next slices, same licenses and attribution rules: ClinicalTrials.gov
start-date slice 1999 to 2007, complete at 57,924 studies
(principal investigator, overall official, and lead sponsor
credits; the dedupe gate dropped overlap with pages already
ingested), 31,647 new credits; Open Library work-author fields at
deeper subject offsets, 11,995 new credits; Met Open Access
objects 140,500 to about 150,499, 523 new credits; MusicBrainz
core data 2010 to 2014 recordings, 86 new credits before the
server returned HTTP 503 again. The ingested corpus re-sharded
from 16 files to 32 after the largest shard reached about 96 MB,
near GitHub's 100 MB limit; no record or credit changed in the
re-shard itself.

Hourly build tranche, Dec 30, 2026 (04:26 ET run): ClinicalTrials.gov
start-date slices 2008 to 2010, 2011 to 2012, 2013 to 2014, and 2015
to 2016, each complete, 96,760 new credits after the dedupe gate
dropped overlap with pages already ingested; Open Library work-author
fields at deeper subject offsets (deep subjects at offsets 104,000 and
112,000, then shallow subjects from geography at offsets 22,000 and
24,000, cut at task 200 of 357), 14,215 new credits; Met Open Access
objects 150,500 to about 162,499 and beyond, 15,080 new credits.
MusicBrainz returned HTTP 503 again and was not retried.

Hourly build tranche, Dec 30, 2026 (05:26 ET run): ClinicalTrials.gov
start-date slices 2017 to 2018, 2019 to 2020, 2021 to 2022, and 2023
to 2024, each complete, 131,157 new credits after the dedupe gate
dropped overlap with pages already ingested; Met Open Access objects
162,500 to 180,499, 14,858 new credits; Open Library work-author
fields, remaining subject-offset tasks 200 to 356, 8,131 new credits.
MusicBrainz returned HTTP 503 again and was not retried.

Hourly build tranche, Dec 30, 2026 (12:26 ET run): ClinicalTrials.gov
collaborator field for trials starting 2015 to 2016, complete at 51
pages, 32,903 new collaborator credits; Open Library work-author
fields at shallow subject offsets 50,000 and 52,000, 10,639 new
credits. Same licenses and attribution rules as the slices above.

Hourly build tranche, Dec 30, 2026 (13:26 ET run): ClinicalTrials.gov
collaborator field for trials starting 2013 to 2014, complete at 44
pages, 25,604 new collaborator credits; Open Library work-author
fields at shallow subject offsets 54,000 and 56,000, 10,389 new
credits. Same licenses and attribution rules as the slices above.

Hourly build tranche, Dec 30, 2026 (14:26 ET run): ClinicalTrials.gov
collaborator field for trials starting 2011 to 2012, complete at 38
pages, 21,755 new collaborator credits; Open Library work-author
fields at shallow subject offsets 58,000 and 60,000, 9,894 new
credits. Same licenses and attribution rules as the slices above.

Hourly build tranche, Dec 30, 2026 (15:26 ET run): ClinicalTrials.gov
collaborator field for trials starting 2009 to 2010, complete at 34
pages, 19,120 new collaborator credits; Open Library work-author
fields at shallow subject offsets 62,000 and 64,000, 9,962 new
credits. Same licenses and attribution rules as the slices above.


Hourly build tranche, Dec 30, 2026 (21:26 ET run): ClinicalTrials.gov
collaborator field for trials starting 1999 to 2000, complete at
5 pages, 2,565 new collaborator credits, closing the collaborator
axis back to the registry start; Open Library work-author fields at
shallow subject offsets 82,000 and 84,000, 7,031 new credits.
Same licenses and attribution rules as the slices above.

Hourly build tranche, Dec 30, 2026 (22:26 ET run): ClinicalTrials.gov
facility field for trials starting 2025 to 2026, pages 1 to 15 at
pageSize 1000, 51,522 new facility credits. A facility credit is a
trial site credit, not lead sponsor or investigator credit. Open
Library work-author fields at shallow subject offsets 86,000 and
88,000, 6,537 new credits. Same licenses and attribution rules as
the slices above. The ingested corpus re-sharded from 32 files to
64 after the largest shard reached 92.9 MB, and the reference
dictionary is now carried only in shard 0 instead of duplicated in
every shard; no record or credit changed in the re-shard itself.

ClinicalTrials.gov facility field for trials starting 2025 to 2026,
pages 16 to 30 at pageSize 1000, 50,425 new facility credits. A
facility credit is a trial site credit, not lead sponsor or
investigator credit. Open Library work-author fields at shallow
subject offsets 90,000 and 92,000, 6,030 new credits. Same licenses
and attribution rules as the slices above.

ClinicalTrials.gov facility field for trials starting 2025 to 2026,
pages 31 to 45 at pageSize 1000, 49,919 new facility credits. A
facility credit is a trial site credit, not lead sponsor or
investigator credit. Open Library work-author fields at shallow
subject offsets 94,000 and 96,000, 5,796 new credits. Same licenses
and attribution rules as the slices above.

Daily source sweep, Dec 31, 2026: eighteen curated records (33
credits) across the sixteen sweep categories plus health and
medicine separately and everyday life, for Dec 30-31, 2026, in
src/lib/daily-sweep-records.ts as DAILY_SWEEP_DEC31. Sources are
legitimate news (Reuters, USA TODAY, Kotaku, Fashionista, NPR
Illinois, Smithsonian Magazine, NAMPA/AFP, The Hindu BusinessLine),
primary and official records (Federal Reserve minutes, NYC Mayor's
Office, Florida Department of Education, FDA), an open catalog
(Apple Music), and labeled interested-party statements (PR Newswire
for Youku, Healio carrying a Viatris release). No social posts as
answers, no SEO or AI content farms. Books and beauty were
holiday-thin and the records say so. Zero duplicate claims by lane,
source page, role, and maker against the earlier sweeps.

ClinicalTrials.gov facility field for trials starting 2025 to 2026,
pages 46 to 60 at pageSize 1000, 48,019 new facility credits. A
facility credit is a trial site credit, not lead sponsor or
investigator credit. Open Library work-author fields at shallow
subject offsets 98,000 and 100,000, 5,112 new credits. Same licenses
and attribution rules as the slices above.

Beauty focus, Dec 31, 2026: Wikidata (CC0) beauty pageant
contestant occupation, pageant winner, cosmetics and perfume brand
founder, and hair salon founder statements; Open Library catalog
author fields under specific beauty subjects, original titles and
catalog language tags kept, country never guessed; Allure, Vogue,
and Guardian Fashion RSS headline, byline, date, and link metadata
only for current beauty articles, labeled live leads for article
claims, no paywall bypass, no scraping, and no article body stored.
Identity lenses are evidence-backed only: stated occupation,
participation, or wins, never inferred race, gender, or sexual
orientation, and no browse-people-by-identity surface. Candidates
already credited in any sector were dropped, not double-counted.

ClinicalTrials.gov facility field for trials starting 2025 to 2026,
pages 61 to 67 at pageSize 1000, 22,996 new facility credits,
carrying the stated location country from the registry record
(country never guessed, region left not stated rather than inferred
from country). A facility credit is a trial site credit, not lead
sponsor or investigator credit. Open Library work-author fields at
shallow subject offsets 102,000 to 112,000, 16,035 new credits,
catalog language tags and original titles kept. Same licenses and
attribution rules as the slices above.

Catalog: 4,510,934 credits across 3,510,758 records. Zero duplicate
claims corpus-wide. A region is never guessed from a name.

ClinicalTrials.gov facility field for trials starting 2022, 2023,
and 2024, complete year slices at pageSize 1000, 469,535 new
facility credits carrying the stated location country (country
never guessed, region left not stated rather than inferred from
country). A facility credit is a trial site credit, not lead
sponsor or investigator credit. Open Library work-author fields at
shallow subject offsets 114,000 to 124,000, 15,554 new credits,
catalog language tags and original titles kept. Wikidata cited
occupation statements (P106 with a reference node) for thin
sectors, 8,314 new credits. Met Open Access constituents from
objects 180,500 onward, partial slice, 6,879 new credits with
attribution wording preserved. Crossref bounded culture slices
(musicology, film studies, fashion studies, theatre studies; 1,000
works per term, works with more than 20 authors skipped whole),
4,069 new credits. MusicBrainz CC0 core recording artist credits,
2024 month partitions, partial, 1,038 new credits. Same licenses
and attribution rules as the slices above.

Catalog: 5,016,323 credits across 3,989,419 records. Zero duplicate
claims corpus-wide. A region is never guessed from a name.

Coverage tranche, Jan. 1, 2027: clean prep only. Wikidata stated
relations and occupation statements for thin countries and thin
sectors, Open Library and Internet Archive catalog metadata for
minority, Indigenous, and historical languages and for beauty and
food subjects, and publisher RSS headline, byline, date, and link
metadata only, with no article bodies fetched and no paywall bypass.
96,814 new credits merged after dedupe against the full corpus; one
fictional-universe row excluded. The flagged pools whose country
field means birthplace, filming country, or catalog place subject
(about 38.4k rows) were not merged. Country and language are credited
only as stated in the cited field; identity is never inferred. Same
licenses and attribution rules as the slices above.

Catalog: 5,113,137 credits across 4,079,827 records. Zero duplicate
claims corpus-wide. A region is never guessed from a name.

Evening tranche, Jan. 1, 2027: ClinicalTrials.gov facility field for
trials starting 2025 to 2026, pages 68 to 75 at pageSize 1000,
26,469 new facility credits carrying the stated location country
(country never guessed, region left not stated rather than inferred
from country). A facility credit is a trial site credit, not lead
sponsor or investigator credit. Open Library catalog author and
translator fields under food and agriculture subjects at offsets
800 to 1,500 and additional beauty subjects (makeup, hairdressing,
perfume, skin care, and related subjects) at offsets 0 to 700,
14,795 new credits after an any-sector overlap filter dropped
8,754 candidates already credited in some sector; catalog language
tags and original titles kept, country never guessed. Same licenses
and attribution rules as the slices above. Live GitHub links updated
to the renamed public repository, ladidaix/culture-credit-check.

Catalog: 5,154,401 credits across 4,118,988 records. Zero duplicate
claims corpus-wide. A region is never guessed from a name.

Overnight tranche, Jan. 2, 2027: base corpus 5,280,052 credits across
4,230,330 records after the Jan. 1 international language tranche
(see docs/INTERNATIONAL-LANGUAGE-TRANCHE-2027-01-01.md).
ClinicalTrials.gov facility field for trials starting 2025 to 2026,
pages 76 to 83 at pageSize 1000, 24,648 new facility credits carrying
the stated location country (country never guessed, region left not
stated rather than inferred from country). A facility credit is a
trial site credit, not lead sponsor or investigator credit. Open
Library catalog author fields under food and agriculture subjects at
offsets 1,600 to 2,300 and beauty subjects at offsets 800 to 1,500,
14,698 new credits after an any-sector overlap filter dropped 3,132
candidates already credited in some sector; catalog language tags and
original titles kept, country never guessed. Beauty gained only 2 of
those credits; its book-subject pool is effectively exhausted. Same
licenses and attribution rules as the slices above.

Catalog: 5,319,425 credits across 4,268,039 records. Zero duplicate
claims corpus-wide. A region is never guessed from a name.

Morning tranche, Jan. 2, 2027: corpus re-sharded from 64 to 128
ingested shards. ClinicalTrials.gov facility field: trials starting
2025 to 2026 closed at page 83 at pageSize 1000 (no further page);
trials starting 2021, pages 1 to 6, 27,850 new facility credits
carrying the stated location country (country never guessed, region
left not stated rather than inferred from country). A facility
credit is a trial site credit, not lead sponsor or investigator
credit. Open Library catalog author and translator fields under food
and agriculture subjects at offsets 2,400 to 3,100 and games,
internet culture, and climate and environment subjects at offsets 0
to 700, 26,106 new credits after an any-sector overlap filter
dropped 3,124 candidates already credited in some sector; catalog
language tags and original titles kept, country never guessed. Same
licenses and attribution rules as the slices above.

Catalog: 5,373,381 credits across 4,320,727 records. Zero duplicate
claims corpus-wide. A region is never guessed from a name.
