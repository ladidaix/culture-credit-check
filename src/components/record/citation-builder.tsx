import { useEffect, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copyText, downloadText } from "@/lib/download";
import { buildCitation, toCsv, toJson } from "@/lib/record-logic";
import type { MusicRecord } from "@/lib/record-logic";

export function CitationBuilder({ record }: { record: MusicRecord }) {
  const citation = buildCitation(record);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const t = setTimeout(() => setStatus("idle"), 2500);
    return () => clearTimeout(t);
  }, [status]);

  
  return (
    <section aria-labelledby="citation-heading">
      <h2 id="citation-heading" className="text-3xl font-semibold sm:text-4xl">
        Citation builder
      </h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Copyable credits. Sourced names are listed, and every conflicting or missing credit is caveated in the copied text.
        {citation.omitted > 0
          ? ` ${citation.omitted} ${citation.omitted === 1 ? "credit is" : "credits are"} left out because ${citation.omitted === 1 ? "it is" : "they are"} conflicting or missing, and the caveat travels with the copy.`
          : " Every credit on this record is included."}
      </p>

      {<pre data-testid="citation-block" tabIndex={0} aria-label="Credits block" className="mt-7 overflow-x-auto whitespace-pre-wrap border-y border-border py-5 font-sans text-sm text-foreground">{citation.text}</pre>}

      <div className="mt-6 flex flex-wrap items-center gap-3 [&_button]:min-h-11">
        <Button
          onClick={async () => setStatus((await copyText(citation.text)) ? "copied" : "failed")}
        >
          {status === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
          {status === "copied" ? "Copied" : "Copy credits block"}
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            downloadText(toCsv(record), `${record.id}-credits.csv`, "text/csv;charset=utf-8")
          }
        >
          <Download aria-hidden />
          Download CSV
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            downloadText(toJson(record), `${record.id}-credits.json`, "application/json")
          }
        >
          <Download aria-hidden />
          Download JSON
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {status === "copied"
            ? "Credits block copied to your clipboard."
            : status === "failed"
              ? "Copy was blocked by the browser. Select the block and copy it by hand."
              : ""}
        </p>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Downloads include every credit on the record with its confidence state and source.
      </p>
    </section>
  );
}
