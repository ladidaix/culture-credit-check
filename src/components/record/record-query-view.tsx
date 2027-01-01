import { useEffect, useState } from "react";
import { RecordContent, RecordNotFoundState } from "@/components/record/record-content";
import { getRecordServer } from "@/lib/corpus-server";
import type { MusicRecord } from "@/lib/record-logic";

export function RecordQueryView({ recordId, demo }: { recordId: string; demo: boolean }) {
  const [record, setRecord] = useState<MusicRecord | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    setRecord(undefined);
    getRecordServer({ data: { id: recordId } })
      .then((r) => { if (live) setRecord(r); })
      .catch(() => { if (live) setRecord(null); });
    return () => { live = false; };
  }, [recordId]);
  if (record === undefined) return <p className="mx-auto w-full max-w-3xl px-5 py-16 text-lg text-muted-foreground sm:px-8">Loading the record and its sources.</p>;
  if (!record) return <RecordNotFoundState />;
  return <RecordContent record={record} demo={demo} />;
}
