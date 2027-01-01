/** Thin-slice real-time news live pull.
 *
 * When a corpus search misses or comes back thin, the server pulls a
 * small allowlist of vetted publisher RSS feeds, matches headlines
 * against the query, and returns metadata only: title, link, source,
 * and date. A live lead is never a Sourced verdict. It is a dated
 * headline from a named publisher that a journalist still has to open,
 * read, and corroborate before citing.
 *
 * Rules kept here, in pure code, so they are tested without a network:
 * - Only the hardcoded allowlist below is ever fetched. No user URL is
 *   fetched, so there is no scraping and no SSRF surface.
 * - Feeds are the publishers' own public RSS, built for syndication.
 *   We store nothing, show no body text, and link back to the story.
 * - Social platforms are not on the list. A social post is a lead for
 *   the link checker, never an answer here.
 * - Matching uses headline and feed summary text, but only headline
 *   metadata leaves this module.
 */

export interface LiveFeed {
  publisher: string;
  sector: string;
  feedUrl: string;
}

export interface LiveLead {
  title: string;
  url: string;
  publisher: string;
  sector: string;
  /** ISO date string from the feed, or "" when the feed gave none. */
  publishedAt: string;
  label: "Live lead";
}

export interface LiveNewsResult {
  query: string;
  leads: LiveLead[];
  /** ISO timestamp of when the feeds were checked. */
  accessedAt: string;
  feedsChecked: number;
  receipt: string;
}

/** General feeds checked for every live pull, whatever the sector. */
export const GENERAL_FEEDS: LiveFeed[] = [
  { publisher: "BBC News", sector: "International hub", feedUrl: "https://feeds.bbci.co.uk/news/rss.xml" },
  { publisher: "NPR", sector: "Politics and government", feedUrl: "https://feeds.npr.org/1001/rss.xml" },
  { publisher: "The Guardian", sector: "International hub", feedUrl: "https://www.theguardian.com/world/rss" },
  { publisher: "The New York Times", sector: "Politics and government", feedUrl: "https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml" },
  { publisher: "Al Jazeera", sector: "International hub", feedUrl: "https://www.aljazeera.com/xml/rss/all.xml" },
  { publisher: "ProPublica", sector: "Politics and government", feedUrl: "https://www.propublica.org/feeds/propublica/main" },
];

/** Sector feeds, keyed by the sector labels used across the site. */
export const SECTOR_FEEDS: Record<string, LiveFeed[]> = {
  Music: [
    { publisher: "Billboard", sector: "Music", feedUrl: "https://www.billboard.com/feed/" },
    { publisher: "Pitchfork", sector: "Music", feedUrl: "https://pitchfork.com/feed/feed-news/rss" },
    { publisher: "Rolling Stone", sector: "Music", feedUrl: "https://www.rollingstone.com/feed/" },
    { publisher: "The Guardian Music", sector: "Music", feedUrl: "https://www.theguardian.com/music/rss" },
  ],
  "Internet culture": [
    { publisher: "The Verge", sector: "Internet culture", feedUrl: "https://www.theverge.com/rss/index.xml" },
    { publisher: "404 Media", sector: "Internet culture", feedUrl: "https://www.404media.co/rss/" },
    { publisher: "Wired", sector: "Internet culture", feedUrl: "https://www.wired.com/feed/rss" },
  ],
  Books: [
    { publisher: "The Guardian Books", sector: "Books", feedUrl: "https://www.theguardian.com/books/rss" },
    { publisher: "The Atlantic", sector: "Books", feedUrl: "https://www.theatlantic.com/feed/all/" },
  ],
  "TV and film": [
    { publisher: "Variety", sector: "TV and film", feedUrl: "https://variety.com/feed/" },
    { publisher: "The Guardian Film", sector: "TV and film", feedUrl: "https://www.theguardian.com/film/rss" },
  ],
  Fashion: [
    { publisher: "Vogue", sector: "Fashion", feedUrl: "https://www.vogue.com/feed/rss" },
    { publisher: "The Guardian Fashion", sector: "Fashion", feedUrl: "https://www.theguardian.com/fashion/rss" },
  ],
  Beauty: [
    { publisher: "Allure", sector: "Beauty", feedUrl: "https://www.allure.com/feed/rss" },
  ],
  "Art, design, and architecture": [
    { publisher: "Dezeen", sector: "Art, design, and architecture", feedUrl: "https://www.dezeen.com/feed/" },
    { publisher: "The Guardian Culture", sector: "Art, design, and architecture", feedUrl: "https://www.theguardian.com/culture/rss" },
  ],
  "Theater and dance": [
    { publisher: "Playbill", sector: "Theater and dance", feedUrl: "https://playbill.com/rss/news" },
  ],
  "Comics and graphic storytelling": [
    { publisher: "The Beat", sector: "Comics and graphic storytelling", feedUrl: "https://www.comicsbeat.com/feed/" },
  ],
  Games: [
    { publisher: "Polygon", sector: "Games", feedUrl: "https://www.polygon.com/rss/index.xml" },
    { publisher: "IGN", sector: "Games", feedUrl: "https://feeds.ign.com/ign/all" },
  ],
  "Politics and government": [
    { publisher: "Politico", sector: "Politics and government", feedUrl: "https://rss.politico.com/politics-news.xml" },
    { publisher: "The Hill", sector: "Politics and government", feedUrl: "https://thehill.com/feed/" },
  ],
  "Crime and courts": [
    { publisher: "The Marshall Project", sector: "Crime and courts", feedUrl: "https://www.themarshallproject.org/rss/recent.rss" },
  ],
  Education: [
    { publisher: "Inside Higher Ed", sector: "Education", feedUrl: "https://www.insidehighered.com/rss.xml" },
  ],
  "Labor and work": [
    { publisher: "Economic Policy Institute", sector: "Labor and work", feedUrl: "https://www.epi.org/feed/" },
  ],
  "Journalism, media, and advertising": [
    { publisher: "Poynter", sector: "Journalism, media, and advertising", feedUrl: "https://www.poynter.org/feed/" },
    { publisher: "Nieman Lab", sector: "Journalism, media, and advertising", feedUrl: "https://www.niemanlab.org/feed/" },
  ],
  "Philosophy, religion, and spirituality": [
    { publisher: "Religion News Service", sector: "Philosophy, religion, and spirituality", feedUrl: "https://religionnews.com/feed/" },
  ],
  "Science and space": [
    { publisher: "Nature", sector: "Science and space", feedUrl: "https://www.nature.com/nature.rss" },
    { publisher: "The Guardian Science", sector: "Science and space", feedUrl: "https://www.theguardian.com/science/rss" },
  ],
  "Health and medicine": [
    { publisher: "STAT", sector: "Health and medicine", feedUrl: "https://www.statnews.com/feed/" },
  ],
  "Climate and environment": [
    { publisher: "Inside Climate News", sector: "Climate and environment", feedUrl: "https://insideclimatenews.org/feed/" },
    { publisher: "Carbon Brief", sector: "Climate and environment", feedUrl: "https://www.carbonbrief.org/feed/" },
  ],
  "Business and economy": [
    { publisher: "CNBC", sector: "Business and economy", feedUrl: "https://www.cnbc.com/id/100003114/device/rss/rss.html" },
    { publisher: "The Guardian Business", sector: "Business and economy", feedUrl: "https://www.theguardian.com/business/rss" },
  ],
  "Technology and AI": [
    { publisher: "Wired", sector: "Technology and AI", feedUrl: "https://www.wired.com/feed/rss" },
    { publisher: "Ars Technica", sector: "Technology and AI", feedUrl: "https://feeds.arstechnica.com/arstechnica/index" },
    { publisher: "The Guardian Technology", sector: "Technology and AI", feedUrl: "https://www.theguardian.com/technology/rss" },
  ],
  Sports: [
    { publisher: "ESPN", sector: "Sports", feedUrl: "https://www.espn.com/espn/rss/news" },
    { publisher: "The Guardian Sport", sector: "Sports", feedUrl: "https://www.theguardian.com/sport/rss" },
  ],
  "Food and agriculture": [
    { publisher: "Civil Eats", sector: "Food and agriculture", feedUrl: "https://civileats.com/feed/" },
    { publisher: "Eater", sector: "Food and agriculture", feedUrl: "https://www.eater.com/rss/index.xml" },
    { publisher: "Bon Appétit", sector: "Food and agriculture", feedUrl: "https://www.bonappetit.com/feed/rss" },
  ],
  "Travel and hospitality": [
    { publisher: "Skift", sector: "Travel and hospitality", feedUrl: "https://skift.com/feed/" },
  ],
  "Housing and cities": [
    { publisher: "Shelterforce", sector: "Housing and cities", feedUrl: "https://shelterforce.org/feed/" },
  ],
  "Local hub": [
    { publisher: "Shelterforce", sector: "Local hub", feedUrl: "https://shelterforce.org/feed/" },
  ],
  "International hub": [
    { publisher: "DW", sector: "International hub", feedUrl: "https://rss.dw.com/rdf/rss-en-all" },
  ],
};

/** Culture-core feeds used when no sector is detected, because most
 * deadline searches here start with a name, a work, or a trend. */
export const CULTURE_CORE_FEEDS: LiveFeed[] = [
  ...(SECTOR_FEEDS["Music"] ?? []),
  ...(SECTOR_FEEDS["TV and film"] ?? []),
  { publisher: "The New York Times Arts", sector: "Art, design, and architecture", feedUrl: "https://rss.nytimes.com/services/xml/rss/nyt/Arts.xml" },
  { publisher: "The Guardian Culture", sector: "Art, design, and architecture", feedUrl: "https://www.theguardian.com/culture/rss" },
];

export const MAX_FEEDS_PER_PULL = 16;
export const MAX_LEADS = 12;

/** Pick the feeds for one pull: general feeds always, then the
 * detected sectors' feeds, or the culture core when nothing was
 * detected. Deduped by feed URL and capped, so one pull never
 * hammers a publisher. */
export function feedsForSectors(sectors: string[]): LiveFeed[] {
  const picked: LiveFeed[] = [];
  const seen = new Set<string>();
  const add = (feed: LiveFeed) => {
    if (seen.has(feed.feedUrl) || picked.length >= MAX_FEEDS_PER_PULL) return;
    seen.add(feed.feedUrl);
    picked.push(feed);
  };
  GENERAL_FEEDS.forEach(add);
  const sectorFeeds = sectors.flatMap((sector) => SECTOR_FEEDS[sector] ?? []);
  (sectorFeeds.length ? sectorFeeds : CULTURE_CORE_FEEDS).forEach(add);
  return picked;
}

const STOP = new Set([
  "the", "and", "for", "with", "from", "that", "this", "what", "when",
  "where", "who", "whom", "how", "why", "did", "does", "has", "have",
  "had", "was", "were", "are", "is", "its", "it", "in", "on", "of",
  "to", "a", "an", "at", "by", "as", "or", "be", "new", "news",
]);

export function queryTerms(query: string): string[] {
  const folded = query
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ");
  return [...new Set(folded.split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)))];
}

function decodeEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tagText(block: string, tags: string[]): string {
  for (const tag of tags) {
    const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i"));
    if (match?.[1]) return decodeEntities(match[1]);
  }
  return "";
}

function atomLink(block: string): string {
  const alternate = block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i);
  if (alternate?.[1]) return decodeEntities(alternate[1]);
  const any = block.match(/<link[^>]*href=["']([^"']+)["']/i);
  return any?.[1] ? decodeEntities(any[1]) : "";
}

export interface ParsedFeedItem {
  title: string;
  url: string;
  publishedAt: string;
  /** Feed summary, used for matching only. Never displayed or stored. */
  summary: string;
}

/** Parse RSS 2.0, RDF, and Atom items with a tolerant scan. A
 * truncated feed still yields its complete leading items. */
export function parseFeed(xml: string): ParsedFeedItem[] {
  const items: ParsedFeedItem[] = [];
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) ?? [];
  for (const block of blocks) {
    const title = tagText(block, ["title"]);
    const url = tagText(block, ["link"]) || atomLink(block);
    if (!title || !/^https:\/\//i.test(url)) continue;
    const rawDate = tagText(block, ["pubDate", "published", "updated", "dc:date", "date"]);
    const parsed = rawDate ? new Date(rawDate) : null;
    items.push({
      title,
      url,
      publishedAt: parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : "",
      summary: tagText(block, ["description", "summary"]),
    });
  }
  return items;
}

/** Match parsed items against the query. A lead needs at least one
 * query term in the headline, so a passing mention in a summary
 * never becomes a lead on its own. Summary hits only help ranking.
 * Ranked by headline matches first, then recency. */
export function matchLeads(
  query: string,
  batches: { feed: LiveFeed; items: ParsedFeedItem[] }[],
  limit = MAX_LEADS,
): LiveLead[] {
  const terms = queryTerms(query);
  if (!terms.length) return [];
  const scored: { lead: LiveLead; headlineHits: number; totalHits: number }[] = [];
  const seenUrls = new Set<string>();
  for (const { feed, items } of batches) {
    for (const item of items) {
      if (seenUrls.has(item.url)) continue;
      const headline = ` ${queryTerms(item.title).join(" ")} `;
      const summary = ` ${queryTerms(item.summary).join(" ")} `;
      const headlineHits = terms.filter((t) => headline.includes(` ${t} `)).length;
      const totalHits = terms.filter(
        (t) => headline.includes(` ${t} `) || summary.includes(` ${t} `),
      ).length;
      if (headlineHits === 0) continue;
      seenUrls.add(item.url);
      scored.push({
        headlineHits,
        totalHits,
        lead: {
          title: item.title,
          url: item.url,
          publisher: feed.publisher,
          sector: feed.sector,
          publishedAt: item.publishedAt,
          label: "Live lead",
        },
      });
    }
  }
  scored.sort(
    (a, b) =>
      b.headlineHits - a.headlineHits ||
      b.totalHits - a.totalHits ||
      (b.lead.publishedAt || "").localeCompare(a.lead.publishedAt || ""),
  );
  return scored.slice(0, limit).map((s) => s.lead);
}

export function buildLiveNewsReceipt(result: Omit<LiveNewsResult, "receipt">): string {
  const lines = [
    "Culture Credit Check, live leads receipt",
    `Search: ${result.query}`,
    `Checked: ${result.accessedAt} across ${result.feedsChecked} vetted publisher feeds`,
    "Label: Live lead. A live lead is a dated headline from a named publisher, not a Sourced verdict. Open it, read it, and corroborate it before citing.",
    "",
  ];
  if (!result.leads.length) {
    lines.push("No live leads matched in the feeds checked. That is a gap in the live pull, not proof about the claim.");
  }
  result.leads.forEach((lead, i) => {
    lines.push(`${i + 1}. ${lead.title}`);
    lines.push(`   ${lead.publisher} · ${lead.publishedAt ? lead.publishedAt.slice(0, 10) : "date not in feed"} · ${lead.url}`);
  });
  return lines.join("\n");
}
