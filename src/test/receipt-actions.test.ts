import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildRecordEmailLink } from "@/lib/record-links";

const read = (name: string) => readFileSync(join(process.cwd(), name), "utf8");

describe("search receipt actions", () => {
  it("keeps Copy search receipt and Save this check in one aligned grid row", () => {
    const view = read("src/components/search/search-view.tsx");
    expect(view).toContain('data-testid="search-receipt-actions"');
    expect(view).toContain("grid grid-cols-1 items-stretch gap-3");
    expect(view).toContain('label="Save this check" className="h-full"');
  });

  it("aligns the On this device panel edge with the sections above it", () => {
    const view = read("src/components/search/search-view.tsx");
    expect(view).toContain('className="-mx-5 rounded-[2px] bg-glacier px-5 py-8 sm:-mx-8 sm:px-8 sm:py-10"');
  });

  it("calls lanes sectors in user-facing copy", () => {
    const view = read("src/components/search/search-view.tsx");
    expect(view).toContain('ariaLabel="Sector"');
    expect(view).toContain("All sectors");
    expect(view).not.toContain("All lanes");
  });

  it("emails this record through the reporter's own mail app, receipt prefilled", () => {
    const card = read("src/components/record/receipt-card.tsx");
    expect(card).toContain("Email this record");
    expect(card).toContain('id="email-record"');
    const href = buildRecordEmailLink("Culture Credit Check: A, B (2026)", "Line one\nLine two & more");
    expect(href.startsWith("mailto:?subject=")).toBe(true);
    expect(decodeURIComponent(href)).toContain("Line one\nLine two & more");
    expect(buildRecordEmailLink("s", "x".repeat(3000)).length).toBeLessThan(2200);
  });

  it("uses one diamond bullet color, never alternating", () => {
    const css = read("src/styles.css");
    expect(css).toContain('ul.list-disc > li::before');
    expect(css).not.toContain("nth-child(even)::before");
  });
});
