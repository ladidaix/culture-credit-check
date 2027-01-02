import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { LANE_COUNTS, TOTAL_CREDITS, TOTAL_RECORDS } from "@/lib/corpus-stats";
import { TAXONOMY, TAXONOMY_FACETS, type TaxonomyNode } from "@/lib/taxonomy";

export const Route = createFileRoute("/browse")({
  head: () => ({ meta: [
    { title: "Browse categories | Culture Credit Check" },
    { name: "description", content: "Browse Culture Credit Check across twenty-five sectors and counting, each with twelve subsectors, plus local and international geographic hubs." },
  ] }),
  component: Browse,
});

function matches(node: TaxonomyNode, q: string): boolean {
  return node.label.toLowerCase().includes(q) || (node.children ?? []).some((c) => matches(c, q));
}

function Browse() {
  const [path, setPath] = useState<TaxonomyNode[]>([]);
  const [query, setQuery] = useState("");
  const current = path[path.length - 1];
  const nodes = current?.children ?? TAXONOMY;
  const q = query.trim().toLowerCase();
  const visible = useMemo(() => q ? nodes.filter((node) => matches(node, q)) : nodes, [nodes, q]);
  return (
    <article className="mx-auto w-full max-w-5xl px-5 pb-4 sm:px-8">
      <header className="pb-6 pt-8">
        <p className="eyebrow">Browse</p>
        <h1 className="mt-3 text-4xl font-semibold">Categories</h1>
        <p className="mt-3 text-muted-foreground">{TOTAL_CREDITS.toLocaleString()} sourced credits across {TOTAL_RECORDS.toLocaleString()} records. Counts appear only where the corpus supports them. Roadmap categories are labeled honestly.</p>
      </header>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 border-y-2 border-[#f3c6d8] py-3 text-sm">
        <button type="button" className="min-h-11 font-semibold text-[#c2185b] underline decoration-[#e84393] underline-offset-4 hover:text-[#c2185b]" onClick={() => setPath([])}>All categories</button>
        {path.map((node, i) => (
          <span key={node.label} className="flex items-center gap-2">
            <span aria-hidden>/</span>
            <button type="button" className="min-h-11 font-semibold text-[#c2185b] underline decoration-[#e84393] underline-offset-4 hover:text-[#c2185b]" onClick={() => setPath(path.slice(0, i + 1))}>{node.label}</button>
          </span>
        ))}
        {path.length ? <button type="button" className="ml-auto min-h-11 font-semibold text-[#c2185b] underline decoration-[#e84393] underline-offset-4 hover:text-[#c2185b]" onClick={() => setPath(path.slice(0, -1))}>Back</button> : null}
      </nav>
      <label className="mt-5 block text-sm font-semibold" htmlFor="browse-search">Search within browse</label>
      <input id="browse-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try vaccines, songwriters, courts, fashion" className="mt-2 h-12 w-full border border-foreground bg-transparent px-3 text-base focus:border-[#c2185b] focus:outline-2 focus:outline-[#e84393]" />
      <ul className="mt-4 divide-y divide-[#f3c6d8] border-y-2 border-[#f3c6d8]">
        {visible.map((node) => {
          const counts = node.lane ? LANE_COUNTS[node.lane] : undefined;
          return (
            <li key={node.label} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-l-4 border-transparent py-2 pl-3 transition-colors hover:border-[#e84393] hover:bg-[#fff5f9]">
              {node.children?.length ? (
                <button type="button" className="min-h-11 text-left text-lg font-semibold text-[#c2185b] underline-offset-4 hover:text-[#c2185b] hover:underline hover:decoration-[#e84393] hover:decoration-2" onClick={() => { setPath([...path, node]); setQuery(""); }}>{node.label}</button>
              ) : (
                <Link to="/" search={{ q: node.label }} className="inline-flex min-h-11 items-center text-lg font-semibold text-[#c2185b] underline-offset-4 hover:text-[#c2185b] hover:underline hover:decoration-[#e84393] hover:decoration-2">{node.label}</Link>
              )}
              {counts ? <span className="count-contrast text-sm tabular-nums"><span className="font-semibold tabular-nums text-[#c2185b]">{counts.credits.toLocaleString()}</span> <span className="font-medium text-[oklch(0.34_0.10_5)]">credits ·</span> <span className="font-semibold tabular-nums text-[#c2185b]">{counts.records.toLocaleString()}</span> <span className="font-medium text-[oklch(0.34_0.10_5)]">records</span></span> : null}
              {node.hub ? <span className="text-sm font-semibold text-[#c2185b]">Geographic hub, not a sector</span> : null}
              {node.roadmap ? <span className="text-sm font-semibold text-accent-foreground">Roadmap, corpus thin</span> : null}
              {node.children?.length ? <span className="text-sm text-muted-foreground">{node.children.length} subcategories</span> : null}
            </li>
          );
        })}
      </ul>
      <section aria-label="Facets" className="mt-8 border-t-2 border-[#f3c6d8] pt-5"><h2 className="text-2xl font-semibold">Narrow like Google, cite like a journalist</h2><p className="mt-2 text-muted-foreground">Facets layer over every sector, so granularity grows without a wall of categories. Values come only from stated source fields, never guessed.</p><ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{TAXONOMY_FACETS.map((f)=>(<li key={f.label} className="border border-[#f3c6d8] p-4"><span className="font-semibold">{f.label}</span><span className="mt-1 block text-sm text-muted-foreground">{f.note}</span></li>))}</ul></section><p role="status" className="sr-only">{visible.length} {visible.length === 1 ? "category" : "categories"} shown</p>
      {!visible.length ? <p className="py-8 text-muted-foreground">No category matches. Try a shorter word, or search the whole tool from the homepage.</p> : null}
    </article>
  );
}
