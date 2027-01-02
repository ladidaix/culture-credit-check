import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (name: string) => readFileSync(join(process.cwd(), "public", name), "utf8");

describe("discoverability files", () => {
  it("llms.txt names every division and the no-verdict rule", () => {
    const llms = read("llms.txt");
    for (const division of [
      "music",
      "internet culture",
      "books",
      "TV and film",
      "fashion",
      "beauty",
      "politics and government",
      "science and space",
      "health and medicine",
      "business and economy",
      "climate and environment",
      "technology and AI",
      "education",
      "crime and courts",
      "sports",
      "journalism, media, and advertising",
      "art, design, and architecture",
      "theater and dance",
      "comics and graphic storytelling",
      "games",
      "food and agriculture",
      "travel and hospitality",
      "housing and cities",
      "labor and work",
    ]) {
      expect(llms.toLowerCase()).toContain(division.toLowerCase());
    }
    expect(llms).toMatch(/no true-or-false judgment/);
    expect(llms).toMatch(/5,154,401 credits across 4,118,988 records/);
    expect(llms).not.toMatch(/cantia/i);
  });

  it("sitemap lists the public routes and robots points at it", () => {
    const sitemap = read("sitemap.xml");
    for (const route of ["/", "/about", "/browse", "/check", "/scope", "/guide", "/methodology", "/commons", "/notes"]) {
      expect(sitemap).toContain(`https://culturecreditcheck.org${route === "/" ? "/" : route}<`);
    }
    expect(sitemap).not.toContain("/queue");
    expect(read("robots.txt")).toContain("Sitemap: https://culturecreditcheck.org/sitemap.xml");
  });

  it("robots welcomes search and citation crawlers and refuses training", () => {
    const robots = read("robots.txt");
    const groupFor = (token: string) => {
      const groups = robots.split(/\n\s*\n/);
      return groups.find((g) => new RegExp(`^User-agent: ${token}$`, "m").test(g)) ?? "";
    };
    for (const token of ["Googlebot", "OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "ChatGPT-User", "Claude-User", "Perplexity-User"]) {
      expect(groupFor(token), token).toContain("Allow: /");
      expect(groupFor(token), token).toContain("ai-train=no");
    }
    for (const token of ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot", "meta-externalagent"]) {
      expect(groupFor(token), token).toContain("Disallow: /");
      expect(groupFor(token), token).not.toContain("\nAllow: /");
    }
    expect(robots).toContain("Disallow: /queue");
  });

  it("llms.txt states the citation policy and the no-training rule", () => {
    const llms = read("llms.txt");
    expect(llms).toMatch(/Model training is not permitted/);
    expect(llms).toMatch(/ai-train=no/);
    expect(llms).toMatch(/cite the underlying source/i);
  });
});
