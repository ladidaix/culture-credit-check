# Code cleanup audit, Dec 27, 2026

This note records a safe cleanup pass and the corrections that came before it.
Nothing in this pass rewrites git history. The earlier commits stay public,
including the mistakes, and this note explains what changed and why.

## What we removed

1. We removed 40 unused interface components from `src/components/ui/`.
   The site only imports six of them: button, checkbox, input, label,
   select, and textarea. The rest came with the starter template and no
   page, component, or test imported them.
2. We removed `src/hooks/use-mobile.tsx`, because only the unused sidebar
   component imported it.
3. We removed 33 dependencies that only the deleted components used.
   That includes most of the Radix packages and template packages for
   charts, carousels, calendars, drawers, forms, and toasts.
4. We taught ESLint and Prettier to ignore generated output, deployment
   output, the public data shards, and the ingested corpus files. A lint
   run should check the code we wrote, not thousands of data files.

## What we deliberately kept

1. We kept the checklist panel, the corrections form, and the demo guide
   components. Nothing imports them today, but they are product work, not
   template clutter, so deleting them is a product decision, not cleanup.
2. We kept the error capture and error reporting modules. The root route
   and the server entry import them, so they are live code.
3. We did not run a repo-wide formatter. The lint run reports about two
   thousand formatting differences, and fixing them in one giant commit
   would bury real changes. Formatting belongs in its own reviewed commit.

## Corrections we are not hiding

1. On Dec 27, 2026, an internal editorial note was briefly visible on the
   public methodology page. We removed it the same day and swept the live
   site and the repo for internal draft language. The commits that added
   and removed it remain in the public history.
2. Earlier counts overstated the corpus because duplicate claims were
   counted more than once. We deduplicated the corpus, recounted it, and
   reconciled the totals everywhere they appear.
3. Earlier copy said "peer-reviewed" where the honest claim was scholarly
   research with the venue checked, and it said "ready to publish" where
   the honest claim was sourced credits on file. We corrected both.
4. A stale credit count stayed on the homepage after the corpus grew.
   Counts now come from one generated source, and a test reconciles them.

## How we verified this pass

1. TypeScript checks pass with no errors.
2. The full test suite passes.
3. The production build passes.
4. The deployed site loads, and the live counts match the corpus.

If a removed component is ever needed again, it can return in a normal
commit with the feature that uses it. Cleanup should make the repo easier
to trust, not harder to audit.
