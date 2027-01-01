import { buildRecordLink } from "@/lib/record-links";
import { APP_NAME } from "@/lib/app-meta";
import type { MusicRecord } from "@/lib/record-logic";
import type { CorrectionPacketDraft } from "@/lib/correction-draft";

export * from "@/lib/correction-draft";

/** The tester copies this packet and sends it themselves. Nothing here submits a correction. */
export function buildCorrectionPacket(
  draft: CorrectionPacketDraft,
  context: { date: string; siteUrl: string; record?: MusicRecord | undefined },
): string {
  const record = context.record;
  const lines = [`${APP_NAME} correction request`, `Date: ${context.date}`];
  if (record) {
    lines.push(`Record: ${record.title}, ${record.artist} (${record.year})`);
    lines.push(`Record link: ${buildRecordLink(context.siteUrl, record.id)}`);
  } else {
    lines.push("Record: Not available");
  }
  lines.push(
    "",
    "What looks wrong?",
    draft.whatWrong.trim() || "Not given",
    "",
    "What should it say?",
    draft.shouldSay.trim() || "Not given",
    "",
    `Source link: ${draft.sourceUrl.trim() || "Not given"}`,
    `Name: ${draft.name.trim() || "Not given"}`,
    `Contact: ${draft.contact.trim() || "Not given"}`,
  );
  return lines.join("\n");
}
