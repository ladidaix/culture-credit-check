import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { CONFIDENCE_STYLE } from "@/components/confidence-badge";
import { Button } from "@/components/ui/button";
import {
  DATASET_NOTE,
  REVIEW_TIER_LABEL,
  countReviewTiers,
  formatIsoDate,
  formatReceiptDate,
} from "@/lib/record-logic";
import type { MusicRecord, ReviewQueueItem, ReviewReasonCode, ReviewTier } from "@/lib/record-logic";
import { useSessionStore } from "@/lib/session-store";
import { reviewQueueServer } from "@/lib/corpus-server";
import { cn } from "@/lib/utils";

const TIERS: ReviewTier[] = [1, 2, 3, 4];
const textButton =
  "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#c2185b] underline underline-offset-4";

const REASON_DOT: Partial<Record<ReviewReasonCode, string>> = {
  conflicts: CONFIDENCE_STYLE.conflicting.dot,
  unsourced: CONFIDENCE_STYLE.unsourced.dot,
  missing: CONFIDENCE_STYLE.missing.dot,
};

export function ReviewQueueView({
  hideReviewed,
  onHideReviewedChange,
  queue: queueProp,
}: {
  hideReviewed: boolean;
  onHideReviewedChange: (hide: boolean) => void;
  queue?: ReviewQueueItem[];
}) {
  const { ready, reviewed, setReviewed, clearReviewed } = useSessionStore();
  const [fetched, setFetched] = useState<ReviewQueueItem[]>([]);
  useEffect(() => {
    if (queueProp) return;
    void reviewQueueServer().then(setFetched).catch(() => setFetched([]));
  }, [queueProp]);
  const queue = useMemo(() => queueProp ?? fetched, [queueProp, fetched]);
  const tiers = useMemo(() => countReviewTiers(queue), [queue]);
  const reviewedCount = queue.filter((item) => reviewed[item.record.id] !== undefined).length;
  const visible = hideReviewed
    ? queue.filter((item) => reviewed[item.record.id] === undefined)
    : queue;

  return (
    <div className="mx-auto w-full max-w-5xl px-5 sm:px-8">
      <header className="pb-12 pt-14 sm:pt-20">
        <p className="eyebrow text-muted-foreground">Review queue</p>
        <h1 className="mt-5 text-[clamp(2.5rem,6vw,4.25rem)] font-semibold leading-[1.04] tracking-tight">
          Re-verification queue
        </h1>
        <p className="mt-7 max-w-[62ch] text-lg text-muted-foreground">
          Which records to re-check first, worked out from the claims already on each record.{" "}
          {DATASET_NOTE}
        </p>
      </header>

      <section aria-labelledby="queue-counts-heading" className="border-t border-foreground pt-8">
        <h2 id="queue-counts-heading" className="text-3xl font-semibold">
          {queue.length} {queue.length === 1 ? "record" : "records"} in the queue
        </h2>
        <p className="mt-3 max-w-[62ch] text-muted-foreground">
          The order is conflicts first, then unsourced or missing claims, then records sourced
          from one source class or only from labels and publishers, then the oldest source date.
        </p>
        <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 lg:grid-cols-4">
          {TIERS.map((tier) => (
            <div key={tier} className="border-t border-border pt-3">
              <dt className="eyebrow text-muted-foreground">{REVIEW_TIER_LABEL[tier]}</dt>
              <dd
                data-testid={`tier-count-${tier}`}
                className="mt-2 font-display text-4xl font-semibold tabular-nums"
              >
                {tiers[tier]}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        aria-labelledby="review-marks-heading"
        className="mt-14 px-6 py-8 sm:px-9 sm:py-10"
      >
        <h2 id="review-marks-heading" className="text-3xl font-semibold">
          Your review marks
        </h2>
        <p className="mt-3 max-w-[62ch]">
          Marks live only in this browser. They aren't editorial approval, and they don't change
          any record, claim, or verdict.
        </p>
        <p
          role="status"
          data-testid="review-progress"
          className="mt-6 text-base font-medium"
        >
          {ready
            ? `${reviewedCount} of ${queue.length} reviewed in this browser`
            : "Reading this browser's marks"}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            variant="outline"
            className="min-h-11 whitespace-normal"
            aria-pressed={hideReviewed}
            onClick={() => onHideReviewedChange(!hideReviewed)}
          >
            {hideReviewed ? "Show reviewed records" : "Hide reviewed records"}
          </Button>
          <Button
            variant="outline"
            className="min-h-11 whitespace-normal"
            disabled={reviewedCount === 0}
            onClick={clearReviewed}
          >
            Clear all review marks
          </Button>
        </div>
      </section>

      <section aria-labelledby="queue-list-heading" className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-foreground pb-4">
          <h2 id="queue-list-heading" className="text-3xl font-semibold sm:text-4xl">
            Review order
          </h2>
          <p className="eyebrow text-muted-foreground" aria-live="polite">
            Showing {visible.length} of {queue.length}
          </p>
        </div>

        {queue.length === 0 ? (
          <p className="py-14 text-lg" data-testid="queue-empty">
            There are no records in the corpus, so there's nothing to queue.
          </p>
        ) : visible.length === 0 ? (
          <div className="py-14" data-testid="queue-all-reviewed">
            <p className="font-display text-3xl font-semibold">
              Every queued record is marked reviewed in this browser
            </p>
            <p className="mt-4 max-w-[62ch] text-muted-foreground">
              That's your own progress, not editorial approval. The records and their verdicts
              are unchanged.
            </p>
            <Button className="mt-7 min-h-11" onClick={() => onHideReviewedChange(false)}>
              Show reviewed records
            </Button>
          </div>
        ) : (
          <ol className="divide-y divide-border">
            {visible.map((item) => (
              <QueueRow
                key={item.record.id}
                item={item}
                position={queue.indexOf(item) + 1}
                reviewedAt={reviewed[item.record.id]}
                onReviewedChange={(value) => setReviewed(item.record.id, value)}
              />
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function QueueRow({
  item,
  position,
  reviewedAt,
  onReviewedChange,
}: {
  item: ReviewQueueItem;
  position: number;
  reviewedAt: string | undefined;
  onReviewedChange: (reviewed: boolean) => void;
}) {
  const { record, tier, reasons, oldestAccessed } = item;
  const headingId = `queue-${record.id}`;
  return (
    <li
      aria-labelledby={headingId}
      data-testid="queue-row"
      className="grid gap-x-6 gap-y-5 py-9 sm:grid-cols-[2.5rem_minmax(0,1fr)]"
    >
      <span aria-hidden className="eyebrow pt-2 tabular-nums text-muted-foreground">
        {String(position).padStart(2, "0")}
      </span>
      <div className="min-w-0">
        <p className="eyebrow text-muted-foreground">
          Priority {tier} · {REVIEW_TIER_LABEL[tier]}
        </p>
        <h3
          id={headingId}
          className="mt-2.5 text-2xl font-semibold leading-tight [overflow-wrap:anywhere] sm:text-3xl"
        >
          {record.title}
        </h3>
        <p className="mt-2 text-base text-muted-foreground [overflow-wrap:anywhere]">
          {record.artist} · {record.year} · {record.type}
        </p>

        <ul aria-label="Why it's queued" className="mt-5 flex flex-wrap gap-2.5">
          {reasons.map((reason) => {
            const dot = REASON_DOT[reason.code];
            return (
              <li
                key={reason.code}
                className="inline-flex items-center gap-2 border border-muted-foreground px-3 py-2 text-[0.9375rem] leading-snug"
              >
                {dot ? <span aria-hidden className={cn("size-2.5 shrink-0", dot)} /> : null}
                {reason.label}
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">
          {oldestAccessed
            ? `Oldest source recorded ${formatIsoDate(oldestAccessed)}`
            : "No source on file for any claim"}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
          <Link
            to="/"
            search={{ record: record.id }}
            aria-label={`Open record: ${record.title}`}
            className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-[#c2185b] underline underline-offset-4"
          >
            Open record
            <ArrowRight aria-hidden className="size-4" />
          </Link>
          {reviewedAt === undefined ? (
            <Button
              variant="outline"
              className="min-h-11 whitespace-normal"
              aria-label={`Mark reviewed in this browser: ${record.title}`}
              onClick={() => onReviewedChange(true)}
            >
              Mark reviewed in this browser
            </Button>
          ) : (
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-2 text-sm font-medium">
                <Check aria-hidden className="size-4 shrink-0" />
                Reviewed in this browser on {formatReceiptDate(new Date(reviewedAt))}
              </span>
              <button
                type="button"
                aria-label={`Remove mark: ${record.title}`}
                className={textButton}
                onClick={() => onReviewedChange(false)}
              >
                Remove mark
              </button>
            </p>
          )}
        </div>
      </div>
    </li>
  );
}
