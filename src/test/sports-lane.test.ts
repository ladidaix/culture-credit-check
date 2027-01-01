import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { ROLES } from "@/lib/credit-constants";
import { TAXONOMY } from "@/lib/taxonomy";

/**
 * Sports was the thinnest news sector at 9,042 credits until the
 * Dec 28, 2026 depth pass added leagues, clubs, governing bodies,
 * venues, competitions, championships, written works by main subject,
 * athletes by 36 sport-specific occupations, and sports professionals
 * (coaches, referees, sports journalists and commentators, agents,
 * executives, athletic directors, officials), like the climate,
 * technology, business, politics, courts, and beauty and fashion
 * passes. Beauty is now the thinnest sector overall, then world.
 */
describe("sports sector", () => {
  it("holds sourced depth comparable to the other divisions", () => {
    expect(LANE_COUNTS["sports"].credits).toBeGreaterThan(40000);
    expect(LANE_COUNTS["sports"].records).toBeGreaterThan(40000);
    // Dec 30, 2026 thin-sector depth took sports (130,327) back past
    // journalism, media, and advertising (97,437), crime and courts
    // (58,456), and labor and work (55,607).
    expect(LANE_COUNTS["sports"].credits).toBeGreaterThan(
      LANE_COUNTS["crime-courts"].credits,
    );
    expect(LANE_COUNTS["sports"].credits).toBeGreaterThan(
      LANE_COUNTS["journalism-media-advertising"].credits,
    );
    expect(LANE_COUNTS["beauty"].credits).toBeLessThan(
      LANE_COUNTS["labor-work"].credits,
    );
    expect(LANE_COUNTS["sports"].credits).toBeGreaterThan(
      LANE_COUNTS["labor-work"].credits,
    );
  });

  it("exposes the sports roles as search filters", () => {
    expect(ROLES).toContain("Athlete");
    expect(ROLES).toContain("Sports professional");
    expect(ROLES).toContain("Founder");
    expect(ROLES).toContain("Operator");
  });

  it("names the granular subcategories in the browse taxonomy", () => {
    const division = TAXONOMY.find((node) => node.label === "Business and everyday life");
    const lane = division?.children?.find((node) => node.lane === "sports");
    const labels = lane?.children?.map((node) => node.label) ?? [];
    expect(labels).toContain("Teams, clubs, and leagues");
    expect(labels).toContain("Athletes");
    expect(labels).toContain("Coaches and officials");
    expect(labels).toContain("Venues");
    expect(labels).toContain("Competitions and championships");
    expect(labels).toContain("Records and results");
  });
});
