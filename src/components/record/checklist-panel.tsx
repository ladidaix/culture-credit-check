import { Checkbox } from "@/components/ui/checkbox";
import type { MusicRecord } from "@/lib/record-logic";
import { useSessionStore } from "@/lib/session-store";

const CHECKS = [
  { id: "opened", label: "I opened every cited source myself" },
  { id: "spelling", label: "I checked each name's spelling against its source" },
  { id: "conflicts", label: "I resolved or noted every conflicting credit" },
  { id: "gaps", label: "I left out or flagged unsourced and missing credits" },
  { id: "block", label: "My story uses the sourced credits block only" },
];

export function ChecklistPanel({ record }: { record: MusicRecord }) {
  const { checked, toggleCheck } = useSessionStore();
  const ticked = checked[record.id] ?? [];

  return (
    <section
      aria-labelledby="checklist-heading"
      className="border-t border-border pt-8"
    >
      <h2 id="checklist-heading" className="text-2xl font-semibold">
        Verification checklist
      </h2>

      <p className="mt-2 text-sm text-muted-foreground">
        Your ticks are saved on this device only.
      </p>

      <fieldset className="mt-6">
        <legend className="flex w-full items-baseline justify-between gap-3">
          <span className="eyebrow text-foreground">Before you file</span>
          <span className="eyebrow tabular-nums text-muted-foreground" aria-live="polite">
            {ticked.length} of {CHECKS.length} done
          </span>
        </legend>
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {CHECKS.map((item) => {
            const id = `check-${item.id}`;
            const isOn = ticked.includes(item.id);
            return (
              <li key={item.id}>
                <label
                  htmlFor={id}
                  className="flex cursor-pointer items-start gap-3 px-2 py-4 text-sm hover:bg-card"
                >
                  <Checkbox
                    id={id}
                    checked={isOn}
                    onCheckedChange={() => toggleCheck(record.id, item.id)}
                    className="mt-0.5"
                  />
                  <span className={isOn ? "text-muted-foreground line-through" : ""}>
                    {item.label}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
    </section>
  );
}
