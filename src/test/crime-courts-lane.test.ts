import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { LANES, ROLES } from "@/lib/credit-constants";
import { TAXONOMY } from "@/lib/taxonomy";

/**
 * Crime and courts was the thinnest lane at 1,531 credits (legal cases
 * and law firms only) until the Dec 26, 2026 depth pass added courts,
 * constitutions, statutes, prisons, police forces, law and crime
 * written works, and legal professionals. Education is now thinnest.
 */
describe("crime and courts lane", () => {
  it("holds sourced depth comparable to the other divisions", () => {
    expect(LANE_COUNTS["crime-courts"].credits).toBe(60303);
    expect(LANE_COUNTS["crime-courts"].records).toBe(52361);
    // Politics passed crime and courts in its Dec 27, 2026 depth pass.
    expect(LANE_COUNTS["politics-government"].credits).toBeGreaterThan(
      LANE_COUNTS["crime-courts"].credits,
    );
    // Thin-sector depth (Dec 30, 2026) took education back past crime.
    expect(LANE_COUNTS["education"].credits).toBeGreaterThan(
      LANE_COUNTS["crime-courts"].credits,
    );
  });

  it("keeps every lane non-empty", () => {
    for (const lane of LANES) {
      expect(LANE_COUNTS[lane].credits, lane).toBeGreaterThan(1000);
      expect(LANE_COUNTS[lane].records, lane).toBeGreaterThan(0);
    }
  });

  it("exposes the legal roles as search filters", () => {
    expect(ROLES).toContain("Judge");
    expect(ROLES).toContain("Legal professional");
    expect(ROLES).toContain("Law enforcement professional");
  });

  it("names the granular subcategories in the browse taxonomy", () => {
    const law = TAXONOMY.find((node) => node.label === "News, politics, and society");
    const lane = law?.children?.find((node) => node.lane === "crime-courts");
    const labels = lane?.children?.map((node) => node.label) ?? [];
    expect(labels).toContain("Courts");
    expect(labels).toContain("Judges and lawyers");
    expect(labels).toContain("Constitutions and statutes");
    expect(labels).toContain("Law enforcement and prisons");
  });
});
