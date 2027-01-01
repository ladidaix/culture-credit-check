/**
 * App identity and date formatting with no corpus dependency.
 * The root shell and the link checker import from here so they never
 * pull the 5.5 MB ingested corpus into their bundle. `records.ts`
 * re-exports these names, so existing imports keep working.
 */
export const APP_NAME = "Culture Credit Check";
export const APP_SUBTITLE = "Source-linked credit checks for cultural journalism";

/** The date the corpus seed recorded each source. Live re-verification is still pending. */
export const CORPUS_SEED_DATE = "2026-12-20";

export const DATASET_NOTE =
  "Global corpus. Curated sources were recorded on 20 December 2026; open-catalog claims carry their own retrieval dates.";

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function formatReceiptDate(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}
