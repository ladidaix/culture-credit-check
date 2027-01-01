import { Link, createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { APP_NAME, APP_SUBTITLE } from "@/lib/app-meta";
import { CULTURE_DIVISION_NOTE, SCOPE_FIELDS } from "@/lib/scope";
import { cn } from "@/lib/utils";

const TITLE = `Scope | ${APP_NAME}`;
const DESCRIPTION =
  "What Culture Credit Check covers and what it doesn't: twenty-five sectors and counting, culture first, local and international as geographic hubs, global sources, and non-goals.";

export const Route = createFileRoute("/scope")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Scope,
});

const NON_GOALS = [
  "No accounts, sign-in, or payments.",
  "No ratings, reviews, or social feed.",
  "No guessed credits. A gap stays a gap.",
  "No detector scores, and no verdict that a work is real or fake.",
  "No copying of sources whose terms restrict reuse. We link to them instead.",
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-border pt-10">
      <h2 id={id} className="text-3xl font-semibold sm:text-4xl">
        {title}
      </h2>
      <div className="mt-6 space-y-5 text-lg text-foreground">{children}</div>
    </section>
  );
}

function Scope() {
  return (
    <article className="mx-auto w-full max-w-3xl px-5 sm:px-8">
      <header className="pb-6 pt-8 ">
        <p className="eyebrow text-muted-foreground">Scope</p>
        <h1 className="mt-5 text-4xl font-semibold leading-[1.04] tracking-tight">
          What this tool covers
        </h1>
        <p className="mt-7 text-lg text-muted-foreground">
          {APP_SUBTITLE}. Music is the flagship. Twenty-five sectors and counting are live, culture first, each with at most eight named subsectors. Local and international are geographic hubs across sectors, not sectors of their own. Astrology sits inside philosophy, religion, and spirituality as sourced belief and practice, not verified fact.
        </p>
      </header>

      <div className="space-y-8">
        <Section id="fields" title="Sectors, in order">
          <p className="text-muted-foreground">{CULTURE_DIVISION_NOTE}</p>
          <ol className="divide-y divide-border border-y border-border text-base">
            {SCOPE_FIELDS.map((field) => (
              <li
                key={field.name}
                className="grid gap-x-8 gap-y-2 py-6 sm:grid-cols-[13rem_minmax(0,1fr)]"
              >
                <p className={cn("eyebrow flex items-center gap-2 sm:pt-1.5", field.live ? "text-sourced" : "text-muted-foreground")}>
                  {field.live ? (
                    <span aria-hidden className="size-2 rounded-full bg-sourced" />
                  ) : null}
                  {field.status}
                </p>
                <div className="min-w-0">
                  <p className="font-display text-2xl font-semibold">{field.name}</p>
                  <p className="mt-2 text-muted-foreground">{field.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="non-goals" title="What we won't build">
          <ul className="list-disc space-y-3 pl-6 text-base">
            {NON_GOALS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Section>

        <Section id="separation" title="Separate project">
          <p>
            {APP_NAME} is its own project. It shares no data, no code, and no verdicts with any other project.
          </p>
          <p>
            A verdict here comes only from the sources listed on the record. Nothing from another project feeds it, and nothing here feeds them.
          </p>
        </Section>

        <Section id="method" title="How the checks work">
          <p>
            The source rules, the confidence states, and the state of the corpus are on the
            methodology page.
          </p>
          <p>
            <Link to="/methodology" className="font-semibold text-[#c2185b] underline underline-offset-4">
              Read the methodology
            </Link>
          </p>
        </Section>
      </div>
    </article>
  );
}
