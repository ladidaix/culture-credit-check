![Culture Credit Check](docs/assets/banner.png)

[![License: AGPL-3.0-or-later](https://img.shields.io/badge/License-AGPL--3.0--or--later-c2185b.svg?labelColor=3d0a1e)](LICENSE)
[![Live site](https://img.shields.io/badge/Live-culturecreditcheck.org-c2185b.svg?labelColor=3d0a1e)](https://culturecreditcheck.org)
[![Credits](https://img.shields.io/badge/Credits-5%2C113%2C137-c2185b.svg?labelColor=3d0a1e)](https://culturecreditcheck.org/scope)
[![Sectors](https://img.shields.io/badge/Sectors-25-c2185b.svg?labelColor=3d0a1e)](https://culturecreditcheck.org/scope)
[![Methodology](https://img.shields.io/badge/Read-Methodology-c2185b.svg?labelColor=3d0a1e)](https://culturecreditcheck.org/methodology)
[![The commons](https://img.shields.io/badge/Join-The_commons-c2185b.svg?labelColor=3d0a1e)](https://culturecreditcheck.org/commons)

![Culture Credit Check search](docs/assets/demo.png)

Search anything you're about to publish and get sources you can cite, what conflicts, what is missing, and a receipt.

Search like Google, cite like a journalist: results are only legitimate news, scholarly research (check the venue), primary and official records, and open catalogs. No slop, no SEO or AI content farms, and social posts are labeled leads to verify, never answers.

Free for journalists, creators, and the public, with no account and no paywall.


<details>
<summary>Plain URLs</summary>

```text
Live site:   https://culturecreditcheck.org
Check a link: https://culturecreditcheck.org/check
Browse:      https://culturecreditcheck.org/browse
The commons: https://culturecreditcheck.org/commons
Source:      https://github.com/ladidaix/culture-credit-check-agpl
```

</details>

![◆](docs/assets/divider.png)

## What it does

1. Use one search box for a name, work, claim, trend, or link across twenty-five
   sectors and counting, culture first: music, internet culture, books, TV and film, fashion, beauty, art, design, and architecture, theater and dance, comics and graphic storytelling, games, politics and government, crime and courts, education, labor and work, journalism, media, and advertising, philosophy, religion, and spirituality, science and space, health and medicine, climate and environment, business and economy, technology and AI, sports, food and agriculture, travel and hospitality, and housing and cities. Fashion and beauty stay separate. Local and international are geographic hubs in browse, not
   sectors. Astrology sits inside philosophy, religion, and spirituality as
   sourced belief and practice, not verified fact.
2. See every credit claim with its source, source class, recorded date, and
   one of three labels: Sourced, Conflicting, or Missing. Conflicts show both
   claims. Missing means no inspectable source backs the claim yet, so don't
   publish it as fact.
3. Corpus credits show first. Then related sources you can cite follow,
   ranked by validity first and recency second, with plain tier and currency
   labels and missing next checks. A pasted link goes through the source
   checker. It doesn't declare a post true or false, and no AI answer
   replaces the sources.
4. Copy a dated receipt or a caveated credits block, and export records as CSV
   or JSON.

The corpus holds 5,113,137 credits across 4,079,827 records as of Jan. 1, 2027, and
a test reconciles those totals. Every sourced claim carries a source link.
Missing and conflicting credits carry an honest note instead of a guess.

![◆](docs/assets/divider.png)

## Run it locally

```sh
npm install
npm run dev
npm test
npm run build
```

Fully open-source build, no proprietary wrapper and no account needed.
Dependencies, licenses, and Vercel/local steps: docs/BUILDING.md.

![◆](docs/assets/divider.png)

## Corpus and sources

Run `node scripts/ingest.mjs` to rebuild the ingested corpus from open
catalogs. See DATA_SOURCES.md for licenses, regional catalogs, deduplication,
and per-claim provenance, and docs/DATA-DICTIONARY.md for field definitions.
Export a full snapshot with `node scripts/export-snapshot.mjs`.

![◆](docs/assets/divider.png)

## Docs

1. docs/NEWSROOM-GUIDE.md, the deadline workflow and training path.
2. docs/ACCESSIBILITY.md, the WCAG 2.2 AA target and audit checklist.
3. docs/CORRECTIONS.md, corrections, right of reply, and service targets.
4. docs/GOVERNANCE.md, advisory board charter and conflicts register.
5. docs/SUSTAINABILITY.md, maintenance, preservation, and funding plan.
6. docs/SELF-HOST.md, the replication kit.
7. docs/BETA-EVIDENCE.md, beta task script and results template.
8. docs/RJI-CHECKLIST.md, fellowship requirements mapped to evidence.
9. docs/ACCOUNTS-AND-IDENTITY.md, no account to read or check, pseudonymous
   contributor identity, passkeys, privacy, and anti-brigading.

![◆](docs/assets/divider.png)

## License and status

Copyright (c) 2026 Diana "ladidai" Umana. Code in this and future
versions is licensed under the GNU Affero General Public License,
version 3 or (at your option) any later version (AGPL-3.0-or-later, see
LICENSE), so anyone who runs a modified version as a network service
must offer its users the corresponding source. Original human-reviewed
data is shared under CC BY 4.0 (see DATA_LICENSE.md), and upstream
records keep their own terms. Forks may use the code under
AGPL-3.0-or-later with a different name and logo (see TRADEMARK.md).
Copies already received under the earlier MIT license keep those MIT
rights, because that grant is irrevocable for those copies. This repository is public. Culture Credit Check is
separate from every other product: separate repo, domain, accounts, and
roadmap, with no shared code or data. The separation covenant lives on the commons page.
