import { APP_NAME } from "@/lib/app-meta";
import type { RecentCheck } from "@/lib/device-storage";
import { buildRecordLink } from "@/lib/record-links";
import type { MusicRecord } from "@/lib/record-logic";

const knownRecords = (ids: string[], records: MusicRecord[]): MusicRecord[] =>
  ids.flatMap((id) => records.filter((record) => record.id === id));

/** A markdown packet built only from records already saved or checked in this browser. */
export function buildSavedChecksPacket(
  state: { saved: string[]; recent: RecentCheck[] },
  context: { date: string; siteUrl: string; records?: MusicRecord[] },
): string {
  const saved = knownRecords(state.saved, context.records ?? []);
  const recent = knownRecords(state.recent.map((item) => item.recordId), context.records ?? []);
  const lines = [`# ${APP_NAME} saved checks, ${context.date}`];

  if (saved.length > 0) {
    lines.push(
      "",
      "## Saved records",
      ...saved.map((record) => `- ${record.title}: ${buildRecordLink(context.siteUrl, record.id)}`),
    );
  }
  if (recent.length > 0) {
    lines.push(
      "",
      "## Recent checks",
      ...recent.map((record) => `- ${record.title}: ${buildRecordLink(context.siteUrl, record.id)}`),
    );
  }
  if (saved.length === 0 && recent.length === 0) {
    lines.push("", "No saved records or recent checks in this browser.");
  }
  return lines.join("\n");
}

/** A local-date filename for the markdown packet, for example saved-checks-2026-12-26.md. */
export function savedChecksFilename(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `saved-checks-${date.getFullYear()}-${month}-${day}.md`;
}
