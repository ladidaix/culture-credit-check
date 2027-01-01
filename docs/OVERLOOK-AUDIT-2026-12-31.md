# Overlook audit, Dec 31, 2026

Panel-ready. Submission Jan 7, 2027, ladi submits herself, official deadline
Jan 8, 2027. No outreach, submission, or spend in this audit. Counts rounded
to the nearest 0.1 million in prose.

## Ranked gaps

1. **Kat answer is the gating unknown.** Prototype-versus-launched framing,
   journalist outreach, beta asks, and backlink promotion all wait on Kat
   Duncan. Quiet technical work continues. Blocker: her reply after Jan 4.
2. **Country coverage is uneven.** Corpus is about 4.4 million credits, but
   country is unstated on most records and some countries may have zero
   stated-country credits. Target: every country, territories where
   legitimate sources exist, country never guessed. In progress separately.
3. **Language coverage is English-heavy.** Language unstated on most credits.
   Target: more living, Indigenous, minority, and dead or historical
   languages, original titles kept, language tagged, translations labeled,
   nothing guessed. UI i18n, hreflang, and native-language search are
   fellowship build, not done. Language dropdown alone is a thin slice.
4. **Current versus backlog balance.** Half day-of current imports, half
   backlog depth. December 2020-to-today coverage across all 25 sectors is
   not evenly complete and must not be claimed complete. Beauty was thinnest
   and got a Dec 31 focus pass to about 25.6 thousand credits.
5. **Sector imbalance.** Health and medicine dominates; beauty, fashion, and
   other culture sectors are far thinner. Reviewers may read bulk clinical
   credits as count inflation unless culture-first framing and sector counts
   stay visible and honest.
6. **Accessibility proof, not just features.** Skip link, focus, keyboard,
   reduced motion, and 44px targets exist. Still owed: axe in CI, 200 percent
   zoom contrast audit, screen-reader testing on search, record, and checker
   flows, read-aloud receipts, captions and transcripts where media is
   involved, and a named accessibility contact. Do not claim WCAG compliance
   until audited.
7. **App and relays.** Installable web app first: manifest, theme color, and
   home-screen metadata shipped Dec 31. No service worker yet, so offline
   saved checks and install prompts are not guaranteed. Native app only if
   journalists demand it. Relays, including Nostr-like sync, help corrections
   and saved-check sync; they are not required for access and must not become
   an account wall.
8. **Discoverability held, technical SEO ready.** Robots, sitemap, llms.txt,
   OG and Twitter cards, stable record URLs, and GitHub README exist. Missing
   or fellowship-phase: Search Console verification, canonical and JSON-LD
   coverage on every route, record-level sitemap strategy at corpus scale,
   embeddable receipt badge, citations and backlinks from journalist
   resources. Public promotion waits for Kat.
9. **Storage ceiling.** Versioned JSON shards in GitHub approach per-file
   limits; gate ceiling 90 MiB, GitHub hard limit 100 MB. Fellowship plan:
   code, sample data, docs, and import scripts in public GitHub; corpus in
   database and object storage with a separate search index. Re-shard before
   the next big merge.
10. **Security surface.** Open-source build no longer needs Lovable. Still
    owed: security headers review on Vercel, dependency and secret scanning
    cadence, private vulnerability reporting verification, feedback and flag
    delivery test, rate-limit review on live-news pull. security.txt shipped
    Dec 31 pointing at feedback and SECURITY.md.
11. **Application second round.** First round publicly requires no budget,
    letters, samples, beta commitments, or covenant. Packet exists: $75,000
    budget, beta ask, letter template, sample set including Music Business
    Worldwide, Daily Dot, and Business Insider, covenant concept. Ladi
    approvals still open; nobody contacted.
12. **Interview grill.** Expect: you vibe-coded this; prototype already
    launched; why not Google; why credits count is not inflation; who tests
    it; what happens when sources conflict; sustainability after fellowship.
    Answer honest: ladi directed product, methodology, sources, and
    guardrails; AI assisted building; journalist testing proves usefulness.
    Rehearse with panel questions, no bluffing.
13. **Trust modeling gaps.** Imported lanes model mostly Sourced credits;
    Missing and Conflicting modeling, claim-level checks, photo provenance,
    and nonprofit live query remain open. Sourced never means true.
14. **FormSubmit activation unconfirmed.** Feedback and flag delivery must be
    tested end to end before claiming the correction loop works.

## Easy wins shipped Dec 31, 2026

- Web app manifest with existing burgundy icons, theme color, and mobile
  web-app metadata, so home-screen install metadata is correct.
- `.well-known/security.txt` with feedback contact and SECURITY.md policy.
- This audit and panel brief.

Gate, tests, typecheck, and build must pass before push; live check after.

## Panel brief

Seats: Claude, ChatGPT, Gemini, and Copilot on personal accounts, never
Grok. Copilot was not available Dec 31, 2026 and is reported blocked, never
simulated or substituted. Perplexity is a research seat only, not a core
panel seat, for source and competitor checks with citations.

Questions for each seat: rank the gaps above for Jan 7; what would RJI
reviewers distrust; is country and language coverage framing honest; does
the PWA and relay plan help journalists or distract; what interview grill
questions are missing; what easy win is unsafe. Converge criteria, dissents,
and a named winner. Filter changes through ladi taste and reviewer fit.
