import { describe, expect, it } from "vitest";
import { getCuratedRecord as getRecord } from "./corpus-mock";
import { buildSavedChecksPacket } from "@/lib/saved-checks-packet";

const context = { date: "25 December 2026", siteUrl: "https://culturecreditcheck.org/", records: [getRecord("truth-hurts")!, getRecord("internet-culture-domo-kun-nhk-1998")!] };

function existingRecord(id: string) {
  const record = getRecord(id);
  if (!record) throw new Error(`Missing test record: ${id}`);
  return record;
}

describe("saved checks packet", () => {
  it("formats saved records with their existing record links", () => {
    const truth = existingRecord("truth-hurts");
    const domo = existingRecord("internet-culture-domo-kun-nhk-1998");
    expect(
      buildSavedChecksPacket(
        { saved: ["truth-hurts", "internet-culture-domo-kun-nhk-1998"], recent: [] },
        context,
      ),
    ).toBe(
      [
        "# Culture Credit Check saved checks, 25 December 2026",
        "",
        "## Saved records",
        `- ${truth.title}: https://culturecreditcheck.org/?record=truth-hurts`,
        `- ${domo.title}: https://culturecreditcheck.org/?record=internet-culture-domo-kun-nhk-1998`,
      ].join("\n"),
    );
  });

  it("includes recent checks when they are stored, without inventing activity", () => {
    const truth = existingRecord("truth-hurts");
    expect(
      buildSavedChecksPacket(
        { saved: [], recent: [{ recordId: "truth-hurts", at: "2026-12-25T12:00:00.000Z" }] },
        context,
      ),
    ).toBe(
      [
        "# Culture Credit Check saved checks, 25 December 2026",
        "",
        "## Recent checks",
        `- ${truth.title}: https://culturecreditcheck.org/?record=truth-hurts`,
      ].join("\n"),
    );
  });

  it("gives an honest empty packet and omits unknown stored ids", () => {
    expect(buildSavedChecksPacket({ saved: [], recent: [] }, context)).toBe(
      "# Culture Credit Check saved checks, 25 December 2026\n\nNo saved records or recent checks in this browser.",
    );
    expect(buildSavedChecksPacket({ saved: ["not-a-record"], recent: [] }, context)).toBe(
      "# Culture Credit Check saved checks, 25 December 2026\n\nNo saved records or recent checks in this browser.",
    );
  });
});
