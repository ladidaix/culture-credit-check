import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CorrectionPacket } from "@/components/record/correction-packet";
import {
  EMPTY_CORRECTION_PACKET_DRAFT,
  buildCorrectionPacket,
  isHttpsUrl,
  validateCorrectionPacket,
} from "@/lib/correction-packet";
import { STORAGE_KEY } from "@/lib/device-storage";
import { buildRecordLink } from "@/lib/record-links";
import { getCuratedRecord as getRecord } from "./corpus-mock";
import { SessionStoreProvider } from "@/lib/session-store";

const CONTEXT = { date: "24 December 2026", siteUrl: "https://example.test/" };

function truthHurts() {
  const record = getRecord("truth-hurts");
  if (!record) throw new Error("missing seed record");
  return record;
}

describe("correction packet", () => {
  it("builds a plain-text packet with the record, link, answers, source, and date", () => {
    const record = truthHurts();
    const packet = buildCorrectionPacket(
      {
        recordId: record.id,
        whatWrong: "  The producer credit is incomplete.  ",
        shouldSay: "Add the producer named in the liner notes.",
        sourceUrl: "https://example.com/liner-notes",
        name: "Ada Reporter",
        contact: "ada@example.test",
      },
      { ...CONTEXT, record },
    );
    expect(packet).toBe(
      [
        "Culture Credit Check correction request",
        "Date: 24 December 2026",
        `Record: ${record.title}, ${record.artist} (${record.year})`,
        `Record link: ${buildRecordLink(CONTEXT.siteUrl, record.id)}`,
        "",
        "What looks wrong?",
        "The producer credit is incomplete.",
        "",
        "What should it say?",
        "Add the producer named in the liner notes.",
        "",
        "Source link: https://example.com/liner-notes",
        "Name: Ada Reporter",
        "Contact: ada@example.test",
      ].join("\n"),
    );
  });

  it("accepts https sources and rejects http or malformed sources", () => {
    expect(isHttpsUrl("https://example.com/source")).toBe(true);
    expect(isHttpsUrl("http://example.com/source")).toBe(false);
    expect(isHttpsUrl("not a url")).toBe(false);
    expect(isHttpsUrl("https://")).toBe(false);

    const draft = {
      ...EMPTY_CORRECTION_PACKET_DRAFT,
      recordId: "truth-hurts",
      whatWrong: "A credit is missing.",
      shouldSay: "Add the credited maker.",
      sourceUrl: "http://example.com/source",
    };
    expect(validateCorrectionPacket(draft).sourceUrl).toMatch(/https:\/\//);
    expect(validateCorrectionPacket({ ...draft, sourceUrl: "https://example.com/source" })).toEqual({});
  });
});

async function renderPacket() {
  const record = truthHurts();
  render(
    <SessionStoreProvider>
      <CorrectionPacket record={record} />
    </SessionStoreProvider>,
  );
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Request a correction" })).toBeEnabled(),
  );
  return record;
}

const stored = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");

beforeEach(() => {
  window.localStorage.clear();
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
  Object.defineProperty(document, "execCommand", {
    configurable: true,
    value: vi.fn(() => false),
  });
});

describe("correction packet form", () => {
  it("prefills the record and keeps its draft across a refresh", async () => {
    const record = await renderPacket();
    fireEvent.click(screen.getByRole("button", { name: "Request a correction" }));
    expect(screen.getByTestId("correction-record-title")).toHaveTextContent(record.title);
    expect(screen.getByTestId("correction-record-link")).toHaveTextContent(
      buildRecordLink(new URL("/", window.location.origin).toString(), record.id),
    );

    fireEvent.change(screen.getByRole("textbox", { name: "What looks wrong?" }), {
      target: { value: "The credit is incomplete." },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "What should it say?" }), {
      target: { value: "Add the missing maker." },
    });
    fireEvent.change(
      screen.getByRole("textbox", { name: "Source link supporting the correction (required)" }),
      { target: { value: "https://example.com/source" } },
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Name (optional)" }), {
      target: { value: "Ada Reporter" },
    });
    await waitFor(() =>
      expect(stored().correctionDraft).toMatchObject({
        recordId: record.id,
        whatWrong: "The credit is incomplete.",
        shouldSay: "Add the missing maker.",
        sourceUrl: "https://example.com/source",
        name: "Ada Reporter",
      }),
    );

    cleanup();
    await renderPacket();
    fireEvent.click(screen.getByRole("button", { name: "Request a correction" }));
    expect(screen.getByRole("textbox", { name: "What looks wrong?" })).toHaveValue(
      "The credit is incomplete.",
    );
    expect(screen.getByRole("textbox", { name: "What should it say?" })).toHaveValue(
      "Add the missing maker.",
    );
    expect(screen.getByRole("textbox", { name: "Name (optional)" })).toHaveValue("Ada Reporter");
  });

  it("shows the packet for manual copying when the clipboard is blocked", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("Blocked")) },
    });
    await renderPacket();
    fireEvent.click(screen.getByRole("button", { name: "Request a correction" }));
    fireEvent.change(screen.getByRole("textbox", { name: "What looks wrong?" }), {
      target: { value: "The credit is incomplete." },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "What should it say?" }), {
      target: { value: "Add the missing maker." },
    });
    fireEvent.change(
      screen.getByRole("textbox", { name: "Source link supporting the correction (required)" }),
      { target: { value: "https://example.com/source" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy correction packet" }));

    const manual = await screen.findByRole("textbox", { name: "Correction packet text to copy" });
    expect(screen.getByRole("alert")).toHaveTextContent("Your browser blocked the copy");
    expect((manual as HTMLTextAreaElement).value).toContain("Record link:");
    expect((manual as HTMLTextAreaElement).value).toContain("Source link: https://example.com/source");
  });
});
