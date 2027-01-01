/**
 * Beta feedback draft shape and parsing, with no corpus dependency.
 * Device storage and the session store import from here so the root
 * shell never pulls the ingested corpus into every page's bundle.
 * `feedback.ts` re-exports these names and adds the packet builder.
 */

export const CLARITY_OPTIONS = [
  ["clear", "Clear"],
  ["mostly-clear", "Mostly clear"],
  ["confusing", "Confusing"],
] as const;
export const WOULD_CHECK_OPTIONS = [
  ["yes", "Yes"],
  ["maybe", "Maybe"],
  ["no", "No"],
] as const;

export type Clarity = (typeof CLARITY_OPTIONS)[number][0];
export type WouldCheck = (typeof WOULD_CHECK_OPTIONS)[number][0];

/** A beta tester's answers. An empty recordId means no specific record. */
export type FeedbackDraft = {
  recordId: string;
  clarity: Clarity | "";
  notes: string;
  wouldCheck: WouldCheck | "";
  minutes: string;
};

export const EMPTY_FEEDBACK_DRAFT: FeedbackDraft = {
  recordId: "",
  clarity: "",
  notes: "",
  wouldCheck: "",
  minutes: "",
};

export const QUESTION_CLARITY = "Was the verdict clear?";
export const QUESTION_NOTES = "What confused you or looked wrong?";
export const QUESTION_WOULD_CHECK = "Would you check a credit here before publishing?";
export const NO_RECORD_LABEL = "No specific record";
const NO_ANSWER = "No answer";

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === "string" ? v : "");

/** Keeps digits only, so a stored or typed value can't smuggle anything else into the packet. */
export function cleanMinutes(value: string): string {
  return value.replace(/\D/g, "").slice(0, 4);
}

/** Reads a stored draft defensively: anything that isn't a known answer becomes blank. */
export function parseFeedbackDraft(raw: unknown): FeedbackDraft {
  if (!isObject(raw)) return EMPTY_FEEDBACK_DRAFT;
  const clarity = CLARITY_OPTIONS.find(([value]) => value === raw["clarity"])?.[0] ?? "";
  const wouldCheck = WOULD_CHECK_OPTIONS.find(([value]) => value === raw["wouldCheck"])?.[0] ?? "";
  return {
    recordId: text(raw["recordId"]),
    clarity,
    notes: text(raw["notes"]),
    wouldCheck,
    minutes: cleanMinutes(text(raw["minutes"])),
  };
}

export function isEmptyFeedbackDraft(draft: FeedbackDraft): boolean {
  return (
    draft.recordId === "" &&
    draft.clarity === "" &&
    draft.notes.trim() === "" &&
    draft.wouldCheck === "" &&
    draft.minutes === ""
  );
}

