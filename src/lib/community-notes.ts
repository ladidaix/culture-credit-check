/**
 * Community notes and wiki-style updates, local demo logic.
 *
 * Borrowed shape, not borrowed code: X and Threads community notes use
 * bridging, where a note shows only when raters who usually disagree agree
 * it helps. Wikipedia uses visible version history and diffs. This module
 * adapts both to credit checking, with stricter rules: every note needs an
 * https source and a named contributor, because an anonymous allegation
 * about a named person is a defamation risk, not a note.
 *
 * Nothing here submits, publishes, or syncs. State lives in the browser
 * until a public workflow with accounts, moderation, and appeals launches.
 */

export type Perspective = "newsroom" | "creator" | "researcher" | "public";
export const PERSPECTIVES: Perspective[] = ["newsroom", "creator", "researcher", "public"];

export type NoteKind = "adds-context" | "corrects-credit" | "disputes-credit" | "right-of-reply";

export type NoteRating = { perspective: Perspective; helpful: boolean };

export type NoteVersion = {
  version: number;
  text: string;
  sourceUrl: string;
  editor: string;
  at: string;
  summary: string;
};

export type CommunityNote = {
  id: string;
  subject: string;
  kind: NoteKind;
  /** Current text is always the last version's text. */
  versions: NoteVersion[];
  ratings: NoteRating[];
  /** Demo seed notes are labeled, never passed off as community activity. */
  demo?: boolean;
};

export type NoteStatus = "shown" | "needs-more-ratings" | "not-shown";

export type NoteDraft = {
  subject: string;
  kind: NoteKind;
  text: string;
  sourceUrl: string;
  contributor: string;
  attestsSourceSupports: boolean;
};

const ALLEGATION_WORDS =
  /\b(stole|stolen|fraud|lied|lying|fake|plagiar\w*|cheat\w*|criminal|abuse\w*)\b/i;

export function validateNoteDraft(draft: NoteDraft): string[] {
  const errors: string[] = [];
  if (!draft.subject.trim()) errors.push("Name the record, post, or claim this note is about.");
  if (draft.text.trim().length < 20)
    errors.push("Write the note in at least 20 characters, in your own words.");
  if (draft.text.trim().length > 500) errors.push("Keep the note to 500 characters or fewer.");
  let sourceOk = false;
  try {
    sourceOk = new URL(draft.sourceUrl.trim()).protocol === "https:";
  } catch {
    sourceOk = false;
  }
  if (!sourceOk) errors.push("Every note needs an https source link. No source, no note.");
  if (!draft.contributor.trim())
    errors.push("Notes aren't anonymous. Add the name or handle you'll stand behind.");
  if (!draft.attestsSourceSupports)
    errors.push("Confirm your source directly supports what your note says.");
  if (ALLEGATION_WORDS.test(draft.text) && draft.kind !== "right-of-reply")
    errors.push(
      "This reads as an allegation about a person. Reframe it as what the source shows, or use a correction packet so the person gets a right of reply first.",
    );
  return errors;
}

/**
 * Diverse-agreement (bridging) status. A note shows only when helpful
 * ratings come from at least three different perspectives and helpful
 * clearly outweighs not helpful. One bloc can't push a note through.
 */
export function noteStatus(note: CommunityNote): {
  status: NoteStatus;
  helpful: number;
  notHelpful: number;
  perspectivesAgreeing: Perspective[];
  explanation: string;
} {
  const helpfulRatings = note.ratings.filter((r) => r.helpful);
  const helpful = helpfulRatings.length;
  const notHelpful = note.ratings.length - helpful;
  const perspectivesAgreeing = PERSPECTIVES.filter((p) =>
    helpfulRatings.some((r) => r.perspective === p),
  );
  if (helpful >= 6 && perspectivesAgreeing.length >= 3 && helpful >= notHelpful * 2) {
    return {
      status: "shown",
      helpful,
      notHelpful,
      perspectivesAgreeing,
      explanation:
        "Shown because raters from different perspectives, who don't usually agree, rated it helpful.",
    };
  }
  if (notHelpful >= 4 && notHelpful > helpful) {
    return {
      status: "not-shown",
      helpful,
      notHelpful,
      perspectivesAgreeing,
      explanation: "Not shown. Raters mostly found it unhelpful. It stays in history, not deleted.",
    };
  }
  return {
    status: "needs-more-ratings",
    helpful,
    notHelpful,
    perspectivesAgreeing,
    explanation:
      "Needs more ratings, especially from perspectives that haven't weighed in. A note never shows on one group's say-so.",
  };
}

export function rateNote(
  note: CommunityNote,
  perspective: Perspective,
  helpful: boolean,
): CommunityNote {
  return { ...note, ratings: [...note.ratings, { perspective, helpful }] };
}

/** Wiki-style edit: appends a version, never rewrites history. */
export function editNote(
  note: CommunityNote,
  edit: { text: string; sourceUrl: string; editor: string; summary: string; at: string },
): CommunityNote {
  const errors = validateNoteDraft({
    subject: note.subject,
    kind: note.kind,
    text: edit.text,
    sourceUrl: edit.sourceUrl,
    contributor: edit.editor,
    attestsSourceSupports: true,
  });
  if (errors.length) throw new Error(errors.join(" "));
  if (!edit.summary.trim()) throw new Error("Every edit needs a one-line summary of what changed.");
  return {
    ...note,
    versions: [
      ...note.versions,
      {
        version: note.versions.length + 1,
        text: edit.text.trim(),
        sourceUrl: edit.sourceUrl.trim(),
        editor: edit.editor.trim(),
        at: edit.at,
        summary: edit.summary.trim(),
      },
    ],
  };
}

export type DiffToken = { text: string; change: "same" | "added" | "removed" };

/** Word-level diff between two versions, longest-common-subsequence based. */
export function diffText(before: string, after: string): DiffToken[] {
  const a = before.split(/\s+/).filter(Boolean);
  const b = after.split(/\s+/).filter(Boolean);
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const out: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) out.push({ text: a[i]!, change: "same" }), i++, j++;
    else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) out.push({ text: a[i]!, change: "removed" }), i++;
    else out.push({ text: b[j]!, change: "added" }), j++;
  }
  while (i < a.length) out.push({ text: a[i++]!, change: "removed" });
  while (j < b.length) out.push({ text: b[j++]!, change: "added" });
  return out;
}

/**
 * Correction propagation: when a credit changes, every place the old claim
 * traveled gets a visible update task. A static credit line isn't enough.
 */
export function propagationChecklist(subject: string): string[] {
  return [
    `Update the ${subject} record and keep the old claim in its visible changelog.`,
    "Flag every receipt already copied from this record as superseded, with the new version linked.",
    "Notify saved-check holders in this browser that a credit they saved changed.",
    "Add the correction to clips, quote cards, and embeds that carry this credit.",
    "Re-run the link checker on posts citing the old claim and attach the note.",
    "Give the credited or disputed person a right of reply beside the change.",
  ];
}

/** Moderation queue: riskiest first, disputes and thin agreement at the top. */
export function moderationQueue(notes: CommunityNote[]): CommunityNote[] {
  const risk = (n: CommunityNote) => {
    const s = noteStatus(n);
    let score = 0;
    if (n.kind === "disputes-credit") score += 4;
    if (n.kind === "corrects-credit") score += 3;
    if (s.status === "needs-more-ratings") score += 2;
    if (s.notHelpful > 0) score += 1;
    if (n.versions.length > 1) score += 1;
    return score;
  };
  return [...notes].sort((x, y) => risk(y) - risk(x));
}

export const DEMO_NOTES: CommunityNote[] = [
  {
    id: "demo-truth-hurts",
    subject: "Truth Hurts, Lizzo (2017)",
    kind: "disputes-credit",
    demo: true,
    versions: [
      {
        version: 1,
        text: "Writer credits on this record are disputed. Check both claims and their sources before publishing a clean credits block.",
        sourceUrl: "https://culturecreditcheck.org/?record=truth-hurts",
        editor: "Culture Credit Check demo",
        at: "2026-12-25",
        summary: "Demo note showing a disputed credit.",
      },
      {
        version: 2,
        text: "Writer credits on this record are disputed, so the verdict is needs a call first. Check both claims and their sources before publishing a clean credits block.",
        sourceUrl: "https://culturecreditcheck.org/?record=truth-hurts",
        editor: "Culture Credit Check demo",
        at: "2026-12-25",
        summary: "Added the verdict so readers know what to do.",
      },
    ],
    ratings: [
      { perspective: "newsroom", helpful: true },
      { perspective: "creator", helpful: true },
      { perspective: "researcher", helpful: true },
      { perspective: "public", helpful: true },
      { perspective: "newsroom", helpful: true },
      { perspective: "creator", helpful: true },
      { perspective: "public", helpful: false },
    ],
  },
  {
    id: "demo-health-recency",
    subject: "Viral disease post",
    kind: "adds-context",
    demo: true,
    versions: [
      {
        version: 1,
        text: "Disease guidance changes. Verify with current agency guidance and the newest scholarly studies (check the venue), not a great source from two years ago.",
        sourceUrl: "https://www.cdc.gov/",
        editor: "Culture Credit Check demo",
        at: "2026-12-25",
        summary: "Demo note showing recency context.",
      },
    ],
    ratings: [{ perspective: "researcher", helpful: true }],
  },
];

export type VetSource = {
  url: string;
  sourceClass: string;
  /** Publisher/owner, so syndication under one owner counts once. */
  owner: string;
  date: string;
  relation: "supports" | "contradicts" | "context";
};

export type VetResult = {
  status: "pending-missing" | "conflicting" | "ready-for-human-review";
  independentSupports: number;
  needed: number;
  classes: string[];
  conflicts: VetSource[];
  stale: VetSource[];
  explanation: string;
};

const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/**
 * Correction auto-vet. Minimum three independent supporting sources before
 * a correction is even ready for human review. Independence means distinct
 * domains under distinct owners, across at least two source classes, and
 * interested-party statements count once and never carry it alone. Below
 * three stays pending/missing. Conflicts are shown, never averaged away.
 * Nothing auto-publishes, and an allegation about a person never clears
 * auto-vet at all: human review plus right of reply first.
 */
export function vetCorrection(input: {
  text: string;
  sources: VetSource[];
  today: string;
}): VetResult {
  const supports = input.sources.filter((s) => s.relation === "supports" && domainOf(s.url));
  const conflicts = input.sources.filter((s) => s.relation === "contradicts");
  const seenDomain = new Set<string>();
  const seenOwner = new Set<string>();
  const independent: VetSource[] = [];
  let interestedCounted = false;
  for (const s of supports) {
    const domain = domainOf(s.url);
    const owner = s.owner.trim().toLowerCase();
    const interested = /interested|label or publisher/i.test(s.sourceClass);
    if (seenDomain.has(domain) || (owner && seenOwner.has(owner))) continue;
    if (interested && interestedCounted) continue;
    seenDomain.add(domain);
    if (owner) seenOwner.add(owner);
    if (interested) interestedCounted = true;
    independent.push(s);
  }
  const classes = [...new Set(independent.map((s) => s.sourceClass))];
  const todayMs = Date.parse(input.today);
  const stale = independent.filter((s) => {
    const t = Date.parse(s.date);
    return Number.isNaN(t) || todayMs - t > 2 * 365 * 24 * 3600 * 1000;
  });
  const base = {
    independentSupports: independent.length,
    needed: 3,
    classes,
    conflicts,
    stale,
  };
  if (ALLEGATION_WORDS.test(input.text)) {
    return {
      ...base,
      status: "pending-missing",
      explanation:
        "Never auto-publishes. This reads as an allegation about a person, so it needs human review and a right of reply regardless of source count.",
    };
  }
  if (conflicts.length > 0) {
    return {
      ...base,
      status: "conflicting",
      explanation:
        "Conflicting. Sources disagree and both sides stay shown. A human decides, the count doesn't.",
    };
  }
  if (independent.length < 3 || classes.length < 2) {
    return {
      ...base,
      status: "pending-missing",
      explanation: `Pending, missing corroboration: ${independent.length} of 3 independent supporting sources across ${classes.length} source class${classes.length === 1 ? "" : "es"}. Syndication and same-owner copies count once.`,
    };
  }
  return {
    ...base,
    status: "ready-for-human-review",
    explanation:
      stale.length > 0
        ? "Ready for human review, with stale sources flagged. Check recency before publishing, especially on health or current claims."
        : "Ready for human review. Three independent sources across multiple classes. A human still publishes, never the count alone.",
  };
}
