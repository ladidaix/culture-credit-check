import { describe, expect, it } from "vitest";
import { LANE_COUNTS, REGION_COUNTS, TOTAL_CREDITS, TOTAL_RECORDS } from "@/lib/corpus-stats";
import {
  HOMEPAGE_EXAMPLES,
  LANES,
  NOTHING_SOURCED_NOTE,
  buildCitation,
  buildReceipt,
  confidenceFacetCounts,
  describeSearch,
  filterRecords,
  formatReceiptDate,
  getCorpusStatus,
  getEvidenceLeads,
  getRecordOfTheDay,
  getSourceIndependence,
  getVerdict,
  oxfordJoin,
  toCsv,
  validateRecords,
} from "@/lib/record-logic";
import type { Credit, MusicRecord, SourcedCredit } from "@/lib/record-logic";
import { TEST_RECORDS, getCuratedRecord } from "./corpus-mock";

/** Logic tests run on the curated set plus real ingested fixtures.
 * Importing the full corpus here made Vite transform ~122 MB of raw JSON
 * and the worker ran out of heap at 711,310 credits (Dec 27, 2026), so
 * full-corpus reconciliation lives in scripts/verify-corpus.mjs, wired
 * into `npm test` after Vitest. */
const RECORDS = TEST_RECORDS;
const getRecord = getCuratedRecord;
const homepageExamples = () =>
  HOMEPAGE_EXAMPLES.flatMap((example) => {
    const record = getRecord(example.id);
    return record ? [{ record, annotation: example.annotation }] : [];
  });

const rec = (id: string) => {
  const r = getRecord(id);
  if (!r) throw new Error(`missing seed record ${id}`);
  return r;
};

const BETA_NOTE =
  "Global corpus. Curated sources were recorded on 20 December 2026; open-catalog claims carry their own retrieval dates.";

/** A real record with every sourced credit removed, to exercise the nothing-sourced rules. */
const nothingSourced = (): MusicRecord => {
  const base = rec("alone-again");
  return { ...base, credits: base.credits.filter((c) => c.confidence !== "sourced") };
};

describe("verdict", () => {
  it("is ready to publish only when every credit is sourced", () => {
    expect(getVerdict(rec("golden-hour")).label).toBe("Sourced credits on file");
  });
  it("is publish with a note when credits are unsourced or missing but none conflict", () => {
    expect(getVerdict(rec("got-til-its-gone")).label).toBe("Publish with a note");
    expect(getVerdict(rec("alone-again")).label).toBe("Publish with a note");
  });
  it("needs a call first when any credit conflicts or nothing is sourced", () => {
    expect(getVerdict(rec("truth-hurts")).label).toBe("Needs a call first");
    expect(getVerdict(nothingSourced()).label).toBe("Needs a call first");
  });
});

describe("citation block", () => {
  it("includes sourced credits only", () => {
    const { text, included, omitted } = buildCitation(rec("truth-hurts"));
    expect(included).toBe(5);
    expect(omitted).toBe(2);
    expect(text).toContain("Ricky Reed and Tele (co-producer)");
    expect(text).toContain("Sources: MusicBrainz");
    expect(text).toContain("Conflicting, not settled: Songwriter"); expect(text).toContain("Mina Lioness");
    expect(text).toContain("Missing source");
    
  });
  it("never prints a rumor as a credit", () => {
    const record = rec("got-til-its-gone");
    expect(record.credits.find((c) => c.confidence === "unsourced")).toMatchObject({
      maker: "J Dilla",
      role: "Producer",
    });
    expect(buildCitation(record).text).toContain("Missing source, not published as fact: Producer, claimed as J Dilla");
    expect(buildCitation(rec("dock-of-the-bay")).text).toContain("Conflicting, not settled: Producer"); expect(buildCitation(rec("dock-of-the-bay")).text).toContain("Bruckheimer");
  });
  it("caveats when nothing is sourced", () => {
    expect(buildCitation(nothingSourced()).text).toContain("No sourced credits to publish yet.");
  });
  it("uses the Oxford comma and no em dashes", () => {
    expect(oxfordJoin(["a", "b", "c"])).toBe("a, b, and c");
    expect(oxfordJoin(["a", "b"])).toBe("a and b");
    // Generated citation copy carries no em dashes. Ingested source titles
    // are verbatim and 104 of them contain an em dash as published, so the
    // rule is checked on the curated set whose copy we author.
    for (const r of RECORDS.slice(0, 25)) expect(buildCitation(r).text).not.toContain("\u2014");
  });
});

describe("corpus and export", () => {
  it("holds curated cases, and the published totals reconcile lane by lane and region by region", () => {
    const status = getCorpusStatus(RECORDS);
    expect(status.cases).toBe(19);
    // Exact published totals; scripts/verify-corpus.mjs recounts the
    // ingested shards against these same aggregates on every test run.
    expect(TOTAL_RECORDS).toBe(4268039);
    expect(TOTAL_CREDITS).toBe(5319425);
    expect(Object.values(LANE_COUNTS).reduce((n, l) => n + l.records, 0)).toBe(TOTAL_RECORDS);
    expect(Object.values(LANE_COUNTS).reduce((n, l) => n + l.credits, 0)).toBe(TOTAL_CREDITS);
    expect(Object.values(REGION_COUNTS).reduce((n, c) => n + c, 0)).toBe(TOTAL_CREDITS);
    expect(new Set(RECORDS.map((r) => r.id)).size).toBe(RECORDS.length);
    for (const lane of ["music","internet-culture","books","tv-film","fashion","beauty"]) {
      expect(RECORDS.some(r=>r.lane===lane)).toBe(true);
    }
    // No placeholder records in the curated set. Ingested titles are real
    // works and four legitimately contain the word "Fictional".
    expect(RECORDS.slice(0, 25).some((r) => /sample data|fictional/i.test(`${r.title} ${r.artist}`))).toBe(false);
  });
  it("gives every sourced and conflicting claim a name, an https URL, a class, and a date", () => {
    const codes = new Set(validateRecords(RECORDS).map((issue) => issue.code));
    expect([...codes]).toEqual(["not-independent"]);
  });
  it("keeps missing roles without a maker and gives every missing entry a note", () => {
    for (const r of RECORDS) {
      for (const c of r.credits) {
        if (c.confidence !== "missing") continue;
        expect(c).not.toHaveProperty("maker");
        expect(c.note).toBeTruthy();
      }
    }
  });
  it("exports both sides of a conflict with their URLs, and leaves missing makers blank in CSV", () => {
    const csv = toCsv(rec("truth-hurts"));
    expect(csv).toContain("Steven Cheung, Eric Frederic, Melissa Jefferson, and Jesse Saint John");
    expect(csv).toContain("Mina Lioness");
    expect(csv).toContain(
      "https://www.capitalfm.com/news/music/lizzo-truth-hurts-meme-mina-lioness-songwriter/",
    );
    expect(toCsv(rec("alone-again"))).toMatch(/Producer,Missing,,,,,,,Not established/);
  });
});

describe("search", () => {
  it("finds records by maker, and combines role and confidence on the same credit", () => {
    const byMaker = filterRecords(RECORDS, { q: "lioness", roles: [], confidences: [] });
    expect(byMaker.map((r) => r.record.id)).toContain("truth-hurts");
    const missingProducer = filterRecords(RECORDS, {
      q: "",
      roles: ["Producer"],
      confidences: ["missing"],
    });
    expect(missingProducer.map((r) => r.record.id)).toEqual(expect.arrayContaining(["alone-again", "butter"]));
  });
  it("diversifies the default catalog order across all lanes", () => {
    const first = filterRecords(RECORDS, { q: "", roles: [], confidences: [] }).slice(0, LANES.length);
    expect(first.map((r) => r.record.lane)).toEqual([...LANES]);
  });
  it("shows one annotated homepage example from each lane", () => {
    const examples = homepageExamples();
    expect(examples.map((e) => e.record.lane)).toEqual([...LANES]);
    for (const e of examples) expect(e.annotation.length).toBeGreaterThan(20);
  });
  it("keeps every lane, culture and news division alike, populated with sourced credits", () => {
    for (const lane of LANES) {
      expect(LANE_COUNTS[lane].records).toBeGreaterThan(50);
      expect(LANE_COUNTS[lane].credits).toBeGreaterThan(100);
    }
    expect(REGION_COUNTS["Africa"]).toBeGreaterThan(1000);
  });
  it("finds stylized and accented names typed plainly", () => {
    const ids = (q: string) =>
      filterRecords(RECORDS, { q, roles: [], confidences: [] }).map((r) => r.record.id);
    expect(ids("rosalia")).toContain("motomami");
    expect(ids("beyonce")).toContain("energy");
  });
});

describe("verdict receipt", () => {
  it("copies the verdict, the four counts, the record title, and the date as plain text", () => {
    const { text } = buildReceipt(rec("truth-hurts"), formatReceiptDate(new Date(2026, 11, 19)));
    expect(text).toContain("Verdict: Needs a call first");
    expect(text).toContain("Sourced: 5");
    expect(text).toContain("Conflicting: 1");
    expect(text).toContain("Missing: 1");
    expect(text).toContain("Sources:");
    expect(text).toContain("1. MusicBrainz, Open catalog metadata");
    expect(text).toContain("Record: Truth Hurts, Lizzo (2017)");
    expect(text).toContain("Checked: 19 December 2026");
    expect(text).toContain("What this record shows:");
    expect(text).toContain("What this record does not show:");
  });
  it("says so when nothing is sourced, and never reads as ready", () => {
    const receipt = buildReceipt(nothingSourced(), "19 December 2026");
    expect(receipt.nothingSourced).toBe(true);
    expect([receipt.text.split("\n")[0], receipt.text.split("\n").find(l=>l===NOTHING_SOURCED_NOTE), receipt.text.split("\n").find(l=>l.startsWith("Sourced:"))]).toEqual([
      "Verdict: Needs a call first",
      NOTHING_SOURCED_NOTE,
      "Sourced: 0",
    ]);
    expect(receipt.text).not.toContain("Sourced credits on file");
  });
  it("leaves the nothing-sourced line off a fully sourced record", () => {
    const receipt = buildReceipt(rec("golden-hour"), "19 December 2026");
    expect(receipt.text).toContain("Verdict: Sourced credits on file");
    expect(receipt.text).not.toContain(NOTHING_SOURCED_NOTE);
  });
});

describe("honest search states", () => {
  it("counts records per confidence state from the data", () => {
    expect(confidenceFacetCounts(RECORDS, { q: "", roles: [] }).sourced).toBeGreaterThan(25);
    expect(confidenceFacetCounts(RECORDS, { q: "", roles: ["Producer"] }).missing).toBe(6);
  });
  it("describes what was searched in plain words", () => {
    expect(
      describeSearch({
        q: " zzz ",
        roles: ["Producer", "Engineer", "Arranger"],
        confidences: ["missing", "sourced"],
      }),
    ).toBe(
      'the text "zzz", the role Producer, Engineer, or Arranger, and the confidence state Missing or Sourced',
    );
  });
});


function sourcedCreditAt(index: number): SourcedCredit {
  const credit = rec("golden-hour").credits[index];
  if (!credit || credit.confidence !== "sourced") throw new Error("missing sourced test credit");
  return credit;
}

function withValidSource(credit: SourcedCredit): SourcedCredit {
  return {
    ...credit,
    source: {
      ...credit.source,
      url: "https://example.test/credit",
      sourceClass: "liner-notes-and-official-credit-metadata",
      accessed: "2026-12-20",
    },
  };
}

function validationRecord(credits: Credit[]): MusicRecord {
  return { ...rec("golden-hour"), credits };
}

describe("corpus validation", () => {
  it("accepts a valid sourced claim", () => {
    expect(validateRecords([validationRecord([withValidSource(sourcedCreditAt(0))])])).toEqual([]);
  });

  it("rejects a sourced claim without a URL", () => {
    const credit = withValidSource(sourcedCreditAt(0));
    const invalid = { ...credit, source: { ...credit.source, url: "" } };
    const issues = validateRecords([validationRecord([invalid])]);
    expect(issues.map((issue) => issue.code)).toContain("missing-source-url");
  });

  it("rejects an unsourced claim with a source attached", () => {
    const credit = rec("got-til-its-gone").credits.find(
      (candidate) => candidate.confidence === "unsourced",
    );
    if (!credit || credit.confidence !== "unsourced")
      throw new Error("missing unsourced test credit");
    const invalid = { ...credit, source: withValidSource(sourcedCreditAt(0)).source } as Credit;
    const issues = validateRecords([validationRecord([invalid])]);
    expect(issues.map((issue) => issue.code)).toContain("unexpected-source");
  });

  it("flags same-class claims for one role as not independent", () => {
    const first = sourcedCreditAt(0);
    const second = sourcedCreditAt(1);
    const issues = validateRecords([
      validationRecord([withValidSource(first), withValidSource(second)]),
    ]);
    expect(issues).toEqual([
      expect.objectContaining({ code: "not-independent", claimIds: [first.id, second.id] }),
    ]);
  });

  it("computes claim counts, conflicts, and source URL coverage from the data", () => {
    expect(getCorpusStatus([rec("truth-hurts")])).toEqual({
      records: 1,
      cases: 1,
      controls: 0,
      claims: { sourced: 5, conflicting: 2, unsourced: 1, missing: 0 },
      totalClaims: 8,
      conflicts: 1,
      claimsWithSourceUrl: 7,
      sourceUrlShare: 88,
    });
    expect(
      getCorpusStatus([validationRecord([withValidSource(sourcedCreditAt(0))])]),
    ).toMatchObject({ claimsWithSourceUrl: 1, sourceUrlShare: 100 });
  });
});

describe("source independence", () => {
  it("counts distinct classes across sourced and conflicting claims, plus the other claim states", () => {
    const analysis = getSourceIndependence(rec("truth-hurts"));
    expect(analysis.sourceClasses).toEqual([
      "open-catalog",
      "on-the-record-interview",
    ]);
    expect(analysis.sourcedClasses).toEqual(["open-catalog"]);
    expect(analysis.claimCounts).toEqual({ conflicting: 2, unsourced: 1, missing: 0 });
  });

  it("warns when every sourced claim uses one class, even if a conflict adds another class", () => {
    expect(getSourceIndependence(rec("truth-hurts")).warnings).toEqual(["single-class"]);
    expect(getSourceIndependence(rec("butter")).warnings).toEqual([]);
  });

  it("warns when all backing sources are interested-party statements", () => {
    const credit = withValidSource(sourcedCreditAt(0));
    const partyCredit = {
      ...credit,
      source: { ...credit.source, sourceClass: "interested-party-statement" as const },
    };
    expect(getSourceIndependence(validationRecord([partyCredit])).warnings).toEqual([
      "single-class",
      "interested-party-only",
    ]);
  });
});

describe("external evidence leads", () => {
  it("URL-encodes the artist and title in both outbound search links", () => {
    expect(getEvidenceLeads({ artist: "Lizzo & Friends", title: "Truth/Hurts?" })).toEqual([
      {
        name: "MusicBrainz",
        url: "https://musicbrainz.org/search?query=Lizzo%20%26%20Friends%20Truth%2FHurts%3F",
      },
      {
        name: "Wikidata",
        url: "https://www.wikidata.org/w/index.php?search=Lizzo%20%26%20Friends%20Truth%2FHurts%3F",
      },
    ]);
  });

  it("returns no link when either the artist or title is missing", () => {
    expect(getEvidenceLeads({ artist: "", title: "Truth Hurts" })).toEqual([]);
    expect(getEvidenceLeads({ artist: "Lizzo", title: "   " })).toEqual([]);
  });
});

describe("record of the day", () => {
  it("keeps the same record throughout a UTC day and changes the next day", () => {
    const morning = getRecordOfTheDay(RECORDS, new Date("2026-12-23T00:00:00.000Z"));
    const evening = getRecordOfTheDay(RECORDS, new Date("2026-12-23T23:59:59.999Z"));
    const tomorrow = getRecordOfTheDay(RECORDS, new Date("2026-12-24T00:00:00.000Z"));

    expect(morning).toBeDefined();
    expect(evening?.id).toBe(morning?.id);
    expect(tomorrow?.id).not.toBe(morning?.id);
  });

  it("rotates through all lanes in order and advances on each lane's next turn", () => {
    const picks = Array.from({ length: LANES.length * 2 }, (_, index) => {
      const pick = getRecordOfTheDay(
        RECORDS,
        new Date(Date.UTC(2026, 11, 20 + index, 12)),
      );
      if (!pick) throw new Error(`missing daily pick for day ${index}`);
      return pick;
    });

    expect(picks.slice(0, LANES.length).map((record) => record.lane)).toEqual([...LANES]);
    expect(picks.slice(LANES.length).map((record) => record.lane)).toEqual([...LANES]);
    for (let index = 0; index < LANES.length; index += 1) {
      expect(picks[index + LANES.length]?.id).not.toBe(picks[index]?.id);
    }
  });
});
