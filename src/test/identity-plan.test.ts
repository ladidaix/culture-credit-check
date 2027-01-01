import { describe, expect, it } from "vitest";
import { IDENTITY_METHODS, IDENTITY_TIERS, validatePrototypeHandle } from "@/lib/identity-plan";

describe("identity plan", () => {
  it("keeps reading account-free and contribution pseudonymous", () => {
    expect(IDENTITY_TIERS[0].summary).toMatch(/no signup/);
    expect(IDENTITY_TIERS[1].summary).toMatch(/pseudonym/);
    expect(IDENTITY_TIERS[1].summary).toMatch(/No legal name, no phone number/);
  });

  it("ranks passkey first and never requires email, GitHub, or Bluesky", () => {
    expect(IDENTITY_METHODS[0]!.id).toBe("passkey");
    expect(IDENTITY_METHODS[0]!.summary).toMatch(/no email address required/);
    for (const method of IDENTITY_METHODS.slice(1)) {
      expect(`${method.label} ${method.summary} ${method.caution}`).toMatch(/optional|Never required|not a gate|recovery/i);
    }
  });

  it("validates pseudonymous handles without real-name rules", () => {
    expect(validatePrototypeHandle("desk.notes-1")).toEqual([]);
    expect(validatePrototypeHandle("ab").join(" ")).toMatch(/at least three/);
    expect(validatePrototypeHandle("~2026-1").join(" ")).toMatch(/tilde/);
    expect(validatePrototypeHandle("bad handle!").join(" ")).toMatch(/letters/);
  });
});
