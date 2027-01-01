# Credit audit, Dec 27, 2026

Stratified audit across all sixteen lanes. Full-corpus counts plus an even
100-credit sample per lane (1,600 credits sampled).

## Headline finding

Imported lanes model only sourced credits, so their missing and conflicting
rates read 0.00%. That is a modeling gap, not proof of completeness. Missing
and conflicting credits concentrate in the 28 curated flagship records
(232 credits), where gaps are shown honestly instead of inferred.

## Full corpus by lane

| Lane | Records | Credits | Sourced | Conflicting | Missing | Unsourced | Missing rate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Music | 53,988 | 80,537 | 80,490 | 12 | 33 | 3 | 0.04% |
| Internet culture | 5,154 | 5,546 | 5,546 | 0 | 0 | 0 | 0.00% |
| Books | 51,175 | 67,511 | 67,511 | 0 | 0 | 0 | 0.00% |
| TV and film | 2,784 | 43,295 | 43,295 | 0 | 0 | 0 | 0.00% |
| Fashion | 5,219 | 5,418 | 5,418 | 0 | 0 | 0 | 0.00% |
| Beauty | 4,268 | 4,375 | 4,375 | 0 | 0 | 0 | 0.00% |
| Politics and government | 9,472 | 13,433 | 13,433 | 0 | 0 | 0 | 0.00% |
| Science and health | 33,097 | 38,455 | 38,455 | 0 | 0 | 0 | 0.00% |
| Business and economy | 2,566 | 3,322 | 3,322 | 0 | 0 | 0 | 0.00% |
| Climate and environment | 7,195 | 7,755 | 7,755 | 0 | 0 | 0 | 0.00% |
| Technology and AI | 5,165 | 6,006 | 6,006 | 0 | 0 | 0 | 0.00% |
| Education | 1,429 | 1,659 | 1,659 | 0 | 0 | 0 | 0.00% |
| Crime and courts | 5,372 | 9,549 | 9,549 | 0 | 0 | 0 | 0.00% |
| Sports | 3,648 | 3,772 | 3,772 | 0 | 0 | 0 | 0.00% |
| Local and community | 5,164 | 6,895 | 6,895 | 0 | 0 | 0 | 0.00% |
| World | 1,716 | 4,506 | 4,506 | 0 | 0 | 0 | 0.00% |

Total: 302,034 credits across 197,412 records.

## Stratified sample

100 credits per lane, evenly spaced, 1,600 total. Every sampled credit had an
https source. No sampled credit was missing or conflicting, which reflects
the imported-lane modeling gap above, not verified completeness.

## Flagship fixes this pass

ENERGY by Beyoncé featuring BEAM had no performer or engineer credit rows.
Performer credits for Beyoncé and BEAM are now sourced, and engineer stays
explicitly missing until recording, mix, and mastering engineers are sourced
line by line. Beyoncé album records for Renaissance, Lemonade, and Cowboy
Carter were added credits-first, with songwriter, producer, and engineer
missing rather than inferred.

Flagship records still carrying missing credits: The Message, Ice Ice Baby,
Alone Again, Doctor Who Original Theme, My Girl, When a Man Loves a Woman,
Dock of the Bay, good 4 u, ENERGY, Un Verano Sin Ti, Butter, Believe For It,
Punisher, MOTOMAMI, Renaissance, Lemonade, and Cowboy Carter.

## Next audit work

Model expected credit roles per lane so imported records can carry missing
rows, then re-audit. Until then, do not cite the 0.00% imported missing rate
as completeness.
