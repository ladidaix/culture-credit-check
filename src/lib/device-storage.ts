import { EMPTY_FEEDBACK_DRAFT, parseFeedbackDraft } from "@/lib/feedback-draft";
import type { FeedbackDraft } from "@/lib/feedback-draft";
import { EMPTY_CORRECTION_PACKET_DRAFT, parseCorrectionPacketDraft } from "@/lib/correction-draft";
import type { CorrectionPacketDraft } from "@/lib/correction-draft";

export const STORAGE_KEY = "culture-credit-check:v1";
export const MAX_RECENT = 6;

export type Correction = {
  id: string;
  recordId: string;
  maker: string;
  role: string;
  correction: string;
  sourceUrl: string;
};
export type RecentCheck = { recordId: string; at: string };
export type DeviceState = {
  corrections: Correction[];
  checked: Record<string, string[]>;
  recent: RecentCheck[];
  saved: string[];
  /** Record id to the time a reviewer marked it reviewed in this browser. Never editorial approval. */
  reviewed: Record<string, string>;
  feedbackDraft: FeedbackDraft;
  correctionDraft: CorrectionPacketDraft;
};

export const EMPTY_STATE: DeviceState = {
  corrections: [],
  checked: {},
  recent: [],
  saved: [],
  reviewed: {},
  feedbackDraft: EMPTY_FEEDBACK_DRAFT,
  correctionDraft: EMPTY_CORRECTION_PACKET_DRAFT,
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isString = (v: unknown): v is string => typeof v === "string";
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isString) : []);

function isCorrection(v: unknown): v is Correction {
  return (
    isObject(v) &&
    (["id", "recordId", "maker", "role", "correction", "sourceUrl"] as const).every((k) =>
      isString(v[k]),
    )
  );
}

/** Reads stored text defensively: anything malformed is dropped rather than trusted. */
export function parseDeviceState(raw: string | null): DeviceState {
  if (!raw) return EMPTY_STATE;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY_STATE;
  }
  if (!isObject(data)) return EMPTY_STATE;
  const checked: Record<string, string[]> = {};
  const rawChecked = data["checked"];
  if (isObject(rawChecked)) {
    for (const [k, v] of Object.entries(rawChecked)) checked[k] = strings(v);
  }
  const reviewed: Record<string, string> = {};
  const rawReviewed = data["reviewed"];
  if (isObject(rawReviewed)) {
    for (const [k, v] of Object.entries(rawReviewed)) if (isString(v)) reviewed[k] = v;
  }
  const rawCorrections = data["corrections"];
  const rawRecent = data["recent"];
  return {
    corrections: Array.isArray(rawCorrections) ? rawCorrections.filter(isCorrection) : [],
    checked,
    recent: Array.isArray(rawRecent)
      ? rawRecent
          .filter(
            (r): r is RecentCheck => isObject(r) && isString(r["recordId"]) && isString(r["at"]),
          )
          .slice(0, MAX_RECENT)
      : [],
    saved: strings(data["saved"]),
    reviewed,
    feedbackDraft: parseFeedbackDraft(data["feedbackDraft"]),
    correctionDraft: parseCorrectionPacketDraft(data["correctionDraft"]),
  };
}

type Readable = Pick<Storage, "getItem">;
type Writable = Pick<Storage, "setItem">;

export function loadDeviceState(storage: Readable): DeviceState {
  try {
    return parseDeviceState(storage.getItem(STORAGE_KEY));
  } catch {
    return EMPTY_STATE;
  }
}

/** Returns false when the browser refuses the write (private mode, full storage). */
export function saveDeviceState(storage: Writable, state: DeviceState): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** Newest first, one entry per record, capped at MAX_RECENT. */
export function addRecent(recent: RecentCheck[], recordId: string, at: string): RecentCheck[] {
  return [{ recordId, at }, ...recent.filter((r) => r.recordId !== recordId)].slice(0, MAX_RECENT);
}

export function toggleItem(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}
