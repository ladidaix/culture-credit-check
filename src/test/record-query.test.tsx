import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecordQueryView } from "@/components/record/record-query-view";
import { SearchView } from "@/components/search/search-view";
import { buildHomeSearch, readHomeSearch } from "@/lib/home-search";
import { buildRecordLink } from "@/lib/record-links";
import { SessionStoreProvider } from "@/lib/session-store";

async function renderApp(initialEntry = "/") {
  const rootRoute = createRootRoute({
    component: () => (
      <SessionStoreProvider>
        <main>
          <Outlet />
        </main>
      </SessionStoreProvider>
    ),
  });
  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    validateSearch: readHomeSearch,
    component: HomePage,
  });
  function HomePage() {
    const search = homeRoute.useSearch();
    const navigate = homeRoute.useNavigate();
    if (search.record) {
      return <RecordQueryView recordId={search.record} demo={search.demo === true} />;
    }
    return (
      <SearchView
        q={search.q ?? ""}
        roles={search.role ?? []}
        confidences={search.confidence ?? []}
        onChange={(q, roles, confidences) =>
          navigate({ to: ".", search: buildHomeSearch(q, roles, confidences), replace: true })
        }
      />
    );
  }
  const router = createRouter({
    routeTree: rootRoute.addChildren([homeRoute]),
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  });
  render(<RouterProvider router={router as never} />);
  return router;
}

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
  Element.prototype.scrollIntoView = vi.fn();
});


vi.mock("@/lib/corpus-server", async () => (await import("./corpus-mock")).corpusServerMock());
describe("record query links", () => {
  it("opens a valid record id on load and copies its full current URL", async () => {
    await renderApp("/?record=truth-hurts");
    await screen.findByRole("heading", { name: "Truth Hurts", level: 1 });
    expect(screen.queryByRole("combobox")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Copy record link" }));
    await screen.findByText("Record link copied.");
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      new URL("/?record=truth-hurts", window.location.origin).toString(),
    );
  });

  it("shows the honest not-found state for an unknown id, with a way back to search", async () => {
    const router = await renderApp("/?record=not-a-real-record");
    await screen.findByRole("heading", { name: "We don't have that record", level: 1 });
    expect(screen.queryByRole("heading", { name: "Truth Hurts", level: 1 })).toBeNull();

    fireEvent.click(screen.getByRole("link", { name: "Back to search" }));
    await screen.findByRole("combobox", { name: "Search anything you are about to publish" });
    expect(router.state.location.search.record).toBeUndefined();
  });

  it("sets the parameter on open and clears it on close without losing filters", async () => {
    const router = await renderApp();
    const input = await screen.findByRole("combobox", { name: "Search anything you are about to publish" });
    fireEvent.change(input, { target: { value: "truth" } });
    fireEvent.click(await screen.findByRole("link", { name: /Truth Hurts/ }));

    await screen.findByRole("heading", { name: "Truth Hurts", level: 1 });
    expect(router.state.location.pathname).toBe("/");
    expect(router.state.location.search).toMatchObject({ q: "truth", record: "truth-hurts" });

    fireEvent.click(screen.getByRole("link", { name: "Back to search" }));
    await screen.findByRole("combobox", { name: "Search anything you are about to publish" });
    expect(router.state.location.search.record).toBeUndefined();
    expect(router.state.location.search.q).toBe("truth");
  });

  it("constructs the copy link from the full current URL", () => {
    expect(
      buildRecordLink(
        "https://example.test/?q=lizzo&role=Producer#credits",
        "truth-hurts",
      ),
    ).toBe(
      "https://example.test/?q=lizzo&role=Producer&record=truth-hurts#credits",
    );
  });

  it("shows a visible fallback when clipboard access fails", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("Blocked")) },
    });
    await renderApp("/?record=truth-hurts");
    fireEvent.click(await screen.findByRole("button", { name: "Copy record link" }));
    await screen.findByText("Couldn't copy the link. Copy it from your browser's address bar.");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Copy record link" })).toBeVisible(),
    );
  });
});
