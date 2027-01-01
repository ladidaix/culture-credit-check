import { describe, expect, it } from "vitest";
import {
  DEMO_NOTES,
  diffText,
  editNote,
  moderationQueue,
  noteStatus,
  propagationChecklist,
  rateNote,
  validateNoteDraft,
} from "@/lib/community-notes";

const draft = {
  subject: "Truth Hurts, Lizzo (2017)",
  kind: "adds-context" as const,
  text: "Writer credits are disputed, so check both claims before publishing.",
  sourceUrl: "https://example.org/source",
  contributor: "A. Reporter",
  attestsSourceSupports: true,
};

describe("community notes", () => {
  it("requires an https source, a named contributor, and attestation", () => {
    expect(validateNoteDraft(draft)).toEqual([]);
    expect(validateNoteDraft({ ...draft, sourceUrl: "http://example.org" }).join(" ")).toMatch(
      /https source/,
    );
    expect(validateNoteDraft({ ...draft, contributor: " " }).join(" ")).toMatch(/aren't anonymous/);
    expect(validateNoteDraft({ ...draft, attestsSourceSupports: false }).join(" ")).toMatch(
      /directly supports/,
    );
  });

  it("refuses allegation framing outside right of reply", () => {
    const errors = validateNoteDraft({
      ...draft,
      text: "This person stole the credit and lied about writing it.",
    });
    expect(errors.join(" ")).toMatch(/allegation/);
    expect(
      validateNoteDraft({
        ...draft,
        kind: "right-of-reply",
        text: "I didn't steal this credit, and here's my session record.",
      }),
    ).toEqual([]);
  });

  it("shows only on diverse agreement, not one bloc", () => {
    const demo = DEMO_NOTES[0]!;
    expect(noteStatus(demo).status).toBe("shown");
    let oneBloc = { ...DEMO_NOTES[1]!, ratings: [] as typeof demo.ratings };
    for (let i = 0; i < 8; i++) oneBloc = rateNote(oneBloc, "newsroom", true);
    expect(noteStatus(oneBloc).status).toBe("needs-more-ratings");
  });

  it("edits append versions and diffs show the change", () => {
    const edited = editNote(DEMO_NOTES[1]!, {
      text: "Disease guidance changes fast. Verify with current agency guidance first.",
      sourceUrl: "https://www.cdc.gov/",
      editor: "A. Reporter",
      summary: "Tightened wording.",
      at: "2026-12-25",
    });
    expect(edited.versions).toHaveLength(2);
    expect(edited.versions[0]!.text).toContain("two years ago");
    const diff = diffText("check both claims", "check both sourced claims first");
    expect(diff.filter((t) => t.change === "added").map((t) => t.text)).toEqual([
      "sourced",
      "first",
    ]);
    expect(() =>
      editNote(DEMO_NOTES[1]!, {
        text: "Disease guidance changes fast. Verify with current agency guidance first.",
        sourceUrl: "https://www.cdc.gov/",
        editor: "A. Reporter",
        summary: " ",
        at: "2026-12-25",
      }),
    ).toThrow(/summary/);
  });

  it("queues disputes first and propagates corrections everywhere", () => {
    expect(moderationQueue(DEMO_NOTES)[0]!.kind).toBe("disputes-credit");
    const list = propagationChecklist("Truth Hurts");
    expect(list.join(" ")).toMatch(/changelog/);
    expect(list.join(" ")).toMatch(/right of reply/);
    expect(list.join(" ")).toMatch(/superseded/);
  });
});

import { vetCorrection } from "@/lib/community-notes";

describe("correction auto-vet", () => {
  const src = (url: string, owner: string, sourceClass: string, relation: "supports" | "contradicts" = "supports", date = "2026-12-20") =>
    ({ url, owner, sourceClass, relation, date });
  const text = "The writer credit should name both writers shown in the registry.";

  it("stays pending below three independent sources, syndication counts once", () => {
    const r = vetCorrection({
      text,
      today: "2026-12-25",
      sources: [
        src("https://a.example/story", "Wire Co", "On-the-record reporting"),
        src("https://b.example/story", "Wire Co", "On-the-record reporting"),
        src("https://c.example/story", "Other Co", "Open catalog metadata"),
      ],
    });
    expect(r.independentSupports).toBe(2);
    expect(r.status).toBe("pending-missing");
  });

  it("ready for human review at three independent across classes, stale flagged", () => {
    const r = vetCorrection({
      text,
      today: "2026-12-25",
      sources: [
        src("https://registry.example/x", "Registry", "Performing rights registry"),
        src("https://news.example/x", "News", "On-the-record reporting"),
        src("https://catalog.example/x", "Catalog", "Open catalog metadata", "supports", "2020-01-01"),
      ],
    });
    expect(r.status).toBe("ready-for-human-review");
    expect(r.stale).toHaveLength(1);
  });

  it("conflicts shown and allegations never auto-clear", () => {
    const conflict = vetCorrection({
      text,
      today: "2026-12-25",
      sources: [
        src("https://a.example/x", "A", "Open catalog metadata"),
        src("https://b.example/x", "B", "On-the-record reporting"),
        src("https://c.example/x", "C", "Official credit metadata"),
        src("https://d.example/x", "D", "On-the-record reporting", "contradicts"),
      ],
    });
    expect(conflict.status).toBe("conflicting");
    expect(conflict.conflicts).toHaveLength(1);
    const allegation = vetCorrection({
      text: "He stole the credit and lied about it.",
      today: "2026-12-25",
      sources: conflict.conflicts.length ? [
        src("https://a.example/x", "A", "Open catalog metadata"),
        src("https://b.example/x", "B", "On-the-record reporting"),
        src("https://c.example/x", "C", "Official credit metadata"),
      ] : [],
    });
    expect(allegation.status).toBe("pending-missing");
    expect(allegation.explanation).toMatch(/right of reply/);
  });
});
