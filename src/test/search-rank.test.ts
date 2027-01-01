import { describe, expect, it } from "vitest";
import {
  closestLabels,
  editDistance,
  rankSuggestions,
  scoreRecord,
  type Suggestion,
} from "@/lib/search-rank";

const suggestion = (
  label: string,
  kind: Suggestion["kind"] = "maker",
  count = 1,
): Suggestion => ({ label, kind, recordId: kind === "title" ? "rec-1" : "", subtitle: "", count });

describe("relevance ranking", () => {
  it("orders exact title, title starts-with, maker, then partial", () => {
    const exact = scoreRecord("good vibrations", {
      title: "Good Vibrations",
      artist: "The Beach Boys",
      makers: ["Brian Wilson"],
    });
    const startsWith = scoreRecord("good vibrations", {
      title: "Good Vibrations Live",
      artist: "Someone",
      makers: [],
    });
    const maker = scoreRecord("good vibrations", {
      title: "Pet Sounds",
      artist: "The Beach Boys",
      makers: ["Good Vibrations"],
    });
    const partial = scoreRecord("good vibrations", {
      title: "Good Times",
      artist: "Someone",
      makers: [],
    });
    expect(exact).toBeGreaterThan(startsWith);
    expect(startsWith).toBeGreaterThan(maker);
    expect(maker).toBeGreaterThan(partial);
  });

  it("ranks an exact maker above a title that only shares a word", () => {
    const maker = scoreRecord("olivia rodrigo", {
      title: "Sour",
      artist: "Olivia Rodrigo",
      makers: ["Olivia Rodrigo"],
    });
    const partial = scoreRecord("olivia rodrigo", {
      title: "Olivia",
      artist: "Someone Else",
      makers: [],
    });
    expect(maker).toBeGreaterThan(partial);
  });
});

describe("typeahead suggestions", () => {
  it("completes a partial name and a surname", () => {
    const entries = [
      suggestion("Olivia Rodrigo", "maker", 4),
      suggestion("Olivia Williams", "maker", 5),
      suggestion("Sour", "title", 2),
    ];
    expect(rankSuggestions("olivia rod", entries).map((s) => s.label)).toEqual([
      "Olivia Rodrigo",
    ]);
    expect(rankSuggestions("rodrig", entries).map((s) => s.label)).toEqual([
      "Olivia Rodrigo",
    ]);
  });

  it("puts an exact label first", () => {
    const entries = [suggestion("Sour Candy", "title", 9), suggestion("Sour", "title", 1)];
    expect(rankSuggestions("sour", entries)[0]?.label).toBe("Sour");
  });
});

describe("closest matches for zero results", () => {
  it("finds the near spelling behind a typo", () => {
    const entries = [
      suggestion("Good Vibrations", "title", 3),
      suggestion("Olivia Rodrigo", "maker", 4),
      suggestion("Pet Sounds", "title", 2),
    ];
    expect(closestLabels("vibratns", entries).map((s) => s.label)).toContain(
      "Good Vibrations",
    );
    expect(closestLabels("olivia rodrgio", entries).map((s) => s.label)).toContain(
      "Olivia Rodrigo",
    );
  });

  it("measures edit distance", () => {
    expect(editDistance("rodrigo", "rodrigo")).toBe(0);
    expect(editDistance("rodrgio", "rodrigo")).toBe(2);
  });
});
