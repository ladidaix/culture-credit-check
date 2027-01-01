/** Relevance ranking and suggestion matching for search. Pure functions:
 * exact title first, then title starts-with, then maker, then partial.
 * Ranking never changes a label. Sourced, Conflicting, and Missing stay
 * exactly as the record carries them. */

export const foldSearch = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const searchTokens = (s: string): string[] =>
  foldSearch(s).match(/[a-z0-9]+/g) || [];

/** Every query token prefix-matches a word in the text, Google style:
 * "olivia rod" matches "Olivia Rodrigo" before the name is finished. */
export function tokensMatch(queryTokens: string[], text: string): boolean {
  if (!queryTokens.length) return false;
  const words = searchTokens(text);
  return queryTokens.every((qt) => words.some((w) => w.startsWith(qt)));
}

export type RankableRecord = {
  title: string;
  artist: string;
  makers: string[];
  extra?: string;
};

/** Higher is more relevant. Tiers, best first: exact title, title
 * starts with the query, title contains the phrase, every token in the
 * title, exact maker or artist, maker starts with the query, maker
 * contains the phrase, every token in a maker, every token anywhere,
 * then partial token overlap. */
export function scoreRecord(query: string, rec: RankableRecord): number {
  const q = foldSearch(query.trim());
  if (!q) return 0;
  const qt = searchTokens(query);
  const title = foldSearch(rec.title);
  const artist = foldSearch(rec.artist);
  const makers = rec.makers.map(foldSearch);
  if (title === q) return 1000;
  if (title.startsWith(q)) return 900;
  if (title.includes(q)) return 800;
  if (tokensMatch(qt, rec.title)) return 700;
  if (artist === q || makers.includes(q)) return 650;
  if (artist.startsWith(q) || makers.some((m) => m.startsWith(q))) return 600;
  if (artist.includes(q) || makers.some((m) => m.includes(q))) return 550;
  if (tokensMatch(qt, rec.artist) || rec.makers.some((m) => tokensMatch(qt, m))) return 500;
  const anywhere = [rec.title, rec.artist, ...rec.makers, rec.extra ?? ""].join(" ");
  if (tokensMatch(qt, anywhere)) return 400;
  const words = searchTokens(anywhere);
  const hit = qt.filter((t) => words.some((w) => w.startsWith(t))).length;
  return qt.length ? Math.round((hit / qt.length) * 100) : 0;
}

export type Suggestion = {
  label: string;
  kind: "title" | "maker";
  recordId: string;
  subtitle: string;
  count: number;
};

/** Rank typeahead entries for a query: exact label, label starts with
 * the full query, every token prefix-matches a label word, then how
 * often the label appears in the corpus. */
export function rankSuggestions(query: string, entries: Suggestion[], limit = 8): Suggestion[] {
  const q = foldSearch(query.trim());
  const qt = searchTokens(query);
  if (!q || !qt.length) return [];
  const scored: { entry: Suggestion; score: number }[] = [];
  for (const entry of entries) {
    const label = foldSearch(entry.label);
    let score = -1;
    if (label === q) score = 1000;
    else if (label.startsWith(q)) score = 900;
    else if (tokensMatch(qt, entry.label)) score = 700;
    if (score < 0) continue;
    scored.push({ entry, score: score + Math.min(entry.count, 50) });
  }
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.entry.label.length - b.entry.label.length ||
      a.entry.label.localeCompare(b.entry.label),
  );
  const seen = new Set<string>();
  const out: Suggestion[] = [];
  for (const { entry } of scored) {
    const key = `${entry.kind}|${foldSearch(entry.label)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(entry);
    if (out.length >= limit) break;
  }
  return out;
}

/** Plain Levenshtein distance, capped early once it passes the cap. */
export function editDistance(a: string, b: string, cap = 3): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        prev[j]! + 1,
        row[j - 1]! + 1,
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      rowMin = Math.min(rowMin, row[j]!);
    }
    if (rowMin > cap) return cap + 1;
    prev = row;
  }
  return prev[b.length]!;
}

/** Closest corpus labels for a zero-result query, by token edit
 * distance. These are near spellings to try next, never presented as
 * matches for the original search. */
export function closestLabels(query: string, entries: Suggestion[], limit = 5): Suggestion[] {
  const qt = searchTokens(query).filter((t) => t.length >= 3);
  if (!qt.length) return [];
  const scored: { entry: Suggestion; distance: number }[] = [];
  for (const entry of entries) {
    const words = searchTokens(entry.label);
    if (!words.length) continue;
    let total = 0;
    for (const token of qt) {
      let best = 99;
      for (const word of words) {
        if (word.startsWith(token) || token.startsWith(word)) best = Math.min(best, 1);
        else best = Math.min(best, editDistance(token, word, 3));
      }
      total += best;
    }
    // Allow about two edits per typed token, so "vibratns" still
    // reaches "vibrations" and "rodrgio" reaches "rodrigo".
    if (total <= qt.length * 2) scored.push({ entry, distance: total });
  }
  scored.sort(
    (a, b) =>
      a.distance - b.distance ||
      b.entry.count - a.entry.count ||
      a.entry.label.length - b.entry.label.length,
  );
  const seen = new Set<string>();
  const out: Suggestion[] = [];
  for (const { entry } of scored) {
    const key = foldSearch(entry.label);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(entry);
    if (out.length >= limit) break;
  }
  return out;
}
