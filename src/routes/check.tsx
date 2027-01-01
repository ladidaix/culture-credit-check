import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { APP_NAME } from "@/lib/app-meta";
import { TIER_LABEL } from "@/lib/source-check";
import type { SourceCheck } from "@/lib/source-check";
import { checkSourceLinkServer } from "@/lib/source-check-server";
const TITLE=`Check a source link | ${APP_NAME}`;
export const Route=createFileRoute("/check")({validateSearch:(search:Record<string,unknown>):{url?:string;claim?:string}=>{const out:{url?:string;claim?:string}={};if(typeof search["url"]==="string")out.url=search["url"];if(typeof search["claim"]==="string")out.claim=search["claim"];return out;},head:()=>({meta:[{title:TITLE},{name:"description",content:"Paste a source or social post link and the claim you want to publish. Get publisher, date, author or account, claim match, source class, archive, authenticity evidence, verdict, and a copy-ready receipt."}]}),component:Check});
function Check(){
 const search=Route.useSearch();
 const [url,setUrl]=useState(search.url??"");const [claim,setClaim]=useState(search.claim??"");const [result,setResult]=useState<SourceCheck|null>(null);const [error,setError]=useState("");const [busy,setBusy]=useState(false);const [copied,setCopied]=useState(false);
 async function run(nextUrl=url,nextClaim=claim){setBusy(true);setError("");setCopied(false);try{setResult(await checkSourceLinkServer({data:{url:nextUrl,claim:nextClaim}}));}catch(e){setError(e instanceof Error?e.message:"Could not check that link.");}finally{setBusy(false);}}
 const autoRan=useRef(false);
 useEffect(()=>{if(search.url&&!autoRan.current){autoRan.current=true;void run(search.url,search.claim??"");}},[search.url,search.claim]);
 return <article className="mx-auto w-full max-w-3xl px-5 sm:px-8">
  <header className="pb-6 pt-8"><p className="eyebrow text-muted-foreground">Source link checker</p>
  <h1 className="mt-5 text-4xl font-semibold leading-[1.04] tracking-tight">Check a source link</h1>
  <p className="mt-7 text-lg text-muted-foreground">Paste a source or a public social post, add the claim you want to publish, and get related sources to verify in under a minute. Search like Google, cite like a journalist: related results are only legitimate news, scholarly research (check the venue), primary and official records, and open catalogs, with no SEO or AI content farms. A social post is a labeled lead to verify, never an answer, and we make no true or false judgment. Blocked links are reported honestly after real attempts.</p></header>
  <form className="space-y-5 border-y border-border py-8" onSubmit={e=>{e.preventDefault();void run();}}>
   <label className="block"><span className="eyebrow">Source or post URL</span><input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://…" type="url" required autoComplete="url" inputMode="url" aria-invalid={error?true:undefined} aria-describedby={error?"check-error":undefined} className="mt-2 min-h-12 w-full border border-input bg-background px-4 text-base"/></label>
   <label className="block"><span className="eyebrow">Claim you want to publish</span><textarea value={claim} onChange={e=>setClaim(e.target.value)} placeholder="Who made it, who originated it, or what happened?" rows={3} className="mt-2 w-full border border-input bg-background px-4 py-3 text-base"/></label>
   <button type="submit" disabled={busy} className="min-h-12 border border-foreground px-6 font-semibold disabled:opacity-50">{busy?"Checking…":"Check this source"}</button>
   {error?<p id="check-error" role="alert" className="text-oxblood">{error}</p>:null}
   <p aria-live="polite" className="sr-only">{busy?"Checking that source link.":result?"Source check complete. Results follow.":""}</p>
  </form>
  {result?<section aria-label="Source check results" className="space-y-8 py-10">
   <div><p className="eyebrow">Claim checked</p><p className="mt-2 font-display text-2xl font-semibold">{result.claim||"No claim entered"}</p><p className="mt-3 text-sm text-muted-foreground">Lead source below. Related sources to verify follow, newest valid sources first with dates prominent, older sources labeled still applicable, stale, superseded, or historical context, with missing next checks. No true or false judgment.</p><h2 className="mt-5 font-display text-2xl font-semibold">{result.meta.title||result.meta.publisher}</h2>
   <dl className="mt-6 grid gap-4 text-base sm:grid-cols-2">
    <div><dt className="eyebrow">Publisher</dt><dd>{result.meta.publisher} · {result.meta.domain}</dd></div>
    <div><dt className="eyebrow">{result.meta.platform?"Platform and account":"Author"}</dt><dd>{[result.meta.platform,result.meta.account,result.meta.author].filter(Boolean).join(" · ")||"Not found in metadata"}</dd></div>
    <div><dt className="eyebrow">Date</dt><dd>{result.meta.date||"Not found in metadata"}</dd></div>
    <div><dt className="eyebrow">Claim match</dt><dd>{result.claim?(result.matchedTerms.length?`Key terms found: ${result.matchedTerms.join(", ")}`:"No key terms matched"):"No claim entered"}</dd></div>
    <div><dt className="eyebrow">News division</dt><dd>{result.divisions.length?result.divisions.map(d=>d.division).join(" · "):"Not detected yet"}</dd></div>
    <div><dt className="eyebrow">Timeliness</dt><dd>{result.timeliness}</dd></div>
    <div><dt className="eyebrow">Related-source counts</dt><dd>{result.relatedCounts.total} total · {result.relatedCounts.supports} supports · {result.relatedCounts.context} context</dd></div>
    <div><dt className="eyebrow">Source class</dt><dd>{result.sourceClass}</dd></div>
    <div><dt className="eyebrow">Independence</dt><dd>{result.independence}</dd></div>
    <div><dt className="eyebrow">Authenticity evidence</dt><dd>{result.authenticity}</dd></div>
    <div><dt className="eyebrow">Archive and earliest located</dt><dd>{result.archivedUrl?<a className="underline" href={result.archivedUrl} target="_blank" rel="noreferrer">Archived copy</a>:"None located"}<br/>{result.earliestLocated}</dd></div>
   </dl></div>
   {result.relatedSources.length?<div className="border-y border-border py-4"><h3 className="font-display text-2xl font-semibold">Related sources to verify</h3><ol className="mt-3 list-decimal space-y-3 pl-5">{result.relatedSources.map(r=><li key={r.url+r.title}><strong>{r.date||"Date not found"} · {r.currency} · {r.tier?TIER_LABEL[r.tier]:r.sourceClass}</strong><br/><a className="underline" href={r.url} target="_blank" rel="noreferrer">{r.title}</a> · {r.publisher} · {r.sourceClass} · {r.relation}<br/><span className="text-sm text-muted-foreground">{r.note}</span></li>)}</ol></div>:null}
   <div className="border-y border-border py-4"><h3 className="font-display text-2xl font-semibold">Missing next checks</h3><ul className="mt-3 list-disc space-y-2 pl-5">{result.missingNextChecks.map(c=><li key={c}>{c}</li>)}</ul>{result.attempts.length?<p className="mt-3 text-sm text-muted-foreground">Attempts: {result.attempts.join("; ")}</p>:null}</div>
   <div><h3 className="font-display text-2xl font-semibold">Receipt</h3><pre className="mt-4 overflow-x-auto whitespace-pre-wrap border border-border py-5 font-sans text-sm leading-7">{result.receipt}</pre>
   <button onClick={async()=>{await navigator.clipboard.writeText(result.receipt);setCopied(true);}} className="mt-4 min-h-11 border border-input px-5 font-semibold">{copied?"Copied":"Copy receipt"}</button><span aria-live="polite" className="sr-only">{copied?"Receipt copied.":""}</span></div>
   <p className="text-sm text-muted-foreground">Safety: don't use this to identify minors or private people, and don't publish private contact details, locations, or doxxing material from a post. A platform post still needs corroboration outside the platform.</p>
  </section>:null}
 </article>;
}
