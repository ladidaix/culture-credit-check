import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CreditsList } from "@/components/record/credits-list";
import { SessionStoreProvider } from "@/lib/session-store";
import { getCuratedRecord as getRecord } from "./corpus-mock";

vi.mock("@/lib/feedback-server", () => ({
  sendFeedbackServer: vi.fn(async () => ({ ok: true as const, via: "formsubmit" as const })),
}));

describe("credits list empty roles", () => {
  afterEach(() => cleanup());

  it("collapses empty roles into one closed dropdown, still flaggable", () => {
    const record = getRecord("the-message");
    if (!record) throw new Error("missing seed record");
    const { container } = render(
      <SessionStoreProvider>
        <CreditsList record={record} />
      </SessionStoreProvider>,
    );

    const summary = screen.getByText(/Missing roles \(\d+\)/);
    const details = summary.closest("details");
    expect(details).toBeTruthy();
    expect(details?.open).toBe(false);
    expect(
      screen.getAllByText(/No credit on file\. Shown as missing, never guessed\./).length,
    ).toBeGreaterThan(0);

    // Empty roles live inside the dropdown as compact rows, not full sections.
    expect(within(details!).getByText("Performer")).toBeTruthy();
    expect(within(details!).getByText("Composer")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Performer" })).toBeNull();
    expect(
      within(details!).getByRole("button", {
        name: /Flag the Performer credit and add a source/,
      }),
    ).toBeTruthy();

    // Roles with credits stay visible as sections, with compact spacing.
    expect(screen.getByRole("heading", { name: "Songwriter" })).toBeTruthy();
    expect(container.querySelector(".space-y-8")).toBeTruthy();
    expect(container.querySelector(".space-y-14")).toBeNull();
  });
});
