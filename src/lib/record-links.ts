/** Keeps the current URL and filters, and makes its record parameter explicit. */
export function buildRecordLink(currentUrl: string, recordId: string): string {
  const url = new URL(currentUrl);
  url.searchParams.set("record", recordId);
  return url.toString();
}

/** Mailto link that opens the reporter's own mail app with the receipt prefilled. Nothing is sent by the site. */
export function buildRecordEmailLink(subject: string, body: string): string {
  const capped = body.length > 1800 ? `${body.slice(0, 1800)}\n\nFull receipt at the record link above.` : body;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(capped)}`;
}
