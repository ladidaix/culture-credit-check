import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { ROLES } from "@/lib/credit-constants";
import { TAXONOMY } from "@/lib/taxonomy";

/**
 * Politics and government held only parties, agencies, and elections at
 * 6,594 credits until the Dec 27, 2026 depth pass added subclasses,
 * legislatures, referendums, politics written works, politicians, and
 * political scientists, like the climate and crime/courts passes.
 */
describe("politics and government lane", () => {
  it("holds sourced depth comparable to the other divisions", () => {
    expect(LANE_COUNTS["politics-government"].credits).toBe(111842);
    expect(LANE_COUNTS["politics-government"].records).toBe(95191);
    expect(LANE_COUNTS["politics-government"].credits).toBeGreaterThan(
      LANE_COUNTS["crime-courts"].credits,
    );
    // News depth two (Dec 28, 2026) took politics past education.
    expect(LANE_COUNTS["politics-government"].credits).toBeGreaterThan(
      LANE_COUNTS["education"].credits,
    );
  });

  it("exposes the politics roles as search filters", () => {
    expect(ROLES).toContain("Politician");
    expect(ROLES).toContain("Political scientist");
    expect(ROLES).toContain("Elected candidate");
    expect(ROLES).toContain("Government professional");
  });

  it("names the granular subcategories in the browse taxonomy", () => {
    const news = TAXONOMY.find((node) => node.label === "News, politics, and society");
    const lane = news?.children?.find((node) => node.lane === "politics-government");
    const labels = lane?.children?.map((node) => node.label) ?? [];
    expect(labels).toContain("Elections and candidates");
    expect(labels).toContain("Legislation and sponsors");
    expect(labels).toContain("Parties and politicians");
    expect(labels).toContain("Agencies and officials");
  });
});
