import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { LANES, resolveLane, ROLES } from "@/lib/credit-constants";
import { TAXONOMY } from "@/lib/taxonomy";

describe("geographic hubs and old slug aliases", () => {
  it("keeps local and international visible as hubs, not sectors", () => {
    expect(LANES).toHaveLength(25);
    expect(TAXONOMY.some((n) => n.label === "Local hub" && n.hub)).toBe(true);
    expect(TAXONOMY.some((n) => n.label === "International hub" && n.hub)).toBe(true);
    expect(resolveLane("world")).toBe("politics-government");
    expect(resolveLane("local-community")).toBe("journalism-media-advertising");
    expect(resolveLane("science-health")).toBe("science-space");
    expect(LANE_COUNTS["politics-government"].credits).toBeGreaterThan(50000);
  });
  it("exposes the world roles as search filters", () => {
    for (const role of ["Diplomat","World professional","Founder","Signatory"]) expect(ROLES).toContain(role);
  });
});
