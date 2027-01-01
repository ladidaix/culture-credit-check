/**
 * Correction packet draft shape, parsing, and validation, with no
 * corpus dependency. Device storage imports from here so the root
 * shell never pulls the ingested corpus into every page's bundle.
 * `correction-packet.ts` re-exports these names and adds the builder.
 */

export type CorrectionPacketDraft = {
  recordId: string;
  whatWrong: string;
  shouldSay: string;
  sourceUrl: string;
  name: string;
  contact: string;
};

export const EMPTY_CORRECTION_PACKET_DRAFT: CorrectionPacketDraft = {
  recordId: "",
  whatWrong: "",
  shouldSay: "",
  sourceUrl: "",
  name: "",
  contact: "",
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown) => (typeof value === "string" ? value : "");

/** Reads the browser draft without trusting its shape. Invalid source text stays editable. */
export function parseCorrectionPacketDraft(raw: unknown): CorrectionPacketDraft {
  if (!isObject(raw)) return EMPTY_CORRECTION_PACKET_DRAFT;
  return {
    recordId: text(raw["recordId"]),
    whatWrong: text(raw["whatWrong"]),
    shouldSay: text(raw["shouldSay"]),
    sourceUrl: text(raw["sourceUrl"]),
    name: text(raw["name"]),
    contact: text(raw["contact"]),
  };
}

export function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && url.hostname.length > 0;
  } catch {
    return false;
  }
}

export type CorrectionPacketErrors = Partial<
  Record<"whatWrong" | "shouldSay" | "sourceUrl", string>
>;

export function validateCorrectionPacket(draft: CorrectionPacketDraft): CorrectionPacketErrors {
  const errors: CorrectionPacketErrors = {};
  if (!draft.whatWrong.trim()) errors.whatWrong = "Tell us what looks wrong.";
  if (!draft.shouldSay.trim()) errors.shouldSay = "Tell us what it should say.";
  const source = draft.sourceUrl.trim();
  if (!source) errors.sourceUrl = "Add a source link. It must start with https://.";
  else if (!isHttpsUrl(source)) errors.sourceUrl = "Enter a full source link that starts with https://.";
  return errors;
}

