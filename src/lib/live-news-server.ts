import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import {
  buildLiveNewsReceipt,
  feedsForSectors,
  matchLeads,
  parseFeed,
  queryTerms,
  type LiveFeed,
  type LiveNewsResult,
  type ParsedFeedItem,
} from "@/lib/live-news";
import { detectDivisions } from "@/lib/source-check";

/** Server side of the live pull. Fetches only the hardcoded publisher
 * RSS allowlist in live-news.ts, with an identifying user agent, a
 * short timeout, a byte cap, and a 15 minute in-memory cache per
 * feed, so repeat searches never re-hit a publisher. A 429 or any
 * failure skips that feed for the cache window. Metadata only:
 * headline, link, source, and date leave this module. */

const CACHE_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 4500;
const MAX_FEED_BYTES = 600_000;
const CONCURRENCY = 8;
const UA = "CultureCreditCheck/1.0 (+https://culturecreditcheck.org/methodology)";

interface CacheEntry {
  at: number;
  items: ParsedFeedItem[];
}
const feedCache = new Map<string, CacheEntry>();

/** Per-address burst limit, separate from the feedback limiter. The
 * feed cache already bounds upstream traffic; this bounds compute. */
const pullHits = new Map<string, number[]>();
const PULL_LIMIT = 30;
const PULL_WINDOW_MS = 10 * 60 * 1000;
function pullAllowed(key: string, now = Date.now()): boolean {
  const recent = (pullHits.get(key) ?? []).filter((t) => now - t < PULL_WINDOW_MS);
  if (recent.length >= PULL_LIMIT) {
    pullHits.set(key, recent);
    return false;
  }
  recent.push(now);
  pullHits.set(key, recent);
  return true;
}

async function fetchFeedItems(feed: LiveFeed): Promise<ParsedFeedItem[]> {
  const cached = feedCache.get(feed.feedUrl);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.items;
  let items: ParsedFeedItem[] = [];
  try {
    const res = await fetch(feed.feedUrl, {
      redirect: "follow",
      headers: {
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
        "User-Agent": UA,
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (res.ok && res.body) {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        total += value.byteLength;
        chunks.push(value);
        if (total >= MAX_FEED_BYTES) {
          await reader.cancel().catch(() => undefined);
          break;
        }
      }
      const merged = new Uint8Array(Math.min(total, MAX_FEED_BYTES));
      let offset = 0;
      for (const chunk of chunks) {
        const slice = chunk.subarray(0, merged.byteLength - offset);
        merged.set(slice, offset);
        offset += slice.byteLength;
        if (offset >= merged.byteLength) break;
      }
      items = parseFeed(new TextDecoder().decode(merged));
    }
    // Non-OK, including 429, caches empty for the window: that host
    // is left alone until the cache expires.
  } catch {
    items = [];
  }
  feedCache.set(feed.feedUrl, { at: Date.now(), items });
  return items;
}

export async function pullLiveNews(rawQuery: string): Promise<LiveNewsResult> {
  const query = rawQuery.trim().slice(0, 200);
  const accessedAt = new Date().toISOString();
  if (!queryTerms(query).length) {
    const empty = { query, leads: [], accessedAt, feedsChecked: 0 };
    return { ...empty, receipt: buildLiveNewsReceipt(empty) };
  }
  const sectors = detectDivisions(query).map((d) => d.division);
  const feeds = feedsForSectors(sectors);
  const batches: { feed: LiveFeed; items: ParsedFeedItem[] }[] = [];
  for (let i = 0; i < feeds.length; i += CONCURRENCY) {
    const slice = feeds.slice(i, i + CONCURRENCY);
    const settled = await Promise.all(
      slice.map(async (feed) => ({ feed, items: await fetchFeedItems(feed) })),
    );
    batches.push(...settled);
  }
  const result = {
    query,
    leads: matchLeads(query, batches),
    accessedAt,
    feedsChecked: feeds.length,
  };
  return { ...result, receipt: buildLiveNewsReceipt(result) };
}

export const liveNewsServer = createServerFn({ method: "POST" })
  .inputValidator((data: { query: string }) => data)
  .handler(async ({ data }): Promise<LiveNewsResult> => {
    const ip =
      getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ||
      getRequestHeader("x-real-ip") ||
      "unknown";
    if (!pullAllowed(ip)) {
      const limited = {
        query: data.query.trim().slice(0, 200),
        leads: [],
        accessedAt: new Date().toISOString(),
        feedsChecked: 0,
      };
      return { ...limited, receipt: buildLiveNewsReceipt(limited) };
    }
    return pullLiveNews(data.query);
  });
