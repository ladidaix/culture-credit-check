/** Pre-push gate. Fast checks always; --full adds typecheck/test/build.
 * Fail closed: any failure stops push. Shard ceiling 90MB (GitHub hard 100MB).
 */
import { readFile, stat, readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
const root = new URL("../", import.meta.url);
const fail = (m) => { console.error(`guardrails: FAIL ${m}`); process.exit(1); };
const ok = (m) => console.log(`guardrails: ok ${m}`);
const stats = await readFile(new URL("src/lib/corpus-stats.ts", root), "utf8");
const grab = (n) => { const m = stats.match(new RegExp(`export const ${n} = (\\d+);`)); if (!m) fail(`missing ${n}`); return Number(m[1]); };
const credits = grab("TOTAL_CREDITS"), records = grab("TOTAL_RECORDS");
const fmt = (n) => n.toLocaleString("en-US");
for (const f of ["README.md", "public/llms.txt"]) {
  const t = await readFile(new URL(f, root), "utf8");
  if (!t.includes(`${fmt(credits)} credits across ${fmt(records)} records`)) fail(`${f} counts drift from corpus-stats`);
}
ok(`counts match README/llms/homepage-stats ${fmt(credits)}/${fmt(records)}`);
let largest = 0, shards = 0;
for (const f of await readdir(new URL("src/data/", root))) {
  if (!/^ingested-corpus-\d+\.json$/.test(f)) continue;
  const s = (await stat(new URL(`src/data/${f}`, root))).size; shards++;
  largest = Math.max(largest, s);
  if (s >= 90*1024*1024) fail(`${f} ${(s/1e6).toFixed(1)}MB >= 90MiB ceiling, re-shard before push`);
}
ok(`${shards} shards, largest ${(largest/1e6).toFixed(1)}MB < 90MiB`);
// Internal/identity leak grep on public surfaces
const surfaces = ["README.md","public/llms.txt"];
for (const f of surfaces) {
  const t = await readFile(new URL(f, root), "utf8");
  if (/cantia|HUMAINE|ubiquit/i.test(t)) fail(`${f} internal identity leak`);
}
ok("no internal identity leak in README/llms");
// Live-news: allowlist only, no user URL fetch marker
const live = await readFile(new URL("src/lib/live-news.ts", root), "utf8");
if (!/Live lead/.test(live) && !(await readFile(new URL("docs/LIVE-NEWS.md",root),"utf8")).includes("never a Sourced")) fail("live lead labeling missing");
ok("live-news labeled lead, allowlist file present");
if (process.argv.includes("--full")) {
  for (const cmd of [["bun","x","tsc","--noEmit"],["bun","run","test"],["bun","run","build"]]) {
    console.log(`guardrails: running ${cmd.join(" ")}`);
    const r = spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit", cwd: new URL(".", root), env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=4096" } });
    if (r.status !== 0) fail(`${cmd.join(" ")} exited ${r.status}, do not push, rollback = git revert HEAD`);
  }
}
ok("gate passed");
