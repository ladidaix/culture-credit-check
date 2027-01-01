import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CreditsList } from "@/components/record/credits-list";
import { FlagQueue } from "@/components/record/flag-credit";
import {
  buildFlagPacket,
  validateFlagProposal,
  vetFlagProposal,
} from "@/lib/flag-proposal";
import type { FlagProposal, FlagTarget } from "@/lib/flag-proposal";
import { SessionStoreProvider } from "@/lib/session-store";
import { getCuratedRecord as getRecord } from "./corpus-mock";

const sendMock = vi.hoisted(() => vi.fn(async (_input: { data: { packet: string } }) => ({ ok: true as const, via: "formsubmit" as const })));
vi.mock("@/lib/feedback-server", () => ({ sendFeedbackServer: sendMock }));

const TARGET: FlagTarget = {
  recordId: "the-message",
  recordTitle: "The Message",
  recordArtist: "Grandmaster Flash & The Furious Five",
  recordYear: 1982,
  role: "Session musician",
  confidence: "missing",
};

const proposal = (patch: Partial<FlagProposal> = {}): FlagProposal => ({
  maker: "Grandmaster Flash",
  correction: "",
  sources: [
    { url: "https://example.com/credits", sourceClass: "open-catalog" },
    { url: "", sourceClass: "on-the-record-interview" },
    { url: "", sourceClass: "liner-notes-and-official-credit-metadata" },
  ],
  name: "",
  contact: "",
  ...patch,
});

describe("flag proposal rules", () => {
  it("requires a source link, always", () => {
    const errors = validateFlagProposal(
      TARGET,
      proposal({
        sources: [
          { url: "", sourceClass: "open-catalog" },
          { url: "", sourceClass: "open-catalog" },
          { url: "", sourceClass: "open-catalog" },
        ],
      }),
    );
    expect(errors.source1).toMatch(/required/);
  });

  it("rejects non-https sources and empty missing-credit flags", () => {
    const errors = validateFlagProposal(
      TARGET,
      proposal({
        maker: "",
        sources: [
          { url: "http://example.com/credits", sourceClass: "open-catalog" },
          { url: "", sourceClass: "open-catalog" },
          { url: "", sourceClass: "open-catalog" },
        ],
      }),
    );
    expect(errors.source1).toMatch(/https/);
    expect(errors.maker).toBeTruthy();
  });

  it("vets with the three-independent-source rule, same domain counts once", () => {
    const one = vetFlagProposal(proposal(), "2026-12-27");
    expect(one.independentSupports).toBe(1);
    expect(one.status).toBe("pending-missing");

    const sameDomain = vetFlagProposal(
      proposal({
        sources: [
          { url: "https://example.com/a", sourceClass: "open-catalog" },
          { url: "https://www.example.com/b", sourceClass: "on-the-record-interview" },
          { url: "https://other.example.org/c", sourceClass: "court-document" },
        ],
      }),
      "2026-12-27",
    );
    expect(sameDomain.independentSupports).toBe(2);
    expect(sameDomain.status).toBe("pending-missing");

    const three = vetFlagProposal(
      proposal({
        sources: [
          { url: "https://example.com/a", sourceClass: "open-catalog" },
          { url: "https://news.example.org/b", sourceClass: "on-the-record-interview" },
          { url: "https://archive.example.net/c", sourceClass: "liner-notes-and-official-credit-metadata" },
        ],
      }),
      "2026-12-27",
    );
    expect(three.independentSupports).toBe(3);
    expect(three.status).toBe("ready-for-human-review");
  });

  it("builds a packet naming the flagged credit, sources, and pending status", () => {
    const p = proposal();
    const packet = buildFlagPacket(TARGET, p, {
      date: "27 December 2026",
      recordLink: "https://culturecreditcheck.org/?record=the-message",
      vet: vetFlagProposal(p, "2026-12-27"),
    });
    expect(packet).toContain("Credit flagged: Session musician, currently missing");
    expect(packet).toContain("Proposed maker: Grandmaster Flash");
    expect(packet).toContain("1. https://example.com/credits");
    expect(packet).toContain("1 of 3 independent sources");
    expect(packet).toContain("pending review");
  });
});

describe("flag on a missing credit", () => {
  beforeEach(() => {
    sendMock.mockClear();
    window.localStorage.clear();
  });
  afterEach(() => cleanup());

  it("shows a literal flag, requires a source, sends, and queues pending review", async () => {
    const record = getRecord("the-message");
    if (!record) throw new Error("missing seed record");
    render(
      <SessionStoreProvider>
        <CreditsList record={record} />
        <FlagQueue recordId={record.id} />
      </SessionStoreProvider>,
    );

    const flags = screen.getAllByRole("button", { name: /Flag the .* credit and add a source/ });
    expect(flags.length).toBeGreaterThan(0);
    fireEvent.click(flags[0]!);

    expect(screen.getByText(/A source link is required/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Send flag for review/ }));
    expect(await screen.findByText(/We don't accept unsourced edits/)).toBeTruthy();
    expect(sendMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Maker this source credits"), {
      target: { value: "Grandmaster Flash" },
    });
    fireEvent.change(screen.getByLabelText(/Source link 1/), {
      target: { value: "https://example.com/the-message-credits" },
    });
    expect(screen.getByText(/1 of 3 independent sources/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Send flag for review/ }));
    await waitFor(() => expect(sendMock).toHaveBeenCalledTimes(1));
    const packet = sendMock.mock.calls[0]![0].data.packet;
    expect(packet).toContain("flag: proposed credit edit");
    expect(packet).toContain("https://example.com/the-message-credits");
    expect(await screen.findByText(/Your flag reached us/)).toBeTruthy();
    expect(await screen.findByText("Flagged on this record")).toBeTruthy();
    expect(screen.getByText(/1 pending review/)).toBeTruthy();
  });
});
