# Guardrails and efficiency

Audit Dec 30, 2026. Slow down if needed, no errors slip through.

## Risks found
1. Shard ceiling: largest ingested shard about 88 MB, GitHub hard limit 100 MB. Re-shard 32 to 64 before crossing 90 MB.
2. OOM: full-corpus ingest, stats, and search-index builds have OOM-killed. Streaming merge/index only, sparse checkpoints, never hold all records plus maps.
3. Count drift: README badge and llms.txt lagged hourly tranches. Homepage reads corpus-stats, README/llms are hand-updated.
4. Deploy lag: Vercel trails push by about one tranche. Live count is not proof of latest commit; check commit plus llms after deploy settles.
5. Duplicates: dedupe gate plus verify-corpus zero duplicate ids/claims is load-bearing. Never bypass for speed.
6. Live news: leads must never read as Sourced verdicts, allowlist only, metadata only, 429 stops host.

## Pre-push gate
Run `bun run gate` fast, `bun run gate:full` before push.
Gate checks counts README/llms vs corpus-stats, shard <90 MB, internal identity leak, live-lead labeling, then full typecheck, tests including verify-corpus, build.
Any failure: do not push. Rollback: `git revert HEAD`, push revert, verify live llms/homepage counts return to prior tranche. Never force-push.

## Efficiency, depth and breadth
- Breadth bulk where yield per hour is high and clean: ClinicalTrials collaborator axis, Open Library shallow offsets, Wikidata thin sectors.
- Depth where culture credibility lives: music, internet culture, fashion, beauty, theater, comics. Beauty pools exhausted, do not retry; new legitimate beauty sources only.
- Stop lanes with collapsing yield (Met named-constituent range) instead of burning hourly slots.
- One tranche, one commit, counts reconciled same commit. Prep in parallel, merge sequentially through dedupe gate.
- Fellowship scale: corpus to database/object storage, code stays GitHub, import scripts rebuild data. JSON shards are prototype only.

## Panel brief
Four seats Claude, ChatGPT, Gemini, Copilot, personal accounts, never Grok. Ask: tighten guardrails, efficiency depth vs breadth, error risks. Blocked seat reported blocked, never simulated. Filter through ladi taste: clean, branded, no amateur, integrity over count.

## Capacity split, ladi direction Dec 30, 2026
Half build capacity stays current: day-of news, releases, recalls, and corrections across all 25 sectors and counting, so product remains current, not just backlog catalog. Half backlog depth.
Priority window now until 3 AM ET Dec 31, 2026: focus day-of/current plus Dec 2020 to today coverage across industries/sectors first, audit counts by sector and year, import legitimate current/recent first, then switch gears to backlog. Integrity slow and clean overrides speed.

## No blind imports, international coverage
No blind imports. Every tranche names source, license, sector, country/language fields as stated, dedupe result. Maximize sources across sectors, countries, languages. Non-English vetted sources keep original title plus language tag; translation only labeled translation, never replace original. Never guess region or language.
Audit Dec 30, 2026 ingested credits: language not stated 3,601,973; eng 380,169; ger 17,666; fre 14,691; spa 13,103; country not stated 2,657,732; United States 355,422; Japan 92,804; Germany 85,586; France 65,666. Year 2020-2026 total 975,473 credits, pre2020/unknown 3,165,970. Current/recent and non-English are the gap.
International UX: interface in English, declared lang="en" so browser and phone translation can offer itself; header Translate note explains it. No fake language menu that relabels an English page. Original titles and names marked translate="no", record title lang tag when source states a mappable language, translated title only where source supplies both and labeled. hreflang en plus x-default only until a locale ships human-reviewed strings. Fellowship: full UI i18n open-source message catalogs, hreflang per locale route, translated UI reviewed by humans, never machine-translated credits as sourced. See docs/TRANSLATION.md.
Accessibility: screen reader semantics, labels, focus visible/order, contrast, keyboard, captions/transcripts for any media, visual alerts not audio-only, reduced motion, large text scaling. Audio read-aloud receipt option via browser speechSynthesis, no account, user-triggered only. Panel evaluates all.
