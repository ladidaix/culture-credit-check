# Accounts, identity, and open source

Decision, Dec 25, 2026: **no account to read or check, a lightweight
pseudonymous account only to contribute.** Open source and accounts aren't
opposites. Open source governs the code, method, and data licenses, and
whether anyone can inspect, fork, and self-host the tool. Accounts govern
who can write into the hosted commons, so a note, rating, or correction
has a persistent author who can be rate-limited, appealed, and held to a
history. Wikipedia is the precedent: anyone reads, editors are mostly
pseudonymous, and edits are attributed to a stable handle instead of a
legal name or a public IP address.

## The three tiers

1. **Reader, no account, forever.** Search, check a link, read notes and
   version history, copy receipts, and export CSV or JSON without signing
   up, paying, or giving an email address. This is the RJI promise: the
   resource is free, accessible, open-source, and immediately available to
   any journalist in the United States, with global use welcome. A login
   wall on reading or checking would break that promise, so it never
   ships.
2. **Contributor, pseudonymous and persistent.** Proposing a note, rating
   helpfulness, editing wiki-style, and filing a correction that enters
   the public queue need a stable handle. The handle can be a pseudonym.
   We never require a legal name, a phone number, or a newsroom email,
   because journalists and creators may need protection from retaliation,
   and a phone requirement excludes people and creates a sensitive
   database we don't want to hold.
3. **Verified role, optional and separate.** A contributor may optionally
   prove a role, journalist, creator, researcher, or librarian, by linking
   an account or domain they control. The badge says the role was checked.
   It never replaces the handle, never reveals a legal name by itself,
   and never buys rating weight. Perspective for diverse agreement comes
   from rating history, not from a badge or a declared identity.

## How a contributor signs in, ranked

1. **Passkey first.** A passkey is a discoverable WebAuthn credential. The
   private key stays on the person's device or in their credential
   manager, the site stores only a public key, and sign-in can be
   usernameless. There's no password to leak and no email address
   required to create the account. Recovery is the weak point, so account
   creation prompts for a second passkey on another device.
2. **Magic link as recovery and fallback, not the front door.** Email is
   optional. If someone adds one, it's used for recovery and correction
   notices, it's never shown publicly, and it's never sold or used for
   marketing. Magic links alone are weaker than passkeys, because whoever
   controls the inbox controls the account, so they don't unlock
   moderation or verified-role actions by themselves.
3. **GitHub or Bluesky linking, optional.** Linking proves control of an
   existing public handle and can carry reputation across the open web.
   Bluesky uses AT Protocol OAuth, where the app should request the
   minimum identity scope and never broad write access just to sign in.
   GitHub linking fits developers and self-hosters. Neither is required,
   because requiring a third-party account would exclude journalists who
   aren't on those services and would hand our gatekeeping to a platform.
4. **No passwords, no phone verification, no social-login-only gate.**
   Passwords create breach and reset burden. Phone numbers create
   exclusion and privacy risk. X and Meta community notes use aged
   accounts and verified phones, but they already own those accounts.
   We don't, and we shouldn't copy a requirement that doesn't fit a
   free public resource.

## Privacy rules

1. Public by default: handle, notes, ratings in aggregate, version
   history, correction outcomes, and any role badge the person chose to
   show. Contributions are publishing, and the site says so before anyone
   posts.
2. Private by default: email address, passkey public keys and credential
   IDs, linked-account tokens, IP addresses, and device signals. Tokens
   are encrypted at rest, scoped to the minimum, and revocable.
3. Anti-abuse signals are minimized. IP and device signals used for rate
   limits are hashed with a rotating salt and kept on a short retention
   clock, then deleted. They aren't a profile, they're a brake.
4. Export and deletion: a contributor can export their notes, ratings,
   and history, and can delete their account and private data. Published
   notes stay in version history under a retired handle, because deleting
   the record would break correction provenance for everyone who cited
   it. The privacy page states that trade plainly before signup.
5. No data sale, no ads, no lead generation, no shared data or accounts with any other product.
   The separation covenant covers identity data too.

## Anti-brigading without real names

1. New accounts start probationary: low rate limits, notes held for
   review, and ratings that don't count toward diverse agreement until
   the account has a rating history across topics.
2. A note shows only on diverse agreement, so a coordinated bloc that
   rates alike can't push it through by volume.
3. Every note needs an https source, and a correction needs three
   independent sources across at least two source classes before human
   review. Allegations never auto-clear.
4. Rate limits scale with account age and good history. Risk-triggered
   challenges appear only when behavior looks automated, never as a
   blanket gate for readers.
5. Moderation decisions, appeals, and reversals are logged with reasons.
   A named appeals reviewer is a launch requirement, not a nice-to-have.

## Prototype plan, no real accounts yet

The `/notes` page carries a local prototype of the contributor identity
choice: pick a handle, pick passkey, magic link, GitHub, or Bluesky, and
see exactly what would be public and what would stay private. Nothing
registers, submits, or syncs. Fellowship build order:

1. Passkey registration and sign-in with an opaque user ID, public-key
   storage, and session cookies that are httpOnly, secure, and same-site.
2. Optional recovery email with magic-link recovery and correction
   notices, stored separately from the public profile.
3. Optional GitHub and Bluesky linking with minimum scopes, used only
   for role proof and handle continuity.
4. Probation, rate limits, diverse-agreement rating history, moderation
   queue, appeals, export, and deletion, tested with the beta cohort
   before public launch.
5. Self-hosting stays real: the auth code is in the open repo, a newsroom
   can run its own instance with its own identity rules, and the hosted
   service holds no exclusive feature that reading or checking needs.

## Sources checked Dec 25, 2026

1. Reynolds Journalism Institute, Professional Innovation Fellowships:
   https://rjionline.org/about-rji-fellowships/
2. AT Protocol OAuth patterns:
   https://atproto.com/guides/oauth-patterns
3. MediaWiki temporary accounts FAQ, pseudonymous attribution without
   public IP exposure:
   https://www.mediawiki.org/w/index.php?title=Trust_and_Safety_Product/Temporary_Accounts/FAQ&oldid=7737556
4. Meta Oversight Board on community notes eligibility and bridging:
   https://www.oversightboard.com/decision/pao-007g5zuv/
