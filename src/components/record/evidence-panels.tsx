import { ExternalLink } from "lucide-react";
import {
  SOURCE_CLASS_LABEL,
  getEvidenceLeads,
  getSourceIndependence,
} from "@/lib/record-logic";
import type { MusicRecord } from "@/lib/record-logic";

const CLAIM_STATES = [
  ["conflicting", "Conflicting"],
    ["missing", "Missing"],
] as const;

export function SourceIndependencePanel({ record }: { record: MusicRecord }) {
  const analysis = getSourceIndependence(record);
  const sourcedClass = analysis.sourcedClasses[0];

  return (
    <section
      aria-labelledby="source-independence-heading"
      className="px-6 py-9 sm:px-10 sm:py-11"
    >
      <h2 id="source-independence-heading" className="text-3xl font-semibold sm:text-4xl">
        Source independence
      </h2>
      <p className="mt-3 text-muted-foreground">
        Computed from this record's claims. It doesn't change the verdict.
      </p>

      <div className="mt-8 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-6">
        <p className="font-display text-7xl font-semibold leading-none tabular-nums text-primary">{analysis.sourceClasses.length}</p>
        <p className="max-w-xs text-base font-semibold leading-snug">
          {analysis.sourceClasses.length === 1 ? "source class" : "source classes"} backing sourced
          and conflicting claims
        </p>
      </div>

      {analysis.sourceClasses.length > 0 ? (
        <ul className="mt-8 flex flex-wrap gap-2.5" aria-label="Source classes on this record">
          {analysis.sourceClasses.map((sourceClass) => (
            <li
              key={sourceClass}
              className="border border-muted-foreground px-3 py-2 text-[0.9375rem]"
            >
              {SOURCE_CLASS_LABEL[sourceClass]}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-muted-foreground">
          No sourced or conflicting claim has a source class on file.
        </p>
      )}

      <p className="mt-8 font-display text-2xl font-semibold leading-snug">
        One source class isn't independent confirmation.
      </p>

      {analysis.warnings.length > 0 ? (
        <div className="mt-5 space-y-4">
          {analysis.warnings.includes("single-class") && sourcedClass ? (
            <p className="border-y border-border  px-5 py-4 text-base text-foreground">
              Every sourced claim uses {SOURCE_CLASS_LABEL[sourcedClass].toLowerCase()}. Find a
              second source class before treating those credits as independently confirmed.
            </p>
          ) : null}
          {analysis.warnings.includes("interested-party-only") ? (
            <p className="border-y border-border  px-5 py-4 text-base text-foreground">
              Every backing source is a label or publisher statement. That's one interested-party
              class, not independent confirmation.
            </p>
          ) : null}
        </div>
      ) : null}

      <dl className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-3">
        {CLAIM_STATES.map(([confidence, label]) => (
          <div key={confidence} className="border-t border-muted-foreground pt-3">
            <dt className="eyebrow text-muted-foreground">
              {label}
            </dt>
            <dd className="mt-2 font-display text-4xl font-semibold tabular-nums">
              {analysis.claimCounts[confidence]}{" "}
              <span className="font-sans text-sm font-normal tracking-normal">
                {analysis.claimCounts[confidence] === 1 ? "claim" : "claims"}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-sm text-muted-foreground">
        Each side of a conflict counts as one claim.
      </p>
    </section>
  );
}

export function EvidenceLeads({ record }: { record: MusicRecord }) {
  const leads = getEvidenceLeads(record);
  if (leads.length === 0) return null;

  return (
    <section
      aria-labelledby="evidence-leads-heading"
      className="px-6 py-9 sm:px-10 sm:py-11 print:hidden"
    >
      <h2 id="evidence-leads-heading" className="text-3xl font-semibold sm:text-4xl">
        External evidence leads
      </h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Leads to check before citing. They aren't verdicts, and they aren't sources for any credit
        shown.
      </p>
      <ul className="mt-7 grid gap-4 sm:grid-cols-2">
        {leads.map((lead) => (
          <li key={lead.name} className="min-w-0">
            <a
              href={lead.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-14 items-center justify-between gap-4 border border-primary  px-5 py-3 text-base font-medium text-[#c2185b] underline underline-offset-4 transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              <span className="min-w-0">Search {lead.name}</span>
              <ExternalLink aria-hidden className="size-4 shrink-0" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
