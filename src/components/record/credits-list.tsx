import { ChevronDown } from "lucide-react";
import { ConfidenceBadge } from "@/components/confidence-badge";
import { FlagCredit } from "@/components/record/flag-credit";
import type { FlagTarget } from "@/lib/flag-proposal";
import { ROLES, SOURCE_CLASS_LABEL, formatIsoDate } from "@/lib/record-logic";
import type { Claim, Credit, MusicRecord, Source } from "@/lib/record-logic";
import { cn } from "@/lib/utils";

const caption = "eyebrow text-muted-foreground";

export function SourceLink({ source }: { source: Source }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-[#c2185b] underline underline-offset-4 [overflow-wrap:anywhere]"
    >
      {source.label}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function SourceCell({ source }: { source: Source }) {
  return (
    <div className="min-w-0">
      <p className={caption}>Source</p>
      <p className="mt-1.5 text-sm">
        <SourceLink source={source} />
      </p>
      <p className="mt-0.5 text-sm text-foreground">{SOURCE_CLASS_LABEL[source.sourceClass]}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {source.reference}. Recorded{" "}
        <span className="whitespace-nowrap">{formatIsoDate(source.accessed)}</span>.
      </p>
    </div>
  );
}

function NoSourceCell({ label, text }: { label: string; text: string }) {
  return (
    <div className="min-w-0">
      <p className={caption}>Source</p>
      <p className="mt-1 text-sm font-medium text-foreground">{label}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function ClaimCard({ letter, claim }: { letter: "A" | "B"; claim: Claim }) {
  return (
    <div className="min-w-0 border-t border-border py-4">
      <p className="eyebrow font-semibold">
        Claim {letter}
      </p>
      <p className="mt-3 font-display text-2xl font-semibold leading-tight text-foreground">{claim.maker}</p>
      <div className="mt-5 border-t border-border pt-4">
        <SourceCell source={claim.source} />
      </div>
    </div>
  );
}

function flagTarget(record: MusicRecord, credit: Credit): FlagTarget {
  return {
    recordId: record.id,
    recordTitle: record.title,
    recordArtist: record.artist,
    recordYear: record.year,
    role: credit.role,
    confidence: credit.confidence,
    currentMaker:
      credit.confidence === "sourced" || credit.confidence === "unsourced" ? credit.maker : undefined,
  };
}

function CreditRow({ record, credit, demoHighlight }: { record: MusicRecord; credit: Credit; demoHighlight: boolean }) {
  if (credit.confidence === "conflicting") {
    return (
      <li
        id={`credit-${credit.id}`}
        className={cn(
          "scroll-mt-6 border-y border-border py-4",
          demoHighlight && "ring-2 ring-primary ring-offset-4",
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div>
            <p className={caption}>{credit.role}</p>
            <p className="mt-1.5 text-base font-semibold">
              Two sources disagree. Both claims are shown, and neither is preferred.
            </p>
          </div>
          <ConfidenceBadge confidence="conflicting" />
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <ClaimCard letter="A" claim={credit.claims[0]} />
          <ClaimCard letter="B" claim={credit.claims[1]} />
        </div>
        <p className="mt-6 text-sm text-foreground">
          <strong className="font-semibold">Next step:</strong> call the label, publisher, or
          maker to confirm. This credit stays out of the credits block until one source settles
          it.
        </p>
        <div className="mt-4">
          <FlagCredit target={flagTarget(record, credit)} />
        </div>
      </li>
    );
  }

  const isMissing = credit.confidence === "missing";
  return (
    <li className="py-4">
     <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_8.5rem] sm:items-start sm:gap-8">
      <div className="min-w-0">
        <p className={caption}>{credit.role}</p>
        {isMissing ? (
          <p className="mt-1.5 font-sans text-lg font-semibold">No maker on file</p>
        ) : (
          <p className="mt-1.5 font-sans text-lg font-semibold leading-snug text-foreground">
            {credit.maker}
            {credit.detail ? (
              <span className="font-sans text-base font-normal text-muted-foreground">, {credit.detail}</span>
            ) : null}
          </p>
        )}
      </div>
      {credit.confidence === "sourced" ? (
        <SourceCell source={credit.source} />
      ) : credit.confidence === "unsourced" ? (
        <NoSourceCell label="No source on file" text={credit.note} />
      ) : (
        <NoSourceCell
          label="No source found"
          text={`${credit.note ? `${credit.note} ` : ""}Shown as missing, never filled with a guess.`}
        />
      )}
      <div className="sm:justify-self-end">
        <ConfidenceBadge confidence={credit.confidence} />
      </div>
     </div>
     <div className="mt-3">
       <FlagCredit target={flagTarget(record, credit)} />
     </div>
    </li>
  );
}

export function RecordNotes({ record }: { record: MusicRecord }) {
  if (record.notes.length === 0) return null;
  return (
    <section aria-labelledby="notes-heading">
      <h2 id="notes-heading" className="text-3xl font-semibold sm:text-4xl">
        Notes on this record
      </h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Context from the corpus. A note isn't a credit, and it never goes into the credits block.
      </p>
      <ul className="mt-7 divide-y divide-border border-y border-border">
        {record.notes.map((item) => (
          <li key={item.text} className="py-5">
            <p className="text-base text-foreground">{item.text}</p>
            {item.source ? (
              <p className="mt-1.5 text-sm text-muted-foreground">
                Source: <SourceLink source={item.source} />,{" "}
                {SOURCE_CLASS_LABEL[item.source.sourceClass].toLowerCase()}.
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CreditsList({
  record,
  demoHighlight = false,
}: {
  record: MusicRecord;
  demoHighlight?: boolean;
}) {
  const firstConflictId = record.credits.find((credit) => credit.confidence === "conflicting")?.id;
  const roles = [...new Set([...ROLES, ...record.credits.map((c) => c.role)])].filter(
    (role) => record.credits.some((c) => c.role === role) || record.lane === "music",
  );
  const filledRoles = roles.filter((role) => record.credits.some((c) => c.role === role));
  const emptyRoles = roles.filter((role) => !record.credits.some((c) => c.role === role));
  return (
    <section aria-labelledby="credits-heading">
      <h2 id="credits-heading" className="text-3xl font-semibold sm:text-4xl">
        Field table
      </h2>
      <div className="mt-6 space-y-8">
        {filledRoles.map((role) => {
          const credits = record.credits.filter((c) => c.role === role);
          const slug = role.toLowerCase().replace(/\s+/g, "-");
          return (
            <section key={role} aria-labelledby={`role-${slug}`}>
              <div className="flex items-baseline justify-between gap-4 border-b border-foreground pb-2">
                <h3 id={`role-${slug}`} className="text-xl font-semibold">
                  {role}
                </h3>
                <p className="eyebrow text-muted-foreground">
                  {credits.length} {credits.length === 1 ? "credit" : "credits"}
                </p>
              </div>
              <ul
                className={
                  credits.some((c) => c.confidence === "conflicting")
                    ? "space-y-4 pt-4"
                    : "divide-y divide-border"
                }
              >
                {credits.map((c) => (
                  <CreditRow
                    key={c.id}
                    record={record}
                    credit={c}
                    demoHighlight={demoHighlight && c.id === firstConflictId}
                  />
                ))}
              </ul>
            </section>
          );
        })}
        {emptyRoles.length > 0 ? (
          <details className="group border-y border-border">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-3 [&::-webkit-details-marker]:hidden">
              <span className="font-display text-xl font-semibold text-primary">
                Missing roles ({emptyRoles.length})
              </span>
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="hidden sm:inline">
                  No credit on file. Shown as missing, never guessed.
                </span>
                <ChevronDown
                  aria-hidden
                  className="size-5 shrink-0 text-primary transition-transform group-open:rotate-180"
                />
              </span>
            </summary>
            <p className="pb-2 text-sm text-muted-foreground sm:hidden">
              No credit on file. Shown as missing, never guessed.
            </p>
            <ul className="divide-y divide-border border-t border-border">
              {emptyRoles.map((role) => (
                <li
                  key={role}
                  className="grid items-center gap-1 py-2 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:gap-4"
                >
                  <p className="flex items-baseline justify-between gap-3 text-base font-medium text-foreground sm:justify-start">
                    {role}
                    <span className="eyebrow text-muted-foreground">0 credits</span>
                  </p>
                  <FlagCredit
                    target={{
                      recordId: record.id,
                      recordTitle: record.title,
                      recordArtist: record.artist,
                      recordYear: record.year,
                      role,
                      confidence: "missing",
                    }}
                  />
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
    </section>
  );
}
