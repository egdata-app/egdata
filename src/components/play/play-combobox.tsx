import { useMemo, useRef, useState } from "react";
import { Loader2Icon, SearchIcon } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PlayPoolItem } from "@/types/play";

interface PlayComboboxProps {
  items: PlayPoolItem[];
  excludedIds: Set<string>;
  disabled?: boolean;
  isSubmitting?: boolean;
  onSelect: (item: PlayPoolItem) => void;
}

export function PlayCombobox({
  items,
  excludedIds,
  disabled = false,
  isSubmitting = false,
  onSelect,
}: PlayComboboxProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const available = items.filter((item) => !excludedIds.has(item.offerId));
    if (!trimmed) {
      return available.slice(0, 8);
    }

    const prefixMatches: PlayPoolItem[] = [];
    const wordMatches: PlayPoolItem[] = [];
    const substringMatches: PlayPoolItem[] = [];

    for (const item of available) {
      const lower = item.title.toLowerCase();
      if (lower.startsWith(trimmed)) {
        prefixMatches.push(item);
      } else if (lower.split(/[\s:™®\-–]+/).some((w) => w.startsWith(trimmed))) {
        wordMatches.push(item);
      } else if (lower.includes(trimmed)) {
        substringMatches.push(item);
      }
    }

    return [...prefixMatches, ...wordMatches, ...substringMatches].slice(0, 8);
  }, [items, excludedIds, query]);

  const safeActiveIndex = results.length === 0 ? -1 : Math.min(activeIndex, results.length - 1);

  const handleChoose = (item: PlayPoolItem) => {
    if (disabled || isSubmitting) return;
    setQuery("");
    setActiveIndex(0);
    setOpen(false);
    onSelect(item);
    inputRef.current?.focus();
  };

  return (
    <div className="relative w-full max-w-xl mx-auto">
      <div className="relative flex items-center">
        <SearchIcon
          className="pointer-events-none absolute start-3.5 z-10 h-4 w-4 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          disabled={disabled || isSubmitting}
          autoComplete="off"
          placeholder={t("play.search.placeholder")}
          aria-label={t("play.search.placeholder")}
          aria-expanded={open && !disabled && query.trim().length > 0}
          aria-autocomplete="list"
          role="combobox"
          onFocus={() => setOpen(true)}
          onBlur={() => {
            window.setTimeout(() => setOpen(false), 120);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActiveIndex((prev) => (results.length === 0 ? 0 : (prev + 1) % results.length));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setOpen(true);
              setActiveIndex((prev) =>
                results.length === 0 ? 0 : (prev - 1 + results.length) % results.length,
              );
            } else if (e.key === "Enter") {
              if (open && safeActiveIndex >= 0 && results[safeActiveIndex]) {
                e.preventDefault();
                handleChoose(results[safeActiveIndex]);
              }
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className={cn(
            "h-12 w-full rounded-xl border border-border/80 bg-card/80 ps-10 pe-10 text-sm text-foreground shadow-sm backdrop-blur transition-colors",
            "placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25",
            "disabled:cursor-not-allowed disabled:opacity-60",
          )}
        />
        {isSubmitting && (
          <Loader2Icon
            className="absolute end-3.5 z-10 h-4 w-4 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        )}
      </div>

      {open && !disabled && query.trim().length > 0 && (
        <ul
          role="listbox"
          className="absolute z-40 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-border/80 bg-popover/95 p-1.5 shadow-xl backdrop-blur-md"
        >
          {results.length === 0 ? (
            <li className="px-3 py-4 text-center text-sm text-muted-foreground">
              {t("play.search.noResults")}
            </li>
          ) : (
            results.map((item, idx) => (
              <li key={item.offerId} role="option" aria-selected={idx === safeActiveIndex}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleChoose(item);
                  }}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                    idx === safeActiveIndex
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-accent/60 text-foreground",
                  )}
                >
                  {item.thumbnail ? (
                    <img
                      src={item.thumbnail}
                      alt=""
                      className="h-10 w-8 shrink-0 rounded object-cover bg-muted"
                      loading="lazy"
                    />
                  ) : (
                    <div className="h-10 w-8 shrink-0 rounded bg-muted" />
                  )}
                  <span className="truncate font-medium">{item.title}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
