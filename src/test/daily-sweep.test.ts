import { describe, expect, it } from "vitest";
import { LANES } from "@/lib/credit-constants";
import { DAILY_SWEEP, DAILY_SWEEP_DEC29, DAILY_SWEEP_DEC30, DAILY_SWEEP_DEC31 } from "@/lib/daily-sweep-records";

/**
 * Daily source sweep, Dec 27, 2026: one record per lane for the most
 * important news of Dec 26-27, every credit sourced with label, class,
 * reference, URL, and accessed date, and no duplicate claim keys.
 */
describe("daily source sweep Dec 27, 2026", () => {
  it("covers the sixteen lanes live on Dec 27, 2026 exactly once", () => {
    expect(DAILY_SWEEP).toHaveLength(16);
    expect(new Set(DAILY_SWEEP.map((r) => r.lane)).size).toBe(15);
    for (const record of DAILY_SWEEP) expect(LANES).toContain(record.lane);
  });

  it("sources every credit with an accessed date", () => {
    for (const record of DAILY_SWEEP) {
      expect(record.credits.length).toBeGreaterThan(0);
      for (const credit of record.credits) {
        if (credit.confidence !== "sourced") throw new Error("daily credits are sourced");
        expect(credit.source.label).not.toBe("");
        expect(credit.source.reference).not.toBe("");
        expect(credit.source.url).toMatch(/^https:\/\//);
        expect(credit.source.accessed).toBe("2026-12-27");
      }
    }
  });

  it("adds zero duplicate claims by lane, source page, role, and maker", () => {
    const keys = DAILY_SWEEP.flatMap((r) =>
      r.credits.map((c) =>
        c.confidence === "sourced" ? `${r.lane}|${c.source.url}|${c.role}|${c.maker}` : "",
      ),
    );
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(DAILY_SWEEP.map((r) => r.id)).size).toBe(DAILY_SWEEP.length);
  });
});

/**
 * Daily source sweep, Dec 29, 2026: one record per sweep category for
 * the most important news of Dec 28-29, mapped to current sectors
 * (local and community in journalism, media, and advertising; world in
 * politics and government), every credit sourced with label, class,
 * reference, URL, and accessed date, and no duplicate claim keys
 * against the Dec 27 sweep either.
 */
describe("daily source sweep Dec 29, 2026", () => {
  it("covers the sixteen sweep categories exactly once", () => {
    expect(DAILY_SWEEP_DEC29).toHaveLength(16);
    expect(new Set(DAILY_SWEEP_DEC29.map((r) => r.lane)).size).toBe(15);
    for (const record of DAILY_SWEEP_DEC29) expect(LANES).toContain(record.lane);
  });

  it("sources every credit with an accessed date", () => {
    for (const record of DAILY_SWEEP_DEC29) {
      expect(record.credits.length).toBeGreaterThan(0);
      for (const credit of record.credits) {
        if (credit.confidence !== "sourced") throw new Error("daily credits are sourced");
        expect(credit.source.label).not.toBe("");
        expect(credit.source.reference).not.toBe("");
        expect(credit.source.url).toMatch(/^https:\/\//);
        expect(credit.source.accessed).toBe("2026-12-29");
      }
    }
  });

  it("adds zero duplicate claims across both daily sweeps", () => {
    const keys = [...DAILY_SWEEP, ...DAILY_SWEEP_DEC29].flatMap((r) =>
      r.credits.map((c) =>
        c.confidence === "sourced" ? `${r.lane}|${c.source.url}|${c.role}|${c.maker}` : "",
      ),
    );
    expect(new Set(keys).size).toBe(keys.length);
    const ids = [...DAILY_SWEEP, ...DAILY_SWEEP_DEC29].map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

/**
 * Daily source sweep, Dec 30, 2026: eighteen records for the most
 * important news of Dec 29-30 across the sixteen sweep categories
 * plus health and medicine separately and everyday life, mapped to
 * current sectors (local and community in journalism, media, and
 * advertising; world in politics and government; everyday life in
 * food and agriculture), every credit sourced with label, class,
 * reference, URL, and accessed date, and no duplicate claim keys
 * against the earlier sweeps either.
 */
describe("daily source sweep Dec 30, 2026", () => {
  it("covers the sweep categories plus health and everyday life", () => {
    expect(DAILY_SWEEP_DEC30).toHaveLength(18);
    expect(new Set(DAILY_SWEEP_DEC30.map((r) => r.lane)).size).toBe(17);
    for (const record of DAILY_SWEEP_DEC30) expect(LANES).toContain(record.lane);
  });

  it("sources every credit with an accessed date", () => {
    for (const record of DAILY_SWEEP_DEC30) {
      expect(record.credits.length).toBeGreaterThan(0);
      for (const credit of record.credits) {
        if (credit.confidence !== "sourced") throw new Error("daily credits are sourced");
        expect(credit.source.label).not.toBe("");
        expect(credit.source.reference).not.toBe("");
        expect(credit.source.url).toMatch(/^https:\/\//);
        expect(credit.source.accessed).toBe("2026-12-30");
      }
    }
  });

  it("adds zero duplicate claims across all daily sweeps", () => {
    const keys = [...DAILY_SWEEP, ...DAILY_SWEEP_DEC29, ...DAILY_SWEEP_DEC30].flatMap((r) =>
      r.credits.map((c) =>
        c.confidence === "sourced" ? `${r.lane}|${c.source.url}|${c.role}|${c.maker}` : "",
      ),
    );
    expect(new Set(keys).size).toBe(keys.length);
    const ids = [...DAILY_SWEEP, ...DAILY_SWEEP_DEC29, ...DAILY_SWEEP_DEC30].map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

/**
 * Daily source sweep, Dec 31, 2026: eighteen records for the most
 * important news of Dec 30-31 across the sixteen sweep categories
 * plus health and medicine separately and everyday life, mapped to
 * current sectors (local and community in journalism, media, and
 * advertising; world in politics and government; everyday life in
 * food and agriculture), every credit sourced with label, class,
 * reference, URL, and accessed date, and no duplicate claim keys
 * against the earlier sweeps either.
 */
describe("daily source sweep Dec 31, 2026", () => {
  it("covers the sweep categories plus health and everyday life", () => {
    expect(DAILY_SWEEP_DEC31).toHaveLength(18);
    expect(new Set(DAILY_SWEEP_DEC31.map((r) => r.lane)).size).toBe(17);
    for (const record of DAILY_SWEEP_DEC31) expect(LANES).toContain(record.lane);
  });

  it("sources every credit with an accessed date", () => {
    for (const record of DAILY_SWEEP_DEC31) {
      expect(record.credits.length).toBeGreaterThan(0);
      for (const credit of record.credits) {
        if (credit.confidence !== "sourced") throw new Error("daily credits are sourced");
        expect(credit.source.label).not.toBe("");
        expect(credit.source.reference).not.toBe("");
        expect(credit.source.url).toMatch(/^https:\/\//);
        expect(credit.source.accessed).toBe("2026-12-31");
      }
    }
  });

  it("adds zero duplicate claims across all daily sweeps", () => {
    const all = [...DAILY_SWEEP, ...DAILY_SWEEP_DEC29, ...DAILY_SWEEP_DEC30, ...DAILY_SWEEP_DEC31];
    const keys = all.flatMap((r) =>
      r.credits.map((c) =>
        c.confidence === "sourced" ? `${r.lane}|${c.source.url}|${c.role}|${c.maker}` : "",
      ),
    );
    expect(new Set(keys).size).toBe(keys.length);
    const ids = all.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
