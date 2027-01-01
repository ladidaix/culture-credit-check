import { useState } from "react";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ReviewQueueView } from "@/components/review/review-queue-view";
import { STORAGE_KEY } from "@/lib/device-storage";
import { CURATED } from "@/lib/curated-records";
import { countReviewTiers, getReviewQueue } from "@/lib/record-logic";
import type { Credit, MusicRecord, Source, SourceClass } from "@/lib/record-logic";
import { SessionStoreProvider } from "@/lib/session-store";

const source = (sourceClass: SourceClass, accessed: string): Source => ({
  label: "Fixture source",
  reference: "Fixture reference",
  url: "https://example.com/source",
  sourceClass,
  accessed,
});
const sourced = (id: string, sourceClass: SourceClass, accessed: string): Credit => ({
  id,
  role: "Producer",
  confidence: "sourced",
  maker: `Maker ${id}`,
  source: source(sourceClass, accessed),
});
const conflict = (id: string, accessed: string): Credit => ({
  id,
  role: "Songwriter",
  confidence: "conflicting",
  claims: [
    { maker: "Maker one", source: source("liner-notes-and-official-credit-metadata", accessed) },
    { maker: "Maker two", source: source("on-the-record-interview", accessed) },
  ],
});
const missing = (id: string): Credit => ({ id, role: "Engineer", confidence: "missing" });
const unsourced = (id: string): Credit => ({
  id,
  role: "Arranger",
  confidence: "unsourced",
  maker: "Maker unsourced",
  note: "No source on file.",
});
const record = (id: string, title: string, credits: Credit[]): MusicRecord => ({
  id,
  lane: "music",
  region: "Test",
  title,
  artist: `${title} artist`,
  year: 2020,
  type: "Song",
  kind: "case",
  credits,
  notes: [],
});

const LINER = "liner-notes-and-official-credit-metadata";
const REGISTRY = "performing-rights-registry";

const pendingNew = record("pending-new", "Pending new", [
  sourced("a", LINER, "2026-06-01"),
  sourced("b", REGISTRY, "2026-06-01"),
]);
const narrow = record("narrow", "Narrow", [
  sourced("a", LINER, "2026-03-01"),
  sourced("b", LINER, "2026-03-01"),
]);
const pendingOld = record("pending-old", "Pending old", [
  sourced("a", LINER, "2026-06-01"),
  sourced("b", REGISTRY, "2026-01-05"),
]);
const gaps = record("gaps", "Gaps", [
  sourced("a", LINER, "2026-06-01"),
  sourced("b", REGISTRY, "2026-06-01"),
  missing("c"),
  missing("d"),
  unsourced("e"),
]);
const labelOnly = record("label-only", "Label only", [
  sourced("a", "interested-party-statement", "2026-02-01"),
]);
const conflicted = record("conflicted", "Conflicted", [
  conflict("a", "2026-06-01"),
  conflict("b", "2026-06-01"),
  missing("c"),
  sourced("d", LINER, "2026-06-01"),
]);
const FIXTURES = [pendingNew, narrow, pendingOld, gaps, labelOnly, conflicted];

describe("re-verification queue rules", () => {
  it("orders conflicts, then gaps, then narrow sourcing, then the oldest source date", () => {
    const before = FIXTURES.map((r) => r.id);
    const queue = getReviewQueue(FIXTURES);
    expect(queue.map((item) => item.record.id)).toEqual([
      "conflicted",
      "gaps",
      "label-only",
      "narrow",
      "pending-old",
      "pending-new",
    ]);
    expect(queue.map((item) => item.tier)).toEqual([1, 2, 3, 3, 4, 4]);
    expect(queue.map((item) => item.oldestAccessed)).toEqual([
      "2026-06-01",
      "2026-06-01",
      "2026-02-01",
      "2026-03-01",
      "2026-01-05",
      "2026-06-01",
    ]);
    expect(FIXTURES.map((r) => r.id)).toEqual(before);
  });

  it("names each reason with counts taken from the claims", () => {
    const labels = Object.fromEntries(
      getReviewQueue(FIXTURES).map((item) => [item.record.id, item.reasons.map((r) => r.label)]),
    );
    expect(labels).toEqual({
      conflicted: ["2 conflicts", "1 missing", "Single source class"],
      gaps: ["1 unsourced", "2 missing"],
      "label-only": ["Single source class", "Interested-party sources only"],
      narrow: ["Single source class"],
      "pending-old": ["Re-verification pending"],
      "pending-new": ["Re-verification pending"],
    });
    expect(countReviewTiers(getReviewQueue(FIXTURES))).toEqual({ 1: 1, 2: 1, 3: 2, 4: 2 });
  });

  it("queues every curated record once, with one conflict on Truth Hurts", () => {
    const queue = getReviewQueue(CURATED);
    expect(queue).toHaveLength(CURATED.length);
    expect(new Set(queue.map((item) => item.record.id)).size).toBe(CURATED.length);
    const tiers = queue.map((item) => item.tier);
    expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
    const truthHurts = queue.find((item) => item.record.id === "truth-hurts");
    expect(truthHurts?.tier).toBe(1);
    expect(truthHurts?.reasons.map((r) => r.label)).toEqual([
      "1 conflict",
      "1 unsourced",
      "Single source class",
    ]);
  });
});

function Harness() {
  const [hide, setHide] = useState(false);
  return <ReviewQueueView hideReviewed={hide} onHideReviewedChange={setHide} queue={getReviewQueue(FIXTURES)} />;
}

async function renderQueue() {
  const rootRoute = createRootRoute({
    component: () => (
      <SessionStoreProvider>
        <Outlet />
      </SessionStoreProvider>
    ),
  });
  const queueRoute = createRoute({ getParentRoute: () => rootRoute, path: "/queue", component: Harness });
  const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: () => <p>Home</p> });
  const router = createRouter({
    routeTree: rootRoute.addChildren([queueRoute, homeRoute]),
    history: createMemoryHistory({ initialEntries: ["/queue"] }),
  });
  render(<RouterProvider router={router as never} />);
  await screen.findByText("0 of 6 reviewed in this browser");
}

const stored = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
const rows = () => screen.getAllByTestId("queue-row");
const mark = (title: string) =>
  fireEvent.click(screen.getByRole("button", { name: `Mark reviewed in this browser: ${title}` }));

beforeEach(() => window.localStorage.clear());

describe("review marks in this browser", () => {
  it("shows live counts, reason chips, and a ?record= link on each row", async () => {
    await renderQueue();
    expect(screen.getByRole("heading", { name: "6 records in the queue" })).toBeVisible();
    expect(screen.getByTestId("tier-count-1")).toHaveTextContent("1");
    expect(screen.getByTestId("tier-count-3")).toHaveTextContent("2");
    const first = rows()[0];
    if (!first) throw new Error("no rows");
    expect(within(first).getByRole("heading", { name: "Conflicted" })).toBeVisible();
    expect(within(first).getByText("Conflicted artist · 2020 · Song")).toBeVisible();
    expect(
      within(within(first).getByRole("list", { name: "Why it's queued" }))
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["2 conflicts", "1 missing", "Single source class"]);
    expect(within(first).getByRole("link", { name: "Open record: Conflicted" })).toHaveAttribute(
      "href",
      "/?record=conflicted",
    );
  });

  it("keeps marks after a reload, and clears them without touching anything else", async () => {
    const corpusBefore = JSON.stringify(CURATED);
    const fixturesBefore = JSON.stringify(FIXTURES);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ saved: ["truth-hurts"] }));
    await renderQueue();
    mark("Conflicted");
    mark("Gaps");
    await screen.findByText("2 of 6 reviewed in this browser");
    expect(Object.keys(stored().reviewed).sort()).toEqual(["conflicted", "gaps"]);
    expect(screen.getAllByText(/^Reviewed in this browser on \d{1,2} \w+ \d{4}$/)).toHaveLength(2);

    cleanup();
    await renderQueueWithMarks("2 of 6 reviewed in this browser");

    fireEvent.click(screen.getByRole("button", { name: "Remove mark: Gaps" }));
    await screen.findByText("1 of 6 reviewed in this browser");

    fireEvent.click(screen.getByRole("button", { name: "Clear all review marks" }));
    await screen.findByText("0 of 6 reviewed in this browser");
    expect(stored().reviewed).toEqual({});
    expect(stored().saved).toEqual(["truth-hurts"]);
    expect(JSON.stringify(CURATED)).toBe(corpusBefore);
    expect(JSON.stringify(FIXTURES)).toBe(fixturesBefore);
  });

  it("hides reviewed records, and says so honestly when none are left", async () => {
    await renderQueue();
    mark("Conflicted");
    fireEvent.click(screen.getByRole("button", { name: "Hide reviewed records" }));
    expect(rows()).toHaveLength(5);
    expect(screen.queryByRole("heading", { name: "Conflicted" })).toBeNull();

    for (const title of ["Gaps", "Label only", "Narrow", "Pending old", "Pending new"]) mark(title);
    const empty = await screen.findByTestId("queue-all-reviewed");
    expect(empty).toHaveTextContent("Every queued record is marked reviewed in this browser");
    expect(empty).toHaveTextContent("not editorial approval");
    expect(screen.getByText("6 of 6 reviewed in this browser")).toBeVisible();

    fireEvent.click(within(empty).getByRole("button", { name: "Show reviewed records" }));
    expect(rows()).toHaveLength(6);
  });
});

async function renderQueueWithMarks(progress: string) {
  const rootRoute = createRootRoute({
    component: () => (
      <SessionStoreProvider>
        <Outlet />
      </SessionStoreProvider>
    ),
  });
  const queueRoute = createRoute({ getParentRoute: () => rootRoute, path: "/queue", component: Harness });
  const router = createRouter({
    routeTree: rootRoute.addChildren([queueRoute]),
    history: createMemoryHistory({ initialEntries: ["/queue"] }),
  });
  render(<RouterProvider router={router as never} />);
  await screen.findByText(progress);
}
