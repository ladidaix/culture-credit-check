import { TriangleAlert } from "lucide-react";
import { getConflicts } from "@/lib/record-logic";
import type { MusicRecord } from "@/lib/record-logic";
import { cn } from "@/lib/utils";

export function ConflictBanner({
  record,
  demoHighlight = false,
  onCompare,
}: {
  record: MusicRecord;
  demoHighlight?: boolean;
  onCompare?: () => void;
}) {
  const conflicts = getConflicts(record);
  if (conflicts.length === 0) return null;
  const one = conflicts.length === 1;
  return (
    <section
      id="conflict-summary"
      aria-labelledby="conflict-heading"
      className={cn(
        "mt-12 scroll-mt-6 border-y border-border py-2 pl-6 sm:pl-10",
        demoHighlight && "ring-2 ring-primary ring-offset-4",
      )}
    >
      <div className="grid gap-x-5 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)]">
        <TriangleAlert aria-hidden className="size-7 text-foreground sm:mt-1" />
        <div className="min-w-0">
          <h2 id="conflict-heading" className="text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
            {one
              ? "1 credit has two sources that disagree"
              : `${conflicts.length} credits have two sources that disagree`}
          </h2>
          <ul className="mt-7 space-y-6">
            {conflicts.map((credit) => (
              <li key={credit.id} className="text-base text-foreground">
                <p className="eyebrow font-semibold text-foreground">{credit.role}</p>
                <p className="mt-2 text-lg">
                  Claim A: {credit.claims[0].maker} ({credit.claims[0].source.label}). Claim B:{" "}
                  {credit.claims[1].maker} ({credit.claims[1].source.label}).
                </p>
                <a
                  href={`#credit-${credit.id}`}
                  onClick={onCompare}
                  className="mt-1 inline-flex min-h-11 items-center font-medium text-[#c2185b] underline underline-offset-4"
                >
                  See both claims and sources for {credit.role.toLowerCase()}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-border pt-6 text-base text-foreground">
            <strong className="font-semibold">Next step:</strong> call the label, publisher, or
            maker and get the credit confirmed on the record. Until then, leave{" "}
            {one ? "this credit" : "these credits"} out of your story. We don't pick a winner.
          </p>
        </div>
      </div>
    </section>
  );
}
