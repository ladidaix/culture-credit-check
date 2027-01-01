import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { LANES, ROLES } from "@/lib/credit-constants";
import { SCOPE_FIELDS } from "@/lib/scope";
import { TAXONOMY, taxonomyLanes } from "@/lib/taxonomy";

/**
 * Philosophy, religion, and spirituality, Dec 28, 2026: one sector
 * after world, culture first unchanged, astrology a sub-lane inside
 * it. Sourced in this sector means an inspectable source supports
 * the credit, not that a belief is true.
 */
describe("philosophy, religion, and spirituality sector", () => {
  it("is one of twenty-five sectors, with sourced depth", () => {
    expect(LANES).toHaveLength(25);
    expect(LANES).toContain("philosophy-religion-spirituality");
    expect(LANE_COUNTS["philosophy-religion-spirituality"].credits).toBeGreaterThan(30000);
    expect(LANE_COUNTS["philosophy-religion-spirituality"].records).toBeGreaterThan(25000);
    expect([...taxonomyLanes()].sort()).toEqual([...LANES].sort());
  });
  it("names the roles and the honesty rule in scope copy", () => {
    for (const role of ["Philosopher", "Theologian", "Astrologer", "Religious professional"]) {
      expect(ROLES).toContain(role);
    }
    const field = SCOPE_FIELDS.find((f) => f.lane === "philosophy-religion-spirituality");
    expect(field?.detail).toContain("sourced belief and practice");
    expect(field?.detail).toContain("not that a belief is true");
    expect(field?.detail).toContain("never that a reading or prediction is verified fact");
  });
  it("keeps astrology a sub-lane, not a sector or roadmap item", () => {
    const division = TAXONOMY.find((n) => n.label === "News, politics, and society");
    const lane = division?.children?.find((c) => c.lane === "philosophy-religion-spirituality");
    expect(lane?.lane).toBe("philosophy-religion-spirituality");
    expect(lane?.children?.some((c) => c.label.includes("Astrologers"))).toBe(true);
    const everyday = TAXONOMY.find((n) => n.label === "Business and everyday life");
    expect(everyday?.children?.some((c) => c.label === "Religion")).toBe(false);
  });
});
