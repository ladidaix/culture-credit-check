# Community notes and wiki-style updates

People can fact-check here the way they do with community notes on X and
Threads, and update records the way Wikipedia does, with rules fitted to
credit checking. The local demo lives at `/notes`. Nothing submits or
syncs yet, and the site says so.

## How a note works

1. Anyone proposes a note on a record, post, or claim: adds context,
   corrects a credit, disputes a credit, or right of reply.
2. Every note needs an https source, a named contributor, and an
   attestation that the source directly supports the note. No source, no
   note. Notes aren't anonymous, because an anonymous allegation about a
   named person is a defamation risk, not fact-checking.
3. Allegation framing is refused outside right of reply. The note says
   what the source shows. The person named gets a right of reply beside
   the claim, before a dispute hardens into a verdict.
4. Raters mark helpful or not helpful. A note shows only on diverse
   agreement, the bridging idea behind X community notes: helpful ratings
   from at least three perspectives, newsroom, creator, researcher, and
   public, with helpful clearly outweighing not helpful. One bloc can't
   push a note through, and a note that raters reject stays in history
   instead of being deleted.
5. In the public version, perspective comes from rating history, the way
   bridging models infer it, not from a dropdown or a declared identity.
   The demo uses a picker so the mechanism is visible.

## Wiki-style updates

1. Every edit appends a version with editor, date, source, and a one-line
   summary. History is never rewritten.
2. Version history shows a word-level diff, so a reader sees exactly what
   changed and who changed it.
3. A changed credit keeps the old claim in a visible changelog, with the
   source and date, matching the corrections policy.

## Correction propagation

When a credit changes, the change travels. Receipts already copied are
flagged superseded with the new version linked, saved-check holders are
notified, clips and quote cards carrying the credit get the update, posts
citing the old claim are re-checked with the note attached, and the
credited or disputed person keeps a right of reply beside the change.
Journalists told us corrections that don't propagate are the failure, so
propagation is a checklist in the product, not a promise in a doc.

## Correction auto-vet

A proposed correction is auto-vetted before a human sees it, and the vet
never publishes anything by itself.

1. Minimum three independent supporting sources. Independent means
   distinct domains under distinct owners, so syndication and same-owner
   copies count once, across at least two source classes (registry,
   official metadata, on-the-record reporting, open catalog, court
   document). Interested-party statements count once and never carry a
   correction alone.
2. Below three, the correction stays pending and labeled missing
   corroboration, with the count shown. It isn't rejected and it isn't
   published. It's waiting for sources.
3. Recency is checked and stale sources are flagged, because guidance and
   credits change. An older source still counts when it's still
   applicable, labeled that way.
4. A contradicting source makes the state conflicting, with both sides
   shown. The count never averages a conflict away.
5. An allegation about a person never clears auto-vet at any source
   count. Human review and a right of reply come first, always.

## Moderation and reliability

1. The moderation queue orders riskiest first: disputes and corrections
   before context, thin agreement before settled notes.
2. Moderation is open-source and auditable: the ranking, status, and
   diff logic live in `src/lib/community-notes.ts` with tests, under the
   repo's AGPL-3.0-or-later license. Anyone can read why a note shows.
3. Public launch needs the account model in docs/ACCOUNTS-AND-IDENTITY.md:
   no account to read or check, a pseudonymous persistent handle only to
   contribute, passkey first, email optional for recovery, GitHub and
   Bluesky linking optional, and no legal name or phone requirement. It
   also needs rate limits, brigading detection, a named appeals reviewer,
   and the 72-hour acknowledgement and 14-day resolution targets in the
   corrections policy. That's fellowship work, labeled honestly until it
   exists.
4. No detector scores, no true-or-false verdicts, no trust badges. A
   shown note means diverse raters found sourced context helpful. It
   doesn't mean the underlying claim is settled.
