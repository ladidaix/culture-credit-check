import { CONFIDENCE_LABEL } from "@/lib/credit-constants";
import type { Confidence } from "@/lib/credit-constants";
import type { VerdictLevel } from "@/lib/record-logic";
import { cn } from "@/lib/utils";

export const CONFIDENCE_STYLE: Record<
  Confidence,
  { badge: string; text: string; dot: string }
> = {
  sourced: {
    badge: "text-sourced",
    text: "text-sourced",
    dot: "bg-sourced",
  },
  conflicting: {
    badge: "text-conflicting",
    text: "text-conflicting",
    dot: "bg-conflicting-line",
  },
  unsourced: {
    badge: "text-unsourced",
    text: "text-unsourced",
    dot: "bg-unsourced",
  },
  missing: {
    badge: "text-missing",
    text: "text-missing",
    dot: "bg-missing",
  },
};

export function ConfidenceBadge({
  confidence,
  count,
  className,
}: {
  confidence: Confidence;
  count?: number;
  className?: string;
}) {
  const style = CONFIDENCE_STYLE[confidence];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#f3c6d8] bg-[#fdf2f7] px-2.5 py-1 font-sans text-xs font-semibold uppercase leading-none tracking-wider whitespace-nowrap [font-variant:small-caps] before:text-[0.55em] before:text-[#c2185b] before:content-['◆']",
        style.badge,
        className,
      )}
    >
      {count === undefined ? CONFIDENCE_LABEL[confidence] : `${count} ${CONFIDENCE_LABEL[confidence].toLowerCase()}`}
    </span>
  );
}

export const VERDICT_TEXT: Record<VerdictLevel, string> = {
  ready: "text-foreground",
  note: "text-foreground",
  call: "text-foreground",
};
