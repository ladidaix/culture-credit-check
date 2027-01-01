import { buildRecordLink } from "@/lib/record-links";
import { APP_NAME } from "@/lib/app-meta";
import type { MusicRecord } from "@/lib/record-logic";
import {
  CLARITY_OPTIONS,
  NO_RECORD_LABEL,
  QUESTION_CLARITY,
  QUESTION_NOTES,
  QUESTION_WOULD_CHECK,
  WOULD_CHECK_OPTIONS,
  cleanMinutes,
} from "@/lib/feedback-draft";
import type { FeedbackDraft } from "@/lib/feedback-draft";

export * from "@/lib/feedback-draft";

const NO_ANSWER = "No answer";

/**
 * The plain-text packet a tester copies and sends themselves. `siteUrl` is the address of the
 * search page, so the record link uses the same ?record= form as every other record link.
 */
export function buildFeedbackPacket(
  draft: FeedbackDraft,
  context: { date: string; siteUrl: string; record?: MusicRecord | undefined },
): string {
  const record = draft.recordId ? context.record : undefined;
  const clarity = CLARITY_OPTIONS.find(([value]) => value === draft.clarity)?.[1] ?? NO_ANSWER;
  const wouldCheck =
    WOULD_CHECK_OPTIONS.find(([value]) => value === draft.wouldCheck)?.[1] ?? NO_ANSWER;
  const notes = draft.notes.trim();
  const minutes = cleanMinutes(draft.minutes);

  const lines = [`${APP_NAME} beta feedback`, `Date: ${context.date}`];
  if (record) {
    lines.push(`Record checked: ${record.title}, ${record.artist} (${record.year})`);
    lines.push(`Record link: ${buildRecordLink(context.siteUrl, record.id)}`);
  } else {
    lines.push(`Record checked: ${NO_RECORD_LABEL}`);
  }
  lines.push(
    "",
    `${QUESTION_CLARITY} ${clarity}`,
    "",
    QUESTION_NOTES,
    notes || NO_ANSWER,
    "",
    `${QUESTION_WOULD_CHECK} ${wouldCheck}`,
    `Minutes it took: ${minutes || "Not given"}`,
  );
  return lines.join("\n");
}
