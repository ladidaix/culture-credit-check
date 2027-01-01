## Build and hosting

This is the AGPL clean-history rebuild (see `docs/AGPL-REBUILD.md`). The
owner authorized the pointer switch Jan. 1, 2027: this history publishes
to GitHub (`ladidaix/culture-credit-check-agpl`) and culturecreditcheck.org
moves to it once Vercel team access is authorized and the live domain
verifies the new build. The earlier repo (`ladidaix/culture-credit-check`)
is never deleted or history-rewritten, and it goes private only after the
new repository and domain verify live. See `docs/POINTER-SWITCH.md`. The build is fully open source and
reproducible locally with no proprietary wrapper; see `docs/BUILDING.md`.
Keep `main` in a working state: tests, typecheck, guardrails gate, and a
production build pass before every push. Never rewrite published history.

## Project rules

- All credit data, confidence states, verdict rules, citation text, and CSV/JSON export live in `src/lib/records.ts` as pure functions; components only render them. Why: the rules are tested in `src/test/records.test.ts` and must not drift between screens.
- A credit is a discriminated union on `confidence` (sourced, conflicting, unsourced, missing). Never add a fifth state or an optional maker on a sourced credit. Why: missing must stay unrepresentable as a guess.
- Reporter state (corrections queue, correction packet draft, checklist ticks, recent checks, saved records, review marks, beta feedback draft) lives in `src/lib/session-store.tsx`, persisted through the pure helpers in `src/lib/device-storage.ts` to localStorage only, loaded in an effect after hydration. Why: the owner asked for no accounts and no backend, and server and first client render must match.
- Keyboard rules for search live in `src/lib/search-keys.ts` as pure functions; `src/components/search/search-view.tsx` only applies them. Why: the key behavior is tested without a browser.
- Status colors come from the `sourced`, `conflicting`, `unsourced`, and `missing` tokens in `src/styles.css`, used through `src/components/confidence-badge.tsx`. Why: one place defines how each state looks.
- The corpus in `src/lib/records.ts` holds only real records supplied by the owner. Every source carries a name, a URL kept exactly as supplied, a source class, and a recorded date; unsourced and missing credits carry a note and never a source; context that is not a credit goes in the record's `notes`. Why: a rumor or an unverified item must never reach the credits block.
- Authenticity evidence states are a separate list from the four credit confidence states and carry no score. Why: the owner ruled out detector scores and a real-versus-fake binary.
