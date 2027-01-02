# Taxonomy expansion: 25 live sectors to a 48-sector target

Owner direction, Jan. 1, 2027: 25 sectors is small for the whole world.
More sectors, about ten subsectors each, with the granularity people
recognize from Google, YouTube ads, and social interest pickers, while
keeping search first and the homepage uncluttered.

## What shipped in this pass

- Every live sector now names exactly ten subsectors (250 total), up
  from at most eight. Fashion and beauty stay separate.
- Browse lists twenty-three expansion sectors on the roadmap, ten
  subsectors each, labeled "Roadmap, corpus thin" with no counts.
  Live 25 plus roadmap 23 is a 48-sector, 480-subsector target.
- Each roadmap sector maps to the live parent sector that holds its
  records today (`parentLane` in `src/lib/taxonomy.ts`), so nothing is
  orphaned and no record, ID, or URL changes.
- Local and international stay geographic hubs, not sectors.
- The homepage is unchanged: search first, no sector wall.

## Why this shape, from the reference taxonomies

- IPTC Media Topics, the newsroom standard, keeps only 17 top-level
  topics but about 1,200 terms under them across five levels, with
  permanent concept IDs and retired terms kept readable. Lesson:
  granularity lives below the top level, and IDs never get deleted.
  Culture Credit Check follows that: stable lane slugs, aliases for
  old slugs, roadmap sectors promoted only with real corpus.
- Library of Congress Classification divides knowledge into 21 main
  classes with hundreds of subclasses. Lesson: a small, memorable top
  level is normal for serious systems; depth is in the subclasses.
  Our 25 live sectors already exceed both top levels, so the honest
  expansion is ten named subsectors each plus promoted splits, not a
  giant flat list nobody can browse.
- Google and YouTube ads granularity is mostly audience segments
  (affinity, in-market, life events, detailed demographics) layered
  over a modest set of content topics. Lesson: copy the layering, not
  the ad targeting. For us the layers are sector, subsector, then
  facets that already exist or are planned: country, language, role,
  source class, and Sourced, Conflicting, or Missing. A journalist
  narrowing by sector plus country plus language gets YouTube-ads
  granularity without 500 top-level sectors.
- Social interest pickers feel granular because they are searchable
  and faceted, not because the top level is huge. Browse search
  already matches sector and subsector labels; subsector labels now
  carry the everyday words people type, like sneakers, childcare,
  wildfires, and podcasts.

## The 23 roadmap sectors and their live parents

Photography and visual media, and museums, heritage, and archives
(parent: art, design, and architecture). Language and linguistics, and
history and biography (books). Geography, maps, and place, and home,
DIY, and lifestyle (housing and cities). Weather, disasters, and
emergencies, energy and utilities, and animals, pets, and nature
(climate and environment). Conflict, war, and peace, society and
demographics, and military and defense (politics and government).
People and public life (internet culture). Family, parenting, and
relationships, and mental health and wellness (health and medicine).
Money and personal finance, nonprofits, philanthropy, and social
good, and consumer products and retail (business and economy).
Transportation and mobility (travel and hospitality). Space and
astronomy (science and space). Law and the legal system, and public
safety and emergency services (crime and courts). Engineering,
construction, and manufacturing (technology and AI).

These splits name the gaps IPTC and Library of Congress both carry
that the 25 compressed: weather, conflict, society, human interest,
law apart from crime, military, geography, history, and language.

## Migration plan, IDs and URLs preserved

1. Now: roadmap sectors are browse-only labels mapped to live parents.
   Search, record IDs, lane slugs, and URLs are untouched. Old slugs
   (`science-health`, `local-community`, `world`) stay aliases.
2. Promotion rule: a roadmap sector becomes a live lane only when its
   own sourced corpus slice clears the same bar every live lane
   clears in tests (over 1,000 credits, reconciled counts, live-news
   feeds checked, scope and guide copy updated in the same commit).
   No empty sector ever shows a count it has not earned.
3. On promotion, records move by explicit mapping from the parent
   lane, record IDs stay identical, the parent slug keeps working as
   an alias or division, and counts reconcile before push. Subsector
   slugs, when they become URLs, derive from labels once and then
   freeze, IPTC-style: renamed labels keep the old slug as an alias,
   retired subsectors stay readable.
4. Facets before more top levels: country, language (including dead
   and rare languages, original titles kept, language tagged, never
   guessed), role, and source class are filters across every sector,
   which is where international and other-language growth shows up
   without multiplying sectors per country.
5. Panel check before the first promotion batch, and before any
   public claim stronger than "twenty-five sectors and counting"
   plus the labeled roadmap.

## Honest limits

- Roadmap sectors have no separate counts yet; their records sit in
  the parent sector counts. Browse says so.
- Ten subsectors per sector is a naming floor, not coverage proof.
  Thin sectors (beauty first, then food) still need corpus depth, and
  international and other-language share is a corpus target, not a
  taxonomy claim.

## Jan. 2, 2027 pass: twelve subsectors, facets, promotion audit

Owner direction: keep building sectors and subsectors, Google for
journalists. Live sectors now name twelve subsectors each (300 total).
The two added per sector use deadline search language: full credits,
liner notes, and personnel; who directed, wrote, and produced it;
original source and first report; charges, verdicts, and outcomes;
owners, executives, and filings; and similar who-did-what phrasing.

Facets now show in browse and layer over every sector: country and
region, language, role, source class, Sourced/Conflicting/Missing
label, and year. Values come only from stated source fields.

Promotion audit, Jan. 2, 2027, by stated record type in the corpus.
Slices over 1,000 credits, still inside parent counts, no new claim:
photography and visual media about 37,162 credits (photograph and
photographer types); law and the legal system about 51,524 (legal
professional and legal case); transportation and mobility about
14,707 (railway station, airport, airline, ship, and related types,
mostly in travel and hospitality); money and personal finance about
9,549; consumer products and retail about 4,804 (recall types);
weather, disasters, and emergencies about 1,939; museums, heritage,
and archives about 1,733. Below the bar by type alone: animals, pets,
and nature about 854; energy and utilities about 312; history and
biography about 332; space and astronomy about 32 by type, because
space records sit under scholarly and researcher types.

No roadmap sector was promoted in this pass. The locked rule stands:
panel check before the first promotion batch and before any claim
stronger than twenty-five sectors and counting plus the labeled
roadmap. Photography and law are the first promotion candidates for
that panel, with explicit record mapping, IDs unchanged, parent slug
kept as alias, live-news feeds checked, and counts reconciled.
