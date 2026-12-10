import * as React from "react";
import { DateTime } from "luxon";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Film,
  Maximize2,
  X,
} from "lucide-react";
import { calculateSize } from "@/lib/calculate-size";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ChangelogActionType, ChangelogChange } from "@/types/changelog";
import { parseKeyImage } from "@/utils/parse-key-image";
import { type JsonValue, JsonVisualizer } from "@/components/app/json-tree";
import {
  computeWordDiff,
  formatByteDelta,
  formatDateDelta,
  formatFieldLabel,
  isNoisyField,
} from "./utils";

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightedText({ text, query }: { text: string; query?: string }) {
  const trimmed = query?.trim();
  if (!trimmed) return <>{text}</>;
  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: split parts have no stable id
          <mark key={idx} className="rounded bg-primary/30 px-0.5 text-foreground">
            {part}
          </mark>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: split parts have no stable id
          <React.Fragment key={idx}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

const ACTION_BADGE_STYLES: Record<ChangelogActionType, string> = {
  insert: "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25",
  update: "bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/25",
  delete: "bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/25",
};

const ACTION_BAR_STYLES: Record<ChangelogActionType, string> = {
  insert: "bg-emerald-400/70",
  update: "bg-sky-400/70",
  delete: "bg-rose-400/70",
};

function isKeyImageObject(value: unknown): value is { url: string; md5?: string; type?: string } {
  return Boolean(
    value && typeof value === "object" && typeof (value as { url?: unknown }).url === "string",
  );
}

function isTagLikeObject(value: unknown): value is { id?: string; name: string } {
  return Boolean(
    value && typeof value === "object" && typeof (value as { name?: unknown }).name === "string",
  );
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function formatDateValue(iso: string, locale: string, timezone: string): string {
  const dt = DateTime.fromISO(iso, { zone: timezone });
  if (!dt.isValid) return iso;
  return dt.setLocale(locale || "en-US").toLocaleString({
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

function CopyJsonButton({ value }: { value: unknown }) {
  const { t } = useTranslation();
  const [copied, setCopied] = React.useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
      void navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-background/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
    >
      {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
      {copied ? t("changelog.entry.copied") : t("changelog.entry.copyValue")}
    </button>
  );
}

function MediaPreviewCard({
  value,
  variant,
  onOpenLightbox,
}: {
  value: { url: string; md5?: string; type?: string };
  variant: "old" | "new";
  onOpenLightbox: (src: string, label: string) => void;
}) {
  const { t } = useTranslation();
  const parsed = parseKeyImage({
    type: value.type ?? "media",
    url: value.url,
    md5: value.md5 ?? "key-image",
  });
  const imageSrc = parsed.mediaType === "video" ? parsed.coverUrl : parsed.imageUrl;
  const label = value.type ?? (parsed.mediaType === "video" ? parsed.videoId : "Image");

  return (
    <div
      className={cn(
        "group/media relative flex flex-col gap-1.5 overflow-hidden rounded-lg border p-2",
        variant === "old"
          ? "border-rose-500/25 bg-rose-500/5"
          : "border-emerald-500/25 bg-emerald-500/5",
      )}
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span
          className={cn(
            "font-medium uppercase tracking-wide",
            variant === "old" ? "text-rose-400" : "text-emerald-400",
          )}
        >
          {variant === "old" ? t("changelog.entry.before") : t("changelog.entry.after")}
        </span>
        <span className="truncate font-mono text-muted-foreground">{label}</span>
      </div>
      {imageSrc ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenLightbox(imageSrc, label);
          }}
          className="relative overflow-hidden rounded-md bg-black/40 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <img
            src={imageSrc}
            alt={label}
            loading="lazy"
            className={cn(
              "h-28 w-full object-cover transition-transform duration-200 group-hover/media:scale-[1.02]",
              variant === "old" && "opacity-80",
            )}
          />
          {parsed.mediaType === "video" && (
            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-white">
              <Film className="size-3" />
              {parsed.videoId}
            </span>
          )}
          <span className="absolute right-1.5 top-1.5 rounded bg-black/70 p-1 text-white opacity-0 transition-opacity group-hover/media:opacity-100">
            <Maximize2 className="size-3" />
          </span>
        </button>
      ) : (
        <div className="flex h-20 items-center justify-center rounded-md bg-muted/40 font-mono text-xs text-muted-foreground">
          {parsed.mediaType === "video" ? `Video ${parsed.videoId}` : "N/A"}
        </div>
      )}
    </div>
  );
}

function InlineValueSummary({
  value,
  field,
  query,
  locale,
  timezone,
}: {
  value: unknown;
  field: string;
  query?: string;
  locale: string;
  timezone: string;
}) {
  if (value === null || value === undefined) {
    return <span className="italic text-muted-foreground/70">N/A</span>;
  }

  if (field === "asset" && typeof value === "object") {
    const asset = value as { artifactId?: string; platform?: string };
    return (
      <span className="font-mono text-xs">
        {asset.artifactId ?? JSON.stringify(value).slice(0, 60)}
        {asset.platform ? ` (${asset.platform})` : ""}
      </span>
    );
  }

  if (field.includes("Date") && typeof value === "string") {
    return <span className="tabular-nums">{formatDateValue(value, locale, timezone)}</span>;
  }

  if (field.includes("Bytes") && typeof value === "number") {
    return <span className="font-mono tabular-nums">{calculateSize(value)}</span>;
  }

  if (field === "tags" && isTagLikeObject(value)) {
    return (
      <span className="inline-flex items-center rounded-md border border-white/10 bg-muted/50 px-1.5 py-0.5 text-xs font-medium">
        {value.name}
      </span>
    );
  }

  if (typeof value === "boolean") {
    return <span className="font-mono text-xs">{value ? "true" : "false"}</span>;
  }

  if (typeof value === "number") {
    return <span className="font-mono tabular-nums">{value.toLocaleString(locale)}</span>;
  }

  if (typeof value === "string") {
    const truncated = value.length > 110 ? `${value.slice(0, 110)}…` : value;
    return <HighlightedText text={truncated} query={query} />;
  }

  if (Array.isArray(value)) {
    return <span className="font-mono text-xs text-muted-foreground">[{value.length} items]</span>;
  }

  if (typeof value === "object") {
    const keys = Object.keys(value as Record<string, unknown>);
    return (
      <span className="font-mono text-xs text-muted-foreground">
        {`{${keys.slice(0, 3).join(", ")}${keys.length > 3 ? `, +${keys.length - 3}` : ""}}`}
      </span>
    );
  }

  return <span>{String(value)}</span>;
}

function ArrayPillDiff({ oldValue, newValue }: { oldValue: string[]; newValue: string[] }) {
  const oldSet = new Set(oldValue);
  const newSet = new Set(newValue);
  const removed = oldValue.filter((v) => !newSet.has(v));
  const added = newValue.filter((v) => !oldSet.has(v));

  if (removed.length === 0 && added.length === 0) {
    return <span className="text-xs italic text-muted-foreground">No element changes</span>;
  }

  const MAX_PILLS = 16;
  const visibleRemoved = removed.slice(0, MAX_PILLS);
  const visibleAdded = added.slice(0, MAX_PILLS);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {visibleRemoved.map((item) => (
        <span
          key={`rem-${item}`}
          className="inline-flex items-center rounded-md bg-rose-500/15 px-1.5 py-0.5 font-mono text-[11px] text-rose-300 line-through ring-1 ring-rose-500/25"
        >
          -{item}
        </span>
      ))}
      {removed.length > MAX_PILLS && (
        <span className="font-mono text-[11px] text-rose-400">
          +{removed.length - MAX_PILLS} more removed
        </span>
      )}
      {visibleAdded.map((item) => (
        <span
          key={`add-${item}`}
          className="inline-flex items-center rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300 ring-1 ring-emerald-500/25"
        >
          +{item}
        </span>
      ))}
      {added.length > MAX_PILLS && (
        <span className="font-mono text-[11px] text-emerald-400">
          +{added.length - MAX_PILLS} more added
        </span>
      )}
    </div>
  );
}

function ExpandedValueBlock({
  label,
  tone,
  value,
  field,
  query,
  locale,
  timezone,
}: {
  label: string;
  tone: "old" | "new";
  value: unknown;
  field: string;
  query?: string;
  locale: string;
  timezone: string;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-white/10 bg-background/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "text-xs font-semibold uppercase tracking-wide",
            tone === "old" ? "text-rose-400" : "text-emerald-400",
          )}
        >
          {label}
        </span>
        {value !== null && value !== undefined && <CopyJsonButton value={value} />}
      </div>
      <div className="overflow-x-auto text-xs leading-relaxed text-muted-foreground">
        {value === null || value === undefined ? (
          <span className="italic text-muted-foreground/70">N/A</span>
        ) : field.includes("Date") && typeof value === "string" ? (
          <span className="font-mono text-foreground">
            {formatDateValue(value, locale, timezone)}
          </span>
        ) : field.includes("Bytes") && typeof value === "number" ? (
          <span className="font-mono text-foreground">{calculateSize(value)}</span>
        ) : typeof value === "string" ? (
          <p className="whitespace-pre-wrap break-words text-foreground/90">
            <HighlightedText text={value} query={query} />
          </p>
        ) : typeof value === "object" ? (
          <JsonVisualizer data={value as JsonValue} />
        ) : (
          <span className="font-mono text-foreground">{String(value)}</span>
        )}
      </div>
    </div>
  );
}

export function ChangelogDiffRow({
  change,
  searchQuery,
  defaultExpanded = false,
}: {
  change: ChangelogChange;
  searchQuery?: string;
  defaultExpanded?: boolean;
}) {
  const { locale: rawLocale, timezone: rawTimezone } = useLocale();
  const locale = rawLocale ?? "en-US";
  const timezone = rawTimezone ?? "UTC";
  const { t } = useTranslation();
  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const [lightbox, setLightbox] = React.useState<{ src: string; label: string } | null>(null);

  const isKeyImage =
    change.field === "keyImages" &&
    (isKeyImageObject(change.oldValue) || isKeyImageObject(change.newValue));
  const isStringUpdate =
    change.changeType === "update" &&
    typeof change.oldValue === "string" &&
    typeof change.newValue === "string" &&
    !change.field.includes("Date");
  const isStringArrayUpdate =
    change.changeType === "update" &&
    isStringArray(change.oldValue) &&
    isStringArray(change.newValue);
  const isDateUpdate =
    change.changeType === "update" &&
    change.field.includes("Date") &&
    typeof change.oldValue === "string" &&
    typeof change.newValue === "string";
  const isBytesUpdate =
    change.changeType === "update" &&
    change.field.includes("Bytes") &&
    typeof change.oldValue === "number" &&
    typeof change.newValue === "number";

  const hasExpandableDetail =
    !isKeyImage &&
    ((typeof change.oldValue === "string" && change.oldValue.length > 80) ||
      (typeof change.newValue === "string" && change.newValue.length > 80) ||
      (typeof change.oldValue === "object" && change.oldValue !== null) ||
      (typeof change.newValue === "object" && change.newValue !== null));

  const actionLabels: Record<ChangelogActionType, string> = {
    insert: t("changelog.actions.insert"),
    update: t("changelog.actions.update"),
    delete: t("changelog.actions.delete"),
  };

  const noisy = isNoisyField(change.field);

  const deltaBadge = isDateUpdate
    ? formatDateDelta(change.oldValue as string, change.newValue as string)
    : isBytesUpdate
      ? formatByteDelta(change.oldValue as number, change.newValue as number)
      : null;

  const wordDiffTokens = React.useMemo(() => {
    if (!isStringUpdate) return null;
    const oldStr = change.oldValue as string;
    const newStr = change.newValue as string;
    if (!expanded && (oldStr.length > 180 || newStr.length > 180)) {
      return computeWordDiff(
        oldStr.length > 180 ? `${oldStr.slice(0, 180)}…` : oldStr,
        newStr.length > 180 ? `${newStr.slice(0, 180)}…` : newStr,
      );
    }
    return computeWordDiff(oldStr, newStr);
  }, [isStringUpdate, change.oldValue, change.newValue, expanded]);

  return (
    <>
      <div
        className={cn(
          "group/row relative border-t border-white/5 first:border-t-0 transition-colors",
          hasExpandableDetail && "cursor-pointer hover:bg-white/[0.025]",
          noisy && "opacity-75",
        )}
        onClick={hasExpandableDetail ? () => setExpanded((prev) => !prev) : undefined}
      >
        <div
          className={cn(
            "absolute inset-y-2 left-0 w-0.5 rounded-full",
            ACTION_BAR_STYLES[change.changeType],
          )}
        />

        <div className="flex flex-col gap-2 py-2.5 pl-3.5 pr-3 sm:flex-row sm:items-start sm:gap-4">
          {/* Left column: action badge + field name */}
          <div className="flex min-w-0 shrink-0 items-center justify-between gap-2 overflow-hidden sm:w-64 sm:flex-col sm:items-start sm:gap-1">
            <div className="flex w-full min-w-0 items-center gap-2">
              <span
                className={cn(
                  "inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                  ACTION_BADGE_STYLES[change.changeType],
                )}
              >
                {actionLabels[change.changeType] ?? change.changeType}
              </span>
              <span
                title={formatFieldLabel(change.field)}
                className="min-w-0 flex-1 truncate text-xs font-medium text-foreground"
              >
                {formatFieldLabel(change.field)}
              </span>
            </div>
            <span
              title={change.field}
              className="max-w-full truncate font-mono text-[11px] text-muted-foreground/80"
            >
              {change.field}
            </span>
          </div>

          {/* Right column: diff value */}
          <div className="min-w-0 flex-1 text-xs leading-relaxed">
            {isKeyImage ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {isKeyImageObject(change.oldValue) && (
                  <MediaPreviewCard
                    value={change.oldValue}
                    variant="old"
                    onOpenLightbox={(src, label) => setLightbox({ src, label })}
                  />
                )}
                {isKeyImageObject(change.newValue) && (
                  <MediaPreviewCard
                    value={change.newValue}
                    variant="new"
                    onOpenLightbox={(src, label) => setLightbox({ src, label })}
                  />
                )}
              </div>
            ) : isStringArrayUpdate ? (
              <ArrayPillDiff
                oldValue={change.oldValue as string[]}
                newValue={change.newValue as string[]}
              />
            ) : wordDiffTokens ? (
              <div className="break-words text-foreground/90">
                {wordDiffTokens.map((token, idx) => {
                  if (token.type === "removed") {
                    return (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: diff tokens are positional
                        key={idx}
                        className="rounded-sm bg-rose-500/15 px-0.5 text-rose-300 line-through"
                      >
                        <HighlightedText text={token.value} query={searchQuery} />
                      </span>
                    );
                  }
                  if (token.type === "added") {
                    return (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: diff tokens are positional
                        key={idx}
                        className="rounded-sm bg-emerald-500/15 px-0.5 text-emerald-300"
                      >
                        <HighlightedText text={token.value} query={searchQuery} />
                      </span>
                    );
                  }
                  return (
                    // biome-ignore lint/suspicious/noArrayIndexKey: diff tokens are positional
                    <React.Fragment key={idx}>
                      <HighlightedText text={token.value} query={searchQuery} />
                    </React.Fragment>
                  );
                })}
              </div>
            ) : change.changeType === "insert" ? (
              <div className="inline-flex flex-wrap items-center gap-1.5 text-emerald-300">
                <InlineValueSummary
                  value={change.newValue}
                  field={change.field}
                  query={searchQuery}
                  locale={locale}
                  timezone={timezone}
                />
              </div>
            ) : change.changeType === "delete" ? (
              <div className="inline-flex flex-wrap items-center gap-1.5 text-rose-300 line-through">
                <InlineValueSummary
                  value={change.oldValue}
                  field={change.field}
                  query={searchQuery}
                  locale={locale}
                  timezone={timezone}
                />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-rose-300/90 line-through">
                  <InlineValueSummary
                    value={change.oldValue}
                    field={change.field}
                    query={searchQuery}
                    locale={locale}
                    timezone={timezone}
                  />
                </span>
                <ArrowRight className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="text-emerald-300">
                  <InlineValueSummary
                    value={change.newValue}
                    field={change.field}
                    query={searchQuery}
                    locale={locale}
                    timezone={timezone}
                  />
                </span>
                {deltaBadge && (
                  <span className="inline-flex items-center rounded-full border border-white/10 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground tabular-nums">
                    {deltaBadge}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Expand chevron when detail is available */}
          {hasExpandableDetail && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((prev) => !prev);
              }}
              aria-expanded={expanded}
              aria-label={expanded ? t("changelog.entry.collapse") : t("changelog.entry.expand")}
              className="inline-flex size-6 shrink-0 items-center justify-center self-end rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:self-start"
            >
              {expanded ? (
                <ChevronDown className="size-3.5" />
              ) : (
                <ChevronRight className="size-3.5" />
              )}
            </button>
          )}
        </div>

        {/* Expanded rich detail drawer */}
        {expanded && hasExpandableDetail && (
          <div
            className="grid grid-cols-1 gap-3 border-t border-white/5 bg-muted/20 px-4 py-3 md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            {change.changeType !== "insert" && (
              <ExpandedValueBlock
                label={t("changelog.entry.previousValue")}
                tone="old"
                value={change.oldValue}
                field={change.field}
                query={searchQuery}
                locale={locale}
                timezone={timezone}
              />
            )}
            {change.changeType !== "delete" && (
              <ExpandedValueBlock
                label={t("changelog.entry.newValue")}
                tone="new"
                value={change.newValue}
                field={change.field}
                query={searchQuery}
                locale={locale}
                timezone={timezone}
              />
            )}
          </div>
        )}
      </div>

      {/* Lightbox modal for keyImages */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.label}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative flex max-h-[90vh] max-w-4xl flex-col gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 text-xs text-white/80">
              <span className="font-mono">{lightbox.label}</span>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="inline-flex size-7 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20"
                aria-label={t("changelog.entry.closePreview")}
              >
                <X className="size-4" />
              </button>
            </div>
            <img
              src={lightbox.src}
              alt={lightbox.label}
              className="max-h-[82vh] w-auto rounded-lg border border-white/15 object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}
