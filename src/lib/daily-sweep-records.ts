import type { Lane, MusicRecord, Source, SourceClass } from "@/lib/record-logic";

/**
 * Daily source sweep records, Dec 27, 2026. One record per lane for the
 * most important news of Dec 26-27, 2026, each credit sourced to
 * legitimate news, peer-reviewed research, a primary or official record,
 * or an open catalog. No social posts as answers. Every source carries
 * its label, class, reference, URL, and the Dec 27, 2026 accessed date.
 * Dedupe key is lane, source page, role, and maker; none of these
 * source pages was already in the corpus, so zero duplicate claims.
 * A region is stated only where the source states a country.
 */
const ACCESSED = "2026-12-27";
const REPORT: SourceClass = "on-the-record-interview";
const PARTY: SourceClass = "interested-party-statement";
const COURT: SourceClass = "court-document";
const OFFICIAL: SourceClass = "official-credit-metadata";
const CATALOG: SourceClass = "open-catalog";

function src(label: string, sourceClass: SourceClass, url: string, reference: string): Source {
  return { label, reference, url, sourceClass, accessed: ACCESSED };
}

type CreditDraft = { role: string; maker: string; detail?: string; source: Source };

function daily(
  id: string,
  lane: Lane,
  region: string,
  country: string,
  title: string,
  artist: string,
  year: number,
  type: string,
  credits: CreditDraft[],
  note: string,
): MusicRecord {
  return {
    id: `daily-2026-12-27-${id}`,
    lane,
    region,
    country,
    title,
    artist,
    year,
    type,
    kind: "control",
    credits: credits.map((c, i) => ({
      id: `daily-2026-12-27-${id}-${i + 1}`,
      role: c.role,
      confidence: "sourced" as const,
      maker: c.maker,
      ...(c.detail ? { detail: c.detail } : {}),
      source: c.source,
    })),
    notes: [{ text: note }],
  };
}

export const DAILY_SWEEP: MusicRecord[] = [
  daily(
    "music-girljunk-mixtape",
    "music",
    "North America",
    "United States",
    "GIRLJUNK MIXTAPE",
    "Doja Cat",
    2026,
    "Mixtape",
    [
      {
        role: "Performer",
        maker: "Doja Cat",
        source: src(
          "Hypebeast",
          REPORT,
          "https://hypebeast.com/2026/12/doja-cat-girljunk-mixtape-leaked-songs-stream",
          "Surprise release Dec 26, 2026 through RCA Records, 20 tracks, No. 2 on Apple Music US Top Albums Dec 27",
        ),
      },
      {
        role: "Performer",
        maker: "Sully10x",
        detail: "guest on chrome hearts, the only guest credit",
        source: src(
          "Hypebeast",
          REPORT,
          "https://hypebeast.com/2026/12/doja-cat-girljunk-mixtape-leaked-songs-stream",
          "Only song with a guest credit, Sully10x on chrome hearts",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. A vault collection of leaks, not a studio album. Full producer and songwriter credits are not established this pass.",
  ),
  daily(
    "internet-culture-meta-teen-standard",
    "internet-culture",
    "North America",
    "United States",
    "Instagram and Facebook teen scroll-break reminders",
    "Meta",
    2026,
    "Platform policy",
    [
      {
        role: "Developer",
        maker: "Meta",
        source: src(
          "Meta Newsroom",
          PARTY,
          "https://about.fb.com/news/2026/12/introducing-strongest-standard-teens-instagram-and-facebook/",
          "Rollout announced Dec 16, 2026, scroll-break reminders for US teens, fully in effect in participating states by end of December",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. This is Meta's own statement of its rollout and its call for TikTok and YouTube to join. Whether the other platforms join is not established by this source.",
  ),
  daily(
    "books-the-calamity-club",
    "books",
    "Global / not stated",
    "",
    "The Calamity Club",
    "Kathryn Stockett",
    2026,
    "Book",
    [
      {
        role: "Author",
        maker: "Kathryn Stockett",
        source: src(
          "Open Library",
          CATALOG,
          "https://openlibrary.org/works/OL45732307W",
          "Catalog author field, first published 2026",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. The book led the hardcover fiction bestseller reporting for the list dated Dec 27, 2026. The catalog record states no country, so none is claimed.",
  ),
  daily(
    "tv-film-jumanji-open-world",
    "tv-film",
    "North America",
    "United States",
    "Jumanji: Open World",
    "Jake Kasdan",
    2026,
    "Film",
    [
      {
        role: "Director",
        maker: "Jake Kasdan",
        source: src(
          "TheWrap",
          REPORT,
          "https://www.thewrap.com/creative-content/movies/avengers-doomsday-saturday-christmas-box-office/",
          "Final chapter in Jake Kasdan's trilogy, $25.8 million opening day Dec 25, 2026, weekend figures are estimates",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. Christmas weekend grosses in the source are Saturday estimates, not final actuals. Cast credits are not established this pass.",
  ),
  daily(
    "fashion-new-look-vision-group",
    "fashion",
    "Europe",
    "France",
    "New Look Vision Group acquisition agreement",
    "EssilorLuxottica",
    2026,
    "Fashion house or brand",
    [
      {
        role: "Operator",
        maker: "EssilorLuxottica",
        source: src(
          "EssilorLuxottica",
          PARTY,
          "https://www.essilorluxottica.com/en/newsroom/press-releases/new-look-vision-group-in-north-america/",
          "Signed agreement announced Dec 24, 2026, closing expected second half of 2027, price not disclosed",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. The agreement is signed, not closed. Eyewear sits in the fashion sector here as a luxury optical retailer, per the announcement.",
  ),
  daily(
    "beauty-shiseido-shanghai-factory",
    "beauty",
    "Asia",
    "China",
    "Shiseido Shanghai Factory end of production",
    "Shiseido Company, Limited",
    2026,
    "Beauty brand or house",
    [
      {
        role: "Operator",
        maker: "Shiseido Company, Limited",
        source: src(
          "Shiseido Company, Limited",
          PARTY,
          "https://corp.shiseido.com/en/news/detail.html?n=00000000004262",
          "Decision Dec 4, 2026, production ends end of December 2026, China Innovation Center relocates in Shanghai in second half of 2027",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. Production ends this month. Job-loss figures are not in the company notice, so none are claimed.",
  ),
  daily(
    "politics-serbia-presidential-election",
    "politics-government",
    "Europe",
    "Serbia",
    "2026 Serbian presidential election",
    "Radomir Saičić",
    2026,
    "Election",
    [
      {
        role: "Politician",
        maker: "Radomir Saičić",
        detail: "candidate, student-backed",
        source: src(
          "Reuters via BusinessWorld",
          REPORT,
          "https://bworldonline.com/world/2026/12/27/803290/serbia-to-choose-a-president-in-vote-overshadowed-by-deadly-munitions-plant-explosion/",
          "Voting Dec 27, 2026, polls close 8 p.m., first preliminary results expected after 9 p.m.",
        ),
      },
      {
        role: "Politician",
        maker: "Ivica Dačić",
        detail: "candidate",
        source: src(
          "Reuters via BusinessWorld",
          REPORT,
          "https://bworldonline.com/world/2026/12/27/803290/serbia-to-choose-a-president-in-vote-overshadowed-by-deadly-munitions-plant-explosion/",
          "Three-candidate ballot, Dec 27, 2026",
        ),
      },
      {
        role: "Politician",
        maker: "Bogoljub Karić",
        detail: "candidate",
        source: src(
          "Reuters via BusinessWorld",
          REPORT,
          "https://bworldonline.com/world/2026/12/27/803290/serbia-to-choose-a-president-in-vote-overshadowed-by-deadly-munitions-plant-explosion/",
          "Three-candidate ballot, Dec 27, 2026",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026, before polls closed. No winner is claimed. A candidate needs more than half the votes cast to win in the first round.",
  ),
  daily(
    "science-health-llm-medical-advice",
    "health-medicine",
    "North America",
    "United States",
    "Abandonment of safe medical advice by large language models under patient resistance",
    "Aakash Reddy",
    2026,
    "Scholarly article",
    [
      {
        role: "Author",
        maker: "Aakash Reddy",
        detail: "first author, Weill Cornell Medicine",
        source: src(
          "Science",
          OFFICIAL,
          "https://www.science.org/doi/full/10.1126/science.ael6556",
          "Peer-reviewed article published Dec 24, 2026, check the venue and any corrections before citing",
        ),
      },
      {
        role: "Author",
        maker: "Pranav Rajpurkar",
        detail: "lead author, Harvard Medical School",
        source: src(
          "Science",
          OFFICIAL,
          "https://www.science.org/doi/full/10.1126/science.ael6556",
          "Peer-reviewed article published Dec 24, 2026, 13 models tested in scripted conversations",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. Simulated patients and short conversations. The full author list is not established this pass, and model makers dispute how far the result carries to consumer products.",
  ),
  daily(
    "business-china-industrial-profits",
    "business-economy",
    "Asia",
    "China",
    "China industrial profits, January to November 2026",
    "National Bureau of Statistics of China",
    2026,
    "Economic report",
    [
      {
        role: "Operator",
        maker: "National Bureau of Statistics of China",
        source: src(
          "Reuters",
          REPORT,
          "https://www.reuters.com/markets/asia/chinas-industrial-profits-rise-148-january-november-2026-12-27/",
          "Industrial profits up 14.8 percent in January to November 2026, official data reported Dec 27, 2026",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. Figures cover firms with annual revenue of at least 20 million yuan from main operations.",
  ),
  daily(
    "climate-queensland-tropical-cyclone",
    "climate-environment",
    "Oceania",
    "Australia",
    "Tropical cyclone off Queensland, December 2026",
    "Bureau of Meteorology",
    2026,
    "Weather event",
    [
      {
        role: "Operator",
        maker: "Bureau of Meteorology",
        source: src(
          "Reuters",
          REPORT,
          "https://www.reuters.com/business/environment/tropical-cyclone-brewing-off-australias-queensland-state-2026-12-26/",
          "Tropical low about 500 km north of Cairns, expected to intensify Dec 27, 2026 and make landfall early Dec 28",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. Strength at landfall was a forecast in the source, Category 2 and possibly Category 3, not a settled result.",
  ),
  daily(
    "technology-sk-hynix-hbm4e",
    "technology-ai",
    "Asia",
    "South Korea",
    "SK hynix eight-layer HBM4E chips",
    "SK hynix",
    2026,
    "Hardware",
    [
      {
        role: "Developer",
        maker: "SK hynix",
        source: src(
          "Reuters",
          REPORT,
          "https://www.reuters.com/world/asia-pacific/sk-hynix-starts-hbm4e-chip-production-samsung-rivalry-intensifies-2026-12-27/",
          "Mass production started, announced Dec 27, 2026, supply timing to major customers not specified",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. Performance and power figures are company claims. Volume timing depends on customer qualification.",
  ),
  daily(
    "education-blackboard-lms-outage",
    "education",
    "Global / not stated",
    "",
    "Blackboard LMS global service interruption",
    "Blackboard Inc.",
    2026,
    "Learning platform",
    [
      {
        role: "Operator",
        maker: "Blackboard Inc.",
        source: src(
          "Blackboard status page",
          PARTY,
          "https://status.blackboard.com/incidents/c35ypdd8l8zq",
          "Taken offline Dec 26, 2026 at 04:47 EST over a security incident, still unavailable at the Dec 26 evening update",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. Cause, attacker, and whether student or staff data was accessed are not established in the official notice.",
  ),
  daily(
    "crime-courts-talbott-v-united-states",
    "crime-courts",
    "North America",
    "United States",
    "Talbott v. United States, memorandum opinion and order denying stay",
    "Ana C. Reyes",
    2026,
    "Legal case",
    [
      {
        role: "Judge",
        maker: "Ana C. Reyes",
        source: src(
          "U.S. District Court for the District of Columbia",
          COURT,
          "https://storage.courtlistener.com/recap/gov.uscourts.dcd.276845/gov.uscourts.dcd.276845.209.0.pdf",
          "Document 209, filed Dec 26, 2026, No. 25-cv-240, motion to stay pending appeal denied",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. The injunction covers the named plaintiffs. Appeals were still pending, so the final outcome is not claimed.",
  ),
  daily(
    "sports-cooper-flagg-41-15",
    "sports",
    "North America",
    "United States",
    "Dallas Mavericks 117, Phoenix Suns 109, December 26, 2026",
    "Cooper Flagg",
    2026,
    "Basketball game",
    [
      {
        role: "Athlete",
        maker: "Cooper Flagg",
        detail: "41 points and 15 assists, youngest NBA player with a 40-point, 15-assist game",
        source: src(
          "Reuters",
          REPORT,
          "https://www.reuters.com/sports/basketball/cooper-flagg-pours-41-points-mavericks-surge-past-suns--flm-2026-12-27/",
          "Game played Dec 26, 2026 in Dallas",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. One game record, not a season claim.",
  ),
  daily(
    "local-celebrate-kwanzaa-brooklyn",
    "journalism-media-advertising",
    "North America",
    "United States",
    "Celebrate Kwanzaa festival, Brooklyn Children's Museum",
    "Brooklyn Children's Museum",
    2026,
    "Festival",
    [
      {
        role: "Creator",
        maker: "Brooklyn Children's Museum",
        detail: "host, 19th annual festival Dec 26-30, 2026",
        source: src(
          "Brooklyn Children's Museum",
          PARTY,
          "https://www.brooklynkids.org/wp-content/uploads/2026/12/PRESS-RELEASE-Celebrate-Kwanzaa-December-2026.pdf",
          "Festival announcement Dec 1, 2026, presented with Asase Yaa Cultural Arts Foundation",
        ),
      },
      {
        role: "Creator",
        maker: "Asase Yaa Cultural Arts Foundation",
        detail: "presenting partner",
        source: src(
          "Brooklyn Children's Museum",
          PARTY,
          "https://www.brooklynkids.org/wp-content/uploads/2026/12/PRESS-RELEASE-Celebrate-Kwanzaa-December-2026.pdf",
          "Presented with Asase Yaa Cultural Arts Foundation, Dec 26-30, 2026",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. Everyday life and community record. The festival marks 60 years of Kwanzaa.",
  ),
  daily(
    "world-congo-ebola-death-toll",
    "health-medicine",
    "Africa",
    "Democratic Republic of the Congo",
    "Ebola outbreak in the Democratic Republic of Congo, death toll passes 7,000",
    "Democratic Republic of Congo health ministry",
    2026,
    "Outbreak report",
    [
      {
        role: "Operator",
        maker: "Democratic Republic of Congo health ministry",
        detail: "government data reported Dec 26, 2026",
        source: src(
          "Reuters",
          REPORT,
          "https://www.reuters.com/business/healthcare-pharmaceuticals/congo-ebola-death-toll-surpasses-7000-government-data-shows-2026-12-26/",
          "Death toll surpassed 7,000, government data showed Dec 26, 2026",
        ),
      },
    ],
    "Daily sweep Dec 27, 2026. A running outbreak count from government data, not a final toll.",
  ),
];

/**
 * Daily source sweep records, Dec 29, 2026. One record per lane for the
 * most important news of Dec 28-29, 2026 across the sixteen sweep
 * categories, mapped to current sectors: local and community lives in
 * journalism, media, and advertising, world in politics and government,
 * and science and health is covered by science and space this pass.
 * Every credit is sourced to legitimate news, a primary or official
 * record, or an open catalog. No social posts as answers, no SEO or AI
 * content farms. Holiday-thin lanes (books, fashion, beauty, crime and
 * courts) say so in their notes. The China draft AI law is sourced to
 * the Xinhua report on CCTV English, not to a content-farm reprint.
 * Dedupe key
 * is lane, source page, role, and maker; none of these source pages was
 * already in the corpus, so zero duplicate claims.
 */
const ACCESSED_29 = "2026-12-29";

function src29(label: string, sourceClass: SourceClass, url: string, reference: string): Source {
  return { label, reference, url, sourceClass, accessed: ACCESSED_29 };
}

function daily29(
  id: string,
  lane: Lane,
  region: string,
  country: string,
  title: string,
  artist: string,
  year: number,
  type: string,
  credits: CreditDraft[],
  note: string,
): MusicRecord {
  return {
    id: `daily-2026-12-29-${id}`,
    lane,
    region,
    country,
    title,
    artist,
    year,
    type,
    kind: "control",
    credits: credits.map((c, i) => ({
      id: `daily-2026-12-29-${id}-${i + 1}`,
      role: c.role,
      confidence: "sourced" as const,
      maker: c.maker,
      ...(c.detail ? { detail: c.detail } : {}),
      source: c.source,
    })),
    notes: [{ text: note }],
  };
}

export const DAILY_SWEEP_DEC29: MusicRecord[] = [
  daily29(
    "music-frank-ocean-untitled-song",
    "music",
    "Global / not stated",
    "",
    "Untitled song (Frank Ocean, shared Dec 27, 2026)",
    "Frank Ocean",
    2026,
    "Song",
    [
      {
        role: "Performer",
        maker: "Frank Ocean",
        source: src29(
          "NME",
          REPORT,
          "https://www.nme.com/news/music/frank-ocean-returns-with-rare-new-song-featuring-taylor-russell-3979948",
          "NME, published Dec 28, 2026, reports Frank Ocean shared the previously unheard track on Dec 27, 2026, singing in the accompanying footage",
        ),
      },
      {
        role: "Performer",
        maker: "Taylor Russell",
        detail: "voicemail-style contribution credited as Taylor",
        source: src29(
          "NME",
          REPORT,
          "https://www.nme.com/news/music/frank-ocean-returns-with-rare-new-song-featuring-taylor-russell-3979948",
          "NME, published Dec 28, 2026, reports the track opens with a voicemail-style contribution credited as Taylor, with sources confirming Taylor Russell to Rolling Stone",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. No official title, streaming release, songwriting, or production credits are established this pass.",
  ),
  daily29(
    "internet-culture-claude-fraud-test-removal",
    "internet-culture",
    "Global / not stated",
    "",
    "Removing a fraud prevention test from Claude",
    "Anthropic",
    2026,
    "Platform policy",
    [
      {
        role: "Developer",
        maker: "Anthropic",
        source: src29(
          "Claude Help Center",
          PARTY,
          "https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude",
          "Anthropic's own help page, updated Dec 29, 2026, states it ran a Claude Desktop fraud-prevention test Dec 15-27, 2026, turned it off for all users, is deleting collected information, and updated Claude Desktop to remove the inactive code",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. This is Anthropic's own statement. The full technical capability of the removed code and whether any individual account was included are not independently established.",
  ),
  daily29(
    "books-the-good-earth-public-domain-2027",
    "books",
    "North America",
    "United States",
    "The Good Earth",
    "Pearl S. Buck",
    1931,
    "Book",
    [
      {
        role: "Author",
        maker: "Pearl S. Buck",
        source: src29(
          "Duke University School of Law Center for the Study of the Public Domain",
          CATALOG,
          "https://cspd.law.duke.edu/publicdomainday/2027",
          "Duke Public Domain Day 2027 page states works from 1931 enter the US public domain on Jan 1, 2027, and lists Pearl S. Buck's best seller The Good Earth among the literary highlights",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. Books was holiday-thin Dec 28-29, so the sweep took the imminent Jan 1, 2027 public-domain entry. The book was not yet in the US public domain on Dec 29, 2026, and Duke covers US law only, so status elsewhere is not established.",
  ),
  daily29(
    "tv-film-avengers-doomsday-second-weekend",
    "tv-film",
    "North America",
    "",
    "Avengers: Doomsday",
    "Robert Downey Jr.",
    2026,
    "Film",
    [
      {
        role: "Cast member",
        maker: "Robert Downey Jr.",
        detail: "as Doctor Doom",
        source: src29(
          "USA TODAY",
          REPORT,
          "https://www.usatoday.com/story/entertainment/movies/2026/12/27/avengers-doomsday-second-weekend-box-office/93388748007/",
          "USA TODAY reports studio estimates released Dec 27, 2026, showing Avengers: Doomsday held No. 1 with $118 million in North American theaters in its second weekend and brought back Robert Downey Jr. as Doctor Doom",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. Grosses are studio estimates, not final audited figures. Directing, writing, and producing credits are not established this pass.",
  ),
  daily29(
    "fashion-bhv-marais-closure",
    "fashion",
    "Europe",
    "",
    "Permanent closure of BHV Marais and BHV Parly 2",
    "François-Xavier Ruel",
    2026,
    "Department-store closure",
    [
      {
        role: "Founder",
        maker: "François-Xavier Ruel",
        source: src29(
          "ÉPURE",
          REPORT,
          "https://epuremagazine.com/article/bhv-marais-closes-after-170-years/",
          "ÉPURE reported Dec 29, 2026, that Ruel opened the shop that became Bazar de l'Hôtel de Ville in 1856 and that BHV Marais closed for the last time on Dec 27, 2026",
        ),
      },
      {
        role: "Chairperson",
        maker: "Karl-Stéphane Cottendin",
        source: src29(
          "ÉPURE",
          REPORT,
          "https://epuremagazine.com/article/bhv-marais-closes-after-170-years/",
          "ÉPURE reported Dec 29, 2026, identifying Cottendin as chairman and stating about 650 employees were affected across the Marais and Parly 2 sites",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. Fashion was holiday-thin; the closure occurred Dec 27 and was reported Dec 28-29. Liquidation had not been formally ordered; the Paris Economic Activities Court was due to rule Jan 11, 2027.",
  ),
  daily29(
    "beauty-fda-shark-cryoglow-evaluation",
    "beauty",
    "North America",
    "United States",
    "FDA evaluation of safety concerns with Shark CryoGlow and Shark CryoGlow Plus LED face masks",
    "SharkNinja Operating LLC",
    2026,
    "Beauty-device safety communication",
    [
      {
        role: "Creator",
        maker: "SharkNinja Operating LLC",
        source: src29(
          "U.S. Food and Drug Administration",
          OFFICIAL,
          "https://www.fda.gov/medical-devices/safety-communications/evaluation-safety-concerns-shark-cryoglow-and-shark-cryoglow-plus-led-face-masks-fda-safety",
          "FDA safety communication issued Dec 22, 2026, identifies the Shark CryoGlow and Shark CryoGlow Plus LED face masks as products by SharkNinja Operating LLC and states the FDA is evaluating reports of eye damage, vision changes, skin burns and blisters, scarring, and skin discoloration",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. Beauty was holiday-thin; the FDA communication issued Dec 22 with Dec 28 reporting. The FDA does not establish the masks caused the reported complications, how often they may occur, or that the products were recalled.",
  ),
  daily29(
    "politics-us-strikes-havana-congress",
    "politics-government",
    "North America",
    "Cuba",
    "United States military strikes on Havana and congressional response",
    "Donald Trump",
    2026,
    "Military strike and government response",
    [
      {
        role: "Politician",
        maker: "Donald Trump",
        source: src29(
          "USA TODAY",
          REPORT,
          "https://www.usatoday.com/story/news/politics/2026/12/28/us-military-strikes-cuba-congress/93394481007/",
          "USA TODAY reported Dec 28, 2026, that Trump announced just after 2 a.m. on Dec 28 that the US military had launched precision strikes aimed at Cuba's alleged drone and missile arsenal",
        ),
      },
      {
        role: "Politician",
        maker: "Hakeem Jeffries",
        source: src29(
          "USA TODAY",
          REPORT,
          "https://www.usatoday.com/story/news/politics/2026/12/28/us-military-strikes-cuba-congress/93394481007/",
          "USA TODAY reported Dec 28, 2026, that incoming House Speaker Hakeem Jeffries said no evidence justifying the strike had been presented to Congress or the American people and that the House would act to stop further military action",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. The claim that Cuba was assembling attack drones at the struck facility is not independently established; Cuba's president denied it.",
  ),
  daily29(
    "science-artemis-iii-sls-rollout",
    "science-space",
    "North America",
    "",
    "Artemis III SLS short stack rollout to Launch Pad 39B",
    "NASA",
    2026,
    "Spaceflight hardware rollout",
    [
      {
        role: "Developer",
        maker: "NASA",
        source: src29(
          "NASA",
          OFFICIAL,
          "https://www.nasa.gov/blogs/missions/2026/12/28/artemis-iii-sls-short-stack-rolls-to-pad-for-tanking-test/",
          "NASA reported Dec 28, 2026, that its Artemis III Space Launch System short stack, core stage and solid rocket boosters without upper stage or Orion, began rolling to Launch Pad 39B at Kennedy Space Center shortly after 6 a.m. EST on Dec 28",
        ),
      },
      {
        role: "Author",
        maker: "Laura Aguiar",
        source: src29(
          "NASA",
          OFFICIAL,
          "https://www.nasa.gov/blogs/missions/2026/12/28/artemis-iii-sls-short-stack-rolls-to-pad-for-tanking-test/",
          "NASA's Dec 28, 2026 rollout post credits Laura Aguiar as its author",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. Only the Dec 28 rollout and planned tanking-test preparations are established, not a completed tanking test or a launch.",
  ),
  daily29(
    "business-us-futures-yields-dec29",
    "business-economy",
    "North America",
    "United States",
    "US stock futures slip as AI trade and Cuba jitters persist; yields jump",
    "Jensen Huang",
    2026,
    "Markets report",
    [
      {
        role: "Chief executive officer",
        maker: "Jensen Huang",
        detail: "of Nvidia",
        source: src29(
          "Reuters",
          REPORT,
          "https://www.reuters.com/business/us-stock-futures-slip-ai-trade-cuba-jitters-persist-yields-jump-2026-12-29/",
          "Reuters reported Dec 29, 2026, that Nvidia was flat in premarket trading and faced greater scrutiny over export controls, identifying Jensen Huang as its CEO",
        ),
      },
      {
        role: "Business professional",
        maker: "Ed Yardeni",
        source: src29(
          "Reuters",
          REPORT,
          "https://www.reuters.com/business/us-stock-futures-slip-ai-trade-cuba-jitters-persist-yields-jump-2026-12-29/",
          "Reuters quoted Ed Yardeni, president of Yardeni Research, on Dec 29, 2026, saying persistent inflation was forcing the Federal Reserve to turn more hawkish and that the AI buildout was inflationary",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. The chip-export bill had not become law in this report, and holiday-thin trading limits what one session proves about the wider economy.",
  ),
  daily29(
    "climate-world-weather-attribution-2026",
    "climate-environment",
    "Global / not stated",
    "",
    "Living on a shifting baseline: Extremes, El Niño and the humanitarian cost of severe weather in 2026",
    "World Weather Attribution",
    2026,
    "Annual scientific attribution report",
    [
      {
        role: "Scientist",
        maker: "Friederike Otto",
        source: src29(
          "Le Monde",
          REPORT,
          "https://www.lemonde.fr/en/environment/article/2026/12/29/human-caused-warming-more-than-super-el-nino-drove-2026-s-climate-disasters_6815437_114.html",
          "Le Monde reported Dec 29, 2026, that World Weather Attribution published its annual report that day and quoted climatologist Friederike Otto of Imperial College London saying climate change played a major role in most events studied",
        ),
      },
      {
        role: "Scientist",
        maker: "Theodore Keeping",
        source: src29(
          "Le Monde",
          REPORT,
          "https://www.lemonde.fr/en/environment/article/2026/12/29/human-caused-warming-more-than-super-el-nino-drove-2026-s-climate-disasters_6815437_114.html",
          "Le Monde quoted Theodore Keeping, a wildfire specialist at Imperial College London, on Dec 29, 2026, saying the exceptionally strong El Niño had a much smaller overall influence on extreme weather than human-induced climate change",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. A complete author list and completed peer review for every underlying rapid-attribution study are not established.",
  ),
  daily29(
    "technology-china-draft-ai-law-first-reading",
    "technology-ai",
    "Asia",
    "China",
    "Draft Artificial Intelligence Law of China, first reading",
    "National People's Congress Standing Committee",
    2026,
    "Draft legislation",
    [
      {
        role: "Creator",
        maker: "National People's Congress Standing Committee",
        source: src29(
          "Xinhua via CCTV English",
          OFFICIAL,
          "https://big5.hmo.gov.cn/gate/big5/english.cctv.com/2026/12/28/ARTIF9JvmeHBxe352PAd5A6O261228.shtml",
          "Xinhua reported Dec 28, 2026, that a draft law on artificial intelligence was submitted to China's top legislature for its first reading on Monday, at the 26th session of the 14th National People's Congress Standing Committee",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. The draft has not been adopted, no effective date is established, and the full text with exact definitions, penalties, and compliance duties is not in this source.",
  ),
  daily29(
    "education-equity-in-idea-proposed-rescission",
    "education",
    "North America",
    "United States",
    "Proposed rescission of the Equity in IDEA significant-disproportionality regulations",
    "U.S. Department of Education",
    2026,
    "Proposed federal regulation rescission",
    [
      {
        role: "Education professional",
        maker: "Kirsten Baesler",
        source: src29(
          "Education Week",
          REPORT,
          "https://www.edweek.org/teaching-learning/trump-admin-proposes-scrapping-equity-in-idea-regulation/2026/12",
          "Education Week reported Dec 28, 2026, that Kirsten Baesler, acting assistant secretary for special education and rehabilitative services, said rescinding the regulations would empower states to use data-driven approaches, with the Federal Register notice set for Dec 29, 2026",
        ),
      },
      {
        role: "Chief executive officer",
        maker: "Denise Marshall",
        detail: "of the Council of Parent Attorneys and Advocates",
        source: src29(
          "Education Week",
          REPORT,
          "https://www.edweek.org/teaching-learning/trump-admin-proposes-scrapping-equity-in-idea-regulation/2026/12",
          "Education Week quoted Denise Marshall, CEO of the Council of Parent Attorneys and Advocates, on Dec 28, 2026, warning the department was rolling back protections for students with disabilities",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. The rescission is proposed only, with a 75-day public-comment period before the agency decides whether to proceed.",
  ),
  daily29(
    "crime-state-v-monroe-mistrial-ruling",
    "crime-courts",
    "Global / not stated",
    "",
    "State v. Monroe, attempted-murder ruling upheld despite mistrial argument",
    "Lester Monroe",
    2026,
    "Court ruling",
    [
      {
        role: "Law enforcement professional",
        maker: "Hunter Harms",
        detail: "corporal named in the attempted-murder charge",
        source: src29(
          "SDPB",
          REPORT,
          "https://www.sdpb.org/crime-courts/2026-12-29/state-supreme-court-upholds-attempted-murder-charge-despite-mistrial-argument",
          "SDPB, published Dec 29, 2026, reports the state Supreme Court unanimously upheld lower-court rulings in State v. Monroe, involving inmates Lester Monroe and Kyle Jones jointly tried for attempted first-degree murder of Corporal Hunter Harms, and held the circuit court had not abused its discretion in denying a mistrial motion",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. Crime and courts was holiday-thin for direct legitimate sources; a larger bellwether-verdict story was found only through aggregator reprints and was excluded. The deciding judges and any broader precedent are not established.",
  ),
  daily29(
    "sports-lions-giants-dec28",
    "sports",
    "North America",
    "",
    "Detroit Lions 17-10 win over New York Giants",
    "Jahmyr Gibbs",
    2026,
    "NFL regular-season game",
    [
      {
        role: "Athlete",
        maker: "Jahmyr Gibbs",
        source: src29(
          "Reuters",
          REPORT,
          "https://www.reuters.com/sports/nfl/jahmyr-gibbs-2-touchdown-outing-powers-lions-win-over-giants--flm-2026-12-29/",
          "Reuters, reporting the Monday-night game of Dec 28, 2026, states Jahmyr Gibbs rushed for 94 yards, scored two touchdowns, and led the NFL with 20 rushing touchdowns and 23 total scores as Detroit beat New York 17-10",
        ),
      },
      {
        role: "Athlete",
        maker: "Jared Goff",
        source: src29(
          "Reuters",
          REPORT,
          "https://www.reuters.com/sports/nfl/jahmyr-gibbs-2-touchdown-outing-powers-lions-win-over-giants--flm-2026-12-29/",
          "Reuters, reporting the Dec 28, 2026 game, states Jared Goff finished 24 of 32 for 275 yards and threw a 4-yard touchdown pass to Gibbs",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026. The final NFC North champion is not established; Detroit's following Sunday game at Chicago would decide it.",
  ),
  daily29(
    "local-nyc-homeless-outreach-contract",
    "journalism-media-advertising",
    "North America",
    "",
    "New York City $17.3 million emergency contract with Carter Lard for extreme-weather homeless outreach",
    "Zohran Mamdani",
    2026,
    "Municipal contract",
    [
      {
        role: "Politician",
        maker: "Zohran Mamdani",
        source: src29(
          "New York Post",
          REPORT,
          "https://nypost.com/2026/12/28/us-news/mamdani-paying-private-firm-17-3m-to-get-homeless-off-street-during-cold-spells-in-sharp-reversal-from-just-a-month-ago/",
          "The New York Post reported Dec 28, 2026, that Mayor Zohran Mamdani approved an emergency $17.3 million contract under which the Department of Homeless Services will pay Carter Lard from Dec 1, 2026 through 2029, with a potential three-year extension through 2032, to add canvassers during severe Code Blue and extreme-heat emergencies across all five boroughs",
        ),
      },
      {
        role: "Founder",
        maker: "Carter Lard",
        source: src29(
          "New York Post",
          REPORT,
          "https://nypost.com/2026/12/28/us-news/mamdani-paying-private-firm-17-3m-to-get-homeless-off-street-during-cold-spells-in-sharp-reversal-from-just-a-month-ago/",
          "The New York Post reported Dec 28, 2026, that the firm was founded by its president and chief operating officer, Carter Lard, and previously held a three-year, $11.75 million Department of Homeless Services contract from October 2023 through June 2026",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026, local and community lane. Whether outreach teams will forcibly remove people, whether the contract will reduce deaths, or whether the extension will be exercised is not established.",
  ),
  daily29(
    "world-cuba-suspends-diplomatic-relations",
    "politics-government",
    "North America",
    "Cuba",
    "Cuba suspends diplomatic relations with the United States after US strikes on Havana",
    "Miguel Díaz-Canel",
    2026,
    "Diplomatic rupture",
    [
      {
        role: "Politician",
        maker: "Miguel Díaz-Canel",
        source: src29(
          "CNN",
          REPORT,
          "https://www.cnn.com/2026/12/28/politics/us-strike-cuba-trump-hnk?cid=external-feeds_iluminar_meta",
          "CNN reported Dec 28, 2026, that Cuban President Miguel Díaz-Canel condemned the US strikes in Havana as a completely unjustified attack, denied Cuba had acquired or developed offensive weaponry to attack US territory, and said Cuba had suspended diplomatic relations with the United States and would set a deadline for US diplomats to leave",
        ),
      },
      {
        role: "Diplomat",
        maker: "Carlos Fernández de Cossio",
        source: src29(
          "CNN",
          REPORT,
          "https://www.cnn.com/2026/12/28/politics/us-strike-cuba-trump-hnk?cid=external-feeds_iluminar_meta",
          "CNN reported Dec 28, 2026, identifying Carlos Fernández de Cossio as Cuban Deputy Foreign Minister and reporting his public response of defiance following the strikes",
        ),
      },
    ],
    "Daily sweep Dec 29, 2026, world lane. An offensive Cuban drone and missile program, the legality of the strikes under international law, and the deadline for US diplomats to leave are not independently established.",
  ),
];

/**
 * Daily source sweep records, Dec 30, 2026. Eighteen records for the
 * most important news of Dec 29-30, 2026 across the sixteen sweep
 * categories plus health and medicine separately and everyday life:
 * local and community lives in journalism, media, and advertising,
 * world in politics and government, and everyday life in food and
 * agriculture. Every credit is sourced to legitimate news, peer
 * reviewed research, a primary or official record, or an open
 * catalog. No social posts as answers, no SEO or AI content farms.
 * The music record is sourced to the label release carried by PR
 * Newswire and labeled as an interested-party statement, not as
 * independent reporting. Dedupe key is lane, source page, role, and
 * maker; none of these source pages was already in the corpus, so
 * zero duplicate claims. A region is stated only where the source
 * states a country.
 */
const ACCESSED_30 = "2026-12-30";

function src30(label: string, sourceClass: SourceClass, url: string, reference: string): Source {
  return { label, reference, url, sourceClass, accessed: ACCESSED_30 };
}

function daily30(
  id: string,
  lane: Lane,
  region: string,
  country: string,
  title: string,
  artist: string,
  year: number,
  type: string,
  credits: CreditDraft[],
  note: string,
): MusicRecord {
  return {
    id: `daily-2026-12-30-${id}`,
    lane,
    region,
    country,
    title,
    artist,
    year,
    type,
    kind: "control",
    credits: credits.map((c, i) => ({
      id: `daily-2026-12-30-${id}-${i + 1}`,
      role: c.role,
      confidence: "sourced" as const,
      maker: c.maker,
      ...(c.detail ? { detail: c.detail } : {}),
      source: c.source,
    })),
    notes: [{ text: note }],
  };
}

export const DAILY_SWEEP_DEC30: MusicRecord[] = [
  daily30(
    "music-zhou-shen-shen",
    "music",
    "Asia",
    "China",
    "SHEN",
    "Zhou Shen",
    2026,
    "Album",
    [
      {
        role: "Performer",
        maker: "Zhou Shen",
        source: src30(
          "PR Newswire via The Hindu BusinessLine",
          PARTY,
          "https://www.thehindubusinessline.com/brandhub/pr-release/zhou-shen-releases-debut-all-english-album-shen-worldwide-embarking-on-a-new-musical-exploration-with-six-international-producers/article71867999.ece",
          "Label release dated Dec 29, 2026, states Chinese singer Zhou Shen released SHEN, his debut all-English album with six tracks, worldwide that day",
        ),
      },
      {
        role: "Producer",
        maker: "Cirkut",
        detail: "producer of Enough",
        source: src30(
          "PR Newswire via The Hindu BusinessLine",
          PARTY,
          "https://www.thehindubusinessline.com/brandhub/pr-release/zhou-shen-releases-debut-all-english-album-shen-worldwide-embarking-on-a-new-musical-exploration-with-six-international-producers/article71867999.ece",
          "Label release dated Dec 29, 2026, names six international producers for SHEN, Cirkut, Jason Evigan, NEVRMIND, Rob Grimaldi, Tat Tong, and Brian Lee, one per track",
        ),
      },
      {
        role: "Producer",
        maker: "Jason Evigan",
        detail: "producer of Edge of the Knife",
        source: src30(
          "PR Newswire via The Hindu BusinessLine",
          PARTY,
          "https://www.thehindubusinessline.com/brandhub/pr-release/zhou-shen-releases-debut-all-english-album-shen-worldwide-embarking-on-a-new-musical-exploration-with-six-international-producers/article71867999.ece",
          "Label release dated Dec 29, 2026, names Jason Evigan among the six producers of SHEN, alongside accomplished Chinese music professionals including Xu Wei and Zhou Tianche",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. Chart positions and streaming totals in the release are label-reported figures, not independently verified totals. Songwriting credits are not established this pass.",
  ),
  daily30(
    "internet-culture-greece-under15-social-ban",
    "internet-culture",
    "Europe",
    "Greece",
    "Greece social media ban for children under 15, effective Jan 1, 2027",
    "Dimitris Papastergiou",
    2026,
    "Platform policy",
    [
      {
        role: "Government professional",
        maker: "Dimitris Papastergiou",
        detail: "Minister of Digital Governance",
        source: src30(
          "The Business Standard",
          REPORT,
          "https://www.tbsnews.net/world/greece-set-become-first-eu-country-ban-social-media-children-under-15-1646851",
          "The Business Standard, carrying UNB and AP reporting published Dec 30, 2026, states Greece will bar social media accounts for children under 15 from Jan 1, 2027 under legislation passed in October, and quotes Digital Governance Minister Dimitris Papastergiou defending the measure",
        ),
      },
      {
        role: "Researcher",
        maker: "Athanasios Kanellopoulos",
        detail: "child and adolescent psychiatrist",
        source: src30(
          "The Business Standard",
          REPORT,
          "https://www.tbsnews.net/world/greece-set-become-first-eu-country-ban-social-media-children-under-15-1646851",
          "The Business Standard reported Dec 30, 2026, that child and adolescent psychiatrist Athanasios Kanellopoulos warned children could bypass age verification and continue using the platforms secretly",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. Platforms must verify account holders are at least 15 or turn 15 in the calendar year, with fines up to 6 percent of global revenue. Whether enforcement works in practice is not established before the Jan 1 start.",
  ),
  daily30(
    "books-what-light-breaks",
    "books",
    "North America",
    "United States",
    "What Light Breaks",
    "Falon Ballard",
    2026,
    "Book",
    [
      {
        role: "Author",
        maker: "Falon Ballard",
        source: src30(
          "Bookshop.org",
          CATALOG,
          "https://bookshop.org/p/books/what-light-breaks-falon-ballard/ce1cb1f405526ca2?ean=9780593854693",
          "Bookshop.org catalog lists What Light Breaks by Falon Ballard, published Dec 29, 2026 by G.P. Putnam's Sons, 368 pages, the second book in the Idle Reputations series",
        ),
      },
      {
        role: "Creator",
        maker: "G.P. Putnam's Sons",
        detail: "publisher",
        source: src30(
          "Bookshop.org",
          CATALOG,
          "https://bookshop.org/p/books/what-light-breaks-falon-ballard/ce1cb1f405526ca2?ean=9780593854693",
          "Bookshop.org catalog names G.P. Putnam's Sons as publisher of the Dec 29, 2026 paperback of What Light Breaks, ISBN 9780593854693",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. Books was holiday-thin; Dec 29 was the last major release day of 2026. Sales and review reception are not established this pass.",
  ),
  daily30(
    "tv-film-spider-man-brand-new-day-extended-netflix",
    "tv-film",
    "North America",
    "United States",
    "Spider-Man: Brand New Day Extended Cut on Netflix",
    "Tom Holland",
    2026,
    "Film",
    [
      {
        role: "Cast member",
        maker: "Rosario Dawson",
        detail: "as Claire Temple, restored in the extended cut",
        source: src30(
          "Polygon",
          REPORT,
          "https://www.polygon.com/spider-man-brand-new-day-extended-cut-clunky-netflix/",
          "Polygon reported Dec 29, 2026, that the Spider-Man: Brand New Day Extended Cut dropped on Netflix that day with about 10 additional minutes, the main change being a scene featuring Rosario Dawson's Claire Temple",
        ),
      },
      {
        role: "Cast member",
        maker: "Tramell Tillman",
        detail: "as Bill Metzger",
        source: src30(
          "Polygon",
          REPORT,
          "https://www.polygon.com/spider-man-brand-new-day-extended-cut-clunky-netflix/",
          "Polygon reported Dec 29, 2026, that the extended cut adds a mid-credits sequence featuring Tramell Tillman's Bill Metzger taking Peter's inhibitor chip",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. The Netflix version is the extended cut, not the original theatrical cut, and fan reaction reported by Polygon was mixed. Directing and writing credits are not established this pass.",
  ),
  daily30(
    "fashion-isabel-marant-kim-bekker-exit",
    "fashion",
    "Europe",
    "France",
    "Kim Bekker exits Isabel Marant, founder resumes creative direction",
    "Isabel Marant",
    2026,
    "Creative leadership change",
    [
      {
        role: "Fashion designer",
        maker: "Isabel Marant",
        source: src30(
          "Hypebeast",
          REPORT,
          "https://hypebeast.com/2026/12/isabel-marant-kim-bekker-artistic-director-exit",
          "Hypebeast reported Dec 29, 2026, that the Paris house announced artistic director Kim Bekker is stepping down and founder Isabel Marant will oversee design of the collections and the brand's creative direction",
        ),
      },
      {
        role: "Fashion designer",
        maker: "Kim Bekker",
        source: src30(
          "Hypebeast",
          REPORT,
          "https://hypebeast.com/2026/12/isabel-marant-kim-bekker-artistic-director-exit",
          "Hypebeast reported Dec 29, 2026, that Kim Bekker is stepping down as artistic director of Isabel Marant, with no last day specified and no next house announced",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. Bekker's next move and the reason for the exit are not established; rumored moves to other houses are not credited here.",
  ),
  daily30(
    "beauty-philippines-mercury-cream-bans",
    "beauty",
    "Asia",
    "Philippines",
    "Philippines FDA bans three mercury-laced skin-lightening creams",
    "EcoWaste Coalition",
    2026,
    "Cosmetics safety ban",
    [
      {
        role: "Environmental professional",
        maker: "Aileen Lucero",
        detail: "national coordinator of the EcoWaste Coalition",
        source: src30(
          "BusinessMirror",
          REPORT,
          "https://businessmirror.com.ph/2026/12/29/toxic-glow-fda-bans-3-more-mercury-laced-skin-whiteners/",
          "BusinessMirror reported Dec 29, 2026, that the EcoWaste Coalition bought the creams from online sellers, found mercury up to 16,380 parts per million by X-ray fluorescence screening, and reported them to regulators, quoting national coordinator Aileen Lucero",
        ),
      },
      {
        role: "Author",
        maker: "Jonathan L. Mayuga",
        source: src30(
          "BusinessMirror",
          REPORT,
          "https://businessmirror.com.ph/2026/12/29/toxic-glow-fda-bans-3-more-mercury-laced-skin-whiteners/",
          "BusinessMirror byline credits Jonathan L. Mayuga for the Dec 29, 2026 report that the Philippine Food and Drug Administration banned Sandal Day and Night Beauty Care Cream, Sandal Premium Beauty Care Cream All-in-One Solution, and Yaz Beauty Cream Herbal + Natural White",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. The creams were imported from Pakistan and unauthorized; other previously banned products remained on sale online, so removal from the market is not established.",
  ),
  daily30(
    "politics-cuba-strikes-un-security-council",
    "politics-government",
    "North America",
    "Cuba",
    "US strikes on Cuba defended at the United Nations Security Council",
    "Donald Trump",
    2026,
    "Military strike and government response",
    [
      {
        role: "Politician",
        maker: "Donald Trump",
        source: src30(
          "USA TODAY",
          REPORT,
          "https://www.usatoday.com/story/news/world/2026/12/29/cuba-us-strikes-trump-updates--live/93403082007/",
          "USA TODAY reported Dec 29, 2026, that President Donald Trump defended the US strikes on Cuba during a Shield of the Americas meeting as pressure grew at home and abroad to justify the operation",
        ),
      },
      {
        role: "Diplomat",
        maker: "Marco Rubio",
        detail: "Secretary of State",
        source: src30(
          "USA TODAY",
          REPORT,
          "https://www.usatoday.com/story/news/world/2026/12/29/cuba-us-strikes-trump-updates--live/93403082007/",
          "USA TODAY reported Dec 29, 2026, that Secretary of State Marco Rubio told Raul Guillermo Rodriguez Castro the United States still wants a deal and warned there could be more military action without progress",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. The Security Council meeting ended without action, and the claim of an offensive Cuban drone and missile program is not independently established.",
  ),
  daily30(
    "science-iss-cooling-spacewalk",
    "science-space",
    "Global / not stated",
    "",
    "International Space Station cooling loop restored by spacewalk",
    "Anil Menon",
    2026,
    "Spacewalk",
    [
      {
        role: "Researcher",
        maker: "Anil Menon",
        detail: "NASA astronaut",
        source: src30(
          "NASA",
          OFFICIAL,
          "https://www.nasa.gov/blogs/spacestation/2026/12/29/astronauts-complete-spacewalk-restore-station-cooling-functionality/",
          "NASA reported Dec 29, 2026, that astronaut Anil Menon and CSA astronaut Joshua Kutryk concluded a 6-hour, 27-minute spacewalk at 1:33 p.m. EST, connecting four fluid lines to finish installing the spare pump module and restoring cooling Loop B",
        ),
      },
      {
        role: "Researcher",
        maker: "Joshua Kutryk",
        detail: "Canadian Space Agency astronaut",
        source: src30(
          "NASA",
          OFFICIAL,
          "https://www.nasa.gov/blogs/spacestation/2026/12/29/astronauts-complete-spacewalk-restore-station-cooling-functionality/",
          "NASA reported Dec 29, 2026, that the spacewalk was the fifth for Joshua Kutryk and the 289th in support of the International Space Station, and that ground teams started the spare pump with Loop B operating normally",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. The cause of the Dec 21 pump failure is not established, and restoring power to shut-down payloads was still ahead.",
  ),
  daily30(
    "health-precivityad2-alzheimer-blood-test",
    "health-medicine",
    "North America",
    "United States",
    "Clinical Validation of a Novel Blood Test to Detect Brain Amyloid Pathology",
    "Suzanne E. Schindler",
    2026,
    "Peer-reviewed diagnostic study",
    [
      {
        role: "Researcher",
        maker: "Suzanne E. Schindler",
        source: src30(
          "JAMA Neurology",
          CATALOG,
          "https://jamanetwork.com/journals/jamaneurology/fullarticle/2858438",
          "JAMA Neurology published the study online Dec 28, 2026, doi 10.1001/jamaneurol.2026.4884, finding the PrecivityAD2 blood test showed strong predictive values for amyloid pathology in a symptomatic cohort of 2,950 and improved clinical diagnostic accuracy",
        ),
      },
      {
        role: "Researcher",
        maker: "Sebastian Palmqvist",
        detail: "senior author",
        source: src30(
          "Medical Xpress",
          REPORT,
          "https://medicalxpress.com/news/2026-12-fda-blood-accuracy-alzheimer-diagnosis.html",
          "Medical Xpress reported the Dec 28, 2026 JAMA Neurology study, naming first author Suzanne Schindler of WashU Medicine and senior author Sebastian Palmqvist of Lund University, with positive results correct 94 percent of the time and negative results 92 percent",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. The test is for people with cognitive symptoms, not screening people without symptoms, and results should be read alongside a clinician's evaluation. It does not by itself establish that earlier diagnosis improves outcomes.",
  ),
  daily30(
    "business-fed-minutes-inflation-debate",
    "business-economy",
    "North America",
    "United States",
    "Federal Reserve December meeting minutes and the inflation debate",
    "Kevin Warsh",
    2026,
    "Central bank report",
    [
      {
        role: "Chairperson",
        maker: "Kevin Warsh",
        detail: "Federal Reserve chair",
        source: src30(
          "Reuters",
          REPORT,
          "https://www.reuters.com/business/fed-minutes-detail-debate-over-inflation-longer-term-economic-changes-2026-12-30/",
          "Reuters reported Dec 30, 2026, ahead of the 2 p.m. ET release of the Federal Reserve December meeting minutes, that the Fed raised its policy rate a quarter point on Dec 8-9 and that five task forces appointed by Chair Kevin Warsh are due to report in coming weeks",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. The minutes had not been released when Reuters reported, so what they show about the rate path is not established here. Core PCE inflation was 3.4 percent in November against a 2 percent target.",
  ),
  daily30(
    "climate-methane-rollback-deaths-analysis",
    "climate-environment",
    "North America",
    "United States",
    "Analysis of deaths and damages from the proposed methane rule rollback",
    "Joe Goffman",
    2026,
    "Environmental policy analysis",
    [
      {
        role: "Environmental professional",
        maker: "Joe Goffman",
        detail: "former EPA assistant administrator for air and radiation",
        source: src30(
          "The Guardian",
          REPORT,
          "https://www.theguardian.com/us-news/2026/dec/29/trump-methane-epa-deaths",
          "The Guardian reported Dec 29, 2026, that former EPA air officials with the Environmental Protection Network used the agency's peer-reviewed modelling tools to estimate the methane rollback would cause about 8,350 US deaths and about 159 billion dollars in damages through 2050, quoting Joe Goffman",
        ),
      },
      {
        role: "Author",
        maker: "Tom Perkins",
        source: src30(
          "The Guardian",
          REPORT,
          "https://www.theguardian.com/us-news/2026/dec/29/trump-methane-epa-deaths",
          "The Guardian byline credits Tom Perkins for the Dec 29, 2026 report on the Environmental Protection Network analysis of the proposed methane air pollution rollback",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. The deaths and damages are modelled estimates through 2050, not observed outcomes, and the rollback was proposed, not final, with public comment closed Dec 18.",
  ),
  daily30(
    "technology-google-gemini-code-theft",
    "technology-ai",
    "North America",
    "United States",
    "Google Gemini AI model code stolen in testing environment breach",
    "Google",
    2026,
    "Data breach disclosure",
    [
      {
        role: "Developer",
        maker: "Google",
        source: src30(
          "Reuters",
          REPORT,
          "https://www.reuters.com/technology/google-says-attacker-stole-code-two-gemini-ai-models-testing-environment-breach-2026-12-29/",
          "Reuters reported Dec 29, 2026, that Alphabet-owned Google said a hacker broke into a cloud testing environment over the Christmas holiday and stole copies of code from two widely available AI models, Gemini 4 Hydrogen and Gemini 4 Carbon",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. Who carried out the breach, whether user data was taken, and what the stolen code enables are not established by this disclosure.",
  ),
  daily30(
    "education-aba-accreditor-restored",
    "education",
    "North America",
    "United States",
    "ABA law school accreditor restored to federal list pending appeal",
    "Carla Pratt",
    2026,
    "Accreditation decision",
    [
      {
        role: "Education professional",
        maker: "Carla Pratt",
        detail: "chair of the ABA legal education council",
        source: src30(
          "Inside Higher Ed",
          REPORT,
          "https://www.insidehighered.com/news/quick-takes/2026/12/28/ed-restores-law-school-accreditors-recognition-now",
          "Inside Higher Ed reported Dec 28, 2026, that the Education Department temporarily restored the American Bar Association accreditation arm to the list of approved accreditors, and that council chair Carla Pratt said the restoration lasts for the duration of its appeal",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. The restoration is temporary and pending appeal; it is not a ruling on the merits, and the council's written appeal was due Jan 8, 2027.",
  ),
  daily30(
    "crime-elizabeth-holmes-conviction-challenge",
    "crime-courts",
    "North America",
    "United States",
    "Elizabeth Holmes challenge to her Theranos fraud conviction",
    "Elizabeth Holmes",
    2026,
    "Court hearing",
    [
      {
        role: "Founder",
        maker: "Elizabeth Holmes",
        detail: "founder of Theranos",
        source: src30(
          "People",
          REPORT,
          "https://people.com/elizabeth-holmes-hearing-overturn-conviction-billy-evans-reacts-12424402",
          "People reported that attorneys for Theranos founder Elizabeth Holmes appeared in federal court in California on Dec 29, 2026, seeking to vacate her 2022 conviction on three counts of wire fraud and one of wire fraud conspiracy",
        ),
      },
      {
        role: "Judge",
        maker: "Edward Davila",
        source: src30(
          "People",
          REPORT,
          "https://people.com/elizabeth-holmes-hearing-overturn-conviction-billy-evans-reacts-12424402",
          "People reported Dec 29, 2026, that Judge Edward Davila calendared another hearing in the Holmes case, with the defense seeking an order preserving 28 million potentially relevant files",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. No ruling overturned the conviction at the Dec 29 status conference; Holmes remains in federal prison in Texas, and the claim that prosecutors withheld the files is an allegation, not a finding.",
  ),
  daily30(
    "sports-leeds-hull-premier-league",
    "sports",
    "Europe",
    "England",
    "Leeds United 5-0 win at Hull City",
    "Dominic Calvert-Lewin",
    2026,
    "Premier League match",
    [
      {
        role: "Athlete",
        maker: "Dominic Calvert-Lewin",
        source: src30(
          "Reuters",
          REPORT,
          "https://www.reuters.com/sports/soccer/leeds-go-fourth-with-big-win-hull-brighton-draw-spurs-2026-12-29/",
          "Reuters reported Dec 29, 2026, that Leeds United climbed to fourth in the Premier League with a 5-0 win at Hull City, with striker Dominic Calvert-Lewin beginning the rout before halftime",
        ),
      },
      {
        role: "Athlete",
        maker: "Anton Stach",
        source: src30(
          "Reuters",
          REPORT,
          "https://www.reuters.com/sports/soccer/leeds-go-fourth-with-big-win-hull-brighton-draw-spurs-2026-12-29/",
          "Reuters reported Dec 29, 2026, that Anton Stach completed Leeds United's 5-0 win at Hull City with a late double, taking Leeds to 30 points from 18 games",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026. Leeds sat fourth after the match; the final league table is not established mid-season.",
  ),
  daily30(
    "local-nyc-property-tax-hike-ruled-out",
    "journalism-media-advertising",
    "North America",
    "United States",
    "New York City mayor rules out property tax hike for the coming year",
    "Zohran Mamdani",
    2026,
    "Municipal tax decision",
    [
      {
        role: "Politician",
        maker: "Zohran Mamdani",
        detail: "Mayor of New York City",
        source: src30(
          "New York Daily News via CPA Practice Advisor",
          REPORT,
          "https://www.cpapracticeadvisor.com/2026/12/29/mamdani-rules-out-nyc-property-tax-hike-for-the-coming-year/196903/",
          "The New York Daily News reported Dec 29, 2026, that Mayor Zohran Mamdani said in a WBLS 107.5 interview he will not pursue a property tax hike in the upcoming year, after raising a possible 9.5 percent increase the previous winter",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026, local and community lane. Ruling out a rate hike does not guarantee individual homeowners' bills stay flat, and the mayor's preferred income tax increases need state approval.",
  ),
  daily30(
    "world-russia-ukraine-prisoner-exchange",
    "politics-government",
    "Europe",
    "",
    "Russia and Ukraine prisoner exchange of 1,400 over Dec 30-31, 2026",
    "Vladimir Medinsky",
    2026,
    "Prisoner exchange",
    [
      {
        role: "Diplomat",
        maker: "Vladimir Medinsky",
        detail: "Russia's chief negotiator",
        source: src30(
          "Reuters",
          REPORT,
          "https://www.reuters.com/world/europe/russia-ukraine-exchange-1400-prisoners-war-december-30-31-2026-12-29/",
          "Reuters reported Dec 29, 2026, that Russia and Ukraine will exchange 1,400 prisoners of war over Dec 30 and 31, according to Russia's chief negotiator Vladimir Medinsky, the final part of a 3,400 prisoner exchange",
        ),
      },
      {
        role: "Politician",
        maker: "Donald Trump",
        source: src30(
          "Reuters",
          REPORT,
          "https://www.reuters.com/world/europe/russia-ukraine-exchange-1400-prisoners-war-december-30-31-2026-12-29/",
          "Reuters reported Dec 29, 2026, that President Donald Trump said the prisoners would again be released in Belarus, and that the two sides remain far apart on territory despite US-led peace efforts",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026, world lane. The exchange was announced, not yet completed, when Reuters reported; a peace settlement is not established.",
  ),
  daily30(
    "everyday-novacab-cake-recall",
    "food-agriculture",
    "North America",
    "Mexico",
    "Novacab expanded recall of Suspiros cake products",
    "Novacab S.A.P.I. de C.V.",
    2026,
    "Food recall",
    [
      {
        role: "Creator",
        maker: "Novacab S.A.P.I. de C.V.",
        source: src30(
          "U.S. Food and Drug Administration",
          OFFICIAL,
          "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts/novacab-sapi-de-cv-expands-recalls-multiple-cake-products-because-possible-health-risk",
          "The FDA published Dec 29, 2026, that Novacab S.A.P.I. de C.V. of Nogales, Sonora, Mexico expanded its recall of multiple Suspiros cake products to two additional lot codes over potential Listeria monocytogenes contamination, with no illnesses reported",
        ),
      },
    ],
    "Daily sweep Dec 30, 2026, everyday life lane. Potential contamination is not confirmed contamination, and no illnesses had been reported in connection with the products.",
  ),
];

/**
 * Daily source sweep records, Dec 31, 2026. Eighteen records for the
 * most important news of Dec 30-31, 2026 across the sixteen sweep
 * categories plus health and medicine separately and everyday life:
 * local and community lives in journalism, media, and advertising,
 * world in politics and government, and everyday life in food and
 * agriculture. Every credit is sourced to legitimate news, peer
 * reviewed research, a primary or official record, or an open
 * catalog. No social posts as answers, no SEO or AI content farms.
 * Interested-party statements are labeled as such. Dedupe key is
 * lane, source page, role, and maker; none of these source pages was
 * already in the corpus, so zero duplicate claims. A region is
 * stated only where the source states a country. The science record
 * is the Apollo 8 photo discovery, not a repeat of the Dec 30 ISS
 * spacewalk record, and the business record credits the released
 * FOMC minutes themselves, not the pre-release report.
 */
const ACCESSED_31 = "2026-12-31";

function src31(label: string, sourceClass: SourceClass, url: string, reference: string): Source {
  return { label, reference, url, sourceClass, accessed: ACCESSED_31 };
}

function daily31(
  id: string,
  lane: Lane,
  region: string,
  country: string,
  title: string,
  artist: string,
  year: number,
  type: string,
  credits: CreditDraft[],
  note: string,
): MusicRecord {
  return {
    id: `daily-2026-12-31-${id}`,
    lane,
    region,
    country,
    title,
    artist,
    year,
    type,
    kind: "control",
    credits: credits.map((c, i) => ({
      id: `daily-2026-12-31-${id}-${i + 1}`,
      role: c.role,
      confidence: "sourced" as const,
      maker: c.maker,
      ...(c.detail ? { detail: c.detail } : {}),
      source: c.source,
    })),
    notes: [{ text: note }],
  };
}

export const DAILY_SWEEP_DEC31: MusicRecord[] = [
  daily31(
    "music-amit-3",
    "music",
    "Global / not stated",
    "",
    "3⁰",
    "AMIT",
    2026,
    "Album",
    [
      {
        role: "Performer",
        maker: "AMIT",
        source: src31(
          "Apple Music",
          CATALOG,
          "https://music.apple.com/us/album/3/6851255797",
          "Apple Music catalog lists 3⁰ as a 2026 album by AMIT with 10 songs and 36 minutes, published Dec 31, 2026",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. The catalog page does not name the producer or songwriters, or state a country, so none is claimed here.",
  ),
  daily31(
    "internet-culture-twitch-lul-emote-removal",
    "internet-culture",
    "Global / not stated",
    "",
    "Twitch removes Legendary LUL emote variants based on TotalBiscuit likeness",
    "John Bain",
    2026,
    "Platform policy",
    [
      {
        role: "Internet creator",
        maker: "John Bain",
        detail: "TotalBiscuit, whose likeness the LUL emote depicts",
        source: src31(
          "Kotaku",
          REPORT,
          "https://kotaku.com/totalbiscuits-widow-condems-twitchs-ghoulish-new-lootbox-style-emotes-based-on-her-deceased-husbands-likeness-2001014840",
          "Kotaku reported, updated Dec 30, 2026, that John Bain, known as TotalBiscuit, added the original LUL emote to his Twitch channel in 2014 and its likeness became a global emote in 2017",
        ),
      },
      {
        role: "Creator",
        maker: "Genna Bain",
        detail: "granted free use of the likeness for the original global emote in 2017",
        source: src31(
          "Kotaku",
          REPORT,
          "https://kotaku.com/totalbiscuits-widow-condems-twitchs-ghoulish-new-lootbox-style-emotes-based-on-her-deceased-husbands-likeness-2001014840",
          "Kotaku reported Dec 30, 2026, that Genna Bain said she agreed in 2017 to Twitch using TotalBiscuit's likeness for one global LUL emote but never approved the new Legendary variants, and Twitch apologized and removed them",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. The citable source is Kotaku's reporting, not the underlying social posts. The original article publication date was not shown, only the Dec 30 update.",
  ),
  daily31(
    "books-whistler-ann-patchett",
    "books",
    "North America",
    "United States",
    "Whistler",
    "Ann Patchett",
    2026,
    "Book",
    [
      {
        role: "Author",
        maker: "Ann Patchett",
        source: src31(
          "NPR Illinois",
          REPORT,
          "https://www.nprillinois.org/2026-12-30/ann-patchetts-whistler-tops-critics-lists-of-best-books-of-2026",
          "NPR Illinois reported Dec 30, 2026, that Tennessee author Ann Patchett's 11th novel Whistler, released in December 2026, tops critics' lists of the best books of 2026",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. Books was holiday-thin; this is a Dec 30 best-of-year story, not a Dec 30-31 release. Publisher and editor credits are not established this pass.",
  ),
  daily31(
    "tv-film-we-live-in-nanjing-premiere",
    "tv-film",
    "Asia",
    "China",
    "We Live in Nanjing",
    "Li Weiran",
    2026,
    "TV series",
    [
      {
        role: "Director",
        maker: "Li Weiran",
        source: src31(
          "PR Newswire",
          PARTY,
          "https://www.prnewswire.com/news-releases/we-live-in-nanjing-premieres-dec-31-on-youku-and-netflix-302976833.html",
          "Youku announced Dec 31, 2026, that the 12-episode Chinese sci-fi series We Live in Nanjing premieres worldwide that day on Youku, Netflix, and Viki, directed by Li Weiran",
        ),
      },
      {
        role: "Screenwriter",
        maker: "Zhang Yueshan",
        source: src31(
          "PR Newswire",
          PARTY,
          "https://www.prnewswire.com/news-releases/we-live-in-nanjing-premieres-dec-31-on-youku-and-netflix-302976833.html",
          "Youku's Dec 31, 2026 announcement names Zhang Yueshan as writer of We Live in Nanjing",
        ),
      },
      {
        role: "Author",
        maker: "Tianrui Shuofu",
        detail: "author of the source novel",
        source: src31(
          "PR Newswire",
          PARTY,
          "https://www.prnewswire.com/news-releases/we-live-in-nanjing-premieres-dec-31-on-youku-and-netflix-302976833.html",
          "Youku's Dec 31, 2026 announcement states We Live in Nanjing is adapted from Tianrui Shuofu's award-winning novel of the same name",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. This is the platform's own press release, so its first-of-its-kind claim is Youku's, not independently verified here.",
  ),
  daily31(
    "fashion-gucci-ceo-apology",
    "fashion",
    "Europe",
    "Italy",
    "Kering CEO Luca de Meo apologizes for leaked Gucci town-hall remarks",
    "Luca de Meo",
    2026,
    "Fashion leadership story",
    [
      {
        role: "Chief executive officer",
        maker: "Luca de Meo",
        detail: "Kering CEO",
        source: src31(
          "Reuters via SRN News",
          REPORT,
          "https://srnnews.com/gucci-ceo-regrets-choice-of-words-in-leaked-video-says-remarks-taken-out-of-context/",
          "Reuters reported Dec 30, 2026, that Kering CEO Luca de Meo apologized for town-hall remarks about Gucci's wealthiest clients after a leaked video emerged Dec 29",
        ),
      },
      {
        role: "Chief executive officer",
        maker: "Francesca Bellettini",
        detail: "Gucci CEO",
        source: src31(
          "Reuters via SRN News",
          REPORT,
          "https://srnnews.com/gucci-ceo-regrets-choice-of-words-in-leaked-video-says-remarks-taken-out-of-context/",
          "Reuters reported Dec 30, 2026, that Gucci CEO Francesca Bellettini separately regretted remarks about price hikes on products including the GG Marmont handbag at the Italian fashion house",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. The creditable makers are executives, not designers; no creative-director credit is established this pass.",
  ),
  daily31(
    "beauty-skinberry-sarah-lagreca",
    "beauty",
    "Global / not stated",
    "",
    "SkinBerry",
    "Sarah LaGreca",
    2026,
    "Skin-care brand",
    [
      {
        role: "Founder",
        maker: "Sarah LaGreca",
        source: src31(
          "Fashionista",
          REPORT,
          "https://fashionista.com/2026/12/skinberry-skin-care-brand",
          "Fashionista profiled Dec 30, 2026, SkinBerry, founded by Sarah LaGreca after more than 12 years as an executive inside leading beauty brands, as gentle skin-care formulas designed for 8- to 18-year-olds",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. Beauty was holiday-thin; this is a Dec 30 brand profile, not evidence the brand launched Dec 30-31. Headquarters and launch date are not established.",
  ),
  daily31(
    "politics-chinese-car-ban-law",
    "politics-government",
    "North America",
    "United States",
    "US law banning Chinese cars until at least 2042",
    "Donald Trump",
    2026,
    "Federal law",
    [
      {
        role: "Politician",
        maker: "Donald Trump",
        detail: "President, signed the legislation",
        source: src31(
          "The Hindu BusinessLine",
          REPORT,
          "https://www.thehindubusinessline.com/news/world/trump-signs-legislation-banning-chinese-cars-from-us-market-through-2042/article71875195.ece",
          "The Hindu BusinessLine, reporting Reuters, stated Dec 31, 2026, that President Donald Trump signed legislation banning Chinese cars from the US market through at least 2042, with prohibitions extending to Chinese heavy-duty trucks and buses by 2032",
        ),
      },
      {
        role: "Politician",
        maker: "Bernie Moreno",
        detail: "Senator, one of the bill's authors",
        source: src31(
          "The Hindu BusinessLine",
          REPORT,
          "https://www.thehindubusinessline.com/news/world/trump-signs-legislation-banning-chinese-cars-from-us-market-through-2042/article71875195.ece",
          "The Hindu BusinessLine reported Dec 31, 2026, that Republican Senator Bernie Moreno was one of the authors of the Chinese car ban bill signed by President Trump",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. The signing account is attributed to a White House official who told Reuters; the law's name and public-law number are not established this pass.",
  ),
  daily31(
    "science-apollo-8-nuclear-photo-discovery",
    "science-space",
    "Global / not stated",
    "",
    "Apollo 8 photograph of a 1968 nuclear explosion, identified in 2026",
    "Nitarshan Rajkumar",
    2026,
    "Photo discovery",
    [
      {
        role: "Discoverer or inventor",
        maker: "Nitarshan Rajkumar",
        detail: "Anthropic AI researcher",
        source: src31(
          "Smithsonian Magazine",
          REPORT,
          "https://www.smithsonianmag.com/smart-news/in-1968-nasas-apollo-8-spacecraft-captured-a-picture-of-a-nuclear-explosion-but-for-decades-no-one-knew-180990128/",
          "Smithsonian Magazine reported Dec 30, 2026, that Anthropic AI researcher Nitarshan Rajkumar announced Dec 22 he had uncovered Apollo 8 return-to-Earth pictures showing a nuclear blast over western China",
        ),
      },
      {
        role: "Researcher",
        maker: "Ankit Panda",
        detail: "nuclear strategist, Carnegie Endowment for International Peace",
        source: src31(
          "Smithsonian Magazine",
          REPORT,
          "https://www.smithsonianmag.com/smart-news/in-1968-nasas-apollo-8-spacecraft-captured-a-picture-of-a-nuclear-explosion-but-for-decades-no-one-knew-180990128/",
          "Smithsonian Magazine reported Dec 30, 2026, that Ankit Panda tracked Apollo 8's trajectory and found the images were likely taken within seconds of the recorded 1968 blast above Lop Nur",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. The identification is expert-supported but stated as likely, and NASA did not comment in the report. This is not a repeat of the Dec 30 ISS spacewalk record.",
  ),
  daily31(
    "health-kladglo-approval",
    "health-medicine",
    "Global / not stated",
    "",
    "Kladglo approved for moderate-to-severe acute pain in adults",
    "Scott A. Smith",
    2026,
    "Drug approval",
    [
      {
        role: "Chief executive officer",
        maker: "Scott A. Smith",
        detail: "CEO of Viatris",
        source: src31(
          "Healio",
          PARTY,
          "https://www.healio.com/news/neurology/20261230/kladglo-approved-for-moderatetosevere-acute-pain-in-adults",
          "Healio reported Dec 30, 2026, from a Viatris press release, that the FDA approved Kladglo, an oral meloxicam formulation, for moderate-to-severe acute pain in adults, quoting Viatris CEO Scott A. Smith",
        ),
      },
      {
        role: "Researcher",
        maker: "Philippe Martin",
        detail: "Chief Research and Development Officer at Viatris",
        source: src31(
          "Healio",
          PARTY,
          "https://www.healio.com/news/neurology/20261230/kladglo-approved-for-moderatetosevere-acute-pain-in-adults",
          "Healio reported Dec 30, 2026, that Viatris Chief Research and Development Officer Philippe Martin described Kladglo's efficacy and demonstrated reduction in opioid usage in phase 3 trials",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. The report is based on the company's press release and does not show the underlying FDA approval date; the named executives are not credited as inventors or trial investigators.",
  ),
  daily31(
    "business-fomc-minutes-released",
    "business-economy",
    "North America",
    "United States",
    "Minutes of the Federal Open Market Committee, December 8-9, 2026",
    "John C. Williams",
    2026,
    "Central bank minutes",
    [
      {
        role: "Chairperson",
        maker: "John C. Williams",
        detail: "Vice Chair, voted for the action",
        source: src31(
          "Federal Reserve",
          OFFICIAL,
          "https://www.federalreserve.gov/monetarypolicy/fomcminutes20261209.htm",
          "The Federal Reserve minutes of Dec 8-9, 2026, released Dec 30, 2026, list Vice Chair John C. Williams among those voting 12-0 to raise the federal funds target range to 4 to 4-1/4 percent",
        ),
      },
      {
        role: "Editor",
        maker: "Joshua Gallin",
        detail: "Secretary, signed the minutes",
        source: src31(
          "Federal Reserve",
          OFFICIAL,
          "https://www.federalreserve.gov/monetarypolicy/fomcminutes20261209.htm",
          "The Federal Reserve minutes of Dec 8-9, 2026, released Dec 30, 2026, name Joshua Gallin as Secretary in attendance and show him signing the minutes",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. Dec 30 was the release of the minutes, not a new rate decision. The vote was collective across twelve members; only the Vice Chair and the minutes Secretary are credited here.",
  ),
  daily31(
    "climate-argentina-heat-deaths",
    "climate-environment",
    "South America",
    "Argentina",
    "37 extreme heat-related deaths recorded in northwest Argentina over Christmas",
    "Jose Manzur",
    2026,
    "Extreme heat report",
    [
      {
        role: "Government professional",
        maker: "Jose Manzur",
        detail: "Jujuy health minister",
        source: src31(
          "NAMPA / AFP",
          REPORT,
          "https://www.nampa.org/text/23101947",
          "NAMPA, carrying AFP reporting dated Dec 30, 2026, stated local health authorities in two northwestern Argentine provinces linked at least 37 deaths to a year-end heat wave, with Jujuy health minister Jose Manzur reporting 34 deaths in Jujuy",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. The source page marks the remainder restricted, so the provincial breakdown beyond Jujuy and confirmed causal attribution are not established. No El Nino attribution is claimed.",
  ),
  daily31(
    "technology-anthropic-hacking-attempts",
    "technology-ai",
    "Global / not stated",
    "",
    "Anthropic foils hacking attempts around the time of the Google AI breach",
    "Anthropic",
    2026,
    "Cybersecurity incident report",
    [
      {
        role: "Technology professional",
        maker: "Anthropic",
        source: src31(
          "Reuters",
          REPORT,
          "https://www.reuters.com/business/media-telecom/anthropic-saw-unsuccessful-hacking-attempts-around-same-time-google-ai-breach-2026-12-30/",
          "Reuters reported Dec 30, 2026, that Anthropic detected and foiled attempts to break into its systems, with no indication anything was stolen, per a source familiar with the matter",
        ),
      },
      {
        role: "Technology professional",
        maker: "Google",
        source: src31(
          "Reuters",
          REPORT,
          "https://www.reuters.com/business/media-telecom/anthropic-saw-unsuccessful-hacking-attempts-around-same-time-google-ai-breach-2026-12-30/",
          "Reuters reported Dec 30, 2026, that Google disclosed an attacker stole software code from its Gemini 4 Hydrogen and Gemini 4 Carbon AI models on Dec 24 and 25 and said it was cooperating with law enforcement",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. The Anthropic claim rests on one unnamed source, and whether the same actor was responsible for both incidents is not established.",
  ),
  daily31(
    "education-florida-year-end-results",
    "education",
    "North America",
    "United States",
    "Florida Department of Education year-end student achievement report",
    "Henry Mack",
    2026,
    "Official education report",
    [
      {
        role: "Education professional",
        maker: "Henry Mack",
        detail: "Florida Commissioner of Education",
        source: src31(
          "Florida Department of Education",
          PARTY,
          "https://www.fldoe.org/newsroom/latest-news/florida-department-of-education-celebrates-historic-year-of-student-achievement-educational-freedom-and-workforce-excellence.stml",
          "The Florida Department of Education stated Dec 30, 2026, that Florida closed 2026 with a 93.4 percent high school graduation rate, quoting Commissioner of Education Henry Mack",
        ),
      },
      {
        role: "Politician",
        maker: "Ron DeSantis",
        detail: "Governor of Florida",
        source: src31(
          "Florida Department of Education",
          PARTY,
          "https://www.fldoe.org/newsroom/latest-news/florida-department-of-education-celebrates-historic-year-of-student-achievement-educational-freedom-and-workforce-excellence.stml",
          "The Florida Department of Education stated Dec 30, 2026, that the 2026 results came under Governor Ron DeSantis, who issued Executive Order 26-264 initiating a statewide scholarship-school audit",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. This is the department's own account of its own performance, with rankings attributed to outside advocacy groups; independent verification is not presented on the page.",
  ),
  daily31(
    "crime-martinelli-odebrecht-sentence",
    "crime-courts",
    "North America",
    "Panama",
    "Panama sentences ex-president Martinelli to 10 years in Odebrecht case",
    "Ricardo Martinelli",
    2026,
    "Court sentencing",
    [
      {
        role: "Politician",
        maker: "Ricardo Martinelli",
        detail: "former President of Panama, sentenced",
        source: src31(
          "Reuters",
          COURT,
          "https://www.reuters.com/world/americas/panama-sentences-ex-president-martinelli-10-others-odebrecht-case-2026-12-30/",
          "Reuters reported Dec 30, 2026, citing a court document, that Panama's former President Ricardo Martinelli was sentenced to 10 years in prison and ordered to pay 11 million dollars in the Odebrecht corruption case, and maintains his innocence",
        ),
      },
      {
        role: "Business professional",
        maker: "Odebrecht",
        detail: "construction company named in the case",
        source: src31(
          "Reuters",
          COURT,
          "https://www.reuters.com/world/americas/panama-sentences-ex-president-martinelli-10-others-odebrecht-case-2026-12-30/",
          "Reuters reported Dec 30, 2026, that Martinelli was accused of facilitating contracts benefiting the Brazilian construction company Odebrecht and laundering money from bribes",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. The other ten sentenced people and the sentencing court are not named in the verified text, so only Martinelli and Odebrecht are credited.",
  ),
  daily31(
    "sports-kucherov-suspension",
    "sports",
    "North America",
    "United States",
    "Tampa Bay Lightning suspend Nikita Kucherov",
    "Nikita Kucherov",
    2026,
    "Team suspension",
    [
      {
        role: "Athlete",
        maker: "Nikita Kucherov",
        detail: "Tampa Bay Lightning forward",
        source: src31(
          "USA TODAY",
          REPORT,
          "https://www.usatoday.com/story/sports/nhl/lightning/2026/12/30/nikita-kucherov-suspended-lightning/93427946007/",
          "USA TODAY reported the Tampa Bay Lightning suspended reigning MVP Nikita Kucherov without pay on Dec 30, 2026, and instructed him to remain away from the team until a suitable trade can be arranged",
        ),
      },
      {
        role: "Sports professional",
        maker: "Julien BriseBois",
        detail: "Lightning general manager",
        source: src31(
          "USA TODAY",
          REPORT,
          "https://www.usatoday.com/story/sports/nhl/lightning/2026/12/30/nikita-kucherov-suspended-lightning/93427946007/",
          "USA TODAY reported Dec 30, 2026, that Lightning general manager Julien BriseBois said Kucherov's recent behavior fell short of team standards",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026. The suspension rationale comes from the team's attributed statement; Kucherov's own response is not established in the report.",
  ),
  daily31(
    "local-queens-bus-rapid-transit",
    "journalism-media-advertising",
    "North America",
    "United States",
    "Queens first Bus Rapid Transit corridor community engagement launch",
    "Zohran Kwame Mamdani",
    2026,
    "Local transit project",
    [
      {
        role: "Politician",
        maker: "Zohran Kwame Mamdani",
        detail: "Mayor of New York City",
        source: src31(
          "NYC Mayor's Office",
          PARTY,
          "https://www.nyc.gov/mayors-office/news/2026/12/mayor-mamdani-launches-community-engagement-to-bring-queens-its-",
          "The NYC Mayor's Office announced Dec 30, 2026, that Mayor Zohran Kwame Mamdani launched community engagement for Queens' first Bus Rapid Transit corridor along Northern Boulevard, serving 48,000 daily bus riders",
        ),
      },
      {
        role: "Government professional",
        maker: "Mike Flynn",
        detail: "New York City Department of Transportation Commissioner",
        source: src31(
          "NYC Mayor's Office",
          PARTY,
          "https://www.nyc.gov/mayors-office/news/2026/12/mayor-mamdani-launches-community-engagement-to-bring-queens-its-",
          "The NYC Mayor's Office announced Dec 30, 2026, that NYC DOT Commissioner Mike Flynn co-announced the Queens Bus Rapid Transit engagement, with plans to be developed with residents beginning in January",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026, local and community lane. This is the city's announcement of a planning launch, not a completed corridor; final design and construction dates are not established.",
  ),
  daily31(
    "world-russia-ukraine-pow-exchange-truce",
    "politics-government",
    "Europe",
    "Ukraine",
    "Russia and Ukraine exchange 700 POWs amid New Year truce accusations",
    "United States",
    2026,
    "Prisoner exchange",
    [
      {
        role: "Diplomat",
        maker: "United States",
        detail: "mediator of the prisoner swap",
        source: src31(
          "Reuters",
          REPORT,
          "https://www.reuters.com/world/europe/russia-accuses-ukraine-violating-new-year-truce-700-pows-are-exchanged-2026-12-31/",
          "Reuters reported Dec 31, 2026, that Moscow and Kyiv swapped 350 servicemen each in a prisoner exchange mediated by the United States and the United Arab Emirates, bringing the week's total to 1,400",
        ),
      },
      {
        role: "Diplomat",
        maker: "United Arab Emirates",
        detail: "co-mediator of the prisoner swap",
        source: src31(
          "Reuters",
          REPORT,
          "https://www.reuters.com/world/europe/russia-accuses-ukraine-violating-new-year-truce-700-pows-are-exchanged-2026-12-31/",
          "Reuters reported Dec 31, 2026, that the United Arab Emirates co-mediated the Russia-Ukraine prisoner swap, while the Russian Defence Ministry accused Ukraine of violating the New Year ceasefire with no immediate Ukrainian comment",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026, world lane. Individual negotiators are not named, and the truce-violation figures are a Russian Defence Ministry accusation, not an established finding.",
  ),
  daily31(
    "everyday-point-reyes-cheese-recall",
    "food-agriculture",
    "North America",
    "United States",
    "Point Reyes Farmstead Cheese Company recalls soft-ripened cheese products",
    "Robert Giacomini Dairy, Inc. dba Point Reyes Farmstead Cheese Company",
    2026,
    "Food recall",
    [
      {
        role: "Food professional",
        maker: "Robert Giacomini Dairy, Inc. dba Point Reyes Farmstead Cheese Company",
        source: src31(
          "U.S. Food and Drug Administration",
          PARTY,
          "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts/robert-giacomini-dairy-inc-dba-point-reyes-farmstead-cheese-company-voluntarily-recalls-soft-ripened",
          "The FDA published Dec 30, 2026, that Robert Giacomini Dairy, Inc. dba Point Reyes Farmstead Cheese Company of Petaluma, California, is recalling all soft-ripened cheese products still within shelf-life because of potential Listeria monocytogenes contamination",
        ),
      },
      {
        role: "Government professional",
        maker: "U.S. Food and Drug Administration",
        detail: "collected the samples that tested positive",
        source: src31(
          "U.S. Food and Drug Administration",
          OFFICIAL,
          "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts/robert-giacomini-dairy-inc-dba-point-reyes-farmstead-cheese-company-voluntarily-recalls-soft-ripened",
          "The FDA stated Dec 30, 2026, that two FDA-collected product samples tested positive for Listeria monocytogenes, after which the company voluntarily initiated the recall",
        ),
      },
    ],
    "Daily sweep Dec 31, 2026, everyday life lane. The FDA posts the company's announcement as a public service without endorsing the product or company; illnesses and root cause are not established in the announcement.",
  ),
];
