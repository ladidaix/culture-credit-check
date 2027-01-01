# Building Culture Credit Check

The build is fully open source and reproducible. There is no proprietary
build wrapper, no hosted editor, and no account needed to build or run the
site. Source of record:
https://github.com/ladidaix/culture-credit-check-agpl (see
AGPL-REBUILD.md and POINTER-SWITCH.md for the domain switch status). The
same commands work on a laptop, in GitHub CI, and on Vercel.

## Prerequisites

- Node.js 20 or newer (developed on Node 24), or Bun 1.2 or newer
  (developed on Bun 1.4). Either package manager works; `bun.lock` is the
  committed lockfile.
- Git. Nothing else: no API keys, no database, and no environment variables
  are required to build, test, or run the site.

## Steps

```sh
git clone <this repository>
cd culture-credit-check-agpl
bun install --frozen-lockfile   # or: npm install
bun run dev                     # local dev server on port 8080
bun run test                    # unit tests plus corpus verification
bun run build                   # production build into .output/
bun run preview                 # preview the production build
bun run gate                    # pre-push guardrails (counts, shards, labels)
```

`vite.config.ts` is a plain, direct Vite config. It composes only open-source
plugins: Tailwind CSS, tsconfig paths, TanStack Start, Nitro (production
builds only), and the React plugin. On Vercel the `VERCEL` environment
variable switches Nitro to its `vercel` preset so output lands in
`.vercel/output`; anywhere else Nitro uses its default Node server preset,
so a local production build needs no hosting account.

## Dependencies and licenses

All runtime and build dependencies are open source. The direct dependencies
and their licenses:

| Package | Role | License |
| --- | --- | --- |
| react, react-dom | UI runtime | MIT |
| @tanstack/react-start, @tanstack/react-router, @tanstack/react-query | Routing, SSR, data | MIT |
| vite, @vitejs/plugin-react | Build tool | MIT |
| tailwindcss, @tailwindcss/vite, tw-animate-css | Styling | MIT |
| nitro | Production server output | MIT |
| vite-tsconfig-paths | Path aliases | MIT |
| @radix-ui/* | Accessible primitives | MIT |
| lucide-react | Icons | ISC |
| clsx, tailwind-merge | Class names | MIT |
| class-variance-authority | Component variants | Apache-2.0 |
| typescript | Types | Apache-2.0 |
| vitest, eslint, prettier | Tests, lint, format | MIT |

Transitive dependencies keep their own licenses in `node_modules`; the
lockfile pins every version, so a frozen install reproduces the exact tree.

## Licenses for this project

- Code: AGPL-3.0-or-later, see `LICENSE`. The direct dependencies above
  use MIT, ISC, or Apache-2.0 terms and keep those licenses. Copies
  already received under the earlier MIT license keep those MIT rights.
- Original human-reviewed data: CC BY 4.0, and upstream records keep their
  own terms, see `DATA_LICENSE.md` and `DATA_SOURCES.md`.
- Name and logo: see `TRADEMARK.md`. Forks use a different name and logo.

## Rebuilding the corpus

The committed corpus shards are build inputs, not build outputs, so the site
builds offline. To regenerate the corpus from the open catalogs, run
`node scripts/ingest.mjs`; per-source licenses, deduplication, and
provenance rules are in `DATA_SOURCES.md`. Export a snapshot with
`node scripts/export-snapshot.mjs`.
