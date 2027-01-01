# AGPL clean-history rebuild

Jan 1, 2027. Owner-approved rebuild of Culture Credit Check in a parallel
scratch workspace with new git history.

## Why

Earlier versions were distributed under the MIT license. Copies already
received under MIT keep those rights permanently; that grant cannot be
revoked for those copies. As copyright holder, the owner may license future
versions on different terms. This rebuild makes the future version's terms
unambiguous: AGPL-3.0-or-later from the first commit, with no MIT-licensed
commit anywhere in this history.

## What this is

1. New repository history. The first commit contains only the license files
   (LICENSE, DATA_LICENSE.md, TRADEMARK.md, NOTICE.md) under
   AGPL-3.0-or-later. Code, config, docs, tests, and corpus shards land in
   the commit after it.
2. Same application, reused as the copyright holder's future version: the
   tracked tree of the earlier repo at its AGPL commit, copied file for
   file. No history, remotes, or build artifacts carried over.
3. No Lovable dependency. `vite.config.ts` is a direct, open-source Vite
   config (Tailwind, tsconfig paths, TanStack Start, Nitro on production
   builds, React plugin). The build reproduces locally, in GitHub CI, and
   on Vercel with no proprietary wrapper and no account. See BUILDING.md.
4. Licenses stay separate: code AGPL-3.0-or-later (LICENSE), original
   human-reviewed data CC BY 4.0 with upstream records under their own
   terms (DATA_LICENSE.md, DATA_SOURCES.md), name and logo unlicensed
   (TRADEMARK.md).

## What this is not

1. The owner authorized the pointer switch Jan. 1, 2027. This history
   publishes as https://github.com/ladidaix/culture-credit-check-agpl, and
   https://culturecreditcheck.org moves to it once Vercel team access is
   authorized and the live domain verifies the new build.
2. The earlier repository (https://github.com/ladidaix/culture-credit-check)
   stays public and untouched until the new repository and domain verify
   live, then goes private. It is never deleted or history-rewritten.
3. Not a relicense of upstream data or of MIT copies already out. Both keep
   their existing terms.

## Gate before any publication

```sh
bun install --frozen-lockfile
bun run typecheck
bun run test
bun run build
bun run gate
```

All five pass locally before the publication decision is put to the owner.
