import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  DEMO_NOTES,
  PERSPECTIVES,
  diffText,
  editNote,
  moderationQueue,
  noteStatus,
  propagationChecklist,
  rateNote,
  validateNoteDraft,
  vetCorrection,
} from "@/lib/community-notes";
import type { CommunityNote, NoteKind, Perspective } from "@/lib/community-notes";
import { IDENTITY_METHODS, IDENTITY_TIERS, validatePrototypeHandle } from "@/lib/identity-plan";
import type { IdentityMethod } from "@/lib/identity-plan";
import { FilterCombobox, byLabel } from "@/components/filter-combobox";

export const Route = createFileRoute("/notes")({
  head: () => ({
    meta: [
      { title: "Community notes | Culture Credit Check" },
      {
        name: "description",
        content:
          "Propose a source-backed note, rate helpfulness across perspectives, and see wiki-style version history. Local demo, nothing submits.",
      },
    ],
  }),
  component: NotesPage,
});

const KEY = "culture-credit-check:notes-demo:v1";
const input = "mt-1 w-full border border-input bg-background px-3 py-2 text-base";
const label = "block text-sm font-medium";

function NotesPage() {
  const [notes, setNotes] = useState<CommunityNote[]>(DEMO_NOTES);
  const [perspective, setPerspective] = useState<Perspective>("newsroom");
  const [subject, setSubject] = useState("");
  const [kind, setKind] = useState<NoteKind>("adds-context");
  const [text, setText] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [contributor, setContributor] = useState("");
  const [attests, setAttests] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [openHistory, setOpenHistory] = useState<string | null>(null);
  const [identityMethod, setIdentityMethod] = useState<IdentityMethod>("passkey");
  const [prototypeHandle, setPrototypeHandle] = useState("");
  const chosenMethod = IDENTITY_METHODS.find((m) => m.id === identityMethod)!;
  const handleErrors = prototypeHandle ? validatePrototypeHandle(prototypeHandle) : [];

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setNotes(JSON.parse(raw) as CommunityNote[]);
    } catch {
      /* demo falls back to seeds */
    }
  }, []);

  const persist = (next: CommunityNote[]) => {
    setNotes(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode: state still works for the session */
    }
  };

  const propose = () => {
    const draft = { subject, kind, text, sourceUrl, contributor, attestsSourceSupports: attests };
    const errs = validateNoteDraft(draft);
    setErrors(errs);
    if (errs.length) return;
    persist([
      {
        id: `note-${Date.now()}`,
        subject: subject.trim(),
        kind,
        versions: [
          {
            version: 1,
            text: text.trim(),
            sourceUrl: sourceUrl.trim(),
            editor: contributor.trim(),
            at: new Date().toISOString().slice(0, 10),
            summary: "Proposed note.",
          },
        ],
        ratings: [],
      },
      ...notes,
    ]);
    setText("");
    setSourceUrl("");
    setAttests(false);
  };

  return (
    <article className="mx-auto w-full max-w-5xl px-5 pb-4 sm:px-8">
      <header className="pb-8 pt-8">
        <p className="eyebrow text-muted-foreground">Community notes, local demo</p>
        <h1 className="mt-5 text-4xl font-semibold leading-[1.04]">
          Notes that need a source, and agreement across difference
        </h1>
        <p className="mt-4 text-lg leading-relaxed">
          Like community notes on X and Threads, a note here shows only when people who don't
          usually agree rate it helpful. Like Wikipedia, every edit keeps a visible version
          history. Unlike either, every note needs an https source and a named contributor, so an
          anonymous allegation can't pose as fact-checking.
        </p>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
          Reading and checking never need an account. Contributing will need a lightweight
          pseudonymous handle, so notes have a persistent author without requiring a legal name,
          a phone number, or an email address. This page is a local demo. Nothing registers,
          submits, publishes, or syncs.
        </p>
      </header>

      <section className="border-t border-foreground pt-6">
        <h2 className="text-2xl font-semibold">Accounts, without a login wall</h2>
        <p className="mt-2 text-base leading-relaxed">
          Open source means the code, method, and data can be inspected, forked, and self-hosted.
          It doesn't mean anyone can write anonymously into the hosted commons. Readers stay
          account-free forever. Contributors get a stable pseudonymous handle, like Wikipedia
          editors, so a note can be rated, appealed, and held to a history.
        </p>
        <div className="mt-4 grid gap-4">
          {IDENTITY_TIERS.map((tier) => (
            <div key={tier.label}>
              <h3 className="text-lg font-semibold">{tier.label}</h3>
              <p className="mt-1 text-base leading-relaxed text-muted-foreground">{tier.summary}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-4">
          <label className={label}>
            Prototype handle, a pseudonym is fine
            <input className={input} value={prototypeHandle} onChange={(e) => setPrototypeHandle(e.target.value)} placeholder="desk-notes" />
          </label>
          {handleErrors.length > 0 && (
            <ul className="list-disc space-y-1 pl-6 text-base" role="alert">
              {handleErrors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
          <div className="flex flex-wrap gap-2" aria-label="Prototype sign-in method">
            {IDENTITY_METHODS.map((method) => (
              <button key={method.id} type="button" aria-pressed={identityMethod === method.id}
                onClick={() => setIdentityMethod(method.id)}
                className={`min-h-11 border px-3 py-2 ${identityMethod === method.id ? "border-foreground font-semibold" : "border-border"}`}>
                {method.label}
              </button>
            ))}
          </div>
          <p className="text-base leading-relaxed">{chosenMethod.summary}</p>
          <p className="text-base leading-relaxed"><strong>Public:</strong> {chosenMethod.publicData.join("; ")}.</p>
          <p className="text-base leading-relaxed"><strong>Private:</strong> {chosenMethod.privateData.join("; ")}.</p>
          <p className="text-base leading-relaxed text-muted-foreground">{chosenMethod.caution}</p>
          <p className="text-base leading-relaxed">
            Prototype only. No account is created here, and no handle is reserved.
            {prototypeHandle && !handleErrors.length ? ` If this launched today, you'd contribute as ${prototypeHandle.trim()}.` : ""}
          </p>
        </div>
      </section>

      <section className="mt-12 border-t border-foreground pt-6">
        <h2 className="text-2xl font-semibold">Propose a note</h2>
        <div className="mt-4 grid gap-4">
          <label className={label}>
            Record, post, or claim
            <input className={input} value={subject} onChange={(e) => setSubject(e.target.value)} />
          </label>
          <label className={label}>
            Kind
            <FilterCombobox ariaLabel="Kind" className={input} value={kind} options={[{ value: "adds-context", label: "Adds context" }, { value: "corrects-credit", label: "Corrects a credit" }, { value: "disputes-credit", label: "Disputes a credit" }, { value: "right-of-reply", label: "Right of reply" }].sort(byLabel)} onChange={(v) => setKind(v as NoteKind)} />
          </label>
          <label className={label}>
            Note, in your own words
            <textarea
              className={input}
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <label className={label}>
            Source link, https required
            <input
              className={input}
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://"
            />
          </label>
          <label className={label}>
            Your name or handle
            <input
              className={input}
              value={contributor}
              onChange={(e) => setContributor(e.target.value)}
            />
          </label>
          <label className="flex items-start gap-2 text-base">
            <input
              type="checkbox"
              className="mt-1 size-5 shrink-0 accent-primary"
              checked={attests}
              onChange={(e) => setAttests(e.target.checked)}
            />
            My source directly supports what this note says.
          </label>
          {errors.length > 0 && (
            <ul className="list-disc space-y-1 pl-6 text-base" role="alert">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={propose}
            className="min-h-11 justify-self-start border border-foreground px-4 py-2 font-medium"
          >
            Propose note locally
          </button>
        </div>
      </section>

      <section className="mt-12 border-t border-foreground pt-6">
        <h2 className="text-2xl font-semibold">Correction auto-vet</h2>
        <p className="mt-2 text-base leading-relaxed">
          A correction needs three independent supporting sources before it's even ready for
          human review. Independent means distinct domains under distinct owners, so syndication
          counts once, across at least two source classes. Below three it stays pending, labeled
          missing corroboration. Conflicts stay shown. An allegation about a person never
          auto-clears, at any count.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-base leading-relaxed">
          {[
            vetCorrection({
              text: "Writer credit correction with one source.",
              today: "2026-12-25",
              sources: [
                {
                  url: "https://culturecreditcheck.org/?record=truth-hurts",
                  owner: "Culture Credit Check",
                  sourceClass: "Open catalog metadata",
                  date: "2026-12-25",
                  relation: "supports" as const,
                },
              ],
            }),
            vetCorrection({
              text: "Writer credit correction with three independent sources.",
              today: "2026-12-25",
              sources: [
                { url: "https://registry.example/x", owner: "Registry", sourceClass: "Performing rights registry", date: "2026-12-20", relation: "supports" as const },
                { url: "https://news.example/x", owner: "News", sourceClass: "On-the-record reporting", date: "2026-12-21", relation: "supports" as const },
                { url: "https://catalog.example/x", owner: "Catalog", sourceClass: "Open catalog metadata", date: "2020-01-01", relation: "supports" as const },
              ],
            }),
          ].map((v, i) => (
            <li key={i}>
              <strong>{v.status.replaceAll("-", " ")}:</strong> {v.independentSupports} of{" "}
              {v.needed} independent sources, classes {v.classes.join(", ") || "none"}
              {v.stale.length ? `, ${v.stale.length} stale flagged` : ""}. {v.explanation}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 border-t border-foreground pt-6">
        <h2 className="text-2xl font-semibold">Rate as</h2>
        <p className="mt-2 text-base text-muted-foreground">
          In the public version your perspective comes from your rating history, not a dropdown.
          Here you pick it so you can see diverse agreement work.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {PERSPECTIVES.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={perspective === p}
              onClick={() => setPerspective(p)}
              className={`min-h-11 border px-3 py-2 capitalize ${perspective === p ? "border-foreground font-semibold" : "border-border"}`}
            >
              {p}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-12 border-t border-foreground pt-6">
        <h2 className="text-2xl font-semibold">Notes and moderation queue</h2>
        <p className="mt-2 text-base text-muted-foreground">
          Riskiest first: disputes and corrections before context, thin agreement before settled
          notes. Moderators see this order, with right of reply and appeals beside it.
        </p>
        <div className="mt-4 divide-y divide-border">
          {moderationQueue(notes).map((note) => {
            const s = noteStatus(note);
            const current = note.versions[note.versions.length - 1]!;
            const previous = note.versions[note.versions.length - 2];
            return (
              <div key={note.id} className="py-5">
                <p className="text-sm uppercase tracking-wide text-muted-foreground">
                  {note.kind.replaceAll("-", " ")}
                  {note.demo ? " · demo note" : ""} · {s.status.replaceAll("-", " ")}
                </p>
                <h3 className="mt-1 text-xl font-semibold">{note.subject}</h3>
                <p className="mt-2 text-lg leading-relaxed">{current.text}</p>
                <p className="mt-2 text-base">
                  Source:{" "}
                  <a
                    className="text-[#c2185b] underline underline-offset-4"
                    href={current.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {current.sourceUrl}
                  </a>{" "}
                  · {current.editor} · version {current.version}
                </p>
                <p className="mt-2 text-base text-muted-foreground">
                  {s.helpful} helpful, {s.notHelpful} not helpful, agreeing perspectives:{" "}
                  {s.perspectivesAgreeing.join(", ") || "none yet"}. {s.explanation}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="min-h-11 border border-border px-3 py-2"
                    onClick={() =>
                      persist(notes.map((n) => (n.id === note.id ? rateNote(n, perspective, true) : n)))
                    }
                  >
                    Helpful
                  </button>
                  <button
                    type="button"
                    className="min-h-11 border border-border px-3 py-2"
                    onClick={() =>
                      persist(notes.map((n) => (n.id === note.id ? rateNote(n, perspective, false) : n)))
                    }
                  >
                    Not helpful
                  </button>
                  <button
                    type="button"
                    className="min-h-11 border border-border px-3 py-2"
                    onClick={() => setOpenHistory(openHistory === note.id ? null : note.id)}
                  >
                    Version history ({note.versions.length})
                  </button>
                  <button
                    type="button"
                    className="min-h-11 border border-border px-3 py-2"
                    onClick={() => {
                      const next = prompt("Edit the note. History keeps the old version.");
                      if (!next) return;
                      try {
                        persist(
                          notes.map((n) =>
                            n.id === note.id
                              ? editNote(n, {
                                  text: next,
                                  sourceUrl: current.sourceUrl,
                                  editor: contributor || "Local demo editor",
                                  summary: "Edited in local demo.",
                                  at: new Date().toISOString().slice(0, 10),
                                })
                              : n,
                          ),
                        );
                      } catch (err) {
                        setErrors([err instanceof Error ? err.message : "Edit refused."]);
                      }
                    }}
                  >
                    Edit, wiki-style
                  </button>
                </div>
                {openHistory === note.id && (
                  <div className="mt-4 border-l-2 border-border pl-4">
                    {note.versions.map((v) => (
                      <p key={v.version} className="py-2 text-base">
                        <strong>Version {v.version}</strong> · {v.at} · {v.editor} · {v.summary}
                        <br />
                        {v.text}
                      </p>
                    ))}
                    {previous && (
                      <p className="py-2 text-base leading-relaxed">
                        <strong>Latest diff:</strong>{" "}
                        {diffText(previous.text, current.text).map((t, i) =>
                          t.change === "same" ? (
                            <span key={i}>{t.text} </span>
                          ) : t.change === "added" ? (
                            <ins key={i} className="bg-muted px-0.5 no-underline">
                              {t.text}{" "}
                            </ins>
                          ) : (
                            <del key={i}>{t.text} </del>
                          ),
                        )}
                      </p>
                    )}
                    <p className="py-2 text-base font-medium">If this changes a credit:</p>
                    <ul className="list-disc space-y-1 pl-6 text-base">
                      {propagationChecklist(note.subject).map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </article>
  );
}
