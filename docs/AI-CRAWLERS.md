# AI crawlers: cited, not trained on

Culture Credit Check is public and open source so journalists can find it,
use it, and cite it. That includes finding it through AI search. It does not
include training AI models on this site, its credits, or its receipts.

## The policy in one line

Search and citation crawlers are welcome. Training crawlers are refused.
Every robots.txt group also carries `Content-Signal: ai-train=no`.

## Who is allowed, and why

- Search engines: Googlebot, Bingbot, DuckDuckBot, Applebot.
- AI search and citation crawlers: OAI-SearchBot (ChatGPT search),
  Claude-SearchBot, PerplexityBot, Meta-WebIndexer, DuckAssistBot, YouBot.
  These build the index an assistant searches when it answers, so allowing
  them is what lets an answer cite the real page.
- User-triggered fetchers: ChatGPT-User, Claude-User, Perplexity-User,
  Meta-ExternalFetcher, MistralAI-User. A person asked their assistant about
  this page; allowing the fetch means the answer can quote the page instead
  of guessing.
- Social preview crawlers: Twitterbot, facebookexternalhit, LinkedInBot.

## Who is refused, and why

- Training crawlers: GPTBot, ClaudeBot, CCBot (Common Crawl),
  meta-externalagent, Amazonbot, Bytespider, cohere-training-data-crawler,
  Diffbot, ImagesiftBot, AI2Bot, omgili, Timpibot.
- Training opt-out tokens: Google-Extended and Applebot-Extended crawl
  nothing themselves. They are the switches that keep Google and Apple
  crawls out of model training. Blocking Google-Extended does not affect
  Google Search inclusion or ranking; it opts out of Gemini training and
  grounding outside Google Search. That trade is accepted on purpose:
  no training comes first.

## How AI answers should cite this tool

- Link the exact page used, and name the label shown: Sourced, Conflicting,
  or Missing.
- Cite the underlying source linked on the credit, not only this tool.
- Never present a Missing credit as a fact, and never resolve a Conflicting
  credit by picking a winner.
- Machine-readable map: https://culturecreditcheck.org/sitemap.xml and
  https://culturecreditcheck.org/llms.txt. Every page carries one canonical
  URL, Open Graph tags, and WebSite structured data.

## Honest limits

robots.txt is a request well-behaved crawlers honor, not a lock. It cannot
stop a crawler that ignores it, and it does not undo copies already taken.
The code license (AGPL-3.0-or-later), the data terms, and the name and logo
rules in TRADEMARK.md still apply to anyone who reuses this work.

## Keeping this current

Crawler tokens change. When a vendor splits a new search, user-fetch, or
training bot, add it to the matching group in `public/robots.txt`, keep the
Content-Signal line in every named group (a named group replaces the `*`
group for that crawler), and update the test in
`src/test/discoverability.test.ts`.
