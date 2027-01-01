# Beta task cards

Seeded tasks for the beta pressure test across twenty-five sectors and
counting, culture first. These cards sample desks rather than listing every
sector. Fashion and beauty stay separate, and local and international are
geographic hubs across sectors, not sectors of their own. Each tester runs
the culture card first, then one card from their own desk. Time the usual method first, then
time Culture Credit Check, then compare which names changed.

Every card asks the same three closing questions:

1. What broke, and where exactly did you get stuck?
2. What was missing that an editor would ask for?
3. Would you open this on deadline again, and what would make you trust it?

Copy the receipt on every card. A card passes only if the tester can say,
in their own words, what they can publish, what needs a note, and what
needs a call first. No card asks for, or promises, a true or false verdict,
and no card uses a detector score.

## Culture and entertainment

Search a record with conflicting writer credits, open it, and say what you
would print. Then run one fashion record and one beauty record and confirm
the lanes read as separate, never merged.

## Politics and government

Paste a post claiming what an official did, with the claim you would
publish. Check that primary-source leads, like Congress.gov, the Federal
Register, or election officials, come before reporting, with dates, and
that superseded material is labeled instead of ranked as current.

## Science and space

Paste a research, discovery, or space post. Check that researcher, study,
institute, journal, and mission credits stay separate, and that preprints,
retractions, and corrections are labeled rather than flattened into settled
work.

## Health and medicine

Paste a disease or vaccine post. Check that current agency guidance and
scholarly studies (check the venue) list newest first, that preprints and retractions are
separated from settled work, and that older sources carry a still
applicable or historical label.

## Business and economy

Paste a post about earnings, inflation, or a company founder. Check that
filing and official-statistics leads come first, that preliminary figures
are not mixed with revised ones, and that founder credit stays separate
from current leadership.

## Climate and environment

Paste a storm, wildfire, or emissions post. Check that agency leads come
first, that a forecast is separated from what happened, and that warning
timestamps and updated measurements are visible.

## Technology and AI

Paste a post about an AI model, app, or data breach. Check the exact
product, version, and date, that designer and developer credits stay
separate from the company, and that authenticity is shown as evidence
states with no detector score.

## Education

Paste a school board or university post. Check whether the policy was
proposed, passed, or implemented, which school year and cohort it covers,
and who founded the institution, sourced rather than assumed.

## Crime and courts

Paste a post about an arrest, charge, or ruling. Check that allegations
stay separate from findings, that court-record leads come first, and that
amended charges, appeals, and corrections are named as next checks.

## Sports

Paste a post about a record, stat, or team founder. Check whether the stat
is official, preliminary, or later corrected, and that a fan account is
never treated as the record book.

## Local hub

Paste a post about a city council, zoning, or local institution decision.
Check the meeting date, whether the item was discussed, tabled, or
approved, and who founded the local paper or institution.

## International hub

Paste a post about a ceasefire, sanctions, or an international body.
Compare timestamps across outlets, check primary documents from the places
involved, and confirm the first version is not frozen as the final one.

## Scoring the session, honestly

Record time per task, where each tester got stuck, and the exact sentence
where trust rose or broke. A beta of eight is directional, not
statistical, and every figure quoted from the session carries its date and
its sample size. Quote nobody by name without their explicit yes.

## Feedback delivery

`/feedback` sends directly, no sender email required. Server chain in
`src/lib/feedback-server.ts`: Resend if `RESEND_API_KEY` is set in Vercel
(optional `FEEDBACK_TO`, `FEEDBACK_FROM`), else GitHub issue if
`FEEDBACK_GITHUB_TOKEN`/`GITHUB_TOKEN` is set, else FormSubmit free endpoint
to the maintainer inbox (one activation click there first time).
Honeypot, minimum fill time, and per-IP rate limit included. Copy packet
stays as fallback.
