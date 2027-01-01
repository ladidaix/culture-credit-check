import { useId, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type ComboboxOption = { value: string; label: string };

/**
 * Type-to-find dropdown: options arrive alphabetized from the caller, the
 * input filters as you type, and the list is fully keyboard operable
 * (arrow keys move, Enter picks, Escape closes). One component for every
 * dropdown so they all behave the same way.
 */
export function FilterCombobox({
  ariaLabel,
  id,
  value,
  options,
  onChange,
  className,
  placeholder,
  describedBy,
}: {
  ariaLabel: string;
  id?: string | undefined;
  value: string;
  options: ComboboxOption[];
  onChange: (value: string) => void;
  className?: string | undefined;
  placeholder?: string | undefined;
  describedBy?: string | undefined;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedLabel = options.find((o) => o.value === value)?.label ?? "";
  const shown = typed ?? selectedLabel;
  const matches = useMemo(() => {
    const q = (typed ?? "").trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, typed]);

  const pick = (option: ComboboxOption) => {
    onChange(option.value);
    setTyped(null);
    setOpen(false);
    inputRef.current?.focus();
  };

  return (
    <span className="relative inline-block w-full">
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        placeholder={placeholder ?? "Type to find"}
        value={shown}
        className={cn("w-full pr-8", className)}
        onFocus={() => {
          setOpen(true);
          setActive(Math.max(0, options.findIndex((o) => o.value === value)));
        }}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setTyped(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onBlur={() => {
          setOpen(false);
          setTyped(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(a + 1, matches.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && open && matches[active]) {
            e.preventDefault();
            pick(matches[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
            setTyped(null);
          }
        }}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      {open && matches.length ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 top-full z-30 mt-1 max-h-64 w-full min-w-48 overflow-auto border border-border bg-background py-1 shadow-md"
        >
          {matches.map((option, i) => (
            <li
              key={option.value || "__all"}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={option.value === value}
              className={cn(
                "flex min-h-11 cursor-pointer items-center px-3 text-sm",
                i === active && "bg-accent text-accent-foreground",
                option.value === value && "font-semibold text-primary",
              )}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(option);
              }}
              onMouseEnter={() => setActive(i)}
            >
              {option.label}
            </li>
          ))}
        </ul>
      ) : null}
    </span>
  );
}

export const byLabel = (a: ComboboxOption, b: ComboboxOption) =>
  a.label.localeCompare(b.label);
