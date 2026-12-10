import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { DehydratedState } from "@tanstack/react-query";
import { dehydrate, HydrationBoundary, useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Code2,
  Copy,
  ExternalLink,
  FileDiff,
  Filter,
  RefreshCw,
} from "lucide-react";
import { httpClient } from "@/lib/http-client";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/app/localized-link";
import { ChangelogEntryCard } from "@/components/app/changelog/item";
import { ChangelogEmptyState, ChangelogSkeleton } from "@/components/app/changelog/timeline";
import {
  correctChanges,
  countChangeActions,
  formatAbsoluteTime,
  formatRelativeTime,
  getChangelogEntityInfo,
} from "@/components/app/changelog/utils";
import { type JsonValue, JsonVisualizer } from "@/components/app/json-tree";
import { useLocale } from "@/hooks/use-locale";
import i18n, { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { resolveChangelogDocument, type ChangelogEntry } from "@/types/changelog";

const CONTEXT_BADGE_STYLES: Record<string, string> = {
  offer: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30",
  item: "bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30",
  asset: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30",
  build: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
  sandbox: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
};

function changelogDetailQueryOptions(id: string) {
  return {
    queryKey: ["changelog", id] as const,
    queryFn: () => httpClient.v1Get<ChangelogEntry>(`/changelist/${id}`),
  };
}

export const Route = createFileRoute("/{-$locale}/changelog/$id")({
  loader: async ({ context, params }) => {
    const { queryClient } = context;
    const { id } = params;

    const entry = await queryClient
      .ensureQueryData(changelogDetailQueryOptions(id))
      .catch(() => null);

    return {
      dehydratedState: dehydrate(queryClient),
      id,
      entry,
    };
  },

  component: () => {
    const { dehydratedState } = Route.useLoaderData() as {
      dehydratedState: DehydratedState;
      id: string;
      entry: ChangelogEntry | null;
    };

    return (
      <HydrationBoundary state={dehydratedState}>
        <ChangeDetailPage />
      </HydrationBoundary>
    );
  },

  head({ loaderData }) {
    const entry = (loaderData as { entry?: ChangelogEntry | null } | undefined)?.entry;
    if (entry?.metadata) {
      const doc = resolveChangelogDocument(entry);
      const entity = getChangelogEntityInfo(
        entry.metadata.contextType,
        entry.metadata.contextId,
        doc,
      );
      return {
        meta: [
          {
            title: i18n.t("changelog.detail.metaTitleWithEntity", { title: entity.title }),
          },
        ],
      };
    }

    return {
      meta: [
        {
          title: i18n.t("changelog.detail.meta.title"),
        },
      ],
    };
  },
});

function ChangeDetailPage() {
  const { t } = useTranslation();
  const { locale: rawLocale, timezone: rawTimezone } = useLocale();
  const locale = rawLocale ?? "en-US";
  const timezone = rawTimezone ?? "UTC";
  const { id } = Route.useParams();

  const [viewMode, setViewMode] = React.useState<"diff" | "json">("diff");
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [copiedJson, setCopiedJson] = React.useState(false);

  const { data, isLoading, isError, refetch } = useQuery(changelogDetailQueryOptions(id));

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
        <ChangelogSkeleton count={1} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-card/80 p-8 text-center">
          <p className="text-sm font-medium text-destructive">{t("changelog.detail.error")}</p>
          <Button variant="outline" size="sm" onPress={() => void refetch()}>
            <RefreshCw className="size-3.5" />
            {t("changelog.detail.backToChangelog")}
          </Button>
        </div>
      </div>
    );
  }

  if (!data?.metadata) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
        <ChangelogEmptyState
          title={t("changelog.detail.notFound")}
          description={t("changelog.detail.notFoundDescription")}
        />
      </div>
    );
  }

  const resolvedDoc = resolveChangelogDocument(data);
  const entity = getChangelogEntityInfo(
    data.metadata.contextType,
    data.metadata.contextId,
    resolvedDoc,
  );
  const normalizedChanges = correctChanges(
    Array.isArray(data.metadata.changes) ? data.metadata.changes : [],
  );
  const actionCounts = countChangeActions(normalizedChanges);

  const contextLabelMap: Record<string, string> = {
    offer: t("changelog.contextTypes.offer"),
    item: t("changelog.contextTypes.item"),
    asset: t("changelog.contextTypes.asset"),
    build: t("changelog.contextTypes.build"),
    sandbox: t("changelog.contextTypes.sandbox"),
  };
  const contextLabel = contextLabelMap[data.metadata.contextType] ?? data.metadata.contextType;

  const handleCopyLink = () => {
    try {
      void navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyJson = () => {
    try {
      void navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link
          to="/{-$locale}/changelog"
          className="inline-flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          {t("changelog.detail.backToChangelog")}
        </Link>
        <ChevronRight className="size-3.5 opacity-60" aria-hidden="true" />
        <span className="max-w-[240px] truncate text-foreground">{entity.title}</span>
        <ChevronRight className="size-3.5 opacity-60" aria-hidden="true" />
        <span className="font-mono text-muted-foreground">{data._id.slice(0, 10)}</span>
      </nav>

      {/* Entity Context Banner */}
      <section className="flex flex-col gap-4 rounded-xl border border-white/10 bg-card/80 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          {entity.thumbnailUrl && (
            <div className="hidden size-16 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-muted/40 sm:block">
              <img
                src={entity.thumbnailUrl}
                alt={entity.title}
                className="size-full object-cover"
              />
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
                  CONTEXT_BADGE_STYLES[data.metadata.contextType] ??
                    "bg-muted/40 text-muted-foreground ring-1 ring-white/10",
                )}
              >
                {contextLabel}
              </span>
              <span className="text-xs text-muted-foreground">
                {t("changelog.detail.summaryChanges", { count: normalizedChanges.length })}
              </span>
              <div className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
                {actionCounts.insert > 0 && (
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-medium text-emerald-400">
                    +{actionCounts.insert}
                  </span>
                )}
                {actionCounts.update > 0 && (
                  <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-medium text-sky-400">
                    ~{actionCounts.update}
                  </span>
                )}
                {actionCounts.delete > 0 && (
                  <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-medium text-rose-400">
                    -{actionCounts.delete}
                  </span>
                )}
              </div>
            </div>

            <h1 className="font-display truncate text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {entity.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>
                {t("changelog.detail.recordedAt")}{" "}
                <strong className="font-medium text-foreground">
                  {formatRelativeTime(data.timestamp, locale)}
                </strong>
              </span>
              <span className="font-mono text-[11px] tabular-nums">
                {formatAbsoluteTime(data.timestamp, locale, timezone)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {entity.href && (
            <a
              href={entity.href}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-secondary px-3 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              {t("changelog.detail.viewEntity")}
            </a>
          )}
          <Link
            to="/{-$locale}/changelog"
            search={{ id: data.metadata.contextId }}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/10 bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50"
          >
            <Filter className="size-3.5" aria-hidden="true" />
            {t("changelog.detail.viewAllEntityChanges")}
          </Link>
          <Button variant="outline" size="lg" onPress={handleCopyLink}>
            {copiedLink ? (
              <Check className="size-3.5 text-emerald-400" />
            ) : (
              <Copy className="size-3.5" />
            )}
            {copiedLink ? t("changelog.detail.linkCopied") : t("changelog.detail.copyLink")}
          </Button>
        </div>
      </section>

      {/* View Mode Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          className="inline-flex items-center rounded-lg border border-white/10 bg-card/80 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "diff"}
            onClick={() => setViewMode("diff")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              viewMode === "diff"
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <FileDiff className="size-3.5" aria-hidden="true" />
            {t("changelog.detail.diffView")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "json"}
            onClick={() => setViewMode("json")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              viewMode === "json"
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Code2 className="size-3.5" aria-hidden="true" />
            {t("changelog.detail.rawJsonView")}
          </button>
        </div>
      </div>

      {/* Main Content */}
      {viewMode === "diff" ? (
        <ChangelogEntryCard
          _id={data._id}
          timestamp={data.timestamp}
          metadata={data.metadata}
          document={data.document}
          defaultExpanded
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/10 bg-card/80">
          <div className="flex items-center justify-between border-b border-white/8 px-4 py-2.5">
            <span className="font-mono text-xs text-muted-foreground">{data._id}</span>
            <Button variant="outline" size="sm" onPress={handleCopyJson}>
              {copiedJson ? (
                <Check className="size-3.5 text-emerald-400" />
              ) : (
                <Copy className="size-3.5" />
              )}
              {copiedJson ? t("changelog.entry.copied") : t("changelog.entry.copyValue")}
            </Button>
          </div>
          <div className="overflow-x-auto p-4 font-mono text-xs">
            <JsonVisualizer data={data as unknown as JsonValue} />
          </div>
        </div>
      )}
    </div>
  );
}
