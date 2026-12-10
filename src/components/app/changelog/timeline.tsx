import * as React from "react";
import { Calendar, FileClock, LayoutList, Rows3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ChangelogEntry } from "@/types/changelog";
import { ChangelogEntryCard } from "./item";
import { groupChangelogByDay } from "./utils";

export interface ChangelogTimelineProps {
  entries: ChangelogEntry[];
  searchQuery?: string;
  compact?: boolean;
  showEntityHeader?: boolean;
  onFilterByEntity?: (contextId: string, contextType: string) => void;
}

export function ChangelogTimeline({
  entries,
  searchQuery,
  compact = false,
  showEntityHeader = true,
  onFilterByEntity,
}: ChangelogTimelineProps) {
  const { locale: rawLocale, timezone: rawTimezone } = useLocale();
  const locale = rawLocale ?? "en-US";
  const timezone = rawTimezone ?? "UTC";
  const { t } = useTranslation();

  const groups = React.useMemo(
    () =>
      groupChangelogByDay(entries, locale, timezone, {
        today: t("changelog.timeline.today"),
        yesterday: t("changelog.timeline.yesterday"),
      }),
    [entries, locale, timezone, t],
  );

  return (
    <div className="flex flex-col gap-7">
      {groups.map((group) => (
        <section key={group.key} className="relative flex flex-col gap-3">
          {/* Day header */}
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                group.isToday
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-white/10 bg-card/90 text-foreground",
              )}
            >
              <Calendar className="size-3" aria-hidden="true" />
              {group.label}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {group.items.length}
            </span>
            <div className="h-px flex-1 bg-border/50" />
          </div>

          {/* Cards with subtle timeline rail on md+ */}
          <div className="relative flex flex-col gap-3 md:pl-5 md:before:absolute md:before:bottom-3 md:before:left-2 md:before:top-2 md:before:w-px md:before:bg-border/60">
            {group.items.map((entry) => (
              <div key={entry._id} className="relative">
                <span
                  aria-hidden="true"
                  className="hidden md:block absolute -left-[15px] top-5 size-2 rounded-full border border-border bg-card ring-2 ring-background"
                />
                <ChangelogEntryCard
                  _id={entry._id}
                  timestamp={entry.timestamp}
                  metadata={entry.metadata}
                  document={entry.document}
                  searchQuery={searchQuery}
                  compact={compact}
                  showEntityHeader={showEntityHeader}
                  onFilterByEntity={onFilterByEntity}
                />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function ChangelogDensityToggle({
  compact,
  onChange,
}: {
  compact: boolean;
  onChange: (compact: boolean) => void;
}) {
  const { t } = useTranslation();

  return (
    <div
      role="group"
      aria-label={t("changelog.density.label")}
      className="inline-flex items-center rounded-lg border border-white/10 bg-card/80 p-0.5"
    >
      <button
        type="button"
        onClick={() => onChange(false)}
        aria-pressed={!compact}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
          !compact ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Rows3 className="size-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">{t("changelog.density.expanded")}</span>
      </button>
      <button
        type="button"
        onClick={() => onChange(true)}
        aria-pressed={compact}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
          compact ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <LayoutList className="size-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">{t("changelog.density.compact")}</span>
      </button>
    </div>
  );
}

export function ChangelogSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: count }).map((_, index) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton items
          key={index}
          className="overflow-hidden rounded-xl border border-white/10 bg-card/70"
        >
          <div className="flex items-center justify-between gap-3 border-b border-white/8 px-4 py-3">
            <div className="flex items-center gap-3">
              <Skeleton className="hidden size-10 rounded-lg sm:block" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-14 rounded-md" />
                <Skeleton className="h-5 w-44 rounded-md" />
                <Skeleton className="h-4 w-16 rounded-md" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-12 rounded-md" />
              <Skeleton className="h-4 w-20 rounded-md" />
            </div>
          </div>
          <div className="flex flex-col gap-3 p-4">
            <div className="flex items-center gap-4">
              <Skeleton className="h-4 w-32 rounded-md" />
              <Skeleton className="h-4 flex-1 rounded-md" />
            </div>
            <div className="flex items-center gap-4">
              <Skeleton className="h-4 w-28 rounded-md" />
              <Skeleton className="h-4 w-2/3 rounded-md" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChangelogEmptyState({
  title,
  description,
  onReset,
  resetLabel,
}: {
  title: string;
  description?: string;
  onReset?: () => void;
  resetLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/10 bg-card/50 px-6 py-14 text-center">
      <div className="flex size-11 items-center justify-center rounded-full border border-white/10 bg-muted/40 text-muted-foreground">
        <FileClock className="size-5" aria-hidden="true" />
      </div>
      <div className="flex max-w-md flex-col gap-1">
        <p className="font-display text-base font-semibold text-foreground">{title}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {onReset && resetLabel && (
        <Button variant="outline" size="sm" onPress={onReset} className="mt-1">
          {resetLabel}
        </Button>
      )}
    </div>
  );
}
