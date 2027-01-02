import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { ROLES } from "@/lib/credit-constants";
import { TAXONOMY } from "@/lib/taxonomy";

/**
 * Education was the second thinnest sector at 12,687 credits until the
 * Dec 28, 2026 offset depth pass paged past the capped first samples
 * and added academics, librarians, head teachers, educational
 * institutions including subclasses, colleges, academies, primary and
 * high schools, textbooks, and education written works, like the
 * beauty and business offset pages in the same pass. The professors
 * and teachers page timed out at the source and stays in the rotation
 * at a smaller cap.
 */
describe("education sector", () => {
  it("holds sourced depth comparable to the other divisions", () => {
    expect(LANE_COUNTS["education"].credits).toBe(77367);
    expect(LANE_COUNTS["education"].records).toBe(64481);
    // News depth two (Dec 28, 2026) took politics past this sector.
    expect(LANE_COUNTS["politics-government"].credits).toBeGreaterThan(
      LANE_COUNTS["education"].credits,
    );
    expect(LANE_COUNTS["beauty"].credits).toBeLessThan(
      LANE_COUNTS["education"].credits,
    );
    // Thin-sector depth (Dec 30, 2026) took education back past business.
    expect(LANE_COUNTS["education"].credits).toBeGreaterThan(
      LANE_COUNTS["business-economy"].credits,
    );
  });

  it("exposes the education roles as search filters", () => {
    expect(ROLES).toContain("Professor or teacher");
    expect(ROLES).toContain("Education professional");
    expect(ROLES).toContain("Founder");
    expect(ROLES).toContain("Author");
  });

  it("names the granular subcategories in the browse taxonomy", () => {
    const division = TAXONOMY.find((node) => node.label === "News, politics, and society");
    const lane = division?.children?.find((node) => node.lane === "education");
    const labels = lane?.children?.map((node) => node.label) ?? [];
    expect(labels).toContain("Schools and universities");
    expect(labels).toContain("Professors and teachers");
    expect(labels).toContain("Libraries and librarians");
    expect(labels).toContain("Textbooks and education works");
  });
});
