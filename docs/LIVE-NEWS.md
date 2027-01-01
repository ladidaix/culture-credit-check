# Live news pull

Thin slice, shipped Dec 30, 2026. When a corpus search misses or
returns fewer than five records, the search page checks vetted
publisher RSS feeds in real time and shows dated headlines as
**Live leads**.

## Rules

- A live lead is never a Sourced verdict. It is a dated headline from
  a named publisher that still has to be opened, read, and
  corroborated before citing.
- Metadata only: title, link, source, and date. No body text is
  shown or stored, and every lead links back to the publisher.
- Only the hardcoded allowlist in `src/lib/live-news.ts` is fetched:
  general feeds (BBC News, NPR, The Guardian, The New York Times,
  Al Jazeera, ProPublica) plus sector feeds across all 25 sectors and counting,
  or a culture core when no sector is detected. At most 16 feeds
  per pull.
- No user URL is fetched, so there is no scraping and no SSRF
  surface. No paywall or login wall is crossed. Social platforms
  are not on the list; a social post stays a lead for the link
  checker, never an answer.
- Feeds are the publishers' own public RSS, fetched server-side
  with an identifying user agent, a 4.5 second timeout, and a
  600 KB byte cap. Responses are cached in memory for 15 minutes
  per feed, so repeat searches do not re-hit a publisher. A 429 or
  any failure skips that feed for the cache window.
- A lead needs a query term in the headline. A passing mention in a
  feed summary never becomes a lead on its own.
- Every pull carries a copyable receipt: query, accessed timestamp,
  feeds checked, and the not-a-Sourced-verdict warning.

## Fellowship build-out

This is the thin slice. The fellowship version widens the allowlist
with publisher agreements where feeds need them, adds sitemap and
API sources for the long tail, promotes corroborated live leads
into the corpus through the daily sweep, and measures lead-to-cite
time with journalist testers.
