import { getConflicts } from "@/lib/record-logic";
import type { MusicRecord } from "@/lib/record-logic";

export const DEMO_STEPS = [
  "See the conflict",
  "Compare both sources",
  "Read the verdict",
  "Copy the receipt",
] as const;

export type DemoStep = 0 | 1 | 2 | 3;

export function getDemoRecord(records: MusicRecord[]) {
  const record = records.find((candidate) => getConflicts(candidate).length > 0);
  if (!record) throw new Error("The demo needs a corpus record with a conflict.");
  return record;
}

export function nextDemoStep(step: DemoStep): DemoStep {
  return Math.min(step + 1, 3) as DemoStep;
}
