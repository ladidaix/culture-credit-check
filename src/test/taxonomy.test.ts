import { describe, expect, it } from "vitest";
import { LANES } from "@/lib/credit-constants";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { TAXONOMY, taxonomyLanes } from "@/lib/taxonomy";

describe("taxonomy", () => {
  it("covers every lane once with reconciled counts", () => {
    expect([...taxonomyLanes()].sort()).toEqual([...LANES].sort());
    for (const lane of LANES) expect(LANE_COUNTS[lane].credits).toBeGreaterThan(1000);
  });
  it("labels local and international as hubs, not sectors", () => {
    for (const label of ["Local hub", "International hub"]) {
      const hub = TAXONOMY.find((n) => n.label === label);
      expect(hub?.hub).toBe(true);
      expect(hub?.lane).toBeUndefined();
    }
    const lanes = TAXONOMY.flatMap((n) => n.children ?? []).filter((n) => n.lane);
    expect(lanes).toHaveLength(25);
    for (const lane of lanes) expect(lane.children?.length ?? 0).toBeLessThanOrEqual(8);
  });
});
