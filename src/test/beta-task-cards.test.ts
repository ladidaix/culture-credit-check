import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const cards = readFileSync(join(process.cwd(), "docs", "BETA-TASK-CARDS.md"), "utf8");

describe("beta task cards", () => {
  it("covers every news division, culture first", () => {
    const divisions = [
      "Culture and entertainment",
      "Politics and government",
      "Science and space",
      "Health and medicine",
      "Business and economy",
      "Climate and environment",
      "Technology and AI",
      "Education",
      "Crime and courts",
      "Sports",
      "Local hub",
      "International hub",
    ];
    let last = -1;
    for (const division of divisions) {
      const at = cards.indexOf(`## ${division}`);
      expect(at, division).toBeGreaterThan(last);
      last = at;
    }
  });

  it("keeps fashion and beauty separate and promises no verdict or score", () => {
    expect(cards).toMatch(/fashion record and one beauty record/);
    expect(cards).toMatch(/never merged/);
    expect(cards).toMatch(/true or false verdict/);
    expect(cards).toMatch(/detector score/);
    expect(cards).not.toMatch(/cantia/i);
    expect(cards).not.toContain("\u2014");
  });

  it("times the usual method first and scores the session honestly", () => {
    expect(cards).toMatch(/Time the usual method first/);
    expect(cards).toMatch(/Copy the receipt on every card/);
    expect(cards).toMatch(/directional, not\s+statistical/);
    expect(cards).toMatch(/without their explicit yes/);
  });
});
