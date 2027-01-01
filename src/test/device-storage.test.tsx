import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  EMPTY_STATE,
  MAX_RECENT,
  STORAGE_KEY,
  addRecent,
  parseDeviceState,
  saveDeviceState,
} from "@/lib/device-storage";
import { SessionStoreProvider, useSessionStore } from "@/lib/session-store";

const wrapper = ({ children }: { children: ReactNode }) => (
  <SessionStoreProvider>{children}</SessionStoreProvider>
);
const stored = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
const mount = async () => {
  const hook = renderHook(() => useSessionStore(), { wrapper });
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  return hook;
};

beforeEach(() => window.localStorage.clear());

describe("what survives a reload", () => {
  it("keeps checklist ticks", async () => {
    const first = await mount();
    act(() => first.result.current.toggleCheck("truth-hurts", "opened"));
    act(() => first.result.current.toggleCheck("truth-hurts", "spelling"));
    act(() => first.result.current.toggleCheck("truth-hurts", "opened"));
    expect(stored().checked).toEqual({ "truth-hurts": ["spelling"] });
    first.unmount();
    const second = await mount();
    expect(second.result.current.checked["truth-hurts"]).toEqual(["spelling"]);
  });

  it("keeps submitted corrections", async () => {
    const first = await mount();
    act(() =>
      first.result.current.addCorrection({
        recordId: "truth-hurts",
        maker: "Test maker",
        role: "Producer",
        correction: "Test correction",
        sourceUrl: "https://example.com/source",
      }),
    );
    first.unmount();
    const second = await mount();
    expect(second.result.current.corrections).toHaveLength(1);
    expect(second.result.current.corrections[0]).toMatchObject({
      recordId: "truth-hurts",
      sourceUrl: "https://example.com/source",
    });
  });

  it("keeps recent checks, newest first, one entry per record", async () => {
    const first = await mount();
    act(() => first.result.current.markChecked("truth-hurts"));
    act(() => first.result.current.markChecked("quiet-machinery"));
    act(() => first.result.current.markChecked("truth-hurts"));
    first.unmount();
    const second = await mount();
    expect(second.result.current.recent.map((r) => r.recordId)).toEqual([
      "truth-hurts",
      "quiet-machinery",
    ]);
  });

  it("keeps saved records, and clear-all removes recent and saved but not ticks", async () => {
    const first = await mount();
    act(() => first.result.current.toggleSaved("salt-and-static"));
    act(() => first.result.current.markChecked("salt-and-static"));
    act(() => first.result.current.toggleCheck("salt-and-static", "opened"));
    first.unmount();
    const second = await mount();
    expect(second.result.current.saved).toEqual(["salt-and-static"]);
    act(() => second.result.current.clearRecentAndSaved());
    expect(stored().saved).toEqual([]);
    expect(stored().recent).toEqual([]);
    expect(stored().checked).toEqual({ "salt-and-static": ["opened"] });
  });
});

describe("stored data is read defensively", () => {
  it("falls back to empty on broken or foreign data", () => {
    expect(parseDeviceState("{not json")).toEqual(EMPTY_STATE);
    expect(parseDeviceState(JSON.stringify([1, 2]))).toEqual(EMPTY_STATE);
    const partial = parseDeviceState(
      JSON.stringify({ saved: ["a", 3], corrections: [{ id: "x" }], checked: { a: ["b", 1] } }),
    );
    expect(partial).toEqual({
      ...EMPTY_STATE,
      saved: ["a"],
      checked: { a: ["b"] },
    });
  });
  it("caps recent checks and reports a refused write", () => {
    let recent = addRecent([], "r0", "t");
    for (let i = 1; i < 10; i++) recent = addRecent(recent, `r${i}`, "t");
    expect(recent).toHaveLength(MAX_RECENT);
    expect(recent[0]?.recordId).toBe("r9");
    const full = {
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(saveDeviceState(full, EMPTY_STATE)).toBe(false);
  });
});
