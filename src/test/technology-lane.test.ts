import { describe, expect, it } from "vitest";
import { LANE_COUNTS } from "@/lib/corpus-stats";
import { ROLES } from "@/lib/credit-constants";
import { TAXONOMY } from "@/lib/taxonomy";

/**
 * Technology and AI was the thinnest sector at 6,068 credits until the
 * Dec 27, 2026 depth pass added software subclasses, application
 * software, mobile apps, operating systems, web browsers, programming
 * languages, website subclasses, search engines, social networking
 * services, technology and IT industry companies, video game developer
 * organizations, computers, robots, AI, machine learning, and computer
 * science written works, and technology professionals, like the
 * climate, courts, politics, business, and beauty and fashion passes.
 */
describe("technology and AI sector", () => {
  it("holds sourced depth comparable to the other divisions", () => {
    expect(LANE_COUNTS["technology-ai"].credits).toBe(71162);
    expect(LANE_COUNTS["technology-ai"].records).toBe(44984);
    // arXiv source pass (Dec 28, 2026) took this sector past politics.
    expect(LANE_COUNTS["beauty"].credits).toBeLessThan(
      LANE_COUNTS["technology-ai"].credits,
    );
  });

  it("exposes the technology roles as search filters", () => {
    expect(ROLES).toContain("Technology professional");
    expect(ROLES).toContain("Developer");
    expect(ROLES).toContain("Founder");
  });

  it("names the granular subcategories in the browse taxonomy", () => {
    const division = TAXONOMY.find((node) => node.label === "Business and everyday life");
    const lane = division?.children?.find((node) => node.lane === "technology-ai");
    const labels = lane?.children?.map((node) => node.label) ?? [];
    expect(labels).toContain("Companies and builders");
    expect(labels).toContain("Software and programming languages");
    expect(labels).toContain("AI models and labels");
    expect(labels).toContain("Platforms");
    expect(labels).toContain("Computer scientists and engineers");
    expect(labels).toContain("Privacy and security");
  });
});
