import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { LANES, ROLES } from "@/lib/credit-constants";

/**
 * Climate and environment was the thinnest news sector at 7,756 credits
 * until the Dec 28, 2026 depth pass two added botanical gardens, zoos,
 * protected area subclasses, weather stations, written works by main
 * subject, and 22 environmental occupations. These locks keep every
 * news-division lane real and keep the climate roles filterable.
 */
describe("climate and environment lane", () => {
  it("holds sourced depth comparable to the other divisions", () => {
    expect(LANE_COUNTS["climate-environment"].credits).toBe(67948);
    expect(LANE_COUNTS["climate-environment"].records).toBe(59033);
    // Climate passed politics and fashion in the Dec 28, 2026 pass;
    // beauty is now the thinnest sector, then sports.
    // News depth two (Dec 28, 2026) took politics past this sector.
    expect(LANE_COUNTS["politics-government"].credits).toBeGreaterThan(
      LANE_COUNTS["climate-environment"].credits,
    );
    // Dec 29, 2026 parallel prep merge took fashion past climate.
    expect(LANE_COUNTS["fashion"].credits).toBeGreaterThan(
      LANE_COUNTS["climate-environment"].credits,
    );
    expect(LANE_COUNTS["beauty"].credits).toBeLessThan(
      LANE_COUNTS["sports"].credits,
    );
  });

  it("keeps every lane non-empty", () => {
    for (const lane of LANES) {
      expect(LANE_COUNTS[lane].credits, lane).toBeGreaterThan(1000);
      expect(LANE_COUNTS[lane].records, lane).toBeGreaterThan(0);
    }
  });

  it("exposes the climate roles as search filters", () => {
    expect(ROLES).toContain("Operator");
    expect(ROLES).toContain("Environmental professional");
  });
});
