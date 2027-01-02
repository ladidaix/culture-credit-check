import { describe, expect, it } from "vitest";
import { recordLangTag, TRANSLATE_NOTE } from "@/lib/translation";

describe("recordLangTag", () => {
  it("maps source-stated ISO codes to BCP 47", () => {
    expect(recordLangTag("eng")).toBe("en");
    expect(recordLangTag("spa")).toBe("es");
    expect(recordLangTag("fre")).toBe("fr");
    expect(recordLangTag("jpn")).toBe("ja");
    expect(recordLangTag("lat")).toBe("la");
    expect(recordLangTag("es")).toBe("es");
  });
  it("never guesses a language", () => {
    expect(recordLangTag("")).toBeUndefined();
    expect(recordLangTag(undefined)).toBeUndefined();
    expect(recordLangTag("und")).toBeUndefined();
    expect(recordLangTag("not-a-code")).toBeUndefined();
  });
  it("labels browser translation as a reading aid, not evidence", () => {
    expect(TRANSLATE_NOTE).toContain("not a sourced credit");
    expect(TRANSLATE_NOTE).toContain("Original titles and names stay");
  });
});
