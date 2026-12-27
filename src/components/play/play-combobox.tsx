import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2Icon, SearchIcon } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PlayPoolItem } from "@/types/play";

type PlayComboboxAccent = "classic" | "screenshot" | "emoji";

const ACCENT_FOCUS_CLASSES: Record<PlayComboboxAccent, string> = {
  classic:
    "focus:border-primary focus:ring-primary/25 focus:shadow-[0_0_24px_-6px_hsl(204_100%_52%/0.45)]",
  screenshot:
    "focus:border-violet-400 focus:ring-violet-400/25 focus:shadow-[0_0_24px_-6px_rgb(167_139_250/0.45)]",
  emoji:
    "focus:border-amber-400 focus:ring-amber-400/25 focus:shadow-[0_0_24px_-6px_rgb(251_191_36/0.45)]",
};

interface PlayComboboxProps {
  items: PlayPoolItem[];
  excludedIds: Set<string>;
  disabled?: boolean;
  isSubmitting?: boolean;
  onSelect: (item: PlayPoolItem) => void;
  shakeKey?: number;
  accent?: PlayComboboxAccent;
}

export function PlayCombobox({
  items,
  excludedIds,
  disabled = false,
  isSubmitting = false,
  onSelect,
  shakeKey,
  accent = "classic",
}: PlayComboboxProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const shakeWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (disabled || isSubmitting) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== "/") return;

      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return;
      }

      e.preventDefault();
      inputRef.current?.focus();
      setOpen(true);
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [disabled, isSubmitting]);

  useEffect(() => {
    if (!shakeKey) return;
    const el = shakeWrapperRef.current;
    if (!el) return;
    el.classList.remove("play-shake");
    void el.offsetWidth;
    el.classList.add("play-shake");
  }, [shakeKey]);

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
    <div className="relative mx-auto w-full max-w-xl">
      <div
        ref={shakeWrapperRef}
        onAnimationEnd={(e) => {
          if (e.currentTarget === e.target) {
            e.currentTarget.classList.remove("play-shake");
          }
        }}
        className="relative flex items-center"
      >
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
            "h-12 w-full rounded-xl border border-border/80 bg-card/85 ps-10 pe-12 text-sm text-foreground shadow-sm backdrop-blur transition-all",
            "placeholder:text-muted-foreground focus:outline-none focus:ring-2",
            ACCENT_FOCUS_CLASSES[accent],
            "disabled:cursor-not-allowed disabled:opacity-60",
          )}
        />
        {isSubmitting ? (
          <Loader2Icon
            className="absolute end-3.5 z-10 h-4 w-4 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        ) : (
          query.length === 0 && (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute end-3.5 z-10 inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-border/80 bg-background/70 px-1.5 font-mono text-[11px] font-medium text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
            >
              {t("play.search.shortcut")}
            </kbd>
          )
        )}
      </div>

      {open && !disabled && query.trim().length > 0 && (
        <div className="absolute z-40 mt-2 w-full overflow-hidden rounded-xl border border-border/80 bg-popover/95 shadow-2xl ring-1 ring-white/5 backdrop-blur-xl">
          <ul role="listbox" className="max-h-80 overflow-y-auto p-1.5">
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
                        ? "bg-accent text-accent-foreground ring-1 ring-white/10"
                        : "text-foreground hover:bg-accent/60",
                    )}
                  >
                    {item.thumbnail ? (
                      <img
                        src={item.thumbnail}
                        alt=""
                        className="h-11 w-9 shrink-0 rounded-md bg-muted object-cover ring-1 ring-white/10"
                        loading="lazy"
                      />
                    ) : (
                      <div className="h-11 w-9 shrink-0 rounded-md bg-muted ring-1 ring-white/10" />
                    )}
                    <span className="truncate font-medium">{item.title}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
          {results.length > 0 && (
            <div className="flex items-center justify-end border-t border-border/60 bg-background/40 px-3 py-1.5 text-[11px] text-muted-foreground">
              <span>{t("play.search.hintNav")}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
