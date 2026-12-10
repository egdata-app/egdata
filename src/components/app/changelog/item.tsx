import * as React from "react";
import { Check, ChevronDown, ChevronRight, Copy, ExternalLink, Filter, Hash } from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  resolveChangelogDocument,
  type ChangelogDocument,
  type ChangelogMetadata,
} from "@/types/changelog";
import {
  correctChanges,
  countChangeActions,
  formatAbsoluteTime,
  formatFieldLabel,
  formatRelativeTime,
  getChangelogEntityInfo,
} from "./utils";
import { ChangelogDiffRow } from "./value-diff";

const MAX_VISIBLE_CHANGES = 6;

const CONTEXT_BADGE_STYLES: Record<string, string> = {
  offer: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30",
  item: "bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30",
  asset: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30",
  build: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
  sandbox: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
};

export interface ChangelogEntryCardProps {
  _id: string;
  timestamp: string;
  metadata: ChangelogMetadata;
  document?: ChangelogDocument;
  searchQuery?: string;
  compact?: boolean;
  defaultExpanded?: boolean;
  showEntityHeader?: boolean;
  onFilterByEntity?: (contextId: string, contextType: string) => void;
}

export function ChangelogEntryCard({
  _id,
  timestamp,
  metadata,
  document,
  searchQuery,
  compact = false,
  defaultExpanded = false,
  showEntityHeader = true,
  onFilterByEntity,
}: ChangelogEntryCardProps) {
  const { locale: rawLocale, timezone: rawTimezone } = useLocale();
  const locale = rawLocale ?? "en-US";
  const timezone = rawTimezone ?? "UTC";
  const { t } = useTranslation();

  const [compactExpanded, setCompactExpanded] = React.useState(false);
  const [showAllChanges, setShowAllChanges] = React.useState(defaultExpanded);
  const [copiedId, setCopiedId] = React.useState(false);

  const isBodyOpen = !compact || compactExpanded;

  const resolvedDoc = resolveChangelogDocument({ document, metadata });
  const entity = React.useMemo(
    () => getChangelogEntityInfo(metadata.contextType, metadata.contextId, resolvedDoc),
    [metadata.contextType, metadata.contextId, resolvedDoc],
  );

  const normalizedChanges = React.useMemo(
    () => correctChanges(Array.isArray(metadata.changes) ? metadata.changes : []),
    [metadata.changes],
  );

  const actionCounts = React.useMemo(
    () => countChangeActions(normalizedChanges),
    [normalizedChanges],
  );

  const visibleChanges = showAllChanges
    ? normalizedChanges
    : normalizedChanges.slice(0, MAX_VISIBLE_CHANGES);
  const hiddenCount = normalizedChanges.length - visibleChanges.length;

  const contextLabelMap: Record<string, string> = {
    offer: t("changelog.contextTypes.offer"),
    item: t("changelog.contextTypes.item"),
    asset: t("changelog.contextTypes.asset"),
    build: t("changelog.contextTypes.build"),
    sandbox: t("changelog.contextTypes.sandbox"),
  };

  const contextLabel = contextLabelMap[metadata.contextType] ?? metadata.contextType;
  const relativeTime = formatRelativeTime(timestamp, locale);
  const absoluteTime = formatAbsoluteTime(timestamp, locale, timezone);

  const handleCopyId = () => {
    try {
      void navigator.clipboard.writeText(_id);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <article
      data-slot="changelog-card"
      className="overflow-hidden rounded-xl border border-white/10 bg-card/80 transition-[border-color,background-color,box-shadow] duration-200 hover:border-primary/40 hover:bg-card hover:shadow-lg hover:shadow-black/25"
    >
      {/* Card Header */}
      <header className="flex flex-col gap-3 border-b border-white/8 bg-white/[0.015] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {compact && (
            <button
              type="button"
              onClick={() => setCompactExpanded((prev) => !prev)}
              aria-expanded={isBodyOpen}
              aria-label={isBodyOpen ? t("changelog.entry.collapse") : t("changelog.entry.expand")}
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {isBodyOpen ? (
                <ChevronDown className="size-4" />
              ) : (
                <ChevronRight className="size-4" />
              )}
            </button>
          )}

          {showEntityHeader && entity.thumbnailUrl && (
            <div className="hidden size-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-muted/40 sm:block">
              <img
                src={entity.thumbnailUrl}
                alt={entity.title}
                loading="lazy"
                className="size-full object-cover"
              />
            </div>
          )}

          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
                  CONTEXT_BADGE_STYLES[metadata.contextType] ??
                    "bg-muted/40 text-muted-foreground ring-1 ring-white/10",
                )}
              >
                {contextLabel}
              </span>

              {showEntityHeader &&
                (entity.href ? (
                  <a
                    href={entity.href}
                    className="truncate text-sm font-semibold text-foreground transition-colors hover:text-primary hover:underline underline-offset-4 max-w-[260px] sm:max-w-[380px]"
                  >
                    {entity.title}
                  </a>
                ) : (
                  <span className="truncate font-mono text-sm font-medium text-foreground max-w-[260px] sm:max-w-[380px]">
                    {entity.title}
                  </span>
                ))}

              <Link
                to="/{-$locale}/changelog/$id"
                params={{ id: _id }}
                title={t("changelog.entry.viewDetail")}
                className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-primary/15 hover:text-primary"
              >
                <Hash className="size-3" aria-hidden="true" />
                {_id.slice(0, 8)}
              </Link>
            </div>

            {compact && !isBodyOpen && normalizedChanges.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                {normalizedChanges.slice(0, 4).map((c, idx) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: compact preview pills
                    key={idx}
                    className="rounded bg-muted/50 px-1.5 py-0.5 font-mono text-[10px]"
                  >
                    {formatFieldLabel(c.field)}
                  </span>
                ))}
                {normalizedChanges.length > 4 && (
                  <span className="text-[10px] text-muted-foreground/80">
                    +{normalizedChanges.length - 4}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right metadata: action tallies + timestamp + quick actions */}
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
          {/* Action tally pills */}
          <div className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
            {actionCounts.insert > 0 && (
              <span
                title={t("changelog.actions.insert")}
                className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-medium text-emerald-400"
              >
                +{actionCounts.insert}
              </span>
            )}
            {actionCounts.update > 0 && (
              <span
                title={t("changelog.actions.update")}
                className="rounded bg-sky-500/15 px-1.5 py-0.5 font-medium text-sky-400"
              >
                ~{actionCounts.update}
              </span>
            )}
            {actionCounts.delete > 0 && (
              <span
                title={t("changelog.actions.delete")}
                className="rounded bg-rose-500/15 px-1.5 py-0.5 font-medium text-rose-400"
              >
                -{actionCounts.delete}
              </span>
            )}
          </div>

          <time
            dateTime={timestamp}
            title={absoluteTime}
            className="text-xs text-muted-foreground tabular-nums"
          >
            {relativeTime}
          </time>

          <div className="flex items-center gap-0.5">
            {onFilterByEntity && (
              <button
                type="button"
                onClick={() => onFilterByEntity(metadata.contextId, metadata.contextType)}
                title={t("changelog.entry.filterByEntity")}
                aria-label={t("changelog.entry.filterByEntity")}
                className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Filter className="size-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyId}
              title={copiedId ? t("changelog.entry.copied") : t("changelog.entry.copyId")}
              aria-label={copiedId ? t("changelog.entry.copied") : t("changelog.entry.copyId")}
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {copiedId ? (
                <Check className="size-3.5 text-emerald-400" />
              ) : (
                <Copy className="size-3.5" />
              )}
            </button>
            <Link
              to="/{-$locale}/changelog/$id"
              params={{ id: _id }}
              title={t("changelog.entry.viewDetail")}
              aria-label={t("changelog.entry.viewDetail")}
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ExternalLink className="size-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Diff Rows */}
      {isBodyOpen && (
        <div className="divide-y divide-white/5">
          {visibleChanges.map((change, index) => (
            <ChangelogDiffRow
              // biome-ignore lint/suspicious/noArrayIndexKey: field+type may repeat in a single batch
              key={`${change.field}-${change.changeType}-${index}`}
              change={change}
              searchQuery={searchQuery}
              defaultExpanded={defaultExpanded}
            />
          ))}

          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setShowAllChanges(true)}
              className="flex w-full items-center justify-center gap-1.5 bg-white/[0.02] py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
            >
              <ChevronDown className="size-3.5" />
              {t("changelog.entry.showMoreChanges", { count: hiddenCount })}
            </button>
          )}
        </div>
      )}
    </article>
  );
}

/** Backwards-compatible alias for existing imports. */
export const ChangeTracker = ChangelogEntryCard;
