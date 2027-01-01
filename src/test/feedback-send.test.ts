import { describe, expect, it } from "vitest";
import { checkRateLimit, validateFeedbackSend } from "@/lib/feedback-send";

describe("feedback send validation", () => {
  it("accepts a packet with no email", () => {
    expect(validateFeedbackSend({ packet: "  Loved it.  ", elapsedMs: 5000 })).toEqual({
      ok: true,
      packet: "Loved it.",
      replyEmail: "",
    });
  });
  it("rejects honeypot and instant sends", () => {
    expect(validateFeedbackSend({ packet: "x", website: "spam.example" }).ok).toBe(false);
    expect(validateFeedbackSend({ packet: "x", elapsedMs: 10 }).ok).toBe(false);
  });
  it("rejects a bad optional reply email, accepts a good one", () => {
    expect(validateFeedbackSend({ packet: "x", replyEmail: "nope", elapsedMs: 5000 }).ok).toBe(false);
    expect(
      validateFeedbackSend({ packet: "x", replyEmail: "a@example.com", elapsedMs: 5000 }).ok,
    ).toBe(true);
  });
  it("rate limits bursts per key", () => {
    const key = `test-${Date.now()}`;
    for (let i = 0; i < 5; i++) expect(checkRateLimit(key)).toBe(true);
    expect(checkRateLimit(key)).toBe(false);
  });
});
