import { Link, createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ConfidenceBadge } from "@/components/confidence-badge";
import {
  AUTHENTICITY_STATES,
  LABEL_STATES,
  CORPUS_SEED_DATE,
  DATASET_NOTE,
  SOURCE_HIERARCHY,
  SOURCE_RULES,
  LANE_LABEL,
  LANES,
  SOURCE_CLASS_LABEL,
  formatIsoDate,
} from "@/lib/record-logic";
import { CORPUS_STATUS, LANE_COUNTS, REGION_COUNTS } from "@/lib/corpus-stats";
import type { Confidence, SourceClass } from "@/lib/record-logic";

const SOURCE_CLASSES = Object.keys(SOURCE_CLASS_LABEL) as SourceClass[];

const DESCRIPTION =
  "The source hierarchy, the state of the corpus, what the labels mean, how authenticity evidence is described, and why this tool never guesses a credit.";

export const Route = createFileRoute("/methodology")({
  head: () => ({
    meta: [
      { title: "Methodology | Culture Credit Check" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Methodology | Culture Credit Check" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Methodology,
});

const STATES: Record<Confidence, string> = {
  sourced:
    "One named source backs the credit and no other source disagrees. Only sourced credits go into the credits block you copy. Two independent source classes make a stronger check.",
  conflicting:
    "Two sources name different makers for the same role. Both claims and both sources are shown side by side. We don't pick a winner.",
  unsourced:
    "A name is attached to the role, but we couldn't trace it to a source we accept. Treat it as a lead to check, not a fact to print.",
  missing:
    "We have no name for the role at all. The role is shown as missing so the gap is visible, and it stays empty until a source turns up.",
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <details className="border-t border-border py-5">
      <summary id={id} className="cursor-pointer font-display text-2xl font-semibold">{title}</summary>
      <div className="mt-6 space-y-5 text-lg text-foreground">{children}</div>
    </details>
  );
}

function Methodology() {
  const status = CORPUS_STATUS;

  return (
    <article className="mx-auto w-full max-w-5xl px-5 sm:px-8">
      <header className="pb-6 pt-8">
        <p className="eyebrow text-muted-foreground">Methodology</p>
        <h1 className="mt-5 text-4xl font-semibold leading-[1.04] tracking-tight">
          How we check a credit
        </h1>
        <p className="mt-7 text-lg text-muted-foreground">
          The rules behind every badge, every verdict, and every credits block this tool produces.
        </p>
      </header>

      <div className="border-t border-border py-6">
        <h2 className="text-3xl font-semibold leading-tight sm:text-4xl">
          This tool never guesses a credit
        </h2>
        <p className="mt-5 text-lg text-foreground">
          If we don't have a source, we say so. We don't infer a producer from an artist's
          earlier work, fill a role from a similar release, or generate a likely name. An empty
          role stays empty.
        </p>
      </div>

      <div className="mt-2">
        <section
          aria-labelledby="hierarchy"
          className="border-t border-border py-8"
        >
          <p className="eyebrow font-semibold">Source hierarchy</p>
          <h2 id="hierarchy" className="mt-6 text-3xl font-semibold sm:text-4xl">
            How sources are weighted
          </h2>
          <div className="mt-5 space-y-5 text-lg text-foreground">
            <p>
              Sources are ranked by how much weight each kind carries, strongest first. Open
              the source beside every credit and judge it for yourself.
            </p>
            <ol className="divide-y divide-border border-t border-border text-base">
              {SOURCE_HIERARCHY.map((source, i) => (
                <li
                  key={source.name}
                  className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 py-5"
                >
                  <span className="font-display text-3xl font-semibold leading-none text-primary">{i + 1}</span>
                  <div className="min-w-0">
                    <p className="font-semibold">{source.name}</p>
                    <p className="mt-1 text-muted-foreground">{source.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <h3 className="text-2xl font-semibold">Source rules</h3>
            <ul className="list-disc space-y-3 pl-6 text-base">
              {SOURCE_RULES.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
            <h3 className="text-2xl font-semibold">Live leads</h3>
            <p className="text-base">
              When a search misses the corpus or comes back thin, we check a small allowlist of
              vetted publisher RSS feeds in real time and show dated headlines as{" "}
              <strong className="font-semibold">Live leads</strong>. A live lead is metadata only,
              title, link, source, and date, and it is never a Sourced verdict. Open it, read it,
              and corroborate it before citing. Feeds are cached, nothing is stored, no paywall is
              scraped, and social posts are never live answers.
            </p>
            <p className="border-l-2 border-foreground bg-muted px-5 py-4 text-base">
              <strong className="font-semibold">How the label works today.</strong> A credit is
              marked sourced when one accepted source backs it and no other source disagrees. Two
              independent source classes make a stronger check, and the receipt shows every source
              class on file so you can see the difference.
            </p>
          </div>
        </section>

        <Section id="data-model" title="Data model">
          <dl className="grid gap-5 text-base">
            <div>
              <dt className="font-semibold">Record</dt>
              <dd className="mt-1 text-muted-foreground">
                One record, a cultural work or a news-division institution, case, or maker, with sector, title, maker, year, type, country, region, and language where the source states them.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Claim</dt>
              <dd className="mt-1 text-muted-foreground">
                One statement that a maker filled a role. A conflicting credit holds two claims, and
                a missing entry keeps the gap visible without inventing a name.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Source</dt>
              <dd className="mt-1 text-muted-foreground">
                The evidence behind a claim, with a name, an https URL, a source class, and an
                accessed date.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Confidence state</dt>
              <dd className="mt-1 text-muted-foreground">
                The state of that claim: Sourced, Conflicting, or Missing.
              </dd>
            </div>
          </dl>
          <p>
            Every claim carries its own source and confidence state, never just the record as a
            whole. A Missing claim says so instead of carrying a fabricated source.
          </p>
        </Section>

        <Section id="corpus-and-sources" title="Corpus and sources">
          <p>
            The corpus keeps growing through daily source sweeps across every category. Counts on
            this page are computed from the records in the tool right now.
          </p>
          <p>The global corpus draws on these source classes:</p>
          <ul className="list-disc space-y-2 pl-6 text-base">
            {SOURCE_CLASSES.map((sourceClass) => (
              <li key={sourceClass}>{SOURCE_CLASS_LABEL[sourceClass]}</li>
            ))}
          </ul>
          <p>
            Performing rights registry entries are largely missing from this pass. Only one
            registry page was retrieved, so writer shares aren't confirmed yet.
          </p>
          <p>
            When a source's terms restrict reuse, we link to the original instead of copying its
            content. Every claim keeps its source name, URL, source class, and the date it was
            recorded, so you can check the claim yourself.
          </p>
          <p>
            Names appear as each source prints them. We don't merge name variants, and we don't
            carry an album-level credit down to every track.
          </p>
          <p>
            A correction requires a source URL and human review before it can change a credit.
            Use the flag on any credit to add a source or propose an edit; the flag is sent for
            review and queued on this device as pending.
          </p>
        </Section>

        <Section id="corpus-status" title="Corpus status">
          <p className="border-l-2 border-oxblood px-5 py-1 text-base text-foreground">
            <strong className="font-semibold">Re-verification pending.</strong> The sources were
            recorded on {formatIsoDate(CORPUS_SEED_DATE)}. Some database pages were read from
            search-indexed text, not the live page, so every claim gets a live check before the
            corpus is locked.
          </p>
          <p>
            These counts are computed from the records in the app right now. Missing means not
            established in the sources consulted this pass. It isn't proof that no source exists.
          </p>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-8 text-base sm:grid-cols-4">
            {[
              ["Real records", status.records],
              ["Conflict or missing cases", status.cases],
              ["Controls", status.controls],
              ["Conflicting credits", status.conflicts],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex min-w-0 flex-col justify-between border-t border-border pt-3"
              >
                <dt className="eyebrow text-muted-foreground">{label}</dt>
                <dd className="mt-3 font-display text-5xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-base text-muted-foreground">
            A case holds a conflict, a gap, a later-added credit, or a scope problem. A control is
            primarily sourced, and it's there to check that the tool doesn't raise false alarms.
          </p>
          <div className="border-t border-border pt-6">
            <h3 className="text-2xl font-semibold">Claims by confidence state</h3>
            <dl className="mt-5 flex flex-wrap gap-3">
              {LABEL_STATES.map((confidence) => (
                <div
                  key={confidence}
                  className="flex min-w-0 items-center"
                >
                  <dt className="sr-only">{confidence}</dt>
                  <dd>
                    <ConfidenceBadge confidence={confidence} count={status.claims[confidence]} />
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-muted-foreground">
              {status.totalClaims} claims in all. A conflict counts as two claims, and a missing
              role counts as one missing claim entry so the gap stays visible.
            </p>
          </div>
          <dl className="p-6 sm:p-8">
            <dt className="text-base font-semibold">Claims with an https source URL</dt>
            <dd className="mt-2 font-display text-5xl font-semibold tabular-nums">{status.sourceUrlShare}%</dd>
            <dd className="mt-2 text-base text-muted-foreground">
              {status.claimsWithSourceUrl} of {status.totalClaims} claims carry an https source
              URL. Missing claims carry no source by design.
            </dd>
          </dl>
        </Section>

        <Section id="sourcing" title="How credits are sourced today">
          <p>
            Every credit is tied to the place it was found. The source sits next to the maker's
            name on every row, with a link you can open and check yourself.
          </p>
          <p>
            Fan pages, unreferenced database fields, rumor, and social posts aren't accepted on
            their own. A name that appears only there is marked Missing.
          </p>
        </Section>

        <Section id="states" title="The three labels">
          <p>Every credit carries exactly one of four states. There are no others.</p>
          <ul className="divide-y divide-border border-t border-border text-base">
            {LABEL_STATES.map((c) => (
              <li
                key={c}
                className="grid gap-3 py-6 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-8"
              >
                <div>
                  <ConfidenceBadge confidence={c} />
                </div>
                <p className="leading-relaxed">{STATES[c]}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="authenticity" title="Authenticity evidence states">
          <p>
            When the question is how a work was made, we describe the evidence on file. We use
            five states, and they're separate from the four credit confidence states above.
          </p>
          <dl className="divide-y divide-border border-t border-border text-base">
            {AUTHENTICITY_STATES.map((state) => (
              <div
                key={state.name}
                className="grid gap-1 py-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6"
              >
                <dt className="font-semibold">{state.name}</dt>
                <dd className="text-muted-foreground">{state.detail}</dd>
              </div>
            ))}
          </dl>
          <p>
            Search like Google, cite like a journalist: related results are only legitimate news, scholarly research (check the venue), primary and official records, and open catalogs, enforced by a domain and tier allowlist before ranking. No SEO or AI content farms are shown, and a social post is a labeled lead to verify, never an answer. There are no detector scores here, and no verdict that a work is real or fake. A
            state says what the evidence shows and where it stops.
          </p>
        </Section>

        <Section id="conflicts" title="How conflicts are handled">
          <p>
            When two accepted sources disagree, we show both. Each claim appears with its own
            maker and its own source, side by side, labelled claim A and claim B. The order does
            not signal which is more likely.
          </p>
          <p>
            A conflict is settled only by a new source, not by our judgment. Until then the
            credit stays out of the credits block, and the record's verdict tells you to make a
            call first.
          </p>
        </Section>

        <Section id="verdict" title="How the verdict is reached">
          <p>The checklist on each record gives one of three plain verdicts:</p>
          <dl className="divide-y divide-border border-t border-border text-base">
            <div className="grid gap-1 py-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6">
              <dt className="font-semibold text-sourced">Sourced credits on file</dt>
              <dd className="text-muted-foreground">Every credit on the record is sourced.</dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6">
              <dt className="font-semibold text-foreground">Publish with a note</dt>
              <dd className="text-muted-foreground">
                Nothing conflicts, but at least one credit is Missing. Publish the
                sourced credits and tell readers what is unconfirmed.
              </dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6">
              <dt className="font-semibold text-conflicting">Needs a call first</dt>
              <dd className="text-muted-foreground">
                At least one credit conflicts, or nothing on the record is sourced. Phone the
                label, publisher, or maker before you publish.
              </dd>
            </div>
          </dl>
          <p>
            The verdict is a starting point. The checkboxes are yours to tick, and the decision
            to publish is yours to make.
          </p>
        </Section>

        <Section id="corrections" title="Corrections">
          <p>
            Anyone can flag a credit from its record page, the way you would flag a post. A
            missing credit invites you to add a source; a sourced or conflicting credit invites
            a correction. Either way a source link is required, three independent sources clear
            a correction, and it waits in the queue as pending review until a human has checked
            those sources. A flag never changes a credit on its own.
          </p>
          <p>
            Corrections are queued for review, and a credit changes only after its source is checked.
          </p>
        </Section>

        <Section id="device" title="What stays on your device">
          <p>
            Checklist ticks, recent checks, and saved records are kept in this browser on this
            device only, with no account and no sync. A flag you choose to send is shared for
            review and also queued here as pending. Clearing your browser data removes the
            on-device copies.
          </p>
        </Section>

        <Section id="corpus" title="About the corpus">
          <p>
            <strong className="font-semibold">{DATASET_NOTE}</strong> Every record is a real
            release, and every claim comes from the source linked beside it. Nothing was invented
            to fill a gap.
          </p>
          <p>
            The corpus is global and still being checked. Treat it as a working set, and open
            the linked source before you rely on a credit.
          </p>
          <h3 className="text-2xl font-semibold">Credits by sector</h3>
          <ul className="list-disc space-y-2 pl-6 text-base">{LANES.map(lane=><li key={lane}><span className="font-medium text-[oklch(0.34_0.10_5)]">{LANE_LABEL[lane]}:</span> <span className="font-semibold tabular-nums text-[#c2185b]">{LANE_COUNTS[lane].records.toLocaleString()}</span> <span className="text-[oklch(0.34_0.10_5)]">records,</span> <span className="font-semibold tabular-nums text-[#c2185b]">{LANE_COUNTS[lane].credits.toLocaleString()}</span> <span className="text-[oklch(0.34_0.10_5)]">credits</span></li>)}</ul>
          <h3 className="text-2xl font-semibold">Credits by region</h3>
          <ul className="list-disc space-y-2 pl-6 text-base">{Object.entries(REGION_COUNTS).sort((a,b)=>b[1]-a[1]).map(([region,count])=><li key={region}><span className="font-medium text-[oklch(0.34_0.10_5)]">{region}:</span> <span className="font-semibold tabular-nums text-[#c2185b]">{count.toLocaleString()}</span> <span className="text-[oklch(0.34_0.10_5)]">credits</span></li>)}</ul>
          <p>Credit audit, Dec 27, 2026: stratified across all sixteen sectors, 1,600 credits sampled, every sampled credit carried an https source. Imported sectors model only sourced credits, so their 0.00% missing rate is a modeling gap, not completeness. Missing and conflicting credits concentrate in curated flagship records, where gaps stay shown. Full audit: <a className="font-semibold text-[#c2185b] underline underline-offset-4" href="https://github.com/ladidaix/culture-credit-check-agpl/blob/main/docs/CREDIT-AUDIT-2026-12-27.md">CREDIT-AUDIT-2026-12-27.md</a>.</p>
          <p>Open sources include Wikidata and MusicBrainz core data under CC0, Open Library catalog metadata, and public bibliographic metadata from Bibliothèque nationale de France, Deutsche Nationalbibliothek, and the National Diet Library of Japan. No IMDb or TMDB data is used.</p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/" className="font-semibold text-[#c2185b] underline underline-offset-4">
              Go to search
            </Link>
            <Link to="/scope" className="font-semibold text-[#c2185b] underline underline-offset-4">
              What this tool covers
            </Link>
          </p>
        </Section>
      </div>
    </article>
  );
}
