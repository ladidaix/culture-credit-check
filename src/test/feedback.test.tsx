import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FeedbackForm } from "@/components/feedback/feedback-form";
import { STORAGE_KEY, parseDeviceState } from "@/lib/device-storage";
import { EMPTY_FEEDBACK_DRAFT, buildFeedbackPacket } from "@/lib/feedback";
import type { FeedbackDraft } from "@/lib/feedback";
import { formatReceiptDate } from "@/lib/app-meta";
import { getCuratedRecord as getRecord } from "./corpus-mock";
import { SessionStoreProvider } from "@/lib/session-store";

vi.mock("@/lib/corpus-server", async () => (await import("./corpus-mock")).corpusServerMock());
const { sendFeedbackMock } = vi.hoisted(() => ({
  sendFeedbackMock: vi.fn(async (_arg: { data: { packet: string; replyEmail: string } }) => ({
    ok: true,
    via: "formsubmit",
  })),
}));
vi.mock("@/lib/feedback-server", () => ({ sendFeedbackServer: sendFeedbackMock }));
const CONTEXT = { date: "22 December 2026", siteUrl: "https://example.test/" };
const truthHurts = () => {
  const r = getRecord("truth-hurts");
  if (!r) throw new Error("missing seed record");
  return r;
};

describe("feedback packet text", () => {
  it("includes the date, the record with its ?record= link, and every answer", () => {
    const draft: FeedbackDraft = {
      recordId: "truth-hurts",
      clarity: "mostly-clear",
      notes: "  The conflict was easy to miss.  ",
      wouldCheck: "yes",
      minutes: "4",
    };
    const r = truthHurts();
    expect(buildFeedbackPacket(draft, { ...CONTEXT, record: r })).toBe(
      [
        "Culture Credit Check beta feedback",
        "Date: 22 December 2026",
        `Record checked: ${r.title}, ${r.artist} (${r.year})`,
        "Record link: https://example.test/?record=truth-hurts",
        "",
        "Was the verdict clear? Mostly clear",
        "",
        "What confused you or looked wrong?",
        "The conflict was easy to miss.",
        "",
        "Would you check a credit here before publishing? Yes",
        "Minutes it took: 4",
      ].join("\n"),
    );
  });

  it("says no specific record, with no link, and marks blank answers", () => {
    const expected = [
      "Culture Credit Check beta feedback",
      "Date: 22 December 2026",
      "Record checked: No specific record",
      "",
      "Was the verdict clear? No answer",
      "",
      "What confused you or looked wrong?",
      "No answer",
      "",
      "Would you check a credit here before publishing? No answer",
      "Minutes it took: Not given",
    ].join("\n");
    expect(buildFeedbackPacket(EMPTY_FEEDBACK_DRAFT, CONTEXT)).toBe(expected);
    // An id that isn't in the corpus is never turned into a record or a link.
    expect(
      buildFeedbackPacket({ ...EMPTY_FEEDBACK_DRAFT, recordId: "not-a-real-record" }, CONTEXT),
    ).toBe(expected);
  });

  it("drops stored answers it doesn't recognise", () => {
    const state = parseDeviceState(
      JSON.stringify({
        feedbackDraft: { clarity: "10/10", wouldCheck: "maybe", notes: 7, minutes: "12 min" },
      }),
    );
    expect(state.feedbackDraft).toEqual({
      recordId: "",
      clarity: "",
      notes: "",
      wouldCheck: "maybe",
      minutes: "12",
    });
  });
});

async function renderForm(initialRecordId?: string) {
  const rootRoute = createRootRoute({
    component: () => (
      <SessionStoreProvider>
        <Outlet />
      </SessionStoreProvider>
    ),
  });
  const route = createRoute({
    getParentRoute: () => rootRoute,
    path: "/feedback",
    component: () => <FeedbackForm initialRecordId={initialRecordId} />,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([route]),
    history: createMemoryHistory({ initialEntries: ["/feedback"] }),
  });
  render(<RouterProvider router={router as never} />);
  await waitFor(() =>
    expect(screen.getByTestId("draft-status")).not.toHaveTextContent("Reading this browser's draft"),
  );
}

const stored = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
const notes = () => screen.getByRole("textbox", { name: "What confused you or looked wrong?" });
const answer = () => {
  fireEvent.change(notes(), { target: { value: "The verdict label was vague." } });
  fireEvent.click(screen.getByRole("radio", { name: "Confusing" }));
  fireEvent.click(screen.getByRole("radio", { name: "Maybe" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Minutes it took" }), {
    target: { value: "7 minutes" },
  });
};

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

describe("feedback form", () => {
  it("keeps the draft across a refresh, and clears it only after confirming", async () => {
    await renderForm();
    expect(screen.getByText(/Hit send and your message reaches us directly/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Send feedback" })).toBeVisible();
    answer();
    await screen.findByText(/Draft saved in this browser/);
    await waitFor(() =>
      expect(stored().feedbackDraft).toEqual({
        recordId: "",
        clarity: "confusing",
        notes: "The verdict label was vague.",
        wouldCheck: "maybe",
        minutes: "7",
      }),
    );

    cleanup();
    await renderForm();
    expect(notes()).toHaveValue("The verdict label was vague.");
    expect(screen.getByRole("radio", { name: "Confusing" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Maybe" })).toBeChecked();
    expect(screen.getByRole("textbox", { name: "Minutes it took" })).toHaveValue("7");

    fireEvent.click(screen.getByRole("button", { name: "Clear draft" }));
    fireEvent.click(screen.getByRole("button", { name: "Keep the draft" }));
    expect(notes()).toHaveValue("The verdict label was vague.");

    fireEvent.click(screen.getByRole("button", { name: "Clear draft" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, clear the draft" }));
    expect(notes()).toHaveValue("");
    expect(screen.getByRole("radio", { name: "Confusing" })).not.toBeChecked();
    await waitFor(() => expect(stored().feedbackDraft).toEqual(EMPTY_FEEDBACK_DRAFT));
  });

  it("copies the packet for the record the tester came from", async () => {
    await renderForm("truth-hurts");
    answer();
    const today = formatReceiptDate(new Date());
    const expected = buildFeedbackPacket(
      {
        recordId: "truth-hurts",
        clarity: "confusing",
        notes: "The verdict label was vague.",
        wouldCheck: "maybe",
        minutes: "7",
      },
      { date: today, siteUrl: new URL("/", window.location.origin).toString(), record: truthHurts() },
    );
    expect(expected).toContain(
      `Record link: ${new URL("/?record=truth-hurts", window.location.origin).toString()}`,
    );
    await waitFor(() => expect(screen.getByTestId("packet-preview").textContent).toBe(expected));

    fireEvent.click(screen.getByRole("button", { name: "Copy feedback packet" }));
    await screen.findByText(/Packet copied as plain text, as a backup/);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expected);
  });

  it("shows the packet text to copy by hand when the clipboard is blocked", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("Blocked")) },
    });
    await renderForm();
    fireEvent.click(screen.getByRole("radio", { name: "Clear" }));
    fireEvent.click(screen.getByRole("button", { name: "Copy feedback packet" }));

    const manual = await screen.findByRole("textbox", { name: "Packet text to copy" });
    expect(screen.getByRole("alert")).toHaveTextContent("Your browser blocked the copy");
    expect((manual as HTMLTextAreaElement).value).toContain("Record checked: No specific record");
    expect((manual as HTMLTextAreaElement).value).toContain("Was the verdict clear? Clear");
    expect((manual as HTMLTextAreaElement).value).not.toContain("Record link:");
  });
  it("sends feedback with no email required and confirms", async () => {
    await renderForm();
    answer();
    fireEvent.click(screen.getByRole("button", { name: "Send feedback" }));
    await screen.findByText(/Sent\. Your message reached us, thank you\./);
    expect(sendFeedbackMock).toHaveBeenCalled();
    const arg = sendFeedbackMock.mock.calls.at(-1)?.[0];
    expect(arg?.data.packet).toContain("The verdict label was vague.");
    expect(arg?.data.replyEmail).toBe("");
  });
});
