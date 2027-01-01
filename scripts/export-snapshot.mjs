import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { readCorpus } from "./corpus-io.mjs";
const corpus = Buffer.from(JSON.stringify(await readCorpus()));
const manifest = {
  exportedAt: new Date().toISOString(),
  bytes: corpus.length,
  sha256: createHash("sha256").update(corpus).digest("hex"),
  license: "CC BY 4.0 planned for project data; upstream licenses in DATA_SOURCES.md",
};
mkdirSync(new URL("../snapshot", import.meta.url), { recursive: true });
writeFileSync(new URL("../snapshot/ingested-corpus.json", import.meta.url), corpus);
writeFileSync(new URL("../snapshot/manifest.json", import.meta.url), JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify(manifest));
