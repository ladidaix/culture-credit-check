import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { CitationBuilder } from "@/components/record/citation-builder";
import { ConflictBanner } from "@/components/record/conflict-banner";
import { CorrectionPacket } from "@/components/record/correction-packet";
import { FlagQueue } from "@/components/record/flag-credit";
import { CreditsList, RecordNotes } from "@/components/record/credits-list";
import { EvidenceLeads, SourceIndependencePanel } from "@/components/record/evidence-panels";
import { ReceiptCard } from "@/components/record/receipt-card";
import { getVerdict } from "@/lib/record-logic";
import type { MusicRecord } from "@/lib/record-logic";
import { recordLangTag } from "@/lib/translation";

export function RecordBackLink() {
  return <Link to="/" search={(prev) => ({ ...prev, record: undefined, demo: undefined })} replace className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#c2185b] underline underline-offset-4"><ArrowLeft aria-hidden className="size-4" />Back to search</Link>;
}
export function RecordNotFoundState() {
  return <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8"><p className="eyebrow">Missing</p><h1 className="mt-4 text-4xl font-semibold">We don't have that record</h1><p className="mt-4 text-muted-foreground">There's no record at this address. We won't show a near match in its place.</p><div className="mt-6"><RecordBackLink /></div></div>;
}
export function RecordContent({ record }: { record: MusicRecord; demo: boolean }) {
  const verdict = getVerdict(record);
  const next = record.credits.find((c) => c.confidence !== "sourced");
  return (
    <div className="print-record mx-auto w-full max-w-5xl px-5 sm:px-8">
      <div className="pt-5 print:hidden"><RecordBackLink /></div>
      <header className="border-b border-foreground pb-6 pt-4">
        <p className="eyebrow text-muted-foreground">{record.type} · {record.year || "Date not stated"}</p>
        <h1 translate="no" lang={recordLangTag(record.language)} className="notranslate mt-2 text-4xl font-semibold leading-tight [overflow-wrap:anywhere]">{record.title}</h1>
        <p translate="no" className="notranslate mt-2 text-lg">{record.artist}</p>
      {record.language ? <p className="mt-2 text-sm text-muted-foreground">Title and names as stated by the source. Source-stated language: <span translate="no" className="notranslate">{record.language}</span>. A browser translation is a reading aid, not a sourced credit.</p> : null}
      </header>
      <section aria-labelledby="verdict-heading" className="border-b border-border py-6">
        <h2 id="verdict-heading" className="eyebrow text-muted-foreground">Verdict</h2>
        <p className="mt-2 font-display text-4xl font-semibold leading-tight">{verdict.label}</p>
        <p className="mt-3 max-w-3xl">{verdict.reason}</p>
        <p className="mt-3"><strong>Next check:</strong> {next ? `confirm the ${next.role.toLowerCase()} credit with an independent source or the maker.` : "open each numbered source before publishing."}</p>
      </section>
      <ConflictBanner record={record} demoHighlight={false} onCompare={() => {}} />
      <div className="py-8"><CreditsList record={record} /></div>
      <div className="grid gap-10 border-t border-border py-8 lg:grid-cols-2">
        <ReceiptCard record={record} />
        <CitationBuilder record={record} />
      </div>
      <div className="space-y-10 border-t border-border py-8 print:hidden">
        <p className="max-w-3xl text-muted-foreground">
          See a missing or wrong credit? Use the flag on that credit above to add a source or
          propose an edit. A source link is required, and three independent sources clear a
          correction.
        </p>
        <FlagQueue recordId={record.id} />
        <CorrectionPacket record={record} />
      </div>
      <details className="border-y border-border py-5 print:hidden">
        <summary className="cursor-pointer font-semibold text-primary">Method and notes</summary>
        <div className="mt-8 space-y-10">
          <SourceIndependencePanel record={record} />
          <EvidenceLeads record={record} />
          {record.notes.length ? <RecordNotes record={record} /> : null}
        </div>
      </details>
    </div>
  );
}
