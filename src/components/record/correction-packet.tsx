import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { copyText } from "@/lib/download";
import {
  EMPTY_CORRECTION_PACKET_DRAFT,
  buildCorrectionPacket,
  validateCorrectionPacket,
} from "@/lib/correction-packet";
import type { CorrectionPacketDraft, CorrectionPacketErrors } from "@/lib/correction-packet";
import { formatReceiptDate } from "@/lib/record-logic";
import type { MusicRecord } from "@/lib/record-logic";
import { useSessionStore } from "@/lib/session-store";
import { buildRecordLink } from "@/lib/record-links";

const field =
  "border-muted-foreground text-base shadow-none md:text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring";

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-destructive">
      {message}
    </p>
  );
}

export function CorrectionPacket({ record }: { record: MusicRecord }) {
  const { ready, correctionDraft: draft, updateCorrectionDraft } = useSessionStore();
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<{ date: string; siteUrl: string } | null>(null);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [errors, setErrors] = useState<CorrectionPacketErrors>({});
  const manualRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setContext({
      date: formatReceiptDate(new Date()),
      siteUrl: new URL("/", window.location.origin).toString(),
    });
  }, []);

  useEffect(() => {
    setOpen(false);
    setErrors({});
    setStatus("idle");
  }, [record.id]);

  useEffect(() => {
    if (status === "failed") manualRef.current?.select();
    if (status !== "copied") return;
    const timeout = setTimeout(() => setStatus("idle"), 2500);
    return () => clearTimeout(timeout);
  }, [status]);

  // A draft belongs to the record it was started from. Opening another record starts cleanly.
  const formDraft: CorrectionPacketDraft =
    draft.recordId === record.id
      ? draft
      : { ...EMPTY_CORRECTION_PACKET_DRAFT, recordId: record.id };
  const recordLink = context ? buildRecordLink(context.siteUrl, record.id) : "";
  const packet = context && open ? buildCorrectionPacket(formDraft, { ...context, record }) : "";

  const openForm = () => {
    setOpen((value) => !value);
    setErrors({});
    setStatus("idle");
    if (!open && draft.recordId !== record.id) {
      updateCorrectionDraft({ ...EMPTY_CORRECTION_PACKET_DRAFT, recordId: record.id });
    }
  };

  const update = (patch: Partial<CorrectionPacketDraft>) => {
    setStatus("idle");
    updateCorrectionDraft(patch);
  };

  const copy = async () => {
    const found = validateCorrectionPacket(formDraft);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setStatus("idle");
      return;
    }
    const text = buildCorrectionPacket(formDraft, {
      date: formatReceiptDate(new Date()),
      siteUrl: new URL("/", window.location.origin).toString(),
      record,
    });
    setStatus((await copyText(text)) ? "copied" : "failed");
  };

  const errorProps = (key: keyof CorrectionPacketErrors) =>
    errors[key]
      ? { "aria-invalid": true, "aria-describedby": `correction-packet-${key}-error` }
      : {};

  return (
    <section aria-labelledby="correction-packet-heading">
      <h2 id="correction-packet-heading" className="text-3xl font-semibold sm:text-4xl">
        Request a correction
      </h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Prepare a packet to share with the editor. It doesn't submit anything or change the record.
        Your draft stays in this browser only.
      </p>
      <Button
        type="button"
        className="mt-6 min-h-11"
        onClick={openForm}
        disabled={!ready}
        aria-expanded={open}
        aria-controls="correction-packet-form"
      >
        {open ? "Close correction form" : "Request a correction"}
      </Button>

      {open ? (
        <div id="correction-packet-form" className="mt-8">
          <div className="border border-border px-5 py-5 sm:px-6">
            <p className="eyebrow text-muted-foreground">Record</p>
            <p data-testid="correction-record-title" className="mt-2 font-display text-2xl font-semibold">
              {record.title}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {record.artist} ({record.year})
            </p>
            <p className="mt-4 text-sm text-muted-foreground">Record link</p>
            <p
              data-testid="correction-record-link"
              className="mt-1 text-sm [overflow-wrap:anywhere]"
            >
              {recordLink || "Preparing the record link."}
            </p>
          </div>

          <form className="mt-8 space-y-6" onSubmit={(event) => event.preventDefault()} noValidate>
            <div>
              <Label htmlFor="correction-packet-what-wrong">What looks wrong?</Label>
              <Textarea
                id="correction-packet-what-wrong"
                className={`mt-2 min-h-24 px-4 py-3 ${field}`}
                value={formDraft.whatWrong}
                onChange={(event) => update({ whatWrong: event.target.value })}
                required
                {...errorProps("whatWrong")}
              />
              <FieldError id="correction-packet-whatWrong-error" message={errors.whatWrong} />
            </div>
            <div>
              <Label htmlFor="correction-packet-should-say">What should it say?</Label>
              <Textarea
                id="correction-packet-should-say"
                className={`mt-2 min-h-24 px-4 py-3 ${field}`}
                value={formDraft.shouldSay}
                onChange={(event) => update({ shouldSay: event.target.value })}
                required
                {...errorProps("shouldSay")}
              />
              <FieldError id="correction-packet-shouldSay-error" message={errors.shouldSay} />
            </div>
            <div>
              <Label htmlFor="correction-packet-source">Source link supporting the correction (required)</Label>
              <Input
                id="correction-packet-source"
                type="url"
                inputMode="url"
                placeholder="https://example.com/source"
                className={`mt-2 h-11 px-4 ${field}`}
                value={formDraft.sourceUrl}
                onChange={(event) => update({ sourceUrl: event.target.value })}
                autoComplete="off"
                required
                {...errorProps("sourceUrl")}
              />
              <FieldError id="correction-packet-sourceUrl-error" message={errors.sourceUrl} />
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <Label htmlFor="correction-packet-name">Name (optional)</Label>
                <Input
                  id="correction-packet-name"
                  className={`mt-2 h-11 px-4 ${field}`}
                  value={formDraft.name}
                  onChange={(event) => update({ name: event.target.value })}
                  autoComplete="name"
                />
              </div>
              <div>
                <Label htmlFor="correction-packet-contact">Contact (optional)</Label>
                <Input
                  id="correction-packet-contact"
                  className={`mt-2 h-11 px-4 ${field}`}
                  value={formDraft.contact}
                  onChange={(event) => update({ contact: event.target.value })}
                  autoComplete="off"
                />
              </div>
            </div>
          </form>

          <p
            role="status"
            data-testid="correction-draft-status"
            className="mt-6 min-h-6 text-sm text-muted-foreground"
          >
            {ready
              ? "Draft saved in this browser as you type. Nothing is sent."
              : "Reading this browser's draft"}
          </p>

          <section aria-labelledby="correction-packet-preview-heading" className="mt-8 border border-border bg-card">
            <div className="px-5 py-5 sm:px-6">
              <h3 id="correction-packet-preview-heading" className="eyebrow text-muted-foreground">
                Correction packet
              </h3>
              {status === "failed" ? (
                <>
                  <p role="alert" className="mt-5 border-l-2 border-conflicting pl-4 text-base">
                    Your browser blocked the copy. Select the text below and copy it yourself.
                  </p>
                  <Label htmlFor="correction-packet-manual" className="mt-5 block text-sm font-semibold">
                    Correction packet text to copy
                  </Label>
                  <textarea
                    ref={manualRef}
                    id="correction-packet-manual"
                    readOnly
                    rows={packet.split("\n").length + 2}
                    value={packet}
                    onFocus={(event) => event.currentTarget.select()}
                    className="mt-2 w-full border border-muted-foreground px-4 py-3 text-sm leading-relaxed"
                  />
                </>
              ) : (
                <pre
                  data-testid="correction-packet-preview"
                  className="mt-5 min-h-40 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]"
                >
                  {packet}
                </pre>
              )}
            </div>
            <div className="border-t border-dashed border-muted-foreground px-5 py-5 sm:px-6">
              <Button type="button" className="min-h-12 w-full text-base sm:w-auto" onClick={copy}>
                {status === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
                {status === "copied" ? "Copied" : "Copy correction packet"}
              </Button>
              <p role="status" className="mt-3 min-h-6 text-sm text-muted-foreground">
                {status === "copied"
                  ? "Packet copied as plain text. Paste it into a message and send it yourself."
                  : status === "failed"
                    ? "Nothing was copied or sent."
                    : "Copies the text above. It isn't sent anywhere."}
              </p>
            </div>
          </section>
        </div>
      ) : null}
    </section>
  );
}
