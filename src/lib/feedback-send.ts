/** Pure validation and rate limiting for the feedback send path. No email
 * address is required from the sender; a reply address is optional. */

export interface FeedbackSendInput {
  packet: string;
  replyEmail?: string;
  /** Honeypot: real people never see or fill this field. */
  website?: string;
  /** Milliseconds the form was open before sending. */
  elapsedMs?: number;
}

export type FeedbackSendResult =
  | { ok: true; via: "resend" | "github" | "formsubmit" }
  | { ok: false; error: string };

export const MAX_PACKET_LENGTH = 8000;

export function validateFeedbackSend(
  input: FeedbackSendInput,
): { ok: true; packet: string; replyEmail: string } | { ok: false; error: string } {
  if (input.website && input.website.trim()) return { ok: false, error: "spam" };
  if (typeof input.elapsedMs === "number" && input.elapsedMs >= 0 && input.elapsedMs < 1500) {
    return { ok: false, error: "spam" };
  }
  const packet = (input.packet ?? "").trim();
  if (!packet) return { ok: false, error: "Write something first, then hit send." };
  if (packet.length > MAX_PACKET_LENGTH) {
    return { ok: false, error: "That message is too long to send. Trim it and try again." };
  }
  const replyEmail = (input.replyEmail ?? "").trim();
  if (replyEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyEmail)) {
    return { ok: false, error: "That reply email does not look right. Fix it or leave it blank." };
  }
  return { ok: true, packet, replyEmail };
}

/** In-memory sliding window. Serverless isolates reset it, which is fine:
 * it blunts bursts, and the honeypot plus delivery provider do the rest. */
const hits = new Map<string, number[]>();
export const RATE_LIMIT_MAX = 5;
export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

export function checkRateLimit(key: string, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}
