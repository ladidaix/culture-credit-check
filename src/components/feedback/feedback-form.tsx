import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FilterCombobox, byLabel } from "@/components/filter-combobox";
import { Textarea } from "@/components/ui/textarea";
import { copyText } from "@/lib/download";
import {
  CLARITY_OPTIONS,
  NO_RECORD_LABEL,
  QUESTION_CLARITY,
  QUESTION_NOTES,
  QUESTION_WOULD_CHECK,
  WOULD_CHECK_OPTIONS,
  buildFeedbackPacket,
  cleanMinutes,
  isEmptyFeedbackDraft,
} from "@/lib/feedback";
import { formatReceiptDate } from "@/lib/record-logic";
import type { MusicRecord } from "@/lib/record-logic";
import { feedbackOptionsServer, getRecordServer } from "@/lib/corpus-server";
import { useSessionStore } from "@/lib/session-store";
import { sendFeedbackServer } from "@/lib/feedback-server";

const NO_RECORD = "none";
const field =
  "border-muted-foreground text-base shadow-none md:text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring";
const question = "text-xl font-semibold leading-snug";

function ChoiceGroup<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  options: readonly (readonly [T, string])[];
  value: string;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className={question}>{legend}</legend>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {options.map(([optionValue, label]) => (
          <label
            key={optionValue}
            className="flex min-h-12 cursor-pointer items-center gap-3 border border-muted-foreground px-4 text-base font-medium has-[:checked]:border-primary has-[:checked]:"
          >
            <input
              type="radio"
              name={name}
              value={optionValue}
              checked={value === optionValue}
              onChange={() => onChange(optionValue)}
              className="size-5 shrink-0 accent-primary"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function FeedbackForm({ initialRecordId }: { initialRecordId?: string | undefined }) {
  const { ready, feedbackDraft: draft, updateFeedbackDraft, clearFeedbackDraft } = useSessionStore();
  // Today's date and this site's address are only known in the browser.
  const [context, setContext] = useState<{ date: string; siteUrl: string } | null>(null);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [sendStatus, setSendStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [sendError, setSendError] = useState("");
  const [replyEmail, setReplyEmail] = useState("");
  const [website, setWebsite] = useState("");
  const openedAt = useRef(Date.now());
  const [confirmingClear, setConfirmingClear] = useState(false);
  const applied = useRef<string | null>(null);
  const [options, setOptions] = useState<{ id: string; title: string; artist: string }[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<MusicRecord | undefined>(undefined);
  const manualRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setContext({
      date: formatReceiptDate(new Date()),
      siteUrl: new URL("/", window.location.origin).toString(),
    });
  }, []);

  // Arriving from a record view picks that record once, after this browser's draft is read.
  useEffect(() => {
    if (!ready || !initialRecordId || applied.current === initialRecordId) return;
    applied.current = initialRecordId;
    void getRecordServer({ data: { id: initialRecordId } }).then((record) => {
      if (record) updateFeedbackDraft({ recordId: initialRecordId });
    });
  }, [ready, initialRecordId, updateFeedbackDraft]);

  useEffect(() => {
    if (status === "failed") manualRef.current?.select();
    if (status !== "copied") return;
    const t = setTimeout(() => setStatus("idle"), 2500);
    return () => clearTimeout(t);
  }, [status]);

  useEffect(() => {
    void feedbackOptionsServer({ data: { selectedId: draft.recordId } }).then(setOptions).catch(() => setOptions([]));
    if (draft.recordId) {
      void getRecordServer({ data: { id: draft.recordId } }).then((r) => setSelectedRecord(r ?? undefined)).catch(() => setSelectedRecord(undefined));
    } else setSelectedRecord(undefined);
  }, [draft.recordId]);
  const packet = context ? buildFeedbackPacket(draft, { ...context, record: selectedRecord }) : "";
  const empty = isEmptyFeedbackDraft(draft);
  const selected = draft.recordId && options.some((o) => o.id === draft.recordId) ? draft.recordId : NO_RECORD;

  const update: typeof updateFeedbackDraft = (patch) => {
    setStatus("idle");
    if (sendStatus === "sent" || sendStatus === "error") setSendStatus("idle");
    updateFeedbackDraft(patch);
  };

  const send = async () => {
    setSendStatus("sending");
    setSendError("");
    const text = buildFeedbackPacket(draft, {
      date: formatReceiptDate(new Date()),
      siteUrl: new URL("/", window.location.origin).toString(),
      record: selectedRecord,
    });
    try {
      const result = await sendFeedbackServer({
        data: { packet: text, replyEmail, website, elapsedMs: Date.now() - openedAt.current },
      });
      if (result.ok) setSendStatus("sent");
      else {
        setSendStatus("error");
        setSendError(result.error);
      }
    } catch {
      setSendStatus("error");
      setSendError("That did not send. Copy the packet below and try again in a bit.");
    }
  };

  const copy = async () => {
    const text = buildFeedbackPacket(draft, {
      date: formatReceiptDate(new Date()),
      siteUrl: new URL("/", window.location.origin).toString(),
      record: selectedRecord,
    });
    setStatus((await copyText(text)) ? "copied" : "failed");
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-5 sm:px-8">
      <header className="pb-12 pt-14 sm:pt-20">
        <p className="eyebrow text-muted-foreground">Feedback</p>
        <h1 className="mt-5 text-[clamp(2.5rem,6vw,4.25rem)] font-semibold leading-[1.04] tracking-tight">
          Beta feedback
        </h1>
        <p className="mt-7 text-lg text-muted-foreground">
          Five short questions about a check you just ran. Answer what you can, then hit send.
          No email needed.
        </p>
      </header>

      <p className="px-6 py-6 sm:px-9">
        Hit send and your message reaches us directly. No account and no email required. Your
        answers also save in this browser as a draft while you type.
      </p>

      <form className="mt-12 space-y-12" onSubmit={(event) => event.preventDefault()} noValidate>
        <div>
          <Label htmlFor="feedback-record" className={question}>
            Record checked
          </Label>
          <p id="feedback-record-hint" className="mt-2 text-sm text-muted-foreground">
            Optional. Pick the record your answers are about.
          </p>
          <FilterCombobox id="feedback-record" ariaLabel="Record checked" describedBy="feedback-record-hint" className={`mt-4 h-12 w-full border bg-background px-2 ${field}`} value={selected} options={[{ value: NO_RECORD, label: NO_RECORD_LABEL }, ...options.map((record) => ({ value: record.id, label: `${record.title}, ${record.artist}` })).sort(byLabel)]} onChange={(value) => { if (value === NO_RECORD) update({ recordId: "" }); else if (options.some((o) => o.id === value)) update({ recordId: value }); }} />
        </div>

        <ChoiceGroup
          name="feedback-clarity"
          legend={QUESTION_CLARITY}
          options={CLARITY_OPTIONS}
          value={draft.clarity}
          onChange={(clarity) => update({ clarity })}
        />

        <div>
          <Label htmlFor="feedback-notes" className={question}>
            {QUESTION_NOTES}
          </Label>
          <Textarea
            id="feedback-notes"
            className={`mt-4 min-h-36 px-4 py-3 ${field}`}
            value={draft.notes}
            onChange={(event) => update({ notes: event.target.value })}
          />
        </div>

        <ChoiceGroup
          name="feedback-would-check"
          legend={QUESTION_WOULD_CHECK}
          options={WOULD_CHECK_OPTIONS}
          value={draft.wouldCheck}
          onChange={(wouldCheck) => update({ wouldCheck })}
        />

        <div>
          <Label htmlFor="feedback-minutes" className={question}>
            Minutes it took
          </Label>
          <p id="feedback-minutes-hint" className="mt-2 text-sm text-muted-foreground">
            Optional. A rough number is fine.
          </p>
          <Input
            id="feedback-minutes"
            inputMode="numeric"
            autoComplete="off"
            aria-describedby="feedback-minutes-hint"
            className={`mt-4 h-12 w-32 px-4 ${field}`}
            value={draft.minutes}
            onChange={(event) => update({ minutes: cleanMinutes(event.target.value) })}
          />
        </div>

        <div>
          <Label htmlFor="feedback-reply-email" className={question}>
            Email if you want a reply
          </Label>
          <p id="feedback-reply-email-hint" className="mt-2 text-sm text-muted-foreground">
            Optional. Leave it blank and your message still sends.
          </p>
          <Input
            id="feedback-reply-email"
            type="email"
            autoComplete="email"
            aria-describedby="feedback-reply-email-hint"
            className={`mt-4 h-12 w-full max-w-md px-4 ${field}`}
            value={replyEmail}
            onChange={(event) => setReplyEmail(event.target.value)}
          />
        </div>

        <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
          <label htmlFor="feedback-website">Website</label>
          <input
            id="feedback-website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </div>
      </form>

      <p role="status" data-testid="draft-status" className="mt-8 min-h-6 text-sm text-muted-foreground">
        {!ready
          ? "Reading this browser's draft"
          : empty
            ? "No draft yet. Answers save in this browser as you type."
            : "Draft saved in this browser. It's still here after a refresh."}
      </p>

      <section
        aria-labelledby="packet-heading"
        className="mt-12 border border-border bg-card"
      >
        <div className="px-6 pb-6 pt-6 sm:px-7">
          <h2 id="packet-heading" className="eyebrow text-muted-foreground">
            Feedback packet
          </h2>
          {status === "failed" ? (
            <>
              <p role="alert" className="mt-5 border-l-2 border-conflicting pl-4 text-base">
                Your browser blocked the copy. Select the text below and copy it yourself.
              </p>
              <Label htmlFor="feedback-manual" className="mt-5 block text-sm font-semibold">
                Packet text to copy
              </Label>
              <textarea
                ref={manualRef}
                id="feedback-manual"
                readOnly
                rows={packet.split("\n").length + 2}
                value={packet}
                onFocus={(event) => event.currentTarget.select()}
                className="mt-2 w-full border border-muted-foreground px-4 py-3 text-sm leading-relaxed"
              />
            </>
          ) : (
            <pre
              data-testid="packet-preview"
              className="mt-5 min-h-40 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]"
            >
              {packet}
            </pre>
          )}
        </div>
        <div className="border-t border-dashed border-muted-foreground px-6 py-6 sm:px-7">
          <div className="flex flex-wrap gap-3">
            <Button
              className="min-h-12 w-full text-base sm:w-auto"
              onClick={send}
              disabled={sendStatus === "sending" || sendStatus === "sent"}
            >
              {sendStatus === "sent" ? <Check aria-hidden /> : <Send aria-hidden />}
              {sendStatus === "sending"
                ? "Sending"
                : sendStatus === "sent"
                  ? "Sent, thank you"
                  : "Send feedback"}
            </Button>
            <Button variant="outline" className="min-h-12 w-full text-base sm:w-auto" onClick={copy}>
            {status === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
              {status === "copied" ? "Copied" : "Copy feedback packet"}
            </Button>
          </div>
          <p role="status" className="mt-3 min-h-6 text-base font-medium">
            {sendStatus === "sent"
              ? "Sent. Your message reached us, thank you."
              : sendStatus === "error"
                ? sendError
                : ""}
          </p>
          <p role="status" className="mt-3 min-h-6 text-sm text-muted-foreground">
            {status === "copied"
              ? "Packet copied as plain text, as a backup."
              : status === "failed"
                ? "Nothing was copied."
                : "Send reaches us directly. Copy is just a backup."}
          </p>
        </div>
      </section>

      <div className="mt-10 border-t border-border pt-8">
        {confirmingClear ? (
          <div role="group" aria-label="Confirm clearing the draft">
            <p className="text-base font-semibold">Clear every answer in this draft?</p>
            <p className="mt-1 text-sm text-muted-foreground">
              This removes the draft from this browser. It can't be undone.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                className="min-h-11"
                onClick={() => {
                  clearFeedbackDraft();
                  setConfirmingClear(false);
                  setStatus("idle");
                }}
              >
                Yes, clear the draft
              </Button>
              <Button variant="outline" className="min-h-11" onClick={() => setConfirmingClear(false)}>
                Keep the draft
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="outline"
            className="min-h-11"
            disabled={empty}
            onClick={() => setConfirmingClear(true)}
          >
            Clear draft
          </Button>
        )}
      </div>

      <p className="mt-12">
        <Link
          to="/queue"
          className="inline-flex min-h-11 items-center font-semibold text-[#c2185b] underline underline-offset-4"
        >
          See the re-verification queue
        </Link>
      </p>
    </div>
  );
}
