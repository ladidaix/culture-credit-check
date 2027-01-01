import { describe, expect, it } from "vitest";
import {
  buildLiveNewsReceipt,
  feedsForSectors,
  matchLeads,
  parseFeed,
  queryTerms,
  GENERAL_FEEDS,
  SECTOR_FEEDS,
  MAX_FEEDS_PER_PULL,
} from "@/lib/live-news";

const RSS = `<?xml version="1.0"?><rss version="2.0"><channel>
<item><title><![CDATA[Olivia Rodrigo announces stadium tour]]></title>
<link>https://example.com/rodrigo-tour</link>
<pubDate>Tue, 30 Dec 2026 10:00:00 GMT</pubDate>
<description>Dates, cities, and ticket details.</description></item>
<item><title>Weather &amp; traffic update</title>
<link>https://example.com/weather</link>
<pubDate>Tue, 30 Dec 2026 11:00:00 GMT</pubDate>
<description>Rodrigo fans should expect crowds near the arena.</description></item>
<item><title>No link item</title><description>Skipped.</description></item>
</channel></rss>`;

const ATOM = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">
<entry><title>Beyoncé wins album honor</title>
<link rel="alternate" href="https://example.com/beyonce-honor"/>
<published>2026-12-30T09:30:00Z</published>
<summary>Second honor this year.</summary></entry></feed>`;

describe("live news allowlist", () => {
  it("only allowlists https publisher feeds, never social platforms", () => {
    const all = [...GENERAL_FEEDS, ...Object.values(SECTOR_FEEDS).flat()];
    expect(all.length).toBeGreaterThan(30);
    for (const feed of all) {
      expect(feed.feedUrl).toMatch(/^https:\/\//);
      expect(feed.feedUrl).not.toMatch(/x\.com|twitter|instagram|tiktok|facebook|threads|reddit|bsky/);
    }
  });

  it("covers every sector with at least one feed", () => {
    const sectors = [
      "Music", "Internet culture", "Books", "TV and film", "Fashion", "Beauty",
      "Art, design, and architecture", "Theater and dance",
      "Comics and graphic storytelling", "Games", "Politics and government",
      "Crime and courts", "Education", "Labor and work",
      "Journalism, media, and advertising",
      "Philosophy, religion, and spirituality", "Science and space",
      "Health and medicine", "Climate and environment",
      "Business and economy", "Technology and AI", "Sports",
      "Food and agriculture", "Travel and hospitality", "Housing and cities",
    ];
    for (const sector of sectors) {
      expect(SECTOR_FEEDS[sector]?.length, sector).toBeGreaterThan(0);
    }
  });

  it("picks general plus sector feeds, deduped and capped", () => {
    const feeds = feedsForSectors(["Music", "Technology and AI"]);
    expect(feeds.length).toBeLessThanOrEqual(MAX_FEEDS_PER_PULL);
    expect(new Set(feeds.map((f) => f.feedUrl)).size).toBe(feeds.length);
    expect(feeds.some((f) => f.publisher === "Billboard")).toBe(true);
    expect(feeds.some((f) => f.publisher === "BBC News")).toBe(true);
    const fallback = feedsForSectors([]);
    expect(fallback.some((f) => f.publisher === "Variety")).toBe(true);
  });
});

describe("feed parsing", () => {
  it("parses RSS items with CDATA, entities, and dates", () => {
    const items = parseFeed(RSS);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      title: "Olivia Rodrigo announces stadium tour",
      url: "https://example.com/rodrigo-tour",
      publishedAt: "2026-12-30T10:00:00.000Z",
    });
    expect(items[1]?.title).toBe("Weather & traffic update");
  });

  it("parses Atom entries with alternate links", () => {
    const items = parseFeed(ATOM);
    expect(items).toHaveLength(1);
    expect(items[0]?.url).toBe("https://example.com/beyonce-honor");
    expect(items[0]?.publishedAt).toBe("2026-12-30T09:30:00.000Z");
  });

  it("survives a truncated feed", () => {
    expect(parseFeed(RSS.slice(0, 320))).toHaveLength(1);
    expect(parseFeed("not xml at all")).toEqual([]);
  });
});

describe("lead matching", () => {
  const feed = { publisher: "Billboard", sector: "Music", feedUrl: "https://www.billboard.com/feed/" };

  it("labels every match a Live lead, never Sourced", () => {
    const leads = matchLeads("Olivia Rodrigo tour", [{ feed, items: parseFeed(RSS) }]);
    expect(leads).toHaveLength(1);
    expect(leads[0]?.label).toBe("Live lead");
    expect(leads[0]?.publisher).toBe("Billboard");
    expect(Object.keys(leads[0] ?? {})).not.toContain("summary");
  });

  it("does not promote a lone summary mention", () => {
    const leads = matchLeads("Rodrigo arena crowds", [{ feed, items: parseFeed(RSS) }]);
    expect(leads.map((l) => l.title)).not.toContain("Weather & traffic update");
  });

  it("folds accents so plain queries match accented headlines", () => {
    expect(queryTerms("Beyonce album")).toEqual(["beyonce", "album"]);
    const leads = matchLeads("Beyonce album honor", [{ feed, items: parseFeed(ATOM) }]);
    expect(leads).toHaveLength(1);
  });

  it("returns nothing for a stopword-only query", () => {
    expect(matchLeads("what is the news", [{ feed, items: parseFeed(RSS) }])).toEqual([]);
  });
});

describe("receipt", () => {
  it("carries accessed time, feeds checked, and the not-Sourced warning", () => {
    const receipt = buildLiveNewsReceipt({
      query: "Olivia Rodrigo tour",
      accessedAt: "2026-12-30T15:00:00.000Z",
      feedsChecked: 14,
      leads: [
        {
          title: "Olivia Rodrigo announces stadium tour",
          url: "https://example.com/rodrigo-tour",
          publisher: "Billboard",
          sector: "Music",
          publishedAt: "2026-12-30T10:00:00.000Z",
          label: "Live lead",
        },
      ],
    });
    expect(receipt).toContain("2026-12-30T15:00:00.000Z");
    expect(receipt).toContain("14 vetted publisher feeds");
    expect(receipt).toContain("not a Sourced verdict");
    expect(receipt).toContain("https://example.com/rodrigo-tour");
  });
});
