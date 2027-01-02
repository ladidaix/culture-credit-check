import { describe, expect, it } from "vitest";
import { LANES } from "@/lib/credit-constants";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { CULTURE_DIVISION_NOTE, SCOPE_FIELDS } from "@/lib/scope";
import { NEWS_DIVISIONS } from "@/lib/source-check";
import { EXPANSION_SECTORS, TAXONOMY, taxonomyLanes } from "@/lib/taxonomy";

describe("taxonomy", () => {
  it("covers every lane once with reconciled counts", () => {
    expect([...taxonomyLanes()].sort()).toEqual([...LANES].sort());
    for (const lane of LANES) expect(LANE_COUNTS[lane].credits).toBeGreaterThan(1000);
  });
  it("keeps scope and related-source lists in taxonomy order", () => {
    expect(SCOPE_FIELDS.map((field) => field.lane)).toEqual(taxonomyLanes());
    expect(SCOPE_FIELDS).toHaveLength(25);
    expect(NEWS_DIVISIONS.slice(0, 25)).toEqual(SCOPE_FIELDS.map((field) => field.name));
    expect(NEWS_DIVISIONS.slice(25)).toEqual(["Local hub", "International hub"]);
    expect(CULTURE_DIVISION_NOTE).toContain("Twenty-five sectors and counting");
    expect(CULTURE_DIVISION_NOTE).toContain("Fashion and beauty stay separate");
    expect(CULTURE_DIVISION_NOTE).toContain("Local and international are geographic hubs");
  });
  it("labels local and international as hubs, not sectors", () => {
    for (const label of ["Local hub", "International hub"]) {
      const hub = TAXONOMY.find((n) => n.label === label);
      expect(hub?.hub).toBe(true);
      expect(hub?.lane).toBeUndefined();
    }
    const lanes = TAXONOMY.flatMap((n) => n.children ?? []).filter((n) => n.lane);
    expect(lanes).toHaveLength(25);
    for (const lane of lanes) expect(lane.children?.length ?? 0).toBe(10);
  });
  it("maps twenty-three roadmap expansion sectors to live parents, ten subsectors each", () => {
    expect(EXPANSION_SECTORS).toHaveLength(23);
    for (const sector of EXPANSION_SECTORS) {
      expect(sector.roadmap).toBe(true);
      expect(sector.lane).toBeUndefined();
      expect(LANES).toContain(sector.parentLane);
      expect(sector.children).toHaveLength(10);
    }
    expect(25 + EXPANSION_SECTORS.length).toBe(48);
  });
});
