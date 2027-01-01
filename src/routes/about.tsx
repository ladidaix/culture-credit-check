import { createFileRoute, Link } from "@tanstack/react-router";
import { TOTAL_CREDITS, TOTAL_RECORDS } from "@/lib/corpus-stats";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [
    { title: "About | Culture Credit Check" },
    { name: "description", content: "Search like Google. Cite like a journalist. What Culture Credit Check is, how search works, which sources count, and how receipts work." },
  ] }),
  component: About,
});

const link = "font-semibold text-[#c2185b] underline underline-offset-4";
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="border-t border-border py-7"><h2 className="text-2xl font-semibold text-primary">{title}</h2><div className="mt-3 space-y-3 leading-relaxed">{children}</div></section>;
}

function About() {
  return (
    <article className="mx-auto w-full max-w-5xl px-5 pb-4 sm:px-8">
      <header className="pb-8 pt-8">
        <p className="eyebrow text-muted-foreground">About</p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight">Search like Google. Cite like a journalist.</h1>
        <p className="mt-4 text-lg leading-relaxed">Search anything you're about to publish and get sources you can cite, what conflicts, what is missing, and a receipt. Free, no account to read or check.</p>
      </header>
      <Section title="What this is">
        <p>One box takes a name, work, claim, trend, or link. Corpus credits show first, then related sources ranked validity first and recency second. It covers culture first, then every news division: {TOTAL_CREDITS.toLocaleString()} sourced credits across {TOTAL_RECORDS.toLocaleString()} records.</p>
        <p>On deadline: two sites name different songwriters, so you see both claims with sources and a verdict that says needs a call first. A viral health post gets current agency and scholarly (check the venue) sources, newest first. A trend gets its originator credit before you credit the loudest account.</p>
      </Section>
      <Section title="What this isn't">
        <p>It doesn't declare a post true or false, and it uses no detector scores. Social posts are labeled leads to verify, never answers. No slop, no SEO or AI content farms. Missing means no inspectable source backs a claim yet, so don't publish it as fact.</p>
      </Section>
      <Section title="Labels">
        <p><strong>Sourced</strong> means a source backs the claim. <strong>Conflicting</strong> means sources disagree, and both stay shown. <strong>Missing</strong> means claimed, no source yet. Verdicts say ready to publish, publish with a note, or needs a call first.</p>
      </Section>
      <Section title="Which sources count">
        <p>Only legitimate news, scholarly research (check the venue), primary and official records, and open catalogs. Dates and currency labels stay prominent, especially for disease and health, where current guidance outranks older work unless the older source is still applicable and labeled that way.</p>
        <p><Link to="/methodology" className={link}>Read the methodology</Link> or <Link to="/scope" className={link}>see what the tool covers</Link>.</p>
      </Section>
      <Section title="Receipts">
        <p>Every check can copy a dated receipt naming sources, conflicts, missing fields, and next checks, plus a caveated credits block that never hides a dispute. Export records as CSV or JSON from a record page.</p>
      </Section>
      <Section title="Browse the taxonomy">
        <p>Categories run from culture and arts through news, law, science, climate, business, technology, education, sports, and everyday life, with subcategories underneath. Roadmap areas are labeled where the corpus is thin.</p>
        <p><Link to="/browse" className={link}>Browse categories</Link> or <Link to="/guide" className={link}>read the newsroom guide</Link>.</p>
      </Section>
      <Section title="Open source and corrections">
        <p>Open source under AGPL-3.0-or-later. Corrections need a source, community notes need three independent sources to clear, and history never rewrites.</p>
        <p><a href="https://github.com/ladidaix/culture-credit-check-agpl" className={link}>Open source on GitHub</a> · <Link to="/notes" className={link}>Community notes</Link> · <Link to="/commons" className={link}>The commons</Link> · <Link to="/feedback" className={link}>Beta feedback</Link></p>
      </Section>
    </article>
  );
}
