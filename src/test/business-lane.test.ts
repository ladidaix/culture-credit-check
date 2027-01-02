import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { ROLES } from "@/lib/credit-constants";
import { TAXONOMY } from "@/lib/taxonomy";

/**
 * Business and economy was the thinnest lane at 3,708 credits until the
 * Dec 27, 2026 depth pass added named company types, bank subclasses,
 * central banks, stock exchanges, insurance companies, airlines, labor
 * unions, trade associations, economics and business written works,
 * and business professionals, like the climate, courts, and politics
 * passes.
 */
describe("business and economy lane", () => {
  it("holds sourced depth comparable to the other divisions", () => {
    expect(LANE_COUNTS["business-economy"].credits).toBe(76487);
    expect(LANE_COUNTS["business-economy"].records).toBe(67461);
    // Thin-sector depth (Dec 30, 2026) took education back past business.
    expect(LANE_COUNTS["education"].credits).toBeGreaterThan(
      LANE_COUNTS["business-economy"].credits,
    );
    expect(LANE_COUNTS["beauty"].credits).toBeLessThan(
      LANE_COUNTS["business-economy"].credits,
    );
  });

  it("exposes the business roles as search filters", () => {
    expect(ROLES).toContain("Business professional");
    expect(ROLES).toContain("Chief executive officer");
    expect(ROLES).toContain("Founder");
  });

  it("names the granular subcategories in the browse taxonomy", () => {
    const division = TAXONOMY.find((node) => node.label === "Business and everyday life");
    const lane = division?.children?.find((node) => node.lane === "business-economy");
    const labels = lane?.children?.map((node) => node.label) ?? [];
    expect(labels).toContain("Companies and founders");
    expect(labels).toContain("Markets and exchanges");
    expect(labels).toContain("Banks and insurance");
    expect(labels).toContain("Product recalls and safety notices");
    expect(labels).toContain("Economists and businesspeople");
  });
});
