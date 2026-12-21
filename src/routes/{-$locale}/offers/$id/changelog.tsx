import { useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { zodSearchValidator } from "@tanstack/router-zod-adapter";
import { useDebounce } from "@uidotdev/usehooks";
import { BarChart3, ChevronDown, ChevronUp, Loader2, Search, X } from "lucide-react";
import { z } from "zod";
import { ChangelogDailyChart } from "@/components/app/changelog-daily-chart";
import { ChangelogFieldsChart } from "@/components/app/changelog-fields.chart";
import { ChangelogTypesChart } from "@/components/app/changelog-types-chart";
import { ChangelogWeekdaysChart } from "@/components/app/changelog-weekdays-chart";
import {
  ChangelogDensityToggle,
  ChangelogEmptyState,
  ChangelogSkeleton,
  ChangelogTimeline,
} from "@/components/app/changelog/timeline";
import { DynamicPagination } from "@/components/app/dynamic-pagination";
import { Link } from "@/components/app/localized-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipTrigger } from "@/components/ui/tooltip";
import { useLocale } from "@/hooks/use-locale";
import { ClientOnly } from "@/lib/cllient-only";
import { generateOfferMeta, pickOfferMeta } from "@/lib/generate-offer-meta";
import { resolveOgImage } from "@/lib/og";
import { httpClient } from "@/lib/http-client";
import i18n, { useTranslation } from "@/lib/i18n";
import { offerChangeFields } from "@/lib/offer-change-fields";
import {
  fetchV1CursorPageAt,
  getV1TotalPages,
  type V1CursorPaginationMeta,
} from "@/lib/v1-adapters";
import { offerOnlyQueryOptions, resolveQueryLocale } from "@/queries/offer";
import type { ChangelogActionType, ChangelogEntry, ChangelogStats } from "@/types/changelog";

const changelogSearchSchema = z.object({
  query: z
    .preprocess(
      (value) => (typeof value === "string" && value.trim().length > 0 ? value : undefined),
      z.string().optional(),
    )
    .optional(),
  type: z
    .preprocess(
      (value) =>
        value === "insert" || value === "update" || value === "delete" ? value : undefined,
      z.enum(["insert", "update", "delete"]).optional(),
    )
    .optional(),
  field: z
    .preprocess(
      (value) => (typeof value === "string" && value.trim().length > 0 ? value : undefined),
      z.string().optional(),
    )
    .optional(),
  page: z
    .preprocess((value) => {
      const num =
        typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
      return Number.isInteger(num) && num >= 1 ? num : undefined;
    }, z.number().int().min(1).optional())
    .optional(),
});

type ChangelogWithPagination = {
  elements: ChangelogEntry[];
  page: number;
  limit: number;
  totalCount: number | null;
  totalPages: number | null;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

const getChangelog = (
  id: string,
  page: number,
  query?: string,
  field?: string,
  type?: ChangelogActionType,
) => {
  const trimmedQuery = query?.trim() || undefined;
  const limit = 20;
  return {
    queryKey: ["changelog", { id, page, query: trimmedQuery, field, type }],
    queryFn: async () => {
      try {
        const { envelope, resolvedPage, hasMore, total } = await fetchV1CursorPageAt<
          ChangelogEntry[],
          V1CursorPaginationMeta
        >(
          (cursor) =>
            httpClient.v1GetEnvelope<ChangelogEntry[], V1CursorPaginationMeta>(
              `/offers/${id}/changelog`,
              {
                params: {
                  cursor,
                  limit,
                  query: trimmedQuery,
                  field,
                  type,
                },
              },
            ),
          page,
          `offer-changelog:${id}:${trimmedQuery ?? ""}:${field ?? ""}:${type ?? ""}`,
        );
        const elements = Array.isArray(envelope?.data) ? envelope.data : [];
        const totalPages = getV1TotalPages(envelope?.meta?.pagination, limit);
        return {
          elements,
          page: resolvedPage,
          limit: envelope?.meta?.pagination?.limit ?? limit,
          totalCount: total,
          totalPages,
          hasNextPage: hasMore,
          hasPreviousPage: resolvedPage > 1,
        } satisfies ChangelogWithPagination;
      } catch {
        return null;
      }
    },
    placeholderData: keepPreviousData,
  };
};

export const Route = createFileRoute("/{-$locale}/offers/$id/changelog")({
  component: ChangelogPage,

  validateSearch: zodSearchValidator(changelogSearchSchema),

  loaderDeps: ({ search }) => ({
    query: search.query,
    type: search.type,
    field: search.field,
    page: search.page ?? 1,
  }),

  loader: async ({ params, context, deps }) => {
    const { queryClient, country, locale, cookies } = context;
    const { id } = params;
    const resolvedLocale = resolveQueryLocale(
      import.meta.env.SSR ? locale : (locale ?? cookies?.user_locale),
    );
    const offerQuery = offerOnlyQueryOptions(id, resolvedLocale);

    if (import.meta.env.SSR) {
      const [offer, ogImage] = await Promise.all([
        queryClient.ensureQueryData(offerQuery).catch(() => null),
        resolveOgImage({
          kind: "offer",
          id,
          country: country ?? "US",
          locale: resolvedLocale,
          section: "Changelog",
        }).catch(() => null),
      ]);

      return {
        country,
        offerMeta: pickOfferMeta(offer),
        isOfferLoaded: true,
        ogImage,
      };
    }

    const page = deps.page ?? 1;
    const query = deps.query?.trim() || undefined;
    const field = deps.field;
    const type = deps.type;

    const cachedOffer = queryClient.getQueryData(offerQuery.queryKey);
    void queryClient.prefetchQuery(offerQuery);
    void queryClient.prefetchQuery(getChangelog(id, page, query, field, type));

    return {
      country,
      offerMeta: pickOfferMeta(cachedOffer),
      isOfferLoaded: cachedOffer !== undefined,
      ogImage: null,
    };
  },

  head: (ctx) => {
    if (!ctx.loaderData) {
      return {
        meta: [],
      };
    }

    const { offerMeta, isOfferLoaded, country, ogImage } = ctx.loaderData;

    if (!offerMeta) {
      if (!isOfferLoaded) {
        return {
          meta: [],
        };
      }

      return {
        meta: [
          {
            title: i18n.t("offerDetail.common.offerNotFound"),
            description: i18n.t("offerDetail.common.offerNotFound"),
          },
        ],
      };
    }

    return {
      meta: generateOfferMeta(offerMeta, "Changelog", country || "US", ogImage),
    };
  },
});

const changelogTypes: Record<ChangelogActionType, { label: string; color: string }> = {
  update: {
    label: "Update",
    color: "hsl(var(--chart-1))",
  },
  delete: {
    label: "Delete",
    color: "hsl(var(--chart-2))",
  },
  insert: {
    label: "Insert",
    color: "var(--chart-3)",
  },
};

function ChangelogPage() {
  const { t } = useTranslation();
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { locale } = useLocale();
  const resolvedLocale = locale || "en-US";

  const page = search.page ?? 1;
  const type = search.type;
  const field = search.field;
  const urlQuery = search.query?.trim() || undefined;

  const [searchInput, setSearchInput] = useState(search.query ?? "");
  const debouncedQuery = useDebounce(searchInput, 450);
  const [compact, setCompact] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);

  const lastNavigatedQueryRef = useRef<string | undefined>(urlQuery);

  // Sync external URL changes (e.g. browser back/forward) into the local input
  useEffect(() => {
    if (urlQuery !== lastNavigatedQueryRef.current) {
      lastNavigatedQueryRef.current = urlQuery;
      setSearchInput(search.query ?? "");
    }
  }, [urlQuery, search.query]);

  // Push debounced search input changes to the URL search params
  useEffect(() => {
    const normalizedDebounced = debouncedQuery.trim() || undefined;
    if (normalizedDebounced === urlQuery) return;

    lastNavigatedQueryRef.current = normalizedDebounced;
    void navigate({
      search: (prev) => ({
        ...prev,
        query: normalizedDebounced,
        page: undefined,
      }),
      replace: true,
      resetScroll: false,
    });
  }, [debouncedQuery, urlQuery, navigate]);

  const { data, isLoading, isFetching } = useQuery(getChangelog(id, page, urlQuery, field, type));

  const { data: stats } = useQuery({
    queryKey: ["changelog-stats", { id }],
    queryFn: () =>
      httpClient.v1Get<ChangelogStats>(`/offers/${id}/changelog/stats`, {
        params: {
          // One year ago
          from: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
          to: new Date().toISOString(),
        },
      }),
  });

  const { data: offer } = useQuery(offerOnlyQueryOptions(id, resolvedLocale));

  const elements = data?.elements;
  const sortedEntries = useMemo(() => {
    const items = Array.isArray(elements) ? elements : [];
    return [...items].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  }, [elements]);

  const fieldOptions = useMemo(() => {
    if (!field || offerChangeFields.includes(field)) return offerChangeFields;
    return [field, ...offerChangeFields];
  }, [field]);

  const statsSummary = useMemo(() => {
    if (!stats) return null;
    const inserts = stats.changeTypes?.insert ?? 0;
    const updates = stats.changeTypes?.update ?? 0;
    const deletes = stats.changeTypes?.delete ?? 0;
    const dailyTotal = Object.values(stats.dailyChanges ?? {}).reduce(
      (sum, count) => sum + (typeof count === "number" ? count : 0),
      0,
    );
    const total = inserts + updates + deletes || dailyTotal;
    return { total, inserts, updates, deletes };
  }, [stats]);

  const hasActiveFilters = Boolean(type || field || searchInput.trim() || urlQuery);

  const handleResetFilters = () => {
    lastNavigatedQueryRef.current = undefined;
    setSearchInput("");
    void navigate({
      search: {},
      replace: true,
      resetScroll: false,
    });
  };

  const handlePageChange = (nextPage: number) => {
    const safePage = Math.max(1, nextPage);
    void navigate({
      search: (prev) => ({
        ...prev,
        page: safePage > 1 ? safePage : undefined,
      }),
      resetScroll: false,
    });
    window.scrollTo({
      top: document.getElementById("changelog-title")?.offsetTop,
      behavior: "smooth",
    });
  };

  return (
    <section className="mt-6 flex flex-col gap-5">
      {/* Section Header */}
      <div className="flex flex-col gap-3 border-b border-border/60 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap items-center gap-2.5">
          <TooltipTrigger>
            <span tabIndex={0} className="inline-flex items-center gap-2">
              <h2
                className="font-display text-xl font-bold tracking-tight text-foreground underline decoration-dotted decoration-border/60 underline-offset-4 sm:text-2xl"
                id="changelog-title"
              >
                {t("offerDetail.changelog.title")}
              </h2>
            </span>
            <Tooltip
              placement="top start"
              className="flex-col items-start gap-1 border border-white/10 bg-background p-3 shadow-lg"
            >
              <p className="text-sm text-muted-foreground">{t("offerDetail.changelog.tooltip")}</p>
              <p className="text-sm text-muted-foreground">
                {t("offerDetail.changelog.sandboxChangelogPrefix")}{" "}
                <Link
                  to="/{-$locale}/sandboxes/$id/changelog"
                  params={{ id: offer?.namespace ?? "epic" }}
                  className="underline decoration-dotted decoration-border/60 underline-offset-4 transition-colors duration-150 hover:text-foreground"
                >
                  {t("offerDetail.changelog.sandboxChangelog")}
                </Link>
                .
              </p>
            </Tooltip>
          </TooltipTrigger>
          {data?.totalCount !== null && data?.totalCount !== undefined && (
            <span className="inline-flex items-center rounded-full border border-white/10 bg-card/80 px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {data.totalCount.toLocaleString(resolvedLocale)}
            </span>
          )}
          {isFetching && (
            <Loader2
              className="size-4 animate-spin text-muted-foreground"
              aria-label={t("changelog.index.loading")}
            />
          )}
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <ChangelogDensityToggle compact={compact} onChange={setCompact} />
        </div>
      </div>

      {/* Compact Stats KPI Strip + Collapsible Analytics Panel */}
      {stats && statsSummary && (
        <div className="overflow-hidden rounded-xl border border-white/10 bg-card/80">
          <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-6">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {t("changelog.charts.totalChangesLabel")}
                </span>
                <span className="font-mono text-base font-semibold text-foreground tabular-nums">
                  {statsSummary.total.toLocaleString(resolvedLocale)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-emerald-400/90">
                  {t("changelog.charts.insertsLabel")}
                </span>
                <span className="font-mono text-base font-semibold text-emerald-400 tabular-nums">
                  +{statsSummary.inserts.toLocaleString(resolvedLocale)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-sky-400/90">
                  {t("changelog.charts.updatesLabel")}
                </span>
                <span className="font-mono text-base font-semibold text-sky-400 tabular-nums">
                  ~{statsSummary.updates.toLocaleString(resolvedLocale)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-rose-400/90">
                  {t("changelog.charts.deletesLabel")}
                </span>
                <span className="font-mono text-base font-semibold text-rose-400 tabular-nums">
                  -{statsSummary.deletes.toLocaleString(resolvedLocale)}
                </span>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onPress={() => setShowAnalytics((prev) => !prev)}
              aria-expanded={showAnalytics}
              className="self-start border-white/10 bg-background/50 transition-colors hover:border-primary/50 sm:self-auto"
            >
              <BarChart3 className="size-3.5 text-primary" aria-hidden="true" />
              <span>
                {showAnalytics
                  ? t("changelog.charts.hideAnalytics")
                  : t("changelog.charts.showAnalytics")}
              </span>
              {showAnalytics ? (
                <ChevronUp className="size-3.5 text-muted-foreground" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
              )}
            </Button>
          </div>

          {showAnalytics && (
            <ClientOnly>
              <div className="flex flex-col gap-4 border-t border-white/10 p-4">
                <ChangelogDailyChart chartData={stats.dailyChanges} />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <ChangelogWeekdaysChart chartData={stats.weekdayChanges} />
                  <ChangelogFieldsChart chartData={stats.changeFields} />
                  <ChangelogTypesChart chartData={stats.changeTypes} />
                </div>
              </div>
            </ClientOnly>
          )}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-card/60 p-2.5">
        <Select
          selectedKey={type ?? "all"}
          onSelectionChange={(value) => {
            const str = value == null ? "all" : String(value);
            const nextType =
              str === "insert" || str === "update" || str === "delete" ? str : undefined;
            void navigate({
              search: (prev) => ({
                ...prev,
                type: nextType,
                page: undefined,
              }),
              resetScroll: false,
            });
          }}
          placeholder={t("offerDetail.changelog.allTypes")}
        >
          <SelectTrigger className="w-[145px] border-white/10 bg-background/60 transition-colors duration-150 hover:border-primary/60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem id="all">{t("offerDetail.changelog.allTypes")}</SelectItem>
            <Separator className="my-2" />
            <SelectItem id="insert" textValue={t("offerDetail.changelog.typeInsert")}>
              <ChangeTypeBubble type="insert" />
            </SelectItem>
            <SelectItem id="update" textValue={t("offerDetail.changelog.typeUpdate")}>
              <ChangeTypeBubble type="update" />
            </SelectItem>
            <SelectItem id="delete" textValue={t("offerDetail.changelog.typeDelete")}>
              <ChangeTypeBubble type="delete" />
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          selectedKey={field ?? "all"}
          onSelectionChange={(value) => {
            const str = value == null ? "all" : String(value);
            void navigate({
              search: (prev) => ({
                ...prev,
                field: str === "all" ? undefined : str,
                page: undefined,
              }),
              resetScroll: false,
            });
          }}
          placeholder={t("offerDetail.changelog.selectField")}
        >
          <SelectTrigger className="w-[175px] border-white/10 bg-background/60 transition-colors duration-150 hover:border-primary/60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem id="all">{t("offerDetail.changelog.allFields")}</SelectItem>
            <Separator className="my-2" />
            {fieldOptions.map((option) => (
              <SelectItem key={option} id={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            placeholder={t("offerDetail.changelog.search")}
            className="w-full border-white/10 bg-background/60 pl-8 transition-colors duration-150 hover:border-primary/60"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onPress={handleResetFilters}
            className="ml-auto text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden="true" />
            <span>{t("changelog.index.clearFilters")}</span>
          </Button>
        )}
      </div>

      {/* Feed / Loading / Empty States */}
      {isLoading ? (
        <ChangelogSkeleton count={4} />
      ) : !data || sortedEntries.length === 0 ? (
        <ChangelogEmptyState
          title={
            hasActiveFilters
              ? t("changelog.index.emptyTitle")
              : t("offerDetail.changelog.noChangelog")
          }
          description={hasActiveFilters ? t("changelog.index.emptyDescription") : undefined}
          onReset={hasActiveFilters ? handleResetFilters : undefined}
          resetLabel={hasActiveFilters ? t("changelog.index.clearFilters") : undefined}
        />
      ) : (
        <ChangelogTimeline entries={sortedEntries} searchQuery={debouncedQuery} compact={compact} />
      )}

      {/* Pagination */}
      {data && (sortedEntries.length > 0 || page > 1) && (
        <div className="[&_button]:transition-colors [&_button]:duration-150">
          <DynamicPagination
            cursorMode
            currentPage={page}
            totalPages={data.totalPages}
            hasMore={data.hasNextPage}
            setPage={handlePageChange}
          />
        </div>
      )}
    </section>
  );
}

function ChangeTypeBubble({ type }: { type: ChangelogActionType }) {
  const { t } = useTranslation();
  const entry = changelogTypes[type];
  const labelMap: Record<ChangelogActionType, string> = {
    update: t("offerDetail.changelog.typeUpdate"),
    delete: t("offerDetail.changelog.typeDelete"),
    insert: t("offerDetail.changelog.typeInsert"),
  };
  return (
    <span className="inline-flex items-center gap-2">
      <span className="size-2 rounded-full" style={{ backgroundColor: entry?.color }} />
      {labelMap[type] ?? entry?.label}
    </span>
  );
}
