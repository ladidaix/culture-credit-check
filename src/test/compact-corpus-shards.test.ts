import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CORPUS_SHARD_COUNT, derivePosInShard } from "@/lib/compact-corpus";

describe("corpus sharding", () => {
  it("client and build script agree on the shard count", () => {
    const script = readFileSync(
      join(process.cwd(), "scripts", "build-search-index.mjs"),
      "utf8",
    );
    const match = script.match(/const CORPUS_SHARD_COUNT = (\d+);/);
    expect(match).not.toBeNull();
    expect(Number(match![1])).toBe(CORPUS_SHARD_COUNT);
    expect(CORPUS_SHARD_COUNT).toBeGreaterThanOrEqual(256);
  });

  it("derives each record's position inside its shard from shardOf", () => {
    expect(derivePosInShard([3, 1, 3, 3, 1, 0])).toEqual([0, 0, 1, 2, 1, 0]);
    expect(derivePosInShard([])).toEqual([]);
  });
});
