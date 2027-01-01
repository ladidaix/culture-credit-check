import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { ROLES } from "@/lib/credit-constants";
import { TAXONOMY } from "@/lib/taxonomy";

/**
 * Internet culture was the thinnest buildable sector at 27,956
 * credits until the Dec 28, 2026 internet depth pass paged past the
 * capped first samples (creators, photographers, video games, web
 * series, and webcomics) and added content creators, TikTokers,
 * VTubers, professional gamers, video game professionals, podcast
 * episodes, YouTube channels, blogs, internet memes, and video game
 * series, like the offset and news depth passes in the same week.
 */
describe("internet culture sector", () => {
  it("holds sourced depth comparable to the other divisions", () => {
    expect(LANE_COUNTS["internet-culture"].credits).toBeGreaterThan(30000);
    expect(LANE_COUNTS["internet-culture"].records).toBeGreaterThan(25000);
    // arXiv source pass (Dec 28, 2026) took science back past internet.
    expect(LANE_COUNTS["science-space"].credits).toBeGreaterThan(
      LANE_COUNTS["internet-culture"].credits,
    );
    expect(LANE_COUNTS["beauty"].credits).toBeLessThan(
      LANE_COUNTS["internet-culture"].credits,
    );
  });

  it("exposes the internet roles as search filters", () => {
    expect(ROLES).toContain("Internet creator");
    expect(ROLES).toContain("Video game professional");
    expect(ROLES).toContain("Photographer");
    expect(ROLES).toContain("Developer");
  });

  it("names the granular subcategories in the browse taxonomy", () => {
    const division = TAXONOMY.find((node) => node.label === "Culture and arts");
    const lane = division?.children?.find((node) => node.lane === "internet-culture");
    const labels = lane?.children?.map((node) => node.label) ?? [];
    expect(labels).toContain("Trends and formats");
    expect(labels).toContain("Memes and originators");
    expect(labels).toContain("Creators and platforms");
    expect(labels).toContain("Viral claims");
  });
});
