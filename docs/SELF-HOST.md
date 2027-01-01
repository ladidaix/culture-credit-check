# Self-host and replication kit

```sh
git clone https://github.com/ladidaix/culture-credit-check-agpl
cd culture-credit-check-agpl
npm install
npm run dev
npm test
npm run build
```

Rebuild the corpus with `node scripts/ingest.mjs` and export a snapshot with
`node scripts/export-snapshot.mjs`. Source licenses live in DATA_SOURCES.md,
field definitions in docs/DATA-DICTIONARY.md, and editorial rules in
CONTRIBUTING.md and docs/CORRECTIONS.md. A replication keeps the three labels,
the source-required correction rule, and the no-detector-score rule, or it
isn't this workflow.

Build steps, dependency licenses, and hosting notes: docs/BUILDING.md.
