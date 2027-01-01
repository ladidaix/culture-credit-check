import { Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEMO_STEPS } from "@/lib/demo";
import type { DemoStep } from "@/lib/demo";
import { DATASET_NOTE } from "@/lib/record-logic";
import { cn } from "@/lib/utils";

export function DemoGuide({
  step,
  complete,
  onNext,
  onExit,
}: {
  step: DemoStep;
  complete: boolean;
  onNext: () => void;
  onExit: () => void;
}) {
  return (
    <aside
      aria-label="60-second guided check"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-4xl border border-foreground p-4 sm:inset-x-6 sm:bottom-6 sm:p-6 print:hidden"
    >
      {complete ? (
        <div aria-live="polite">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center bg-sourced text-background">
              <Check aria-hidden className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold">Check done</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                You copied the verdict receipt for this record.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild className="min-h-11">
              <Link to="/" search={{}}>
                Try another record
              </Link>
            </Button>
            <Button variant="outline" className="min-h-11" onClick={onExit}>
              Exit demo
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between gap-4">
            <p className="eyebrow font-semibold text-primary">Guided check</p>
            <Button variant="ghost" className="min-h-11 px-3" onClick={onExit}>
              <X aria-hidden />
              Exit demo
            </Button>
          </div>
          <ol className="mt-2 grid grid-cols-2 gap-x-5 gap-y-2.5 sm:grid-cols-4">
            {DEMO_STEPS.map((label, index) => {
              const current = step === index;
              const done = step > index;
              return (
                <li
                  key={label}
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "flex items-start gap-2 text-xs leading-5 text-muted-foreground",
                    current && "font-semibold text-primary",
                    done && "text-sourced",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "mt-0.5 grid size-5 shrink-0 place-items-center border border-input text-xs",
                      current && "border-primary bg-primary text-primary-foreground",
                      done && "border-sourced bg-sourced-soft",
                    )}
                  >
                    {done ? <Check className="size-3" /> : index + 1}
                  </span>
                  {label}
                </li>
              );
            })}
          </ol>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p aria-live="polite" className="text-sm text-foreground">
              {step === 0
                ? "Start with the conflict summary on this record."
                : step === 1
                  ? "Use the link in the conflict summary to see both claims and sources."
                  : step === 2
                    ? "Both claims stay visible. Read the verdict before copying anything."
                    : "Copy the plain-text receipt to finish the check."}
            </p>
            {step === 0 || step === 2 ? (
              <Button className="min-h-11 shrink-0" onClick={onNext}>
                Next
              </Button>
            ) : null}
          </div>
        </div>
      )}
      <p className="mt-4 border-t border-border pt-3 text-xs leading-5 text-muted-foreground">
        {DATASET_NOTE}
      </p>
    </aside>
  );
}
