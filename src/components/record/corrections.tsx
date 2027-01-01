import { useState } from "react";
import type { FormEvent } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FilterCombobox, byLabel } from "@/components/filter-combobox";
import { Textarea } from "@/components/ui/textarea";
import { ROLES } from "@/lib/record-logic";
import type { MusicRecord } from "@/lib/record-logic";
import { useSessionStore } from "@/lib/session-store";

type Fields = { maker: string; role: string; correction: string; sourceUrl: string };
type Errors = Partial<Record<keyof Fields, string>>;
const EMPTY: Fields = { maker: "", role: "", correction: "", sourceUrl: "" };

function isHttpUrl(value: string) {
  try {
    const u = new URL(value);
    return (u.protocol === "http:" || u.protocol === "https:") && u.hostname.includes(".");
  } catch {
    return false;
  }
}

function validate(f: Fields): Errors {
  const e: Errors = {};
  if (!f.maker.trim()) e.maker = "Enter the maker this correction is about.";
  if (!f.role) e.role = "Choose a role.";
  if (!f.correction.trim()) e.correction = "Describe what should change.";
  if (!f.sourceUrl.trim()) e.sourceUrl = "A source URL is required. We don't accept unsourced corrections.";
  else if (!isHttpUrl(f.sourceUrl.trim()))
    e.sourceUrl = "Enter a full web address that starts with https:// or http://.";
  return e;
}

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-destructive">
      {message}
    </p>
  );
}

export function Corrections({ record }: { record: MusicRecord }) {
  const { corrections, addCorrection } = useSessionStore();
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const queue = corrections.filter((c) => c.recordId === record.id);

  const set = (key: keyof Fields, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    setErrors(({ [key]: _removed, ...rest }) => rest);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const found = validate(fields);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    addCorrection({
      recordId: record.id,
      maker: fields.maker.trim(),
      role: fields.role,
      correction: fields.correction.trim(),
      sourceUrl: fields.sourceUrl.trim(),
    });
    setFields(EMPTY);
  };

  const describedBy = (key: keyof Fields) =>
    errors[key] ? { "aria-invalid": true, "aria-describedby": `correction-${key}-error` } : {};

  return (
    <section aria-labelledby="corrections-heading">
      <h2 id="corrections-heading" className="text-3xl font-semibold sm:text-4xl">
        Suggest a correction
      </h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Spotted a wrong or missing credit? Tell us what should change and where it's documented.
        Every correction needs a source.
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-6 sm:grid-cols-2">
        <div>
          <Label htmlFor="correction-maker">Maker</Label>
          <Input
            id="correction-maker"
            className="mt-2 h-11"
            value={fields.maker}
            onChange={(e) => set("maker", e.target.value)}
            autoComplete="off"
            {...describedBy("maker")}
          />
          <FieldError id="correction-maker-error" message={errors.maker} />
        </div>
        <div>
          <Label htmlFor="correction-role">Role</Label>
          <FilterCombobox id="correction-role" ariaLabel="Role" className="mt-2 h-11 w-full border border-input bg-background px-2" value={fields.role} placeholder="Choose a role, type to find" options={ROLES.map((r) => ({ value: r, label: r })).sort(byLabel)} onChange={(v) => set("role", v)} describedBy={errors.role ? "correction-role-error" : undefined} />
          <FieldError id="correction-role-error" message={errors.role} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="correction-text">Correction</Label>
          <Textarea
            id="correction-text"
            className="mt-2 min-h-24"
            value={fields.correction}
            onChange={(e) => set("correction", e.target.value)}
            {...(errors.correction
              ? { "aria-invalid": true, "aria-describedby": "correction-correction-error" }
              : {})}
          />
          <FieldError id="correction-correction-error" message={errors.correction} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="correction-source">Source URL (required)</Label>
          <Input
            id="correction-source"
            type="url"
            inputMode="url"
            placeholder="https://"
            className="mt-2 h-11"
            value={fields.sourceUrl}
            onChange={(e) => set("sourceUrl", e.target.value)}
            autoComplete="off"
            required
            {...(errors.sourceUrl
              ? { "aria-invalid": true, "aria-describedby": "correction-sourceUrl-error" }
              : {})}
          />
          <FieldError id="correction-sourceUrl-error" message={errors.sourceUrl} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" className="min-h-11">
            Submit correction
          </Button>
        </div>
      </form>

      <div className="mt-14">
        <div className="flex items-baseline justify-between gap-4 border-b border-foreground pb-3">
          <h3 id="queue-heading" className="text-2xl font-semibold">
            Corrections queue
          </h3>
          <p className="eyebrow text-muted-foreground" aria-live="polite">
            {queue.length} pending
          </p>
        </div>
        {queue.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">
            No corrections submitted for this record yet.
          </p>
        ) : (
          <ul aria-labelledby="queue-heading" className="divide-y divide-border">
            {queue.map((c) => (
              <li
                key={c.id}
                className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6"
              >
                <div className="min-w-0">
                  <p className="eyebrow text-muted-foreground">
                    {c.role}
                  </p>
                  <p className="mt-1.5 font-sans text-lg font-semibold">{c.maker}</p>
                  <p className="mt-1.5 text-sm text-foreground">{c.correction}</p>
                  <p className="mt-2 text-sm break-all">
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
                </div>
                <span className="inline-flex h-fit w-fit items-center gap-1.5 border border-primary bg-accent px-2 py-1.5 text-[0.6875rem] font-semibold uppercase leading-none tracking-wider text-accent-foreground">
                  <Clock aria-hidden className="size-3.5" />
                  Pending review
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm text-muted-foreground">
          While the tool is in testing, your corrections are saved on this device only. They
          aren't sent to anyone, and they stay here after you reload.
        </p>
      </div>
    </section>
  );
}
