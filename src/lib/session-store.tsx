import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  EMPTY_STATE,
  addRecent,
  loadDeviceState,
  saveDeviceState,
  toggleItem,
} from "@/lib/device-storage";
import type { Correction, DeviceState, RecentCheck } from "@/lib/device-storage";
import { EMPTY_FEEDBACK_DRAFT } from "@/lib/feedback-draft";
import type { FeedbackDraft } from "@/lib/feedback-draft";
import type { CorrectionPacketDraft } from "@/lib/correction-draft";

export type { Correction, RecentCheck };

type SessionStore = {
  /** False until what is stored on this device has been read. */
  ready: boolean;
  corrections: Correction[];
  addCorrection: (c: Omit<Correction, "id">) => void;
  checked: Record<string, string[]>;
  toggleCheck: (recordId: string, itemId: string) => void;
  recent: RecentCheck[];
  markChecked: (recordId: string) => void;
  saved: string[];
  toggleSaved: (recordId: string) => void;
  clearRecentAndSaved: () => void;
  /** Record id to when it was marked reviewed in this browser. It changes no record or verdict. */
  reviewed: Record<string, string>;
  setReviewed: (recordId: string, reviewed: boolean) => void;
  clearReviewed: () => void;
  feedbackDraft: FeedbackDraft;
  updateFeedbackDraft: (patch: Partial<FeedbackDraft>) => void;
  clearFeedbackDraft: () => void;
  correctionDraft: CorrectionPacketDraft;
  updateCorrectionDraft: (patch: Partial<CorrectionPacketDraft>) => void;
};

const Ctx = createContext<SessionStore | null>(null);

/**
 * Reporter state kept on this device only, in localStorage: the corrections queue, ticked
 * checklist items, recent checks, saved records, review marks, and the beta feedback draft. No account, no backend, and no sync.
 */
export function SessionStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DeviceState>(EMPTY_STATE);
  const [ready, setReady] = useState(false);

  // Read after hydration so the server render and the first client render match.
  useEffect(() => {
    setState(loadDeviceState(window.localStorage));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveDeviceState(window.localStorage, state);
  }, [ready, state]);

  const addCorrection = useCallback((c: Omit<Correction, "id">) => {
    const id = `correction-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setState((prev) => ({ ...prev, corrections: [{ ...c, id }, ...prev.corrections] }));
  }, []);

  const toggleCheck = useCallback((recordId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      checked: { ...prev.checked, [recordId]: toggleItem(prev.checked[recordId] ?? [], itemId) },
    }));
  }, []);

  const markChecked = useCallback((recordId: string) => {
    const at = new Date().toISOString();
    setState((prev) => ({ ...prev, recent: addRecent(prev.recent, recordId, at) }));
  }, []);

  const toggleSaved = useCallback((recordId: string) => {
    setState((prev) => ({ ...prev, saved: toggleItem(prev.saved, recordId) }));
  }, []);

  const clearRecentAndSaved = useCallback(() => {
    setState((prev) => ({ ...prev, recent: [], saved: [] }));
  }, []);

  const setReviewed = useCallback((recordId: string, reviewed: boolean) => {
    const at = new Date().toISOString();
    setState((prev) => {
      const { [recordId]: _removed, ...rest } = prev.reviewed;
      return { ...prev, reviewed: reviewed ? { ...rest, [recordId]: at } : rest };
    });
  }, []);

  const clearReviewed = useCallback(() => {
    setState((prev) => ({ ...prev, reviewed: {} }));
  }, []);

  const updateFeedbackDraft = useCallback((patch: Partial<FeedbackDraft>) => {
    setState((prev) => ({ ...prev, feedbackDraft: { ...prev.feedbackDraft, ...patch } }));
  }, []);

  const clearFeedbackDraft = useCallback(() => {
    setState((prev) => ({ ...prev, feedbackDraft: EMPTY_FEEDBACK_DRAFT }));
  }, []);

  const updateCorrectionDraft = useCallback((patch: Partial<CorrectionPacketDraft>) => {
    setState((prev) => ({ ...prev, correctionDraft: { ...prev.correctionDraft, ...patch } }));
  }, []);

  const value = useMemo(
    () => ({
      ready,
      corrections: state.corrections,
      addCorrection,
      checked: state.checked,
      toggleCheck,
      recent: state.recent,
      markChecked,
      saved: state.saved,
      toggleSaved,
      clearRecentAndSaved,
      reviewed: state.reviewed,
      setReviewed,
      clearReviewed,
      feedbackDraft: state.feedbackDraft,
      updateFeedbackDraft,
      clearFeedbackDraft,
      correctionDraft: state.correctionDraft,
      updateCorrectionDraft,
    }),
    [
      ready,
      state,
      addCorrection,
      toggleCheck,
      markChecked,
      toggleSaved,
      clearRecentAndSaved,
      setReviewed,
      clearReviewed,
      updateFeedbackDraft,
      clearFeedbackDraft,
      updateCorrectionDraft,
    ],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSessionStore(): SessionStore {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSessionStore must be used inside SessionStoreProvider");
  return ctx;
}
