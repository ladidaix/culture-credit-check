import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Copy, Link2, Mail } from "lucide-react";
import { VERDICT_TEXT } from "@/components/confidence-badge";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/download";
import { buildRecordEmailLink, buildRecordLink } from "@/lib/record-links";
import {
  CONFIDENCE_LABEL,
  LABEL_STATES,
  SOURCE_CLASS_LABEL,
  NOTHING_SOURCED_NOTE,
  buildReceipt,
  formatReceiptDate,
} from "@/lib/record-logic";
import type { MusicRecord } from "@/lib/record-logic";
import { cn } from "@/lib/utils";

const caption = "eyebrow text-muted-foreground";

export function ReceiptCard({
  record,
  demoHighlight = false,
  onCopied,
}: {
  record: MusicRecord;
  demoHighlight?: boolean;
  onCopied?: (copied: boolean) => void;
}) {
  const router = useRouter();
  // Today's date is only known in the browser, so it is filled in after the page loads.
  const [today, setToday] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [linkStatus, setLinkStatus] = useState<"idle" | "copied" | "failed">("idle");
  const receipt = buildReceipt(record, today ?? "");

  useEffect(() => setToday(formatReceiptDate(new Date())), []);
  useEffect(() => {
    if (status === "idle") return;
    const t = setTimeout(() => setStatus("idle"), 2500);
    return () => clearTimeout(t);
  }, [status]);
  useEffect(() => {
    if (linkStatus === "idle") return;
    const t = setTimeout(() => setLinkStatus("idle"), 2500);
    return () => clearTimeout(t);
  }, [linkStatus]);

  const copy = async () => {
    const text = buildReceipt(record, formatReceiptDate(new Date())).text;
    const copied = await copyText(text);
    setStatus(copied ? "copied" : "failed");
    onCopied?.(copied);
  };

  const emailHref = buildRecordEmailLink(
    `Culture Credit Check: ${receipt.recordLine}`,
    `${buildReceipt(record, today ?? "").text}\n\nRecord: ${buildRecordLink(
      typeof window === "undefined" ? "https://culturecreditcheck.org/" : new URL(router.state.location.href, window.location.origin).toString(),
      record.id,
    )}`,
  );

  const copyLink = async () => {
    const currentUrl = new URL(router.state.location.href, window.location.origin).toString();
    const copied = await copyText(buildRecordLink(currentUrl, record.id));
    setLinkStatus(copied ? "copied" : "failed");
  };

  return (
    <section
      id="verdict-receipt"
      aria-labelledby="receipt-heading"
      className={cn(
        "scroll-mt-6 border-y border-foreground",
        demoHighlight && "outline-2 outline-offset-8 outline-primary",
      )}
    >
      <div>
      <div className="pb-6 pt-5">
        <h2 id="receipt-heading" className={caption}>
          Verdict receipt
        </h2>
                <p
          data-testid="verdict"
          className={cn(
            "mt-2 font-display text-4xl font-semibold leading-tight",
            VERDICT_TEXT[receipt.verdict.level],
          )}
        >
          {receipt.verdict.label}
        </p>
        <p className="mt-5 text-sm text-foreground">{receipt.verdict.reason}</p>
        {receipt.nothingSourced ? (
          <p className="mt-4 border-y border-border py-3 text-sm font-medium text-foreground">
            {NOTHING_SOURCED_NOTE}
          </p>
        ) : null}
      </div>

      <dl className="border-t border-border py-5 text-sm">
        {LABEL_STATES.map((c) => {
          const count = c === "missing" ? receipt.counts.unsourced + receipt.counts.missing : receipt.counts[c];
          return <div key={c} className="flex items-baseline gap-3 py-1.5"><dt className="eyebrow">{CONFIDENCE_LABEL[c]}</dt><span aria-hidden className="min-w-4 flex-1 border-b border-border" /><dd data-testid={`receipt-${c}`} className="text-lg font-semibold tabular-nums">{count}</dd></div>;
        })}
      </dl>

      <div className="border-t border-border py-5"><h3 className={caption}>Sources</h3><ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">{[...new Map(record.credits.flatMap(c=>c.confidence==="sourced"?[[c.source.url,c.source] as const]:c.confidence==="conflicting"?c.claims.map(x=>[x.source.url,x.source] as const):[])).values()].map(source=><li key={source.url}><a className="text-[#c2185b] underline underline-offset-4" href={source.url} target="_blank" rel="noreferrer">{source.label}</a>, {SOURCE_CLASS_LABEL[source.sourceClass]}, {source.reference}.</li>)}</ol></div>
      <dl className="space-y-5 border-t border-border px-0 py-5 text-sm">
        <div>
          <dt className={caption}>Record</dt>
          <dd className="mt-1 font-medium">{receipt.recordLine}</dd>
        </div>
        <div>
          <dt className={caption}>Checked</dt>
          <dd className="mt-1 min-h-5 font-medium" data-testid="receipt-date">
            {today ?? ""}
          </dd>
        </div>
      </dl>

      <div className="border-t border-border px-0 py-5 print:hidden">
        <div className="grid gap-3">
          <Button
            id="copy-receipt"
            className="min-h-11 w-full scroll-mt-6"
            onClick={copy}
          >
            {status === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
            {status === "copied" ? "Copied" : "Copy receipt"}
          </Button>
          <Button
            id="copy-record-link"
            variant="outline"
            className="min-h-11 w-full"
            onClick={copyLink}
          >
            {linkStatus === "copied" ? <Check aria-hidden /> : <Link2 aria-hidden />}
            {linkStatus === "copied" ? "Link copied" : "Copy record link"}
          </Button>
          <Button id="email-record" variant="outline" className="min-h-11 w-full" asChild>
            <a href={emailHref}>
              <Mail aria-hidden />
              Email this record
            </a>
          </Button>
        </div>
        <p role="status" className="mt-3 min-h-5 text-sm text-muted-foreground">
          {status === "copied"
            ? "Receipt copied as plain text."
            : status === "failed"
              ? "Copy was blocked by the browser."
              : "Copies the verdict, fields, and numbered sources."}
        </p>
        <p
          role="status"
          data-testid="record-link-status"
          className="mt-1 min-h-5 text-sm text-muted-foreground"
        >
          {linkStatus === "copied"
            ? "Record link copied."
            : linkStatus === "failed"
              ? "Couldn't copy the link. Copy it from your browser's address bar."
              : "The link includes this record's id."}
        </p>
      </div>
      </div>
    </section>
  );
}
