import { CORPUS_SEED_DATE, DATASET_NOTE, MONTHS } from "@/lib/app-meta";
import { CONFIDENCES, CONFIDENCE_LABEL, LANES, SOURCE_CLASS_LABEL } from "@/lib/credit-constants";
import type { Confidence, Lane, Role, SourceClass } from "@/lib/credit-constants";
import { scoreRecord, searchTokens, tokensMatch } from "@/lib/search-rank";
export { APP_NAME, APP_SUBTITLE, CORPUS_SEED_DATE, DATASET_NOTE, formatReceiptDate } from "@/lib/app-meta";
export { CONFIDENCES, CONFIDENCE_LABEL, CULTURE_LANES, DIVISION_LANES, LABEL_STATES, LANES, LANE_LABEL, ROLES, SOURCE_CLASS_LABEL, labelState } from "@/lib/credit-constants";
export type { Confidence, LabelState, Lane, Role, SourceClass } from "@/lib/credit-constants";

export type Source = {
  label: string;
  reference: string;
  url: string;
  sourceClass: SourceClass;
  accessed: string;
};
export type Claim = { maker: string; source: Source };

type Base = { id: string; role: Role };
export type SourcedCredit = Base & {
  confidence: "sourced";
  maker: string;
  detail?: string;
  source: Source;
};
export type UnsourcedCredit = Base & {
  confidence: "unsourced";
  maker: string;
  detail?: string;
  note: string;
};
export type ConflictingCredit = Base & { confidence: "conflicting"; claims: [Claim, Claim] };
/** A missing credit never carries a maker. The note says what was looked for, not who. */
export type MissingCredit = Base & { confidence: "missing"; note?: string };
export type Credit = SourcedCredit | UnsourcedCredit | ConflictingCredit | MissingCredit;

export type RecordType = string;
/** A case holds a conflict, a gap, a later-added credit, or a scope problem. A control is primarily sourced. */
export type RecordKind = "case" | "control";
export type RecordNote = { text: string; source?: Source };
export type MusicRecord = {
  id: string;
  lane: Lane;
  region: string;
  country?: string;
  language?: string;
  title: string;
  artist: string;
  year: number;
  type: RecordType;
  kind: RecordKind;
  credits: Credit[];
  notes: RecordNote[];
};

type Draft =
  | Omit<SourcedCredit, "id">

/** One annotated homepage example per lane, so no lane reads as the whole catalog. */
export const HOMEPAGE_EXAMPLES: { id: string; annotation: string }[] = [
  { id: "truth-hurts", annotation: "Music example. Shows conflicting credits side by side, so a disputed name never becomes a clean credit line." },
  { id: "internet-culture-domo-kun-nhk-1998", annotation: "Internet culture example. Shows a sourced designer credit for a character people often share without naming its maker." },
  { id: "books-the-tale-of-genji-murasaki-shikibu-1010", annotation: "Books example. Shows a sourced author credit for a classic work." },
  { id: "tv-film-2073-asif-kapadia-2024", annotation: "TV and film example. Shows sourced screen credits beyond the title and year." },
  { id: "fashion-celine-celine-vipiana-1945", annotation: "Fashion example. Shows a sourced founder credit, separate from the beauty sector." },
  { id: "beauty-fenty-beauty-rihanna-2018", annotation: "Beauty example. Shows a sourced founder credit, separate from the fashion sector." },
  { id: "books-mona-lisa-age-twelve-fernando-botero-1959", annotation: "Art, design, and architecture example. Shows a sourced painter credit for a named work." },
  { id: "theater-dance-hamilton-camp-hamilton-camp-nd", annotation: "Theater and dance example. Shows a sourced stage credit." },
  { id: "books-naruto-masashi-kishimoto-nd", annotation: "Comics and graphic storytelling example. Shows sourced author credits for a work read worldwide in translation." },
  { id: "games-minecraft-bedrock-edition-xbox-game-studios-2011", annotation: "Games example. Shows sourced developer credits for a named game edition." },
  { id: "politics-government-league-of-the-just-theodor-schuster-1836", annotation: "Politics and government example. Shows a sourced founder credit for a political party." },
  { id: "crime-courts-nissan-motors-vs-nissan-computer-stephen-s-trott-nd", annotation: "Crime and courts example. Shows sourced judge credits for a legal case." },
  { id: "education-california-college-of-the-arts-frederick-meyer-1907", annotation: "Education example. Shows a sourced founder credit for a university." },
  { id: "labor-work-a-j-muste-a-j-muste-nd", annotation: "Labor and work example. Shows a sourced labor leader credit." },
  { id: "local-community-newport-mercury-ann-smith-franklin-1758", annotation: "Journalism, media, and advertising example. Shows a sourced founder credit for a local newspaper." },
  { id: "philosophy-religion-spirituality-plato-plato-nd", annotation: "Philosophy, religion, and spirituality example. Shows a sourced philosopher credit. In this sector sourced means a source supports the credit, not that a belief is true." },
  { id: "science-health-centre-for-advanced-studies-of-african-societies-kwesi-kwaa-prah-1997", annotation: "Science and space example. Shows a sourced founder credit for a research institute." },
  { id: "health-medicine-0-005-sodium-hypochlorite-final-rinse-solution-in-atopic-dermatitis-donna-marie-l-sarrosa-md-fpds-2014", annotation: "Health and medicine example. Shows trial lead and sponsor credits on file. A trial credit does not show a treatment works." },
  { id: "climate-environment-team-seas-mrbeast-2021", annotation: "Climate and environment example. Shows sourced founder credits for an environmental campaign." },
  { id: "business-economy-airbus-commercial-aircraft-roger-beteille-1969", annotation: "Business and economy example. Shows sourced founder credits, kept separate from current leadership." },
  { id: "technology-ai-java-james-gosling-1995", annotation: "Technology and AI example. Shows sourced designer and developer credits for a programming language." },
  { id: "sports-koi-ibai-llanos-2021", annotation: "Sports example. Shows sourced founder credits for a sports team." },
  { id: "food-agriculture-33-fried-chicken-mercuries-group-nd", annotation: "Food and agriculture example. Shows a sourced operator credit for a restaurant." },
  { id: "travel-hospitality-2-fevrier-radisson-blu-1980", annotation: "Travel and hospitality example. Shows a sourced operator credit for a hotel." },
  { id: "housing-cities-a-g-krishna-menon-a-g-krishna-menon-nd", annotation: "Housing and cities example. Shows a sourced urban planner credit." },
];



/** Picks by UTC day, cycling lanes in order and advancing within a lane on its next turn. */
const DAY_IN_MS = 86_400_000;
const LANE_ROTATION_START = Date.parse(`${CORPUS_SEED_DATE}T00:00:00.000Z`);
export function getRecordOfTheDay(records: MusicRecord[], date: Date): MusicRecord | undefined {
  const utcDay = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const dayNumber = Math.floor((utcDay - LANE_ROTATION_START) / DAY_IN_MS);
  const laneIndex = ((dayNumber % LANES.length) + LANES.length) % LANES.length;
  const lane = LANES[laneIndex];
  if (!lane) return undefined;
  const laneRecords = records.filter((record) => record.lane === lane);
  if (laneRecords.length === 0) return undefined;
  const cycle = Math.floor(dayNumber / LANES.length);
  const recordIndex = ((cycle % laneRecords.length) + laneRecords.length) % laneRecords.length;
  return laneRecords[recordIndex];
}

export function creditMakers(credit: Credit): string[] {
  if (credit.confidence === "missing") return [];
  if (credit.confidence === "conflicting") return credit.claims.map((c) => c.maker);
  return [credit.maker];
}

export type Counts = Record<Confidence, number>;

export function countByConfidence(rec: MusicRecord): Counts {
  const counts: Counts = { sourced: 0, conflicting: 0, unsourced: 0, missing: 0 };
  for (const c of rec.credits) counts[c.confidence] += 1;
  return counts;
}

export type VerdictLevel = "ready" | "note" | "call";
export type Verdict = { level: VerdictLevel; label: string; reason: string };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Verdict rules:
 * - Any conflicting credit, or no sourced credit at all: needs a call first.
 * - No conflicts, but something unsourced or missing: publish with a note.
 * - Every credit sourced: ready to publish.
 */
export function getVerdict(rec: MusicRecord): Verdict {
  const c = countByConfidence(rec);
  if (c.conflicting > 0) {
    return {
      level: "call",
      label: "Needs a call first",
      reason: `${plural(c.conflicting, "credit has", "credits have")} two sources that disagree. Call the label, publisher, or maker before you publish.`,
    };
  }
  if (c.sourced === 0) {
    return {
      level: "call",
      label: "Needs a call first",
      reason:
        "No credit on this record has a source on file. Call the label or publisher before you publish.",
    };
  }
  if (c.unsourced + c.missing > 0) {
    const parts: string[] = [];
    if (c.unsourced > 0) parts.push(`${c.unsourced} missing a source`);
    if (c.missing > 0) parts.push(`${c.missing} missing a name`);
    return {
      level: "note",
      label: "Publish with a note",
      reason: `No conflicts, but ${parts.join(" and ")}. Publish the sourced credits and say what is unconfirmed.`,
    };
  }
  return {
    level: "ready",
    label: "Sourced credits on file",
    reason: "Every credit on this record has a source on file.",
  };
}

export function oxfordJoin(items: string[], word: "and" | "or" = "and"): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} ${word} ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, ${word} ${items[items.length - 1]}`;
}

export type Citation = { text: string; included: number; omitted: number };

/** Builds copyable credits. Disputes and gaps are always caveated in the copied text. */
export function buildCitation(rec: MusicRecord): Citation {
  const sourcedCredits = rec.credits.filter(
    (c): c is SourcedCredit => c.confidence === "sourced",
  );
  const omittedCredits = rec.credits.filter((c) => c.confidence !== "sourced");
  const omitted = omittedCredits.length;
  const lines = [`${rec.title}, ${rec.artist} (${rec.year})`];
  if (sourcedCredits.length === 0) {
    lines.push("No sourced credits to publish yet.");
  } else {
    for (const role of [...new Set(sourcedCredits.map(c=>c.role))]) {
      const names = sourcedCredits
        .filter((c) => c.role === role)
        .map((c) => (c.detail ? `${c.maker} (${c.detail})` : c.maker));
      lines.push(`${names.length > 1 ? `${role}s` : role}: ${oxfordJoin(names)}`);
    }
    const labels = [...new Set(sourcedCredits.map((c) => c.source.label))];
    lines.push(`Sources: ${oxfordJoin(labels)}`);
  }
  for (const c of omittedCredits) {
    if (c.confidence === "conflicting") {
      lines.push(
        `Conflicting, not settled: ${c.role}. Claim A: ${c.claims[0].maker} (${c.claims[0].source.label}). Claim B: ${c.claims[1].maker} (${c.claims[1].source.label}). Don't publish either as fact without another check.`,
      );
    } else if (c.confidence === "unsourced") {
      lines.push(`Missing source, not published as fact: ${c.role}, claimed as ${c.maker}.`);
    } else {
      lines.push(`Missing: ${c.role}. No name found yet.`);
    }
  }
  return { text: lines.join("\n").replaceAll("—",":"), included: sourcedCredits.length, omitted };
}

type ExportRow = {
  role: Role;
  confidence: string;
  claim: string;
  maker: string;
  detail: string;
  source_label: string;
  source_class: string;
  source_url: string;
  source_reference: string;
  accessed: string;
};

const sourceCells = (source: Source) => ({
  source_label: source.label,
  source_class: SOURCE_CLASS_LABEL[source.sourceClass],
  source_url: source.url,
  source_reference: source.reference,
  accessed: source.accessed,
});
const NO_SOURCE = { source_class: "", source_url: "", accessed: "" };

function exportRows(rec: MusicRecord): ExportRow[] {
  return rec.credits.flatMap((c): ExportRow[] => {
    const base = { role: c.role, confidence: CONFIDENCE_LABEL[c.confidence] };
    switch (c.confidence) {
      case "sourced":
        return [
          {
            ...base,
            claim: "",
            maker: c.maker,
            detail: c.detail ?? "",
            ...sourceCells(c.source),
          },
        ];
      case "unsourced":
        return [
          {
            ...base,
            claim: "",
            maker: c.maker,
            detail: c.detail ?? "",
            source_label: "No source on file",
            source_reference: c.note,
            ...NO_SOURCE,
          },
        ];
      case "conflicting":
        return c.claims.map((claim, i) => ({
          ...base,
          claim: i === 0 ? "A" : "B",
          maker: claim.maker,
          detail: "",
          ...sourceCells(claim.source),
        }));
      case "missing":
        return [
          {
            ...base,
            claim: "",
            maker: "",
            detail: "",
            source_label: "",
            source_reference: c.note ?? "",
            ...NO_SOURCE,
          },
        ];
    }
  });
}

const csvCell = (value: string | number) => {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(rec: MusicRecord): string {
  const header = [
    "record_title",
    "artist",
    "year",
    "type",
    "role",
    "confidence",
    "claim",
    "maker",
    "detail",
    "source_label",
    "source_class",
    "source_url",
    "source_reference",
    "accessed",
    "dataset_note",
  ];
  const rows = exportRows(rec).map((r) =>
    [
      rec.title,
      rec.artist,
      rec.year,
      rec.type,
      r.role,
      r.confidence,
      r.claim,
      r.maker,
      r.detail,
      r.source_label,
      r.source_class,
      r.source_url,
      r.source_reference,
      r.accessed,
      DATASET_NOTE,
    ]
      .map(csvCell)
      .join(","),
  );
  return [header.join(","), ...rows].join("\n") + "\n";
}

export function toJson(rec: MusicRecord): string {
  return JSON.stringify(
    {
      dataset_note: DATASET_NOTE,
      record: { title: rec.title, artist: rec.artist, year: rec.year, type: rec.type },
      verdict: getVerdict(rec).label,
      counts: countByConfidence(rec),
      credits: exportRows(rec),
      notes: rec.notes.map((n) => ({ text: n.text, source_url: n.source?.url ?? "" })),
    },
    null,
    2,
  );
}

export type RecordFilters = { q: string; roles: string[]; confidences: string[] };
export type SearchResult = { record: MusicRecord; matchedMakers: string[] };

/**
 * A record matches when its title, artist, or a maker contains the query, and at least one
 * credit satisfies every active filter (role and confidence together).
 */
/** Lowercases and drops accents, so "rosalia" finds ROSALÍA and "beyonce" finds Beyoncé. */
const fold = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const searchTextCache = new WeakMap<MusicRecord,string>();
function searchText(rec:MusicRecord){let t=searchTextCache.get(rec);if(!t){t=fold([rec.title,rec.artist,rec.lane,rec.type,rec.region,rec.country||"",rec.language||"",...rec.credits.flatMap(creditMakers)].join(" "));searchTextCache.set(rec,t);}return t;}
export function filterRecords(records: MusicRecord[], filters: RecordFilters & {lanes?: string[]}): SearchResult[] {
  const q = fold(filters.q.trim());
  const qt = searchTokens(filters.q);
  const results: SearchResult[] = [];
  for (const rec of records) {
    const matchedMakers = q ? [...new Set(rec.credits.flatMap(creditMakers))].filter((m) => fold(m).includes(q) || tokensMatch(qt, m)) : [];
    if(filters.lanes?.length && !filters.lanes.includes(rec.lane)) continue;
    const textMatch = !q || searchText(rec).includes(q) || tokensMatch(qt, searchText(rec));
    if (!textMatch) continue;
    const filterMatch = rec.credits.some(
      (c) =>
        (filters.roles.length === 0 || filters.roles.includes(c.role)) &&
        (filters.confidences.length === 0 || filters.confidences.includes(c.confidence)),
    );
    if (!filterMatch) continue;
    results.push({ record: rec, matchedMakers });
  }
  // Default catalog view only: round-robin the lanes so the first page is not
  // all one lane. A typed search or a lane filter keeps its own ordering.
  if (!q && !filters.lanes?.length) {
    const queues = LANES.map((lane) => results.filter((r) => r.record.lane === lane));
    const diversified: SearchResult[] = [];
    for (let i = 0; diversified.length < results.length; i++) {
      for (const queue of queues) {
        const next = queue[i];
        if (next) diversified.push(next);
      }
    }
    return diversified;
  }
  if (q) {
    // Relevance order for a typed search: exact title, title
    // starts-with, maker, then partial. Stable for ties.
    return results
      .map((r, i) => ({
        r,
        i,
        score: scoreRecord(filters.q, {
          title: r.record.title,
          artist: r.record.artist,
          makers: [...new Set(r.record.credits.flatMap(creditMakers))],
          extra: `${r.record.type} ${r.record.lane} ${r.record.region} ${r.record.country || ""}`,
        }),
      }))
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .map(({ r }) => r);
  }
  return results;
}

/**
 * Counts for the confidence chips: how many records match the current text and roles and hold
 * at least one credit in each state. Always computed from the data, never hard-coded.
 */
export function confidenceFacetCounts(
  records: MusicRecord[],
  filters: Pick<RecordFilters, "q" | "roles">,
): Counts {
  const counts: Counts = { sourced: 0, conflicting: 0, unsourced: 0, missing: 0 };
  const q = fold(filters.q.trim());
  for (const rec of records) {
    if (q && !searchText(rec).includes(q)) continue;
    const seen = new Set<Confidence>();
    for (const c of rec.credits) {
      if (filters.roles.length === 0 || filters.roles.includes(c.role)) seen.add(c.confidence);
    }
    for (const c of seen) if(c!=="unsourced") counts[c] += 1; if(seen.has("unsourced")&&!seen.has("missing")) counts.missing += 1;
  }
  return counts;
}

/** Says in plain words what was searched, for the no-results state. Empty when nothing is set. */
export function describeSearch(filters: RecordFilters): string {
  const parts: string[] = [];
  const q = filters.q.trim();
  if (q) parts.push(`the text "${q}"`);
  if (filters.roles.length > 0) parts.push(`the role ${oxfordJoin(filters.roles, "or")}`);
  const states = filters.confidences
    .filter((c): c is Confidence => (CONFIDENCES as readonly string[]).includes(c))
    .map((c) => CONFIDENCE_LABEL[c]);
  if (states.length > 0) parts.push(`the confidence state ${oxfordJoin(states, "or")}`);
  return oxfordJoin(parts);
}

export function getConflicts(rec: MusicRecord): ConflictingCredit[] {
  return rec.credits.filter((c): c is ConflictingCredit => c.confidence === "conflicting");
}

export const NOTHING_SOURCED_NOTE =
  "Nothing on this record is sourced. Do not publish these credits as verified.";

export type Receipt = {
  verdict: Verdict;
  counts: Counts;
  recordLine: string;
  nothingSourced: boolean;
  text: string;
};

/** The verdict receipt names every source behind the verdict. */
export function buildReceipt(rec: MusicRecord, checkedOn: string): Receipt {
  const verdict = getVerdict(rec);
  const counts = countByConfidence(rec);
  const labelCounts = {
    sourced: counts.sourced,
    conflicting: counts.conflicting,
    missing: counts.unsourced + counts.missing,
  };
  const nothingSourced = counts.sourced === 0;
  const recordLine = `${rec.title}, ${rec.artist} (${rec.year})`;
  const sources = new Map<string, Source>();
  for (const c of rec.credits) {
    if (c.confidence === "sourced") sources.set(c.source.url, c.source);
    if (c.confidence === "conflicting") for (const claim of c.claims) sources.set(claim.source.url, claim.source);
  }
  const lines = [`Verdict: ${verdict.label}`, verdict.reason];
  lines.push(
    `What this record shows: ${labelCounts.sourced} sourced, ${labelCounts.conflicting} conflicting, and ${labelCounts.missing} missing field${labelCounts.sourced + labelCounts.conflicting + labelCounts.missing === 1 ? "" : "s"} on file, each with its source below.`,
    "What this record does not show: anything beyond those sourced fields. Sourced means an inspectable source supports the field, not that the claim is true.",
  );
  if (nothingSourced) lines.push(NOTHING_SOURCED_NOTE);
  lines.push(
    `Sourced: ${labelCounts.sourced}`,
    `Conflicting: ${labelCounts.conflicting}`,
    `Missing: ${labelCounts.missing}`,
    `Record: ${recordLine}`,
    "Fields:",
  );
  for (const c of rec.credits) {
    const maker =
      c.confidence === "conflicting"
        ? c.claims.map((claim) => claim.maker).join(" / ")
        : c.confidence === "missing"
          ? "No name found yet"
          : c.maker;
    lines.push(`${c.role}: ${maker} [${CONFIDENCE_LABEL[c.confidence]}]`);
  }
  lines.push("Sources:");
  if (sources.size === 0) lines.push("No sources on file.");
  [...sources.values()].forEach((source, i) => {
    lines.push(
      `${i + 1}. ${source.label}, ${SOURCE_CLASS_LABEL[source.sourceClass]}, ${source.reference}, recorded ${source.accessed}. ${source.url}`,
    );
  });
  const next = rec.credits.find((c) => c.confidence !== "sourced");
  lines.push(
    next
      ? `Next check: confirm the ${next.role.toLowerCase()} credit with an independent source or the maker.`
      : "Next check: open each source before publishing.",
    `Checked: ${checkedOn}`,
    DATASET_NOTE,
  );
  return { verdict, counts, recordLine, nothingSourced, text: lines.join("\n") };
}

/**
 * Source hierarchy shown on the methodology page, strongest first.
 */
export const SOURCE_HIERARCHY: { name: string; detail: string }[] = [
  {
    name: "Liner notes and official credit metadata",
    detail: "The credits that ship with the release itself, and the official databases that carry them.",
  },
  {
    name: "Performing rights registry",
    detail: "The public work entry held by a rights organisation.",
  },
  {
    name: "On-the-record interview",
    detail: "A maker or artist quoted by name, with a date, or reporting that names its sources.",
  },
  {
    name: "Label or publisher statement",
    detail: "A label press release or a publisher statement. Both come from an interested party.",
  },
];

export const SOURCE_RULES: string[] = [
  "A label press release and a publisher statement are the same class of source, because both come from an interested party. Together they never count as two independent sources.",
  "A credit needs two independent source classes before it is upgraded to fully sourced.",
  "A conflict always shows both claims, each with its own source.",
];

/**
 * Authenticity evidence states. They describe the evidence on file about where a work came
 * from. They are separate from the four credit confidence states and carry no score.
 */
export const AUTHENTICITY_STATES: { name: string; detail: string }[] = [
  {
    name: "Sourced original",
    detail: "A named source backs the work's origin and its makers.",
  },
  {
    name: "Labeled AI",
    detail: "The maker or publisher has labeled the work, or part of it, as made with AI.",
  },
  {
    name: "Conflicting evidence",
    detail: "Sources disagree about how the work was made. Both sides are shown.",
  },
  {
    name: "Unsourced",
    detail: "There's a claim about how the work was made, but no source we accept backs it.",
  },
  {
    name: "Missing provenance",
    detail: "There's nothing on file about where the work came from. The gap stays visible.",
  },
];

export type ValidationIssueCode =
  | "missing-source-name"
  | "missing-source-url"
  | "invalid-source-url"
  | "missing-source-class"
  | "missing-accessed-date"
  | "unexpected-source"
  | "not-independent";

export type ValidationIssue = {
  code: ValidationIssueCode;
  recordId: string;
  creditId: string;
  role: Role;
  claimIds: string[];
  message: string;
};

function isHttpsSourceUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function validateClaimSource(
  rec: MusicRecord,
  credit: SourcedCredit | ConflictingCredit,
  claimId: string,
  source: Source | undefined,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const base = {
    recordId: rec.id,
    creditId: credit.id,
    role: credit.role,
    claimIds: [claimId],
  };

  if (!source || typeof source.label !== "string" || source.label.trim() === "") {
    issues.push({
      ...base,
      code: "missing-source-name",
      message: "The claim needs a source name.",
    });
  }

  const url = typeof source?.url === "string" ? source.url.trim() : "";
  if (!url) {
    issues.push({
      ...base,
      code: "missing-source-url",
      message: "The claim needs an https source URL.",
    });
  } else if (!isHttpsSourceUrl(url)) {
    issues.push({
      ...base,
      code: "invalid-source-url",
      message: "The source URL must be a valid https URL.",
    });
  }

  if (!source?.sourceClass || source.sourceClass.trim() === "") {
    issues.push({
      ...base,
      code: "missing-source-class",
      message: "The claim needs a source class.",
    });
  }

  if (typeof source?.accessed !== "string" || source.accessed.trim() === "") {
    issues.push({
      ...base,
      code: "missing-accessed-date",
      message: "The claim needs an accessed date.",
    });
  }

  return issues;
}

/** Checks every claim without filling gaps or treating same-class evidence as independent. */
export function validateRecords(records: MusicRecord[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  for (const rec of records) {
    const roleClaims: {
      creditId: string;
      claimId: string;
      role: Role;
      sourceClass: string;
    }[] = [];

    for (const credit of rec.credits) {
      if (credit.confidence === "unsourced" || credit.confidence === "missing") {
        const source = (credit as { source?: Source | null }).source;
        if (source) {
          issues.push({
            code: "unexpected-source",
            recordId: rec.id,
            creditId: credit.id,
            role: credit.role,
            claimIds: [credit.id],
            message: "An unsourced or missing claim must not carry a source.",
          });
        }
        continue;
      }

      const claims: { claimId: string; source: Source | undefined }[] =
        credit.confidence === "sourced"
          ? [{ claimId: credit.id, source: credit.source }]
          : credit.claims.map((claim, index) => ({
              claimId: `${credit.id}-claim-${index + 1}`,
              source: claim.source,
            }));

      for (const claim of claims) {
        issues.push(...validateClaimSource(rec, credit, claim.claimId, claim.source));
        if (claim.source?.sourceClass) {
          roleClaims.push({
            creditId: credit.id,
            claimId: claim.claimId,
            role: credit.role,
            sourceClass: claim.source.sourceClass.trim().toLowerCase(),
          });
        }
      }
    }

    for (let i = 0; i < roleClaims.length; i += 1) {
      const a = roleClaims[i];
      if (!a) continue;
      for (let j = i + 1; j < roleClaims.length; j += 1) {
        const b = roleClaims[j];
        if (!b || a.role !== b.role || a.sourceClass !== b.sourceClass) continue;
        issues.push({
          code: "not-independent",
          recordId: rec.id,
          creditId: a.creditId,
          role: a.role,
          claimIds: [a.claimId, b.claimId],
          message:
            "Claims for the same role use the same source class, so they are not independent.",
        });
      }
    }
  }

  return issues;
}

export type CorpusStatus = {
  records: number;
  cases: number;
  controls: number;
  claims: Counts;
  totalClaims: number;
  conflicts: number;
  claimsWithSourceUrl: number;
  sourceUrlShare: number;
};

/** Live corpus counts. Each side of a conflict is a claim; a missing role is one claim entry. */
export function getCorpusStatus(records: MusicRecord[]): CorpusStatus {
  const claims: Counts = { sourced: 0, conflicting: 0, unsourced: 0, missing: 0 };
  let conflicts = 0;
  let claimsWithSourceUrl = 0;

  for (const rec of records) {
    for (const credit of rec.credits) {
      switch (credit.confidence) {
        case "sourced":
          claims.sourced += 1;
          if (credit.source.url && isHttpsSourceUrl(credit.source.url)) claimsWithSourceUrl += 1;
          break;
        case "conflicting":
          claims.conflicting += 2;
          conflicts += 1;
          for (const claim of credit.claims) {
            if (claim.source.url && isHttpsSourceUrl(claim.source.url)) claimsWithSourceUrl += 1;
          }
          break;
        case "unsourced":
          claims.unsourced += 1;
          break;
        case "missing":
          claims.missing += 1;
          break;
      }
    }
  }

  const totalClaims = CONFIDENCES.reduce((total, confidence) => total + claims[confidence], 0);
  const sourceUrlShare =
    totalClaims === 0 ? 0 : Math.round((claimsWithSourceUrl / totalClaims) * 100);

  return {
    records: records.length,
    cases: records.filter((rec) => rec.kind === "case").length,
    controls: records.filter((rec) => rec.kind === "control").length,
    claims,
    totalClaims,
    conflicts,
    claimsWithSourceUrl,
    sourceUrlShare,
  };
}

export type SourceIndependenceWarning = "single-class" | "interested-party-only";
export type SourceIndependence = {
  sourceClasses: SourceClass[];
  sourcedClasses: SourceClass[];
  claimCounts: Pick<Counts, "conflicting" | "unsourced" | "missing">;
  warnings: SourceIndependenceWarning[];
};

/** Reads source diversity from the claims on one record without treating a class as independent. */
export function getSourceIndependence(rec: MusicRecord): SourceIndependence {
  const sourceClasses = new Set<SourceClass>();
  const sourcedClasses = new Set<SourceClass>();
  const claimCounts = { conflicting: 0, unsourced: 0, missing: 0 };

  for (const credit of rec.credits) {
    switch (credit.confidence) {
      case "sourced":
        sourceClasses.add(credit.source.sourceClass);
        sourcedClasses.add(credit.source.sourceClass);
        break;
      case "conflicting":
        claimCounts.conflicting += credit.claims.length;
        for (const claim of credit.claims) sourceClasses.add(claim.source.sourceClass);
        break;
      case "unsourced":
        claimCounts.unsourced += 1;
        break;
      case "missing":
        claimCounts.missing += 1;
        break;
    }
  }

  const classes = [...sourceClasses];
  const warnings: SourceIndependenceWarning[] = [];
  if (sourcedClasses.size === 1) warnings.push("single-class");
  if (
    classes.length > 0 &&
    classes.every((sourceClass) => sourceClass === "interested-party-statement")
  ) {
    warnings.push("interested-party-only");
  }

  return {
    sourceClasses: classes,
    sourcedClasses: [...sourcedClasses],
    claimCounts,
    warnings,
  };
}

export type EvidenceLead = { name: "MusicBrainz" | "Wikidata"; url: string };

/** Builds outbound search leads only when both fields can make a useful query. */
export function getEvidenceLeads(
  rec: Pick<MusicRecord, "artist" | "title">,
): EvidenceLead[] {
  const artist = rec.artist.trim();
  const title = rec.title.trim();
  if (!artist || !title) return [];
  const query = encodeURIComponent(`${artist} ${title}`);
  return [
    { name: "MusicBrainz", url: `https://musicbrainz.org/search?query=${query}` },
    { name: "Wikidata", url: `https://www.wikidata.org/w/index.php?search=${query}` },
  ];
}

/** Formats a stored YYYY-MM-DD date without going through a time zone. */
export function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const name = MONTHS[(month ?? 0) - 1];
  if (!year || !name || !day) return iso;
  return `${day} ${name} ${year}`;
}

/** Review priority, highest first. Tier 4 holds records with nothing flagged but re-verification pending. */
export type ReviewTier = 1 | 2 | 3 | 4;
export type ReviewReasonCode =
  | "conflicts"
  | "unsourced"
  | "missing"
  | "single-class"
  | "interested-party-only"
  | "pending";
export type ReviewReason = { code: ReviewReasonCode; label: string };
export type ReviewQueueItem = {
  record: MusicRecord;
  tier: ReviewTier;
  reasons: ReviewReason[];
  /** The oldest recorded date among this record's claim sources, or null when it has none. */
  oldestAccessed: string | null;
};

export const REVIEW_TIER_LABEL: Record<ReviewTier, string> = {
  1: "Conflicts",
  2: "Unsourced or missing claims",
  3: "Narrow sourcing",
  4: "Nothing flagged",
};

function oldestAccessedDate(rec: MusicRecord): string | null {
  const dates: string[] = [];
  for (const credit of rec.credits) {
    if (credit.confidence === "sourced") dates.push(credit.source.accessed);
    else if (credit.confidence === "conflicting") {
      for (const claim of credit.claims) dates.push(claim.source.accessed);
    }
  }
  const known = dates.filter((date) => date.trim() !== "").sort();
  return known[0] ?? null;
}

const countLabel = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

/**
 * The re-verification queue, computed from the records alone. Order: conflicts, then unsourced
 * or missing claims, then narrow sourcing, then the rest; inside a tier, oldest source date first.
 */
const reviewQueueCache = new WeakMap<MusicRecord[], ReviewQueueItem[]>();
export function getReviewQueue(records: MusicRecord[]): ReviewQueueItem[] {
  const cached = reviewQueueCache.get(records);
  if (cached) return cached;
  const items = records.map((record): ReviewQueueItem => {
    const counts = countByConfidence(record);
    const { warnings } = getSourceIndependence(record);
    const reasons: ReviewReason[] = [];
    if (counts.conflicting > 0) {
      reasons.push({
        code: "conflicts",
        label: countLabel(counts.conflicting, "conflict", "conflicts"),
      });
    }
    if (counts.unsourced > 0) {
      reasons.push({ code: "unsourced", label: `${counts.unsourced} unsourced` });
    }
    if (counts.missing > 0) {
      reasons.push({ code: "missing", label: `${counts.missing} missing` });
    }
    if (warnings.includes("single-class")) {
      reasons.push({ code: "single-class", label: "Single source class" });
    }
    if (warnings.includes("interested-party-only")) {
      reasons.push({ code: "interested-party-only", label: "Interested-party sources only" });
    }
    const narrow = warnings.length > 0;
    const tier: ReviewTier =
      counts.conflicting > 0 ? 1 : counts.unsourced + counts.missing > 0 ? 2 : narrow ? 3 : 4;
    if (reasons.length === 0) reasons.push({ code: "pending", label: "Re-verification pending" });
    return { record, tier, reasons, oldestAccessed: oldestAccessedDate(record) };
  });

  const dateKey = (item: ReviewQueueItem) => item.oldestAccessed ?? "9999-12-31";
  const sorted = items.sort(
    (a, b) =>
      a.tier - b.tier ||
      dateKey(a).localeCompare(dateKey(b)) ||
      a.record.title.localeCompare(b.record.title),
  );
  reviewQueueCache.set(records, sorted);
  return sorted;
}

export function countReviewTiers(queue: ReviewQueueItem[]): Record<ReviewTier, number> {
  const counts: Record<ReviewTier, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const item of queue) counts[item.tier] += 1;
  return counts;
}
