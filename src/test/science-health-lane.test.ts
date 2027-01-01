import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { ROLES } from "@/lib/credit-constants";
import { TAXONOMY, taxonomyLanes } from "@/lib/taxonomy";

describe("science and space and health and medicine sectors", () => {
  it("holds sourced depth in both split sectors", () => {
    expect(LANE_COUNTS["science-space"].credits).toBeGreaterThan(100000);
    expect(LANE_COUNTS["health-medicine"].credits).toBeGreaterThan(100000);
    expect(taxonomyLanes()).toContain("science-space");
    expect(taxonomyLanes()).toContain("health-medicine");
  });
  it("exposes the science roles as search filters", () => {
    for (const role of ["Author","Founder","Editor-in-chief","Discoverer or inventor","Researcher","Attributed maker"]) expect(ROLES).toContain(role);
  });
  it("names subsectors, at most eight per sector", () => {
    const lanes = TAXONOMY.flatMap((n) => n.children ?? []).filter((n) => n.lane);
    for (const lane of lanes) expect(lane.children?.length ?? 0).toBeLessThanOrEqual(8);
    const health = lanes.find((n) => n.lane === "health-medicine");
    expect(health?.children?.map((n) => n.label)).toContain("Clinical trials");
  });
});
