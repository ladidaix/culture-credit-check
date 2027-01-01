import { useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Check, Copy, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FilterCombobox, byLabel } from "@/components/filter-combobox";
import { SOURCE_CLASS_LABEL, formatReceiptDate } from "@/lib/record-logic";
import type { SourceClass } from "@/lib/record-logic";
import { buildFlagPacket, validateFlagProposal, vetFlagProposal } from "@/lib/flag-proposal";
import type { FlagErrors, FlagProposal, FlagTarget } from "@/lib/flag-proposal";
import { buildRecordLink } from "@/lib/record-links";
import { copyText } from "@/lib/download";
import { sendFeedbackServer } from "@/lib/feedback-server";
import { useSessionStore } from "@/lib/session-store";
import { cn } from "@/lib/utils";

const CLASS_OPTIONS = (Object.keys(SOURCE_CLASS_LABEL) as SourceClass[])
  .map((value) => ({ value, label: SOURCE_CLASS_LABEL[value] }))
  .sort(byLabel);

const EMPTY: FlagProposal = {
  maker: "",
  correction: "",
  sources: [
    { url: "", sourceClass: "open-catalog" },
    { url: "", sourceClass: "on-the-record-interview" },
    { url: "", sourceClass: "liner-notes-and-official-credit-metadata" },
  ],
  name: "",
  contact: "",
};

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-destructive">
      {message}
    </p>
  );
}

/**
 * The literal flag on every credit, like a social site's report button.
 * Missing and unsourced credits invite "add a source"; sourced and
 * conflicting credits invite a correction. Either way a source link is
 * required, the three-independent-source vet runs live, and the proposal
 * is sent for human review and queued on this device. Nothing publishes
 * from the flag alone.
 */
export function FlagCredit({ target }: { target: FlagTarget }) {
  const { addCorrection } = useSessionStore();
  const [open, setOpen] = useState(false);
  const [proposal, setProposal] = useState<FlagProposal>(EMPTY);
  const [errors, setErrors] = useState<FlagErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [sendError, setSendError] = useState("");
  const [copied, setCopied] = useState(false);
  const [website, setWebsite] = useState("");
  const openedAt = useRef(0);
  const uid = `${target.recordId}-${target.role}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const needsSource = target.confidence === "missing" || target.confidence === "unsourced";
  const vet = useMemo(
    () => vetFlagProposal(proposal, new Date().toISOString().slice(0, 10)),
    [proposal],
  );

  const toggle = () => {
    if (!open) openedAt.current = Date.now();
    setOpen((value) => !value);
    setErrors({});
  };

  const setSource = (index: number, patch: Partial<FlagProposal["sources"][number]>) => {
    setProposal((prev) => ({
      ...prev,
      sources: prev.sources.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
    setStatus("idle");
  };

  const packet = () =>
    buildFlagPacket(target, proposal, {
      date: formatReceiptDate(new Date()),
      recordLink: buildRecordLink(new URL("/", window.location.origin).toString(), target.recordId),
      vet,
    });

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validateFlagProposal(target, proposal);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    // Queue on this device first, so the proposal is never lost to a send failure.
    addCorrection({
      recordId: target.recordId,
      maker: proposal.maker.trim() || target.currentMaker || "No maker on file",
      role: target.role,
      correction:
        proposal.correction.trim() ||
        `Flagged ${target.confidence} ${target.role.toLowerCase()} credit with a proposed source.`,
      sourceUrl: proposal.sources[0]?.url.trim() ?? "",
    });
    setStatus("sending");
    setSendError("");
    try {
      const result = await sendFeedbackServer({
        data: {
          packet: packet(),
          replyEmail: proposal.contact.includes("@") ? proposal.contact.trim() : "",
          website,
          elapsedMs: Date.now() - openedAt.current,
        },
      });
      if (result.ok) {
        setStatus("sent");
      } else {
        setStatus("error");
        setSendError(result.error);
      }
    } catch {
      setStatus("error");
      setSendError("That did not send. Your flag is queued on this device; copy it below and try again in a bit.");
    }
  };

  return (
    <div className="w-full print:hidden">
      <div className="flex sm:justify-end">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={`flag-form-${uid}`}
        aria-label={`Flag the ${target.role} credit${needsSource ? " and add a source" : " and propose a correction"}`}
        className={cn(
          "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#c2185b] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          needsSource && "border border-primary px-3 no-underline hover:bg-accent",
        )}
      >
        <Flag aria-hidden className="size-4" />
        {needsSource ? "Flag: add a source" : "Flag"}
      </button>
      </div>

      {open ? (
        <form
          id={`flag-form-${uid}`}
          onSubmit={onSubmit}
          noValidate
          className="mt-4 border border-border bg-card px-5 py-5 text-left sm:px-6"
        >
          <h4 className="font-display text-xl font-semibold">
            {needsSource ? `Add a source for the ${target.role.toLowerCase()} credit` : `Flag the ${target.role.toLowerCase()} credit`}
          </h4>
          <p className="mt-2 text-sm text-muted-foreground">
            Propose the edit and show where it is documented. A source link is required, and a
            credit changes only after a human checks the sources. Three independent sources
            clear a correction; fewer stays pending, missing corroboration.
          </p>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor={`flag-maker-${uid}`}>Maker this source credits</Label>
              <Input
                id={`flag-maker-${uid}`}
                className="mt-2 h-11"
                value={proposal.maker}
                onChange={(e) => setProposal((p) => ({ ...p, maker: e.target.value }))}
                autoComplete="off"
                {...(errors.maker ? { "aria-invalid": true, "aria-describedby": `flag-maker-${uid}-error` } : {})}
              />
              <FieldError id={`flag-maker-${uid}-error`} message={errors.maker} />
            </div>
            <div>
              <Label htmlFor={`flag-correction-${uid}`}>What should change?</Label>
              <Textarea
                id={`flag-correction-${uid}`}
                className="mt-2 min-h-11"
                value={proposal.correction}
                onChange={(e) => setProposal((p) => ({ ...p, correction: e.target.value }))}
                {...(errors.correction ? { "aria-invalid": true, "aria-describedby": `flag-correction-${uid}-error` } : {})}
              />
              <FieldError id={`flag-correction-${uid}-error`} message={errors.correction} />
            </div>
          </div>

          {proposal.sources.map((source, index) => {
            const key = `source${index + 1}` as "source1" | "source2" | "source3";
            return (
              <div key={key} className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
                <div>
                  <Label htmlFor={`flag-${key}-${uid}`}>
                    Source link {index + 1} {index === 0 ? "(required)" : "(optional, helps it clear)"}
                  </Label>
                  <Input
                    id={`flag-${key}-${uid}`}
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    className="mt-2 h-11"
                    value={source.url}
                    onChange={(e) => setSource(index, { url: e.target.value })}
                    autoComplete="off"
                    {...(errors[key] ? { "aria-invalid": true, "aria-describedby": `flag-${key}-${uid}-error` } : {})}
                  />
                  <FieldError id={`flag-${key}-${uid}-error`} message={errors[key]} />
                </div>
                <div>
                  <Label htmlFor={`flag-${key}-class-${uid}`}>Source type {index + 1}</Label>
                  <FilterCombobox
                    id={`flag-${key}-class-${uid}`}
                    ariaLabel={`Source type ${index + 1}`}
                    className="mt-2 h-11 w-full border border-input bg-background px-2"
                    value={source.sourceClass}
                    options={CLASS_OPTIONS}
                    onChange={(v) => setSource(index, { sourceClass: v as SourceClass })}
                  />
                </div>
              </div>
            );
          })}

          <p role="status" className="mt-5 border-l-2 border-primary pl-4 text-sm">
            <strong className="font-semibold">
              {vet.independentSupports} of {vet.needed} independent sources.
            </strong>{" "}
            {vet.explanation}
          </p>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor={`flag-name-${uid}`}>Name (optional)</Label>
              <Input
                id={`flag-name-${uid}`}
                className="mt-2 h-11"
                value={proposal.name}
                onChange={(e) => setProposal((p) => ({ ...p, name: e.target.value }))}
                autoComplete="name"
              />
            </div>
            <div>
              <Label htmlFor={`flag-contact-${uid}`}>Contact (optional)</Label>
              <Input
                id={`flag-contact-${uid}`}
                className="mt-2 h-11"
                value={proposal.contact}
                onChange={(e) => setProposal((p) => ({ ...p, contact: e.target.value }))}
                autoComplete="off"
              />
            </div>
          </div>

          {/* Honeypot: real people never see or fill this. */}
          <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor={`flag-website-${uid}`}>Website</label>
            <input
              id={`flag-website-${uid}`}
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button type="submit" className="min-h-11" disabled={status === "sending" || status === "sent"}>
              <Flag aria-hidden />
              {status === "sending" ? "Sending flag" : status === "sent" ? "Flag sent" : "Send flag for review"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={async () => setCopied(await copyText(packet()))}
            >
              {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
              {copied ? "Copied" : "Copy flag packet"}
            </Button>
          </div>
          <p role="status" className="mt-3 min-h-6 text-sm text-muted-foreground">
            {status === "sent"
              ? "Sent. Your flag reached us and is queued for review on this device too. The credit stays as shown until the sources are checked."
              : status === "error"
                ? sendError
                : "Sending shares this proposal for review. It does not change the record by itself."}
          </p>
        </form>
      ) : null}
    </div>
  );
}

/** Flags and corrections queued on this device for one record, pending review. */
export function FlagQueue({ recordId }: { recordId: string }) {
  const { corrections } = useSessionStore();
  const queue = corrections.filter((c) => c.recordId === recordId);
  if (queue.length === 0) return null;
  return (
    <section aria-labelledby="flag-queue-heading" className="print:hidden">
      <div className="flex items-baseline justify-between gap-4 border-b border-foreground pb-3">
        <h3 id="flag-queue-heading" className="text-2xl font-semibold">
          Flagged on this record
        </h3>
        <p className="eyebrow text-muted-foreground" aria-live="polite">
          {queue.length} pending review
        </p>
      </div>
      <ul className="divide-y divide-border">
        {queue.map((c) => (
          <li key={c.id} className="py-5">
            <p className="eyebrow text-muted-foreground">{c.role}</p>
            <p className="mt-1.5 font-sans text-lg font-semibold">{c.maker}</p>
            <p className="mt-1.5 text-sm text-foreground">{c.correction}</p>
            <p className="mt-2 break-all text-sm">
              <span className="text-muted-foreground">Source: </span>
              <a
                href={c.sourceUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="font-semibold text-[#c2185b] underline underline-offset-4"
              >
                {c.sourceUrl}
              </a>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Pending review. Three independent sources clear a correction; the credit stays as
              shown until a human checks them.
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
