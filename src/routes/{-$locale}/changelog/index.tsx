import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { zodSearchValidator } from "@tanstack/router-zod-adapter";
import { httpClient } from "@/lib/http-client";
import {
  fetchV1CursorPageAt,
  getV1TotalPages,
  type V1CursorPaginationMeta,
} from "@/lib/v1-adapters";
import type { DehydratedState } from "@tanstack/react-query";
import { dehydrate, HydrationBoundary, keepPreviousData, useQuery } from "@tanstack/react-query";
import { useDebounce } from "@uidotdev/usehooks";
import { Loader2, RefreshCw, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DynamicPagination } from "@/components/app/dynamic-pagination";
import {
  ChangelogDensityToggle,
  ChangelogEmptyState,
  ChangelogSkeleton,
  ChangelogTimeline,
} from "@/components/app/changelog/timeline";
import { useLocale } from "@/hooks/use-locale";
import i18n, { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ChangelogContextType, ChangelogEntry } from "@/types/changelog";

const CONTEXT_TYPES: ChangelogContextType[] = ["offer", "item", "asset", "build", "sandbox"];

export interface ChangelogSearchResponse {
  hits: ChangelogEntry[];
  query: string;
  processingTimeMs: number;
  limit: number;
  offset: number;
  estimatedTotalHits: number;
  page: number;
  hasMore?: boolean;
  totalPages?: number | null;
}

const searchParamsSchema = z.object({
  query: z
    .preprocess((value) => {
      if (typeof value === "string") return value;
      if (typeof value === "boolean") return "";
      return undefined;
    }, z.string())
    .optional(),
  type: z
    .preprocess(
      (value) => {
        if (typeof value === "string" && CONTEXT_TYPES.includes(value as ChangelogContextType)) {
          return value;
        }
        return undefined;
      },
      z.enum(["offer", "item", "asset", "build", "sandbox"]),
    )
    .optional(),
  id: z
    .preprocess((value) => {
      if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : undefined;
      }
      return undefined;
    }, z.string())
    .optional(),
  page: z.coerce.number().int().min(1).optional(),
});

async function fetchChangelogFeedPage(params: {
  query: string;
  type?: ChangelogContextType;
  id?: string;
  page: number;
}): Promise<ChangelogSearchResponse> {
  const trimmed = params.query.trim();
  const normalizedType = params.type;
  const normalizedId = params.id?.trim() || undefined;
  const limit = 20;
  const hasFilters = Boolean(trimmed || normalizedType || normalizedId);

  const { envelope, resolvedPage, hasMore, total } = await fetchV1CursorPageAt<
    ChangelogEntry[],
    V1CursorPaginationMeta
  >(
    (cursor) =>
      hasFilters
        ? httpClient.v1GetEnvelope<ChangelogEntry[], V1CursorPaginationMeta>("/search/changelog", {
            params: {
              query: trimmed || undefined,
              type: normalizedType,
              id: normalizedId,
              limit,
              cursor,
            },
          })
        : httpClient.v1GetEnvelope<ChangelogEntry[], V1CursorPaginationMeta>("/changelog", {
            params: {
              limit,
              cursor,
            },
          }),
    params.page,
    hasFilters
      ? `search-changelog:${trimmed}:${normalizedType ?? ""}:${normalizedId ?? ""}`
      : "catalog-changelog",
  );

  const hits = Array.isArray(envelope?.data) ? envelope.data : [];
  const tookMs =
    (envelope?.meta as { result?: { tookMs?: number } } | undefined)?.result?.tookMs ?? 0;

  return {
    hits,
    query: trimmed,
    processingTimeMs: tookMs,
    limit: envelope?.meta?.pagination?.limit ?? limit,
    offset: 0,
    estimatedTotalHits: total ?? hits.length,
    page: resolvedPage,
    hasMore,
    totalPages: getV1TotalPages(envelope?.meta?.pagination, limit),
  };
}

function buildChangelogQueryKey(params: {
  query: string;
  type?: ChangelogContextType;
  id?: string;
  page: number;
}) {
  return [
    "changelogs",
    {
      query: params.query.trim(),
      type: params.type ?? null,
      id: params.id?.trim() || null,
      page: params.page,
    },
  ] as const;
}

export const Route = createFileRoute("/{-$locale}/changelog/")({
  validateSearch: zodSearchValidator(searchParamsSchema),

  loaderDeps: ({ search }) => ({
    query: search.query ?? "",
    type: search.type,
    id: search.id,
    page: search.page ?? 1,
  }),

  loader: async ({ context, deps }) => {
    const { queryClient } = context;

    await queryClient.prefetchQuery({
      queryKey: buildChangelogQueryKey(deps),
      queryFn: () => fetchChangelogFeedPage(deps).catch(() => null),
    });

    return {
      dehydratedState: dehydrate(queryClient),
    };
  },

  component: () => {
    const { dehydratedState } = Route.useLoaderData() as {
      dehydratedState: DehydratedState;
    };

    return (
      <HydrationBoundary state={dehydratedState}>
        <ChangelogPage />
      </HydrationBoundary>
    );
  },

  head() {
    return {
      meta: [
        {
          title: i18n.t("changelog.index.meta.title"),
        },
      ],
    };
  },
});

function ChangelogPage() {
  const { t } = useTranslation();
  const { locale: rawLocale } = useLocale();
  const locale = rawLocale ?? "en-US";
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const urlQuery = search.query ?? "";
  const urlType = search.type;
  const urlId = search.id;
  const urlPage = search.page ?? 1;

  const [inputValue, setInputValue] = React.useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = React.useState(urlQuery);
  const [compact, setCompact] = React.useState(false);
  const debouncedInput = useDebounce(inputValue, 350);

  if (prevUrlQuery !== urlQuery) {
    setPrevUrlQuery(urlQuery);
    setInputValue(urlQuery);
  }

  // Sync debounced input to URL search params
  React.useEffect(() => {
    const nextTrimmed = debouncedInput.trim();
    if (nextTrimmed === urlQuery.trim()) return;

    void navigate({
      search: {
        query: nextTrimmed || undefined,
        type: urlType,
        id: urlId,
        page: 1,
      },
      replace: true,
      resetScroll: false,
    });
  }, [debouncedInput, navigate, urlId, urlQuery, urlType]);

  const queryParams = React.useMemo(
    () => ({
      query: urlQuery,
      type: urlType,
      id: urlId,
      page: urlPage,
    }),
    [urlId, urlPage, urlQuery, urlType],
  );

  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: buildChangelogQueryKey(queryParams),
    queryFn: () => fetchChangelogFeedPage(queryParams),
    refetchOnMount: false,
    placeholderData: keepPreviousData,
  });

  // Clamp out-of-range page returned by cursor adapter
  React.useEffect(() => {
    if (data && !isPlaceholderData && data.page !== urlPage) {
      void navigate({
        search: {
          query: urlQuery.trim() || undefined,
          type: urlType,
          id: urlId,
          page: data.page,
        },
        replace: true,
        resetScroll: false,
      });
    }
  }, [data, isPlaceholderData, navigate, urlId, urlPage, urlQuery, urlType]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextTrimmed = inputValue.trim();
    void navigate({
      search: {
        query: nextTrimmed || undefined,
        type: urlType,
        id: urlId,
        page: 1,
      },
      resetScroll: false,
    });
  };

  const handleTypeChange = (nextType?: ChangelogContextType) => {
    void navigate({
      search: {
        query: urlQuery.trim() || undefined,
        type: nextType,
        id: urlId,
        page: 1,
      },
      resetScroll: false,
    });
  };

  const handleEntityFilter = (contextId: string) => {
    void navigate({
      search: {
        query: urlQuery.trim() || undefined,
        type: urlType,
        id: contextId,
        page: 1,
      },
      resetScroll: true,
    });
  };

  const handleClearEntityFilter = () => {
    void navigate({
      search: {
        query: urlQuery.trim() || undefined,
        type: urlType,
        id: undefined,
        page: 1,
      },
      resetScroll: false,
    });
  };

  const handleResetFilters = () => {
    setInputValue("");
    void navigate({
      search: {},
      resetScroll: false,
    });
  };

  const handlePageChange = (newPage: number) => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    void navigate({
      search: {
        query: urlQuery.trim() || undefined,
        type: urlType,
        id: urlId,
        page: newPage,
      },
    });
  };

  const validHits = React.useMemo(
    () => (data?.hits ?? []).filter((hit) => Boolean(hit?.metadata)),
    [data?.hits],
  );

  const hasActiveFilters = Boolean(urlQuery.trim() || urlType || urlId);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
      {/* Page Header */}
      <header className="flex flex-col gap-4 border-b border-border/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t("nav.changelog")}
            </h1>
            {typeof data?.estimatedTotalHits === "number" && data.estimatedTotalHits > 0 && (
              <span className="inline-flex items-center rounded-full border border-white/10 bg-card/80 px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                {t("changelog.index.totalEntries", {
                  count: data.estimatedTotalHits.toLocaleString(locale),
                })}
              </span>
            )}
            {typeof data?.processingTimeMs === "number" && data.processingTimeMs > 0 && (
              <span className="inline-flex items-center rounded-full border border-white/10 bg-muted/40 px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                {t("changelog.index.tookMs", { ms: Math.round(data.processingTimeMs) })}
              </span>
            )}
            {isFetching && !isLoading && (
              <Loader2
                className="size-4 animate-spin text-muted-foreground"
                aria-label={t("changelog.index.loading")}
              />
            )}
          </div>
          <p className="text-sm text-muted-foreground">{t("changelog.index.subtitle")}</p>
        </div>

        <ChangelogDensityToggle compact={compact} onChange={setCompact} />
      </header>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-card/80 p-2 shadow-sm transition-[box-shadow,border-color,background-color] duration-200 ease-out focus-within:border-primary/60"
        >
          <Search className="ml-2 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            placeholder={t("changelog.index.searchPlaceholder")}
            className="h-9 flex-1 border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-0"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          />
          {inputValue && (
            <button
              type="button"
              onClick={() => {
                setInputValue("");
                void navigate({
                  search: {
                    query: undefined,
                    type: urlType,
                    id: urlId,
                    page: 1,
                  },
                  resetScroll: false,
                });
              }}
              aria-label={t("changelog.index.clearFilters")}
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
          <Button type="submit" size="lg" className="shrink-0">
            {t("changelog.index.searchButton")}
          </Button>
        </form>

        {/* Entity Type Pills + Active Entity Filter Chip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleTypeChange(undefined)}
              aria-pressed={!urlType}
              className={cn(
                "rounded-lg border px-3 py-1 text-xs font-medium transition-colors",
                !urlType
                  ? "border-primary/50 bg-primary/15 text-primary"
                  : "border-white/10 bg-card/70 text-muted-foreground hover:border-white/20 hover:text-foreground",
              )}
            >
              {t("changelog.index.allTypes")}
            </button>
            {CONTEXT_TYPES.map((ctxType) => (
              <button
                key={ctxType}
                type="button"
                onClick={() => handleTypeChange(ctxType)}
                aria-pressed={urlType === ctxType}
                className={cn(
                  "rounded-lg border px-3 py-1 text-xs font-medium transition-colors",
                  urlType === ctxType
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-white/10 bg-card/70 text-muted-foreground hover:border-white/20 hover:text-foreground",
                )}
              >
                {t(`changelog.contextTypes.${ctxType}`)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {urlId && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs text-foreground">
                <span className="text-muted-foreground">
                  {t("changelog.index.filteringEntity")}:
                </span>
                <span className="font-mono font-medium">{urlId.slice(0, 12)}</span>
                <button
                  type="button"
                  onClick={handleClearEntityFilter}
                  aria-label={t("changelog.index.clearFilters")}
                  className="ml-0.5 rounded p-0.5 text-muted-foreground transition-colors hover:bg-primary/20 hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </span>
            )}
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onPress={handleResetFilters}>
                {t("changelog.index.clearFilters")}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Feed Content */}
      {isLoading ? (
        <ChangelogSkeleton count={5} />
      ) : isError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-card/80 p-8 text-center">
          <p className="text-sm font-medium text-destructive">{t("changelog.index.error")}</p>
          <Button variant="outline" size="sm" onPress={() => void refetch()}>
            <RefreshCw className="size-3.5" />
            {t("changelog.index.searchButton")}
          </Button>
        </div>
      ) : validHits.length === 0 ? (
        <ChangelogEmptyState
          title={t("changelog.index.emptyTitle")}
          description={t("changelog.index.emptyDescription")}
          onReset={hasActiveFilters ? handleResetFilters : undefined}
          resetLabel={t("changelog.index.clearFilters")}
        />
      ) : (
        <ChangelogTimeline
          entries={validHits}
          searchQuery={debouncedInput.trim() || urlQuery}
          compact={compact}
          onFilterByEntity={(contextId) => handleEntityFilter(contextId)}
        />
      )}

      {validHits.length > 0 && (
        <DynamicPagination
          cursorMode
          totalPages={data?.totalPages ?? null}
          hasMore={data?.hasMore}
          currentPage={urlPage}
          setPage={handlePageChange}
        />
      )}
    </div>
  );
}
