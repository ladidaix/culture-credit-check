# Pointer switch checklist

Owner decision, Jan 1, 2027: once this AGPL build is presentable and
functional, switch link, domain, and repo pointers to it, verify the new
link live (including the link Kat Duncan receives), then make the old repo
private as soon as reasonably possible. Never delete the old repo. Each
sharing or deployment step waits for the owner's explicit go; this file is
the runbook, not the authorization.

## Preconditions (verified locally, Jan 1, 2027)

1. Clean history: first commit is AGPL-3.0-or-later license files only; no
   MIT commit anywhere in this history.
2. Corpus at 5,113,137 credits across 4,079,827 records as of Jan. 1,
   2027 (rounded 5.1 million credits across 4.1 million records), after
   the Jan. 1 corpus tranche and the clean coverage tranche. The flagged
   birthplace, filming-country, and catalog place-subject pools were not
   merged. Full gate, typecheck, tests, build, and corpus verifier results
   are recorded in the switch report before any push counts as done.
3. Production build serves locally: `/` and `/scope` return 200 with the
   Culture Credit Check title.
4. No Lovable dependency in code or config; direct open-source Vite build.

## Switch sequence

1. Owner go: create the new public GitHub repository (suggested name
   `ladidaix/culture-credit-check-agpl`, or rename after the old repo goes
   private if the canonical name must be reused; renaming either repo is a
   sharing change and needs its own go).
2. Push this history (`main`) to the new repo. Confirm on GitHub: LICENSE
   renders as AGPL-3.0, README badges and counts render, CI passes.
3. Owner go: point Vercel at the new repo (new project or relink the
   existing project; keep the old deployment until the new one is verified
   on a preview URL). Build command `bun run build`, Nitro `vercel`
   preset via the `VERCEL` env var, no new env vars required.
4. Verify preview deployment: `/`, `/scope`, `/check`, `/browse`,
   `/commons`, `/methodology` return 200; search returns corpus results;
   counts read 5,113,137 credits across 4,079,827 records.
5. Owner go: move the `culturecreditcheck.org` domain to the new
   deployment. Verify the live domain serves the new build (check a page
   that differs, or the deployment header), over HTTPS, on desktop and
   mobile widths.
6. Update every pointer to the new repo link: README and docs in this repo,
   the commons/methodology pages if they name the repo, CITATION.cff,
   application drafts, and the link prepared for Kat Duncan. Send Kat the
   new link only after it resolves live.
7. Only after steps 2, 5, and 6 verify live: owner go to make the old repo
   `ladidaix/culture-credit-check` private. Do not delete it, do not
   rewrite its history. Note that privatizing does not revoke MIT rights in
   copies already received.
8. Record the switch: date, new repo URL, deployment URL, and confirmation
   that the old repo is private and retained.

## Rollback

Until step 7, rollback is repointing the domain and links back to the old
repo and deployment, which stay untouched throughout. After step 7, the
old repo can be made public again by the owner if needed; nothing is
deleted at any step.

## Switch status, Jan. 1, 2027

Owner go received Jan. 1, 2027 to execute this switch. New repository
pointer: https://github.com/ladidaix/culture-credit-check-agpl. Site
GitHub links, CITATION.cff, security.txt policy, self-host docs, and the
feedback default repo now point at the new repository. The domain step
and the old-repo private step wait until Vercel team access is authorized
and the live domain verifies the new build on /, /scope, /check, /browse,
/commons, /methodology, and /llms.txt. Until then the old repository
stays public and untouched, and nothing is deleted.
