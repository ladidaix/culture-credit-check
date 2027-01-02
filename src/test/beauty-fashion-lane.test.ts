import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { ROLES } from "@/lib/credit-constants";
import { TAXONOMY } from "@/lib/taxonomy";

/**
 * Beauty (4,590 credits) and fashion (6,730) were the thinnest lanes
 * until the Dec 27, 2026 depth pass added perfumes, cosmetics,
 * salons, beauty professionals, fashion houses, garments, designers,
 * models, and fashion professionals, like the climate, courts,
 * politics, and business passes. Fashion and beauty stay separate.
 */
describe("beauty and fashion lanes", () => {
  it("holds sourced depth comparable to the other divisions", () => {
    expect(LANE_COUNTS["beauty"].credits).toBe(29349);
    expect(LANE_COUNTS["beauty"].records).toBe(28688);
    expect(LANE_COUNTS["fashion"].credits).toBe(68033);
    expect(LANE_COUNTS["fashion"].records).toBe(54644);
    // Beauty is the thinnest sector again after the Dec 27, 2026
    // technology and AI depth pass took that sector to 36,553 credits.
    expect(LANE_COUNTS["beauty"].credits).toBeLessThan(
      LANE_COUNTS["climate-environment"].credits,
    );
    // News depth two (Dec 28, 2026) took politics past this sector.
    expect(LANE_COUNTS["politics-government"].credits).toBeGreaterThan(
      LANE_COUNTS["fashion"].credits,
    );
  });

  it("exposes the beauty and fashion roles as search filters", () => {
    expect(ROLES).toContain("Beauty professional");
    expect(ROLES).toContain("Fashion designer");
    expect(ROLES).toContain("Model");
    expect(ROLES).toContain("Fashion professional");
  });

  it("names the granular subcategories in the browse taxonomy", () => {
    const culture = TAXONOMY.find((node) => node.label === "Culture and arts");
    const fashion = culture?.children?.find((node) => node.lane === "fashion");
    const beauty = culture?.children?.find((node) => node.lane === "beauty");
    expect(fashion?.children?.map((node) => node.label)).toContain("Models and campaigns");
    expect(fashion?.children?.map((node) => node.label)).toContain("Tailors and makers");
    expect(beauty?.children?.map((node) => node.label)).toContain("Beauty professionals");
  });
});
