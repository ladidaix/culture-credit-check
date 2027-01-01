import { useState } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SearchShortcut } from "@/components/search/search-shortcut";
import { SearchView } from "@/components/search/search-view";
import { STORAGE_KEY } from "@/lib/device-storage";
import { copyText, downloadText } from "@/lib/download";
import { savedChecksFilename } from "@/lib/saved-checks-packet";
import { SessionStoreProvider } from "@/lib/session-store";


vi.mock("@/lib/download", () => ({
  copyText: vi.fn().mockResolvedValue(true),
  downloadText: vi.fn(),
}));
vi.mock("@/lib/corpus-server", async () => (await import("./corpus-mock")).corpusServerMock());
vi.mock("@/lib/suggestions", () => ({
  fetchSuggestions: async (q: string) =>
    q.toLowerCase().startsWith("oli")
      ? [
          { label: "Olivia Rodrigo", kind: "maker", recordId: "", subtitle: "Singer", count: 4 },
          { label: "Sour", kind: "title", recordId: "sour-record", subtitle: "Olivia Rodrigo", count: 2 },
        ]
      : [],
  fetchClosest: async (q: string) =>
    q.toLowerCase().includes("vibratns")
      ? [{ label: "Good Vibrations", kind: "title", recordId: "good-vibrations", subtitle: "The Beach Boys", count: 3 }]
      : [],
}));
function Harness() {
  const [f, setF] = useState({ q: "", roles: [] as string[], confidences: [] as string[] });
  return (
    <SearchView
      q={f.q}
      roles={f.roles}
      confidences={f.confidences}
      onChange={(q, roles, confidences) => setF({ q, roles, confidences })}
    />
  );
}

async function renderSearch() {
  const rootRoute = createRootRoute({
    component: () => (
      <SessionStoreProvider>
        <SearchShortcut />
        <Outlet />
      </SessionStoreProvider>
    ),
  });
  const home = createRoute({ getParentRoute: () => rootRoute, path: "/", component: Harness });
  const detail = createRoute({
    getParentRoute: () => rootRoute,
    path: "/records/$recordId",
    component: () => <p>Record page</p>,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([home, detail]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  render(<RouterProvider router={router as never} />);
  const input = await screen.findByPlaceholderText("Name, work, claim, trend, or link");
  return { router, input };
}

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
  vi.mocked(copyText).mockResolvedValue(true);
});

describe("minimal homepage", () => {
  it("is search front and center with no role wall", async () => {
    await renderSearch();
    expect(screen.getByRole("heading", { name: "Culture Credit Check" })).toBeInTheDocument();
    expect(screen.getByText("Search like Google. Cite like a journalist.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Learn more about Culture Credit Check" })).toBeInTheDocument();
    expect(screen.queryByText("Songwriter")).toBeNull();
    expect(screen.queryByText("Know what you can publish, before you publish it")).toBeNull();
  });
});

describe("keyboard search", () => {
  it("focuses search with / and with Ctrl+K", async () => {
    const { input } = await renderSearch();
    expect(document.activeElement).not.toBe(input);
    fireEvent.keyDown(document.body, { key: "/" });
    expect(document.activeElement).toBe(input);
    input.blur();
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
    expect(document.activeElement).toBe(input);
  });

  it("moves with the arrow keys and opens the highlighted record with Enter", async () => {
    const { router, input } = await renderSearch();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(router.state.location.pathname).toBe("/");
    await waitFor(() => expect(screen.getByText("Domo-kun")).toBeInTheDocument());
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(screen.getByTestId("highlight-status")).toHaveTextContent(
      /Domo-kun by NHK, result 2 of/,
    );
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ record: "internet-culture-domo-kun-nhk-1998" }),
    );
    expect(router.state.location.pathname).toBe("/");
  });

  it("clears the highlight, then the text, on Escape", async () => {
    const { input } = await renderSearch();
    fireEvent.change(input, { target: { value: "vibrations" } });
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("11 records found"));
    const activeInput = screen.getByPlaceholderText("Name, work, claim, trend, or link");
    fireEvent.keyDown(activeInput, { key: "ArrowDown" });
    expect(screen.getByTestId("highlight-status")).not.toBeEmptyDOMElement();
    fireEvent.keyDown(activeInput, { key: "Escape" });
    expect(screen.getByTestId("highlight-status")).toBeEmptyDOMElement();
    expect(activeInput).toHaveValue("vibrations");
    fireEvent.keyDown(activeInput, { key: "Escape" });
    expect(screen.getByPlaceholderText("Name, work, claim, trend, or link")).toHaveValue("");
    expect(screen.getByText("Search like Google. Cite like a journalist.")).toBeInTheDocument();
  });
});

describe("no-results state", () => {
  it("says what was searched, offers closest spellings, and offers to clear", async () => {
    const { input } = await renderSearch();
    fireEvent.change(input, { target: { value: "vibratns" } });
    const roleBox = screen.getByRole("combobox", { name: "Role" });
    fireEvent.focus(roleBox);
    fireEvent.change(roleBox, { target: { value: "Producer" } });
    fireEvent.mouseDown(screen.getByRole("option", { name: "Producer" }));
    const empty = await screen.findByTestId("no-results");
    expect(empty).toHaveTextContent(
      'You searched for the text "vibratns" and the role Producer. Nothing in the global corpus fits.',
    );
    expect(screen.getByRole("status")).toHaveTextContent("0 records found");
    // Closest spellings are offered as a next step, labeled as near
    // spellings rather than matches for the original search.
    expect(await within(empty).findByText("Did you mean one of these?")).toBeInTheDocument();
    expect(within(empty).getByText(/not matches for your search/)).toBeInTheDocument();
    expect(within(empty).getByText("Good Vibrations")).toBeInTheDocument();
    expect(within(empty).getByRole("link", { name: "Request this record" })).toBeInTheDocument();
    fireEvent.click(within(empty).getByRole("button", { name: "Clear search and filters" }));
    expect(screen.queryByTestId("no-results")).toBeNull();
    expect(screen.getByText("Search like Google. Cite like a journalist.")).toBeInTheDocument();
  });

  it("shows real counts on the label facet", async () => {
    const { input } = await renderSearch();
    fireEvent.change(input, { target: { value: "vibrations" } });
    expect(screen.getByTestId("count-sourced")).toHaveTextContent(/records/);
    await waitFor(() => expect(screen.getByTestId("count-conflicting")).toHaveTextContent("1 record"));
  });
});

describe("recent checks and saved records on the home view", () => {
  it("shows an honest disabled packet action when there are none", async () => {
    const { input } = await renderSearch();
    fireEvent.change(input, { target: { value: "vibrations" } });
    expect(screen.getByRole("heading", { name: "On this device" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy saved checks packet" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Download saved checks (.md)" })).toBeDisabled();
    expect(screen.getByTestId("saved-checks-copy-status")).toHaveTextContent(
      "No saved records or recent checks in this browser yet.",
    );
  });

  it("downloads the same markdown packet as copy, with today's date in the filename", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        saved: ["truth-hurts"],
        recent: [{ recordId: "internet-culture-domo-kun-nhk-1998", at: "2026-12-26T12:00:00.000Z" }],
      }),
    );
    const { input } = await renderSearch();
    fireEvent.change(input, { target: { value: "vibrations" } });
    const copyButton = screen.getByRole("button", { name: "Copy saved checks packet" });
    const downloadButton = screen.getByRole("button", { name: "Download saved checks (.md)" });
    await waitFor(() => expect(downloadButton).toBeEnabled());

    fireEvent.click(copyButton);
    await waitFor(() => expect(copyText).toHaveBeenCalledTimes(1));
    fireEvent.click(downloadButton);

    expect(downloadText).toHaveBeenCalledTimes(1);
    const copiedText = vi.mocked(copyText).mock.calls[0]?.[0];
    const downloaded = vi.mocked(downloadText).mock.calls[0];
    expect(downloaded?.[0]).toBe(copiedText);
    expect(downloaded?.[1]).toMatch(/^saved-checks-\d{4}-\d{2}-\d{2}\.md$/);
    expect(downloaded?.[2]).toBe("text/markdown;charset=utf-8");
  });

  it("formats the download filename with the local calendar date", () => {
    expect(savedChecksFilename(new Date(2026, 11, 26, 12))).toBe("saved-checks-2026-12-26.md");
  });

});

describe("recent searches", () => {
  it("shows local recent searches on focus and clears them", async () => {
    window.localStorage.setItem("ccc-recent-searches", JSON.stringify(["beyonce credits"]));
    const { input } = await renderSearch();
    fireEvent.focus(input);
    expect(await screen.findByRole("button", { name: "beyonce credits" })).toBeInTheDocument();
    expect(screen.getByText(/kept in this browser only/)).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole("button", { name: "Clear recent searches" }));
    expect(screen.queryByRole("button", { name: "beyonce credits" })).toBeNull();
    expect(window.localStorage.getItem("ccc-recent-searches")).toBeNull();
  });
});

describe("typeahead suggestions", () => {
  it("suggests makers and records as you type and picks with the keyboard", async () => {
    const { input } = await renderSearch();
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "oli" } });
    const listbox = await screen.findByRole("listbox", { name: "Suggestions from the corpus" });
    expect(within(listbox).getByText("Olivia Rodrigo")).toBeInTheDocument();
    expect(within(listbox).getByText(/Maker · Singer/)).toBeInTheDocument();
    const activeInput = screen.getByPlaceholderText("Name, work, claim, trend, or link");
    expect(activeInput).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(activeInput, { key: "ArrowDown" });
    expect(activeInput).toHaveAttribute("aria-activedescendant", "search-suggestion-0");
    fireEvent.keyDown(activeInput, { key: "Enter" });
    await waitFor(() =>
      expect(screen.getByPlaceholderText("Name, work, claim, trend, or link")).toHaveValue(
        "Olivia Rodrigo",
      ),
    );
  });
});
