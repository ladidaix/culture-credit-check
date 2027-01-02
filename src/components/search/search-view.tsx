import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bookmark, BookmarkCheck, Check, Copy, Download, Search, X } from "lucide-react";
import { ConfidenceBadge, VERDICT_TEXT } from "@/components/confidence-badge";
import { SEARCH_INPUT_ID } from "@/components/search/search-shortcut";
import { Button } from "@/components/ui/button";
import { FilterCombobox, byLabel } from "@/components/filter-combobox";
import { formatReceiptDate } from "@/lib/app-meta";
import { copyText, downloadText } from "@/lib/download";
import { buildSavedChecksPacket, savedChecksFilename } from "@/lib/saved-checks-packet";
import {
  LABEL_STATES,
  CONFIDENCE_LABEL,
  CULTURE_LANES,
  DIVISION_LANES,
  LANE_LABEL,
  ROLES,
  countByConfidence,
  describeSearch,
  getVerdict,
  oxfordJoin,
} from "@/lib/record-logic";
import type { MusicRecord, SearchResult } from "@/lib/record-logic";
import { searchKeyAction } from "@/lib/search-keys";
import { TIER_LABEL } from "@/lib/source-check";
import type { ClaimSearch } from "@/lib/source-check";
import { searchClaimServer } from "@/lib/source-check-server";
import { liveNewsServer } from "@/lib/live-news-server";
import type { LiveNewsResult } from "@/lib/live-news";
import { fetchClosest, fetchSuggestions } from "@/lib/suggestions";
import type { Suggestion } from "@/lib/search-rank";
import { getRecordsByIdsServer, homepageExamplesServer, searchRecordsServer } from "@/lib/corpus-server";
import { LANE_COUNTS, TOTAL_CREDITS, TOTAL_RECORDS } from "@/lib/corpus-stats";
import { useSessionStore } from "@/lib/session-store";
import { cn } from "@/lib/utils";

const chip = "inline-flex min-h-11 items-center gap-2 border-b border-transparent px-1 text-sm font-medium [font-variant:small-caps]";
const chipOff = "text-foreground hover:text-primary";
const chipOn = "border-foreground font-semibold text-foreground";
const textButton =
  "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#c2185b] underline underline-offset-4";
const kbd = "border border-border px-1.5 py-0.5 text-xs font-medium text-foreground";
const legend = "eyebrow text-muted-foreground";

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export function SearchView({
  q,
  roles,
  confidences,
  onChange,
}: {
  q: string;
  roles: string[];
  confidences: string[];
  onChange: (q: string, roles: string[], confidences: string[]) => void;
}) {
  const navigate = useNavigate({ from: "/" });
  const [text, setText] = useState(q);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [lanes,setLanes]=useState<string[]>([]);
  const [claimResult,setClaimResult]=useState<ClaimSearch|null>(null);
  const [claimBusy,setClaimBusy]=useState(false);
  const [claimError,setClaimError]=useState("");
  const [receiptCopied,setReceiptCopied]=useState(false);
  const [liveResult,setLiveResult]=useState<LiveNewsResult|null>(null);
  const [liveBusy,setLiveBusy]=useState(false);
  const [liveReceiptCopied,setLiveReceiptCopied]=useState(false);
  const livePulledFor=useRef("");
  const [tierFilter,setTierFilter]=useState("");
  const [dateFilter,setDateFilter]=useState("");
  const [exampleOffset,setExampleOffset]=useState(0);
  const [showAdvanced,setShowAdvanced]=useState(false);
  const [exactPhrase,setExactPhrase]=useState("");
  const [fromYear,setFromYear]=useState("");
  const [toYear,setToYear]=useState("");
  const [excludeTerms,setExcludeTerms]=useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  // Recent searches live in this browser only (localStorage). They are
  // never sent anywhere; saved checks keep their own clear control below.
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [showRecent, setShowRecent] = useState(false);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("ccc-recent-searches");
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setRecentSearches(parsed.filter((v): v is string => typeof v === "string").slice(0, 8));
    } catch { setRecentSearches([]); }
  }, []);
  const rememberSearch = (value: string) => {
    setRecentSearches((prev) => {
      const next = [value, ...prev.filter((v) => v.toLowerCase() !== value.toLowerCase())].slice(0, 8);
      try { window.localStorage.setItem("ccc-recent-searches", JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
  };
  const clearRecentSearches = () => {
    setRecentSearches([]);
    try { window.localStorage.removeItem("ccc-recent-searches"); } catch { /* private mode */ }
  };
  // Instant typeahead from the prebuilt suggestion index: record
  // titles and makers, one small shard per query prefix.
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [suggestionIndex, setSuggestionIndex] = useState(-1);
  const [suggestionsDismissed, setSuggestionsDismissed] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [closest, setClosest] = useState<Suggestion[]>([]);
  useEffect(() => {
    const value = text.trim();
    setSuggestionIndex(-1);
    setSuggestionsDismissed(false);
    if (value.length < 2 || /^https?:\/\/\S+$/i.test(value)) {
      setSuggestions([]);
      return;
    }
    let live = true;
    const timer = setTimeout(() => {
      fetchSuggestions(value)
        .then((found) => { if (live) setSuggestions(found); })
        .catch(() => { if (live) setSuggestions([]); });
    }, 120);
    return () => { live = false; clearTimeout(timer); };
  }, [text]);
  const isLink = /^https?:\/\/\S+$/i.test(text.trim());
  const runUnifiedSearch = async () => {
    const value = text.trim();
    if (!value) return;
    rememberSearch(value); setShowRecent(false);
    if (/^https?:\/\/\S+$/i.test(value)) {
      void navigate({ to: "/check", search: { url: value } });
      return;
    }
    setClaimBusy(true); setClaimError(""); setReceiptCopied(false);
    try { setClaimResult(await searchClaimServer({ data: { claim: value } })); }
    catch (e) { setClaimError(e instanceof Error ? e.message : "Could not search sources for that claim."); }
    finally { setClaimBusy(false); }
  };

  const [results, setResults] = useState<SearchResult[]>([]);
  const [resultTotal, setResultTotal] = useState(0);
  const [facetCounts, setFacetCounts] = useState<Record<string, number>>({ sourced: 0, conflicting: 0, missing: 0 });
  const [examples, setExamples] = useState<{ record: MusicRecord; annotation: string }[]>([]);
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    void homepageExamplesServer().then(setExamples).catch(() => setExamples([]));
  }, []);
  useEffect(() => {
    let live = true;
    setSearching(true);
    const timer = setTimeout(() => {
      searchRecordsServer({ data: { q: text, roles, confidences, lanes } })
        .then((r) => {
          if (!live) return;
          setResults(r.results);
          setResultTotal(r.total);
          setFacetCounts(r.facetCounts as Record<string, number>);
        })
        .catch(() => { if (live) { setResults([]); setResultTotal(0); } })
        .finally(() => { if (live) setSearching(false); });
    }, 250);
    return () => { live = false; clearTimeout(timer); };
  }, [text, roles, confidences, lanes]);
  // Zero results never dead-end: closest corpus labels by spelling,
  // labeled as near spellings to try, never as matches.
  useEffect(() => {
    const value = text.trim();
    if (!value || searching || resultTotal !== 0 || /^https?:\/\/\S+$/i.test(value)) {
      setClosest([]);
      return;
    }
    let live = true;
    fetchClosest(value)
      .then((found) => { if (live) setClosest(found); })
      .catch(() => { if (live) setClosest([]); });
    return () => { live = false; };
  }, [text, searching, resultTotal]);
  // Real-time thin slice: when the corpus misses or comes back thin,
  // pull dated headlines from vetted publisher feeds. Live leads are
  // never Sourced verdicts. One pull per settled query.
  useEffect(() => {
    const value = text.trim();
    if (!value || value.length < 3 || searching || resultTotal >= 5 || /^https?:\/\/\S+$/i.test(value)) return;
    if (livePulledFor.current === value.toLowerCase()) return;
    let live = true;
    const timer = setTimeout(() => {
      livePulledFor.current = value.toLowerCase();
      setLiveBusy(true); setLiveReceiptCopied(false);
      liveNewsServer({ data: { query: value } })
        .then((r) => { if (live) setLiveResult(r); })
        .catch(() => { if (live) setLiveResult(null); })
        .finally(() => { if (live) setLiveBusy(false); });
    }, 900);
    return () => { live = false; clearTimeout(timer); };
  }, [text, searching, resultTotal]);
  const hasText = text.trim() !== "";
  const hasChips = roles.length > 0 || confidences.length > 0;
  const hasFilters = hasText || hasChips;
  const idle = !hasFilters && !lanes.length && !claimResult && !claimBusy;
  const rotatingExamples = examples.length ? [0,1,2].map((i) => examples[(exampleOffset + i) % examples.length]!).filter(Boolean) : [];
  const displayed: SearchResult[] = hasFilters || lanes.length
    ? results
    : rotatingExamples.map((e) => ({ record: e.record, matchedMakers: [] }));
  const highlight = highlightId ? displayed.findIndex((r) => r.record.id === highlightId) : -1;
  const highlighted = highlight >= 0 ? displayed[highlight] : undefined;
  const searched = describeSearch({ q: text, roles, confidences });
  useEffect(() => { if (!idle && text) inputRef.current?.focus(); }, [idle]);

  const setQuery = (value: string) => {
    setText(value);
    setHighlightId(null);
    onChange(value, roles, confidences);
  };
  const clearAll = () => {
    setText("");
    setHighlightId(null);
    onChange("", [], []);
  };
  const suggestionsOpen =
    inputFocused && !suggestionsDismissed && suggestions.length > 0 && hasText && !isLink;
  const selectSuggestion = (suggestion: Suggestion) => {
    setSuggestionsDismissed(true);
    setSuggestionIndex(-1);
    if (suggestion.kind === "title" && suggestion.recordId) {
      rememberSearch(suggestion.label);
      void navigate({
        to: "/",
        search: (prev) => ({ ...prev, record: suggestion.recordId, demo: undefined }),
        replace: true,
      });
      return;
    }
    setQuery(suggestion.label);
    inputRef.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (suggestionsOpen) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSuggestionIndex((i) => Math.min(i + 1, suggestions.length - 1));
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setSuggestionIndex((i) => Math.max(i - 1, -1));
        return;
      }
      if (event.key === "Enter" && suggestionIndex >= 0) {
        const picked = suggestions[suggestionIndex];
        if (picked) {
          event.preventDefault();
          selectSuggestion(picked);
          return;
        }
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setSuggestionsDismissed(true);
        setSuggestionIndex(-1);
        return;
      }
    }
    const action = searchKeyAction(event.key, { highlight, count: displayed.length, hasText });
    if (action.type === "none") return;
    event.preventDefault();
    switch (action.type) {
      case "highlight":
        setHighlightId(displayed[action.index]?.record.id ?? null);
        break;
      case "open": {
        const target = displayed[action.index];
        if (target) {
          void navigate({
            to: "/",
            search: (prev) => ({ ...prev, record: target.record.id, demo: undefined }),
            replace: true,
          });
        }
        break;
      }
      case "clear-highlight":
        setHighlightId(null);
        break;
      case "clear-text":
        setQuery("");
        break;
      case "blur":
        inputRef.current?.blur();
        break;
    }
  };

  const searchForm = (large: boolean) => (
    <form role="search" className="relative w-full" onSubmit={(e) => { e.preventDefault(); void runUnifiedSearch(); }}>
      <label htmlFor={SEARCH_INPUT_ID} className="sr-only">Search anything you are about to publish</label>
      <div className="flex w-full items-stretch border-2 border-foreground bg-background focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#e84393]">
        <Search aria-hidden className="ml-3 size-6 shrink-0 self-center text-muted-foreground" />
        <input ref={inputRef} id={SEARCH_INPUT_ID} type="search" autoComplete="off" spellCheck={false}
          role="combobox" aria-expanded={suggestionsOpen} aria-controls="search-suggestions" aria-autocomplete="list"
          aria-activedescendant={suggestionsOpen && suggestionIndex >= 0 ? `search-suggestion-${suggestionIndex}` : undefined}
          aria-label="Search anything you are about to publish" placeholder="Name, work, claim, trend, or link" aria-describedby="search-hint" aria-keyshortcuts="/ Control+K Meta+K"
          value={text} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKeyDown} onFocus={() => { setShowRecent(true); setInputFocused(true); }} onBlur={() => setTimeout(() => { setShowRecent(false); setInputFocused(false); }, 150)}
          className={cn("min-w-0 flex-1 bg-transparent px-2 sm:px-3 text-base text-foreground placeholder:text-[12.5px] placeholder:text-muted-foreground sm:placeholder:text-base [&::-webkit-search-cancel-button]:appearance-none", large ? "h-14" : "h-12")} />
        {hasText ? <button type="button" aria-label="Clear search text" onClick={() => { setQuery(""); inputRef.current?.focus(); }} className="grid w-11 shrink-0 place-items-center text-muted-foreground hover:text-foreground"><X aria-hidden className="size-5" /></button> : null}
        <button type="submit" disabled={claimBusy || !hasText} className="min-h-11 shrink-0 bg-[#c2185b] px-3 font-semibold text-white transition-colors hover:bg-primary disabled:cursor-default sm:px-6">
          {claimBusy ? "Searching…" : isLink ? "Check link" : "Search"}
        </button>
      </div>
      {showRecent && recentSearches.length && !hasText ? (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 border border-border bg-background text-left shadow-md" role="group" aria-label="Recent searches">
          <p className="px-3 pt-2 text-xs font-semibold text-muted-foreground">Recent searches, kept in this browser only. Nothing leaves your device.</p>
          <ul>
            {recentSearches.map((term) => (
              <li key={term}>
                <button type="button" className="flex min-h-11 w-full items-center px-3 text-left text-sm hover:bg-accent" onMouseDown={(e) => { e.preventDefault(); setQuery(term); setShowRecent(false); inputRef.current?.focus(); }}>{term}</button>
              </li>
            ))}
          </ul>
          <button type="button" className="min-h-11 px-3 text-sm font-semibold text-[#c2185b] underline underline-offset-4" onMouseDown={(e) => { e.preventDefault(); clearRecentSearches(); }}>Clear recent searches</button>
        </div>
      ) : null}
      {suggestionsOpen ? (
        <ul id="search-suggestions" role="listbox" aria-label="Suggestions from the corpus"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-[min(24rem,70dvh)] overflow-y-auto border border-border bg-background text-left shadow-md">
          {suggestions.map((suggestion, i) => (
            <li key={`${suggestion.kind}-${suggestion.label}-${suggestion.recordId}`}
              id={`search-suggestion-${i}`} role="option" aria-selected={i === suggestionIndex}>
              <button type="button" tabIndex={-1}
                className={cn("flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent", i === suggestionIndex && "bg-accent")}
                onMouseDown={(e) => { e.preventDefault(); selectSuggestion(suggestion); }}
                onMouseEnter={() => setSuggestionIndex(i)}>
                <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{suggestion.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {suggestion.kind === "title" ? "Record" : "Maker"}{suggestion.subtitle ? ` · ${suggestion.subtitle}` : ""}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p id="search-hint" className="sr-only">Press slash or Control K to search. Suggestions appear as you type. Arrow keys move through suggestions, examples, and results. Enter opens or searches sources.</p>
      <p className="sr-only" aria-live="polite" data-testid="highlight-status">{highlighted ? `${highlighted.record.title} by ${highlighted.record.artist}, result ${highlight + 1} of ${idle ? displayed.length : resultTotal.toLocaleString()}. Press Enter to open.` : ""}</p>
    </form>
  );

  const sectorOptions = [{ value: "", label: "All sectors" }, ...[...CULTURE_LANES, ...DIVISION_LANES].map((lane) => ({ value: lane, label: `${LANE_LABEL[lane]} (${LANE_COUNTS[lane].credits.toLocaleString()})` })).sort(byLabel)];
  const roleOptions = [{ value: "", label: "All roles" }, ...ROLES.map((role) => ({ value: role, label: role })).sort(byLabel)];
  const tierOptions = [{ value: "", label: "All tiers" }, ...Object.entries(TIER_LABEL).map(([value, label]) => ({ value, label })).sort(byLabel)];
  const labelOptions = [{ value: "", label: "All labels" }, ...LABEL_STATES.map((c) => ({ value: c, label: `${CONFIDENCE_LABEL[c]} (${(facetCounts[c] ?? 0).toLocaleString()})` })).sort(byLabel)];
  const advancedPanel = showAdvanced ? (
    <div className="mt-3 w-full border border-border p-4 text-left" aria-label="Advanced search">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">Exact phrase<input aria-label="Exact phrase" value={exactPhrase} onChange={(e)=>setExactPhrase(e.target.value)} placeholder="Exact words, in order" className="mt-1 min-h-11 w-full border border-input bg-background px-2 font-normal" /></label>
        <label className="text-sm font-semibold">Exclude terms<input aria-label="Exclude terms" value={excludeTerms} onChange={(e)=>setExcludeTerms(e.target.value)} placeholder="Comma separated" className="mt-1 min-h-11 w-full border border-input bg-background px-2 font-normal" /></label>
        <label className="text-sm font-semibold">From year<input aria-label="From year" inputMode="numeric" value={fromYear} onChange={(e)=>setFromYear(e.target.value.replace(/[^0-9]/g,""))} placeholder="2016" className="mt-1 min-h-11 w-full border border-input bg-background px-2 font-normal" /></label>
        <label className="text-sm font-semibold">To year<input aria-label="To year" inputMode="numeric" value={toYear} onChange={(e)=>setToYear(e.target.value.replace(/[^0-9]/g,""))} placeholder="2026" className="mt-1 min-h-11 w-full border border-input bg-background px-2 font-normal" /></label>
        <label className="text-sm font-semibold">Sector<FilterCombobox ariaLabel="Advanced sector" className="mt-1 min-h-11 w-full border border-input bg-background px-2 font-normal" value={lanes[0] ?? ""} options={sectorOptions} onChange={(v)=>setLanes(v?[v]:[])} /></label>
        <label className="text-sm font-semibold">Role<FilterCombobox ariaLabel="Advanced role" className="mt-1 min-h-11 w-full border border-input bg-background px-2 font-normal" value={roles[0] ?? ""} options={roleOptions} onChange={(v)=>onChange(text,v?[v]:[],confidences)} /></label>
        <label className="text-sm font-semibold">Source tier<FilterCombobox ariaLabel="Advanced source tier" className="mt-1 min-h-11 w-full border border-input bg-background px-2 font-normal" value={tierFilter} options={tierOptions} onChange={setTierFilter} /></label>
        <label className="text-sm font-semibold">Label<FilterCombobox ariaLabel="Advanced label" className="mt-1 min-h-11 w-full border border-input bg-background px-2 font-normal" value={confidences[0] ?? ""} options={labelOptions} onChange={(v)=>onChange(text,roles,v?[v]:[])} /></label>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Exact phrase, years, and excluded terms narrow the credit records. Sector, role, tier, and label narrow records and sources.</p>
    </div>
  ) : null;
  const advancedToggle = (<button type="button" aria-expanded={showAdvanced} onClick={()=>setShowAdvanced(v=>!v)} className="inline-flex min-h-11 items-center font-semibold text-[#c2185b] underline underline-offset-4">{showAdvanced?"Hide advanced search":"Advanced search"}</button>);

  if (idle) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-0px)] w-full max-w-7xl flex-col px-5 sm:px-8">
        <div className="flex items-center justify-between gap-4 py-3 text-sm">
          <nav aria-label="Main" className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:gap-x-6">
            <Link to="/about" className="inline-flex min-h-11 items-center font-medium hover:text-primary">About</Link>
            <Link to="/browse" className="inline-flex min-h-11 items-center font-medium hover:text-primary">Browse</Link>
            <Link to="/methodology" className="inline-flex min-h-11 items-center font-medium hover:text-primary">Sources</Link>
          </nav>
          <a href="https://github.com/ladidaix/culture-credit-check" className="inline-flex min-h-11 items-center whitespace-nowrap font-medium hover:text-primary">GitHub</a>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center pb-10 pt-6 text-center">
          <img src="/logo.webp?v=ccc3" alt="" width={84} height={84} className="h-[84px] w-[84px]" />
          <h1 className="mt-5 whitespace-nowrap font-display text-[clamp(1.65rem,8.6vw,3.75rem)] font-semibold leading-none text-primary">Culture Credit Check</h1>
          <p className="mt-3 text-base font-medium text-[#c2185b] sm:text-lg">Search like Google. Cite like a journalist.</p>
          <div className="mt-7 w-full max-w-2xl">{searchForm(true)}<div className="mt-1 flex flex-wrap items-center justify-center gap-x-5">{advancedToggle}</div>{advancedPanel}</div>
          <Link to="/about" className="mt-4 inline-flex min-h-11 items-center font-semibold text-[#c2185b] underline decoration-[#e84393] decoration-2 underline-offset-4">Learn more about Culture Credit Check</Link>
          {rotatingExamples.length ? (
            <p className="mt-1 flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0 text-sm text-muted-foreground">
              <span>Try:</span>
              {rotatingExamples.map((e) => (
                <button key={e.record.id} type="button" className="inline-flex min-h-11 items-center font-medium text-[#c2185b] underline-offset-4 hover:text-[#c2185b] hover:underline hover:decoration-[#e84393]" onClick={() => setQuery(e.record.title)}>{e.record.title}</button>
              ))}
              <button type="button" aria-label="More examples" className="inline-flex min-h-11 items-center font-medium text-[#c2185b] underline-offset-4 hover:text-[#c2185b] hover:underline hover:decoration-[#e84393]" onClick={() => setExampleOffset((v) => v + 3)}>More</button>
            </p>
          ) : null}
        </div>
        <footer className="border-t border-[#e84393]/40 py-3 text-[13px] sm:text-sm">
          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-between sm:gap-x-6">
            <Link to="/about" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-primary">About</Link>
            <Link to="/methodology" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-primary">Methodology</Link>
            <Link to="/methodology" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-primary">Sources</Link>
            <Link to="/browse" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-primary">Browse</Link>
            <a href="https://github.com/ladidaix/culture-credit-check" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-primary">GitHub</a>
            <span aria-hidden="true" className="w-full sm:hidden" />
            <Link to="/commons" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-primary">Open source</Link>
            <Link to="/accessibility" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-primary">Accessibility</Link>
            <Link to="/privacy" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-primary">Privacy</Link>
          </nav>
          <p className="mx-auto max-w-none pb-1 text-center text-xs text-muted-foreground">{TOTAL_CREDITS.toLocaleString()} sourced credits across {TOTAL_RECORDS.toLocaleString()} records. Free, no account necessary.</p>
        </footer>
      </div>
    );
  }

  const foldQ=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const advancedResults=results.filter((r)=>{
    const hay=foldQ(`${r.record.title} ${r.record.artist} ${r.matchedMakers.join(" ")}`);
    if(exactPhrase&&!hay.includes(foldQ(exactPhrase.trim())))return false;
    if(fromYear&&r.record.year<Number(fromYear))return false;
    if(toYear&&r.record.year>Number(toYear))return false;
    if(excludeTerms.split(",").map(t=>foldQ(t.trim())).filter(Boolean).some(t=>hay.includes(t)))return false;
    return true;
  });
  const related = (claimResult?.relatedSources ?? []).filter((r) =>
    (!tierFilter || r.tier === tierFilter) &&
    (!dateFilter || (dateFilter === "current" ? r.currency === "Current guidance" : dateFilter === "recent" ? ["Current guidance", "Recent"].includes(r.currency ?? "") : true)));
  const leads = related.filter((r) => r.tier === "Platform lead" || r.relation === "context" && /lead/i.test(r.note));
  const citable = related.filter((r) => !leads.includes(r));
  const facetSelect = "min-h-11 w-48 max-w-full border border-input bg-background px-2 text-sm font-medium";

  return (
    <div className="mx-auto w-full max-w-7xl px-5 pb-16 pt-4 sm:px-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link to="/" search={{}} className="flex min-h-11 items-center gap-2" onClick={clearAll}>
          <img src="/logo.webp?v=ccc3" alt="" width={40} height={40} className="h-10 w-10" />
          <span className="font-display text-xl font-semibold text-primary">Culture Credit Check</span>
        </Link>
        <div className="min-w-[16rem] flex-1">{searchForm(false)}<div>{advancedToggle}</div>{advancedPanel}</div>
        <nav aria-label="Main" className="flex flex-nowrap items-center gap-4 whitespace-nowrap text-sm">
          <Link to="/about" className="inline-flex min-h-11 items-center hover:text-primary">About</Link>
          <Link to="/browse" className="inline-flex min-h-11 items-center hover:text-primary">Browse</Link>
          <Link to="/check" className="inline-flex min-h-11 items-center hover:text-primary">Check a link</Link>
        </nav>
      </div>
      {claimError ? <p role="alert" className="mt-3 text-sm text-oxblood">{claimError}</p> : null}
      <p aria-live="polite" className="sr-only">{claimBusy ? "Searching sources you can cite." : claimResult ? `Sources you can cite loaded: ${related.length} related ${related.length === 1 ? "source" : "sources"}.` : ""}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-y border-border py-2" role="group" aria-label="Filters">
        <label className="text-sm font-semibold">Sector <FilterCombobox ariaLabel="Sector" className={facetSelect} value={lanes[0] ?? ""} options={sectorOptions} onChange={(v) => setLanes(v ? [v] : [])} /></label>
        <label className="text-sm font-semibold">Role <FilterCombobox ariaLabel="Role" className={facetSelect} value={roles[0] ?? ""} options={roleOptions} onChange={(v) => onChange(text, v ? [v] : [], confidences)} /></label>
        <label className="text-sm font-semibold">Source tier <FilterCombobox ariaLabel="Source tier" className={facetSelect} value={tierFilter} options={tierOptions} onChange={setTierFilter} /></label>
        <label className="text-sm font-semibold">Date <FilterCombobox ariaLabel="Date" className={facetSelect} value={dateFilter} options={[{ value: "", label: "Any date" }, { value: "current", label: "Current guidance" }, { value: "recent", label: "Current or recent" }]} onChange={setDateFilter} /></label>
        <label className="text-sm font-semibold">Label <FilterCombobox ariaLabel="Label" className={facetSelect} value={confidences.includes("missing") ? "missing" : confidences[0] ?? ""} options={labelOptions} onChange={(v) => onChange(text, roles, v === "missing" ? ["missing", "unsourced"] : v ? [v] : [])} /></label>
        <span className="sr-only">{LABEL_STATES.map((c) => <span key={c} data-testid={`count-${c}`}>{(facetCounts[c] ?? 0).toLocaleString()} {facetCounts[c] === 1 ? "record" : "records"}</span>)}</span>
        {hasFilters || lanes.length ? <button type="button" onClick={clearAll} className={textButton}><X aria-hidden className="size-3.5" />Clear all</button> : null}
      </div>

      <div className="mt-6 space-y-12">
        <section aria-labelledby="results-heading">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-foreground pb-3">
            <h1 id="results-heading" className="text-xl font-semibold">Results</h1>
            <p role="status" aria-live="polite" className="eyebrow text-muted-foreground">{searching ? "Searching…" : `${resultTotal.toLocaleString()} ${resultTotal === 1 ? "record" : "records"} found`}</p>
          </div>
          <p className="border-b border-border py-3 text-sm text-muted-foreground">Sourced means a source backs the claim. Conflicting means sources disagree. Missing means no source or no name yet, so don't publish it as fact.</p>
          {advancedResults.length === 0 && !searching ? (
            <div className="py-16" data-testid="no-results">
              <p className="border-l-4 border-[#c2185b] bg-[#fdf2f7] px-5 py-4 font-display text-4xl font-semibold">No records match yet</p>
              <p className="mt-5 max-w-md text-lg">You searched for {searched}. Nothing in the global corpus fits.</p>
              <p className="mt-2 max-w-md text-muted-foreground">That is a gap in the corpus, not proof about the claim. Missing means no inspectable source is on file yet, so do not publish it as fact.</p>
              {closest.length && hasText ? (
                <div className="mt-8 max-w-xl">
                  <p className="text-sm font-semibold">Did you mean one of these?</p>
                  <p className="mt-1 text-sm text-muted-foreground">Closest spellings in the corpus. These are near spellings to try next, not matches for your search.</p>
                  <ul className="mt-3 divide-y divide-border border-y border-border">
                    {closest.map((entry) => (
                      <li key={`${entry.kind}-${entry.label}-${entry.recordId}`}>
                        <button type="button" className="flex min-h-11 w-full items-center gap-3 py-2 text-left hover:text-primary"
                          onClick={() => selectSuggestion(entry)}>
                          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{entry.label}</span>
                            <span className="block truncate text-sm text-muted-foreground">
                              {entry.kind === "title" ? "Record" : "Maker"}{entry.subtitle ? ` · ${entry.subtitle}` : ""}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                {hasChips && hasText ? <Button variant="outline" className="min-h-11" onClick={() => onChange(text, [], [])}>Clear filters, keep the text</Button> : null}
                <Button className="min-h-11" onClick={clearAll}>{hasChips && hasText ? "Clear search and filters" : hasChips ? "Clear filters" : "Clear search"}</Button>
                <Link to="/feedback" className="inline-flex min-h-11 items-center font-semibold text-[#c2185b] underline underline-offset-4">Request this record</Link>
              </div>
            </div>
          ) : (<>
            <ul className="divide-y divide-border">{advancedResults.map((r, i) => <ResultRow key={r.record.id} result={r} index={i} highlighted={r.record.id === highlightId} />)}</ul>
            {resultTotal > 25 ? <p className="py-6 text-sm text-muted-foreground">Showing the first 25 of {resultTotal.toLocaleString()} records. Add a sector, role, or name to narrow it.</p> : null}
          </>)}
        </section>

        {(liveBusy || (liveResult && liveResult.query.toLowerCase() === text.trim().toLowerCase())) ? (
          <section aria-labelledby="live-leads-heading" className="border-t border-foreground pt-6">
            <h2 id="live-leads-heading" className="text-xl font-semibold">Live leads from vetted publishers</h2>
            <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
              The corpus came back thin, so we checked publisher feeds just now. A <strong>Live lead</strong> is a dated headline from a named publisher, not a Sourced verdict. Open it, read it, and corroborate it before citing.
              {liveResult ? <> Checked {new Date(liveResult.accessedAt).toLocaleString()} across {liveResult.feedsChecked} vetted publisher feeds.</> : null}
            </p>
            {liveBusy ? <p role="status" className="mt-4 text-sm">Checking live publisher feeds…</p> : null}
            {liveResult && liveResult.leads.length ? (
              <ol className="mt-4 list-decimal space-y-4 pl-5">
                {liveResult.leads.map((lead) => (
                  <li key={lead.url}>
                    <strong>{lead.publishedAt ? lead.publishedAt.slice(0, 10) : "Date not in feed"} · Live lead · {lead.sector}</strong><br />
                    <a className="font-semibold text-[#c2185b] underline underline-offset-4" href={lead.url} target="_blank" rel="noreferrer">{lead.title}</a> · {lead.publisher}
                  </li>
                ))}
              </ol>
            ) : liveResult && !liveBusy ? (
              <p className="mt-4 text-sm">No live leads matched in the feeds checked. That is a gap in the live pull, not proof about the claim.</p>
            ) : null}
            {liveResult ? (
              <div className="mt-5">
                <button type="button" className="inline-flex min-h-11 items-center justify-center border border-border px-5 font-semibold" onClick={async () => setLiveReceiptCopied(await copyText(liveResult.receipt))}>{liveReceiptCopied ? "Copied" : "Copy live leads receipt"}</button>
                <span aria-live="polite" className="sr-only">{liveReceiptCopied ? "Live leads receipt copied." : ""}</span>
              </div>
            ) : null}
          </section>
        ) : null}

        {claimResult ? (
          <section aria-labelledby="claim-sources-heading" className="border-t border-foreground pt-6">
            <h2 id="claim-sources-heading" className="text-xl font-semibold">Sources you can cite</h2>
            <p className="mt-2 text-sm text-muted-foreground">For “{claimResult.claim}”{claimResult.divisions.length ? ` · ${claimResult.divisions.map((d) => d.division).join(" · ")}` : ""} · {claimResult.timeliness}. Ranked validity first, recency second. No true-or-false verdict.</p>
            {citable.length ? <ol className="mt-4 list-decimal space-y-4 pl-5">{citable.map((r) => (
              <li key={r.url + r.title}><strong>{r.date || "Date not found"} · {r.currency} · {r.tier ? TIER_LABEL[r.tier] ?? r.sourceClass : r.sourceClass}</strong><br />
              <a className="font-semibold text-[#c2185b] underline underline-offset-4" href={r.url} target="_blank" rel="noreferrer">{r.title}</a> · {r.publisher} · {r.relation}<br />
              <span className="text-sm text-muted-foreground">{r.note}</span></li>))}</ol>
            : <p className="mt-4 text-sm">No citable sources located yet. That gap is the finding, so use the missing checks below before publishing.</p>}
            {leads.length ? (<>
              <h3 className="mt-8 font-display text-lg font-semibold">Leads, not answers</h3>
              <ol className="mt-3 list-decimal space-y-4 pl-5">{leads.map((r) => (
                <li key={r.url + r.title}><strong>{r.date || "Date not found"} · {r.currency} · Lead</strong><br />
                <a className="font-semibold text-[#c2185b] underline underline-offset-4" href={r.url} target="_blank" rel="noreferrer">{r.title}</a> · {r.publisher}<br />
                <span className="text-sm text-muted-foreground">{r.note}</span></li>))}</ol>
            </>) : null}
            <h3 className="mt-6 font-display text-lg font-semibold">What is missing</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm">{claimResult.missingNextChecks.map((c) => <li key={c}>{c}</li>)}</ul>
            <div data-testid="search-receipt-actions" className="mt-5 grid grid-cols-1 items-stretch gap-3 min-[480px]:grid-cols-[auto_auto] min-[480px]:justify-start">
              <button type="button" className="inline-flex h-full min-h-11 items-center justify-center border border-border px-5 font-semibold" onClick={async () => setReceiptCopied(await copyText(claimResult.receipt))}>{receiptCopied ? "Copied" : "Copy search receipt"}</button>
              {advancedResults[0] ? <SaveCheckButton recordId={advancedResults[0].record.id} label="Save this check" className="h-full" /> : null}
            </div>
            <span aria-live="polite" className="sr-only">{receiptCopied ? "Search receipt copied." : ""}</span>
          </section>
        ) : hasText && !isLink ? (
          <p className="text-sm text-muted-foreground">Press Search for citable sources behind this claim, ranked validity first and recency second.</p>
        ) : null}
        <DeviceLists />
      </div>
    </div>
  );
}


const deskLink =
  "group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 py-5";




function SaveCheckButton({ recordId, label = "Save check", className = "mt-5" }: { recordId: string; label?: string; className?: string }) {
  const { saved, toggleSaved } = useSessionStore();
  const isSaved = saved.includes(recordId);
  return (<button type="button" aria-pressed={isSaved} onClick={(e)=>{e.preventDefault();e.stopPropagation();toggleSaved(recordId);}} className={`${className} inline-flex min-h-11 items-center justify-center gap-2 border border-border px-4 font-semibold text-primary`}>
    {isSaved ? <BookmarkCheck aria-hidden className="size-4" /> : <Bookmark aria-hidden className="size-4" />}{isSaved ? "Saved" : label}</button>);
}
function ResultRow({
  result,
  index,
  highlighted,
  annotation,
}: {
  result: SearchResult;
  index: number;
  highlighted: boolean;
  annotation?: string | undefined;
}) {
  const { record, matchedMakers } = result;
  const counts = countByConfidence(record);
  const verdict = getVerdict(record);
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [highlighted]);

  return (
    <li ref={ref} className="scroll-my-6">
      <Link
        to="/"
        search={(prev) => ({ ...prev, record: record.id, demo: undefined })}
        replace
        data-highlighted={highlighted ? "true" : undefined}
        className={cn(
          "group -mx-4 grid gap-x-6 gap-y-4 px-4 py-8 transition-colors  sm:grid-cols-[2.5rem_minmax(0,1fr)_auto]",
          highlighted && "outline-2 outline-offset-[-2px] outline-primary",
        )}
      >
        <span aria-hidden className="eyebrow pt-2 tabular-nums text-muted-foreground">
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="min-w-0">
          <h3 translate="no" className="notranslate text-2xl font-semibold leading-tight [overflow-wrap:anywhere] group-hover:text-primary sm:text-3xl">
            {record.title}
          </h3>
          <p className="eyebrow mt-2.5 text-muted-foreground">
            {record.artist} · {record.year||"Date not stated"} · {record.type} · {LANE_LABEL[record.lane]} · {record.country||record.region}
          </p>
          {annotation ? <p className="mt-3 max-w-[62ch] text-sm text-muted-foreground">{annotation}</p> : null}
          {matchedMakers.length > 0 ? (
            <p className="mt-4 text-sm">
              <span className="text-muted-foreground">Maker match: </span>
              <span className="font-semibold">{oxfordJoin(matchedMakers)}</span>
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            {LABEL_STATES.filter((c) => (c==="missing"?counts.missing+counts.unsourced:counts[c]) > 0).map((c) => (
              <ConfidenceBadge key={c} confidence={c} count={c==="missing"?counts.missing+counts.unsourced:counts[c]} />
            ))}
          </div>
        </div>
        <div className="flex items-start justify-between gap-5 sm:flex-col sm:items-end sm:justify-start">
          <p className={cn("text-base font-semibold sm:text-right", VERDICT_TEXT[verdict.level])}>
            {verdict.label}
          </p>
          <SaveCheckButton recordId={record.id} />
          {highlighted ? (
            <span aria-hidden className="eyebrow shrink-0 text-accent-foreground">
              Enter to open
            </span>
          ) : (
            <ArrowRight
              aria-hidden
              className="mt-0.5 size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary"
            />
          )}
        </div>
      </Link>
    </li>
  );
}

function DeviceList({ id, title, records }: { id: string; title: string; records: MusicRecord[] }) {
  if (records.length === 0) return null;
  return (
    <div className="min-w-0">
      <h3 id={id} className="eyebrow font-mono text-muted-foreground">
        {title}
      </h3>
      <ul
        aria-labelledby={id}
        className="mt-3 divide-y divide-muted-foreground/40 border-y border-muted-foreground/40"
      >
        {records.map((record) => {
          const verdict = getVerdict(record);
          return (
            <li key={record.id}>
              <Link
                to="/"
                search={(prev) => ({ ...prev, record: record.id, demo: undefined })}
                replace
                className="group block py-4"
              >
                <span translate="no" className="notranslate block truncate font-sans text-lg font-semibold group-hover:text-primary">
                  {record.title}
                </span>
                <span translate="no" className="notranslate mt-1 block truncate text-sm text-muted-foreground">
                  {record.artist}
                </span>
                <span className={cn("mt-1.5 block text-sm font-semibold", VERDICT_TEXT[verdict.level])}>
                  {verdict.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Saved records and recent checks, read from this device only. Nothing is sent by the packet. */
function DeviceLists() {
  const { ready, saved, recent, clearRecentAndSaved } = useSessionStore();
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [packet, setPacket] = useState("");
  const manualRef = useRef<HTMLTextAreaElement>(null);
  const [deviceRecords, setDeviceRecords] = useState<MusicRecord[]>([]);
  useEffect(() => {
    const ids = [...new Set([...saved, ...recent.map((item) => item.recordId)])];
    if (!ids.length) { setDeviceRecords([]); return; }
    void getRecordsByIdsServer({ data: { ids } }).then(setDeviceRecords).catch(() => setDeviceRecords([]));
  }, [saved, recent]);
  const byId = new Map(deviceRecords.map((r) => [r.id, r]));
  const savedRecords = saved.flatMap((id) => { const r = byId.get(id); return r ? [r] : []; });
  const recentRecords = recent.flatMap((item) => { const r = byId.get(item.recordId); return r ? [r] : []; });
  const hasItems = savedRecords.length > 0 || recentRecords.length > 0;

  useEffect(() => {
    if (status === "failed") manualRef.current?.select();
    if (status !== "copied") return;
    const timeout = window.setTimeout(() => setStatus("idle"), 2500);
    return () => window.clearTimeout(timeout);
  }, [status]);

  const makePacket = (date: Date) =>
    buildSavedChecksPacket(
      { saved, recent },
      {
        date: formatReceiptDate(date),
        siteUrl: new URL("/", window.location.origin).toString(),
        records: deviceRecords,
      },
    );

  const copy = async () => {
    if (!hasItems) return;
    const text = makePacket(new Date());
    setPacket(text);
    setStatus((await copyText(text)) ? "copied" : "failed");
  };

  const download = () => {
    if (!hasItems) return;
    const date = new Date();
    downloadText(makePacket(date), savedChecksFilename(date), "text/markdown;charset=utf-8");
  };

  const clear = () => {
    clearRecentAndSaved();
    setPacket("");
    setStatus("idle");
  };

  return (
    <section
      aria-labelledby="device-heading"
      className="-mx-5 rounded-[2px] bg-glacier px-5 py-8 sm:-mx-8 sm:px-8 sm:py-10"
    >
      <div className="grid gap-x-8 gap-y-5">
        <div className="min-w-0">
          <h2 id="device-heading" className="text-3xl font-semibold">
            On this device
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Kept in this browser on this device only. No account and no sync.
          </p>
        </div>
        {!hasItems && ready ? <p className="text-sm font-semibold">Save a check first. Use Save check on any result or receipt, then these buttons turn on.</p> : null}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button
            className="min-h-11 w-full sm:w-auto"
            disabled={!ready || !hasItems}
            onClick={copy}
          >
            {status === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
            {status === "copied" ? "Copied" : "Copy saved checks packet"}
          </Button>
          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            disabled={!ready || !hasItems}
            onClick={download}
          >
            <Download aria-hidden />
            Download saved checks (.md)
          </Button>
          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            disabled={!ready || !hasItems}
            onClick={clear}
          >
            Clear recent and saved
          </Button>
        </div>
      </div>
      <p
        aria-live="polite"
        data-testid="saved-checks-copy-status"
        className="mt-4 min-h-6 text-sm text-muted-foreground"
      >
        {!ready
          ? "Reading saved checks from this browser."
          : status === "copied"
            ? "Packet copied as markdown. Nothing was sent."
            : status === "failed"
              ? "Your browser blocked the copy. Select the text below and copy it yourself."
              : hasItems
                ? "Copies saved records and recent checks as markdown. Nothing is sent."
                : "No saved records or recent checks in this browser yet."}
      </p>
      {status === "failed" ? (
        <div className="mt-5">
          <label htmlFor="saved-checks-manual" className="block text-sm font-semibold">
            Packet text to copy
          </label>
          <textarea
            ref={manualRef}
            id="saved-checks-manual"
            readOnly
            rows={Math.max(6, packet.split("\n").length + 1)}
            value={packet}
            onFocus={(event) => event.currentTarget.select()}
            className="mt-2 w-full rounded-[2px] border border-muted-foreground bg-card px-4 py-3 font-mono text-sm leading-relaxed"
          />
        </div>
      ) : null}
      <div
        className={cn(
          "mt-8 grid gap-10",
          savedRecords.length > 0 && recentRecords.length > 0 && "sm:grid-cols-2",
        )}
      >
        <DeviceList id="saved-heading" title="Saved records" records={savedRecords} />
        <DeviceList id="recent-heading" title="Recent checks" records={recentRecords} />
      </div>
    </section>
  );
}
