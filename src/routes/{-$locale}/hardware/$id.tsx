import { useCallback, useEffect, useState } from "react";
import {
  dehydrate,
  HydrationBoundary,
  useQuery,
  type DehydratedState,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { ColumnFiltersState } from "@tanstack/react-table";
import {
  AlertCircle,
  Inbox,
  Info,
  LayoutGrid,
  List,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
} from "lucide-react";
import { OfferListItem } from "@/components/app/game-card";
import { OfferCard } from "@/components/app/offer-card";
import { HardwareHeader } from "@/components/hardware/hardware-header";
import { columns } from "@/components/tables/items/columns";
import { DataTable } from "@/components/tables/items/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCountry } from "@/hooks/use-country";
import { useLocale } from "@/hooks/use-locale";
import {
  cleanHardwareDetailSearch,
  formatHardwareIdFallback,
  getHardwareDisplayName,
  updateHardwareDetailSearch,
  validateHardwareDetailSearch,
  type HardwareDetailSearch,
} from "@/lib/hardware";
import i18n from "@/lib/i18n";
import { offersDictionary, offerTypeValues } from "@/lib/offers-dictionary";
import { useTranslation } from "@/lib/paraglide-react";
import { cn } from "@/lib/utils";
import {
  hardwareDetailQueryOptions,
  hardwareItemsQueryOptions,
  hardwareOffersQueryOptions,
  isHardwareNotFoundError,
} from "@/queries/hardware";
import type {
  HardwareCompatibilityMode,
  HardwareEntry,
  HardwareOffersSort,
} from "@/types/hardware";

const editorialTableSurface =
  "[&_.rounded-md.border]:rounded-xl [&_.rounded-md.border]:border-white/10 [&_.rounded-md.border]:bg-card/40 [&_thead_tr]:border-border/50 [&_tbody_tr]:border-border/30 [&_tbody_tr:hover]:bg-card/80";

const ALL_OFFER_TYPES_KEY = "__ALL__";

export const Route = createFileRoute("/{-$locale}/hardware/$id")({
  validateSearch: validateHardwareDetailSearch,
  loaderDeps: ({ search }) => search,
  headers: () => ({
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600",
  }),
  loader: async ({ context, params, deps }) => {
    const { queryClient } = context;
    const country = context.country || "US";
    const locale = context.locale || "en-US";

    let hardware: HardwareEntry | null = null;
    let notFound = false;

    try {
      hardware = await queryClient.fetchQuery(hardwareDetailQueryOptions(params.id));
    } catch (error) {
      if (isHardwareNotFoundError(error)) {
        notFound = true;
      }
    }

    if (hardware) {
      if (deps.tab === "items") {
        await queryClient
          .prefetchQuery(
            hardwareItemsQueryOptions({
              id: params.id,
              platform: deps.platform,
              tier: deps.tier,
              filters: [],
              page: 1,
              limit: 20,
            }),
          )
          .catch(() => null);
      } else {
        await queryClient
          .prefetchQuery(
            hardwareOffersQueryOptions({
              id: params.id,
              country,
              locale,
              platform: deps.platform,
              tier: deps.tier,
              mode: deps.mode,
              includeGeneric: deps.includeGeneric,
              sort: deps.sort,
              offerType: deps.offerType,
              title: deps.q,
              page: deps.page,
              limit: deps.pageSize,
            }),
          )
          .catch(() => null);
      }
    }

    return {
      id: params.id,
      hardware,
      notFound,
      dehydratedState: dehydrate(queryClient),
    };
  },
  head: ({ params, loaderData }) => {
    if (loaderData?.notFound) {
      const title = i18n.t("hardware.notFoundTitle");
      const description = i18n.t("hardware.notFoundDescription");
      return {
        meta: [
          { title },
          { name: "description", content: description },
          { property: "og:title", content: title },
          { property: "og:description", content: description },
        ],
      };
    }

    const name = loaderData?.hardware
      ? getHardwareDisplayName(loaderData.hardware)
      : formatHardwareIdFallback(params.id);
    const title = i18n.t("hardware.meta.title", { name });
    const description = i18n.t("hardware.meta.description", { name });

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
    };
  },
  component: HardwareDetailRoute,
});

function HardwareDetailRoute() {
  const { dehydratedState } = Route.useLoaderData() as {
    dehydratedState: DehydratedState;
  };
  return (
    <HydrationBoundary state={dehydratedState}>
      <HardwareDetailPage />
    </HydrationBoundary>
  );
}

function HardwareDetailSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <Skeleton className="h-4 w-56" />
      <div className="rounded-xl border border-white/10 bg-card/80 p-5 md:p-6">
        <div className="flex items-start gap-4">
          <Skeleton className="size-16 rounded-xl" />
          <div className="flex-1 space-y-3">
            <div className="flex gap-2">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-9 w-72 max-w-full" />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static loading skeleton tiles
            <Skeleton key={index} className="h-16 rounded-lg" />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static loading skeleton cards
          <Skeleton key={index} className="aspect-[3/4] rounded-lg" />
        ))}
      </div>
    </div>
  );
}

function HardwareQueryState({
  loading,
  error,
  errorText,
  retry,
  empty,
  emptyText,
  noMatchesText,
  reset,
  variant = "cards",
}: {
  loading?: boolean;
  error?: boolean;
  errorText?: string;
  retry?: () => void;
  empty?: boolean;
  emptyText?: string;
  noMatchesText?: string;
  reset?: () => void;
  variant?: "cards" | "rows";
}) {
  const { t } = useTranslation();

  if (loading) {
    if (variant === "cards") {
      return (
        <div
          role="status"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        >
          <span className="sr-only">{t("common.loading")}</span>
          {Array.from({ length: 5 }).map((_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton cards are positional placeholders
            <div key={index} className="aspect-[3/4] animate-pulse rounded-lg bg-muted/40" />
          ))}
        </div>
      );
    }

    return (
      <div role="status" className="space-y-2.5 rounded-xl border border-white/10 bg-card/40 p-4">
        <span className="sr-only">{t("common.loading")}</span>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-muted/35" />
        ))}
      </div>
    );
  }

  const StateIcon = error ? AlertCircle : empty ? Inbox : SearchX;

  return (
    <div
      role={error ? "alert" : "status"}
      className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-card/50 px-6 py-12 text-center"
    >
      <span className="mb-3 inline-flex size-10 items-center justify-center rounded-full border border-white/10 bg-background/60 text-muted-foreground">
        <StateIcon className={cn("size-5", error && "text-destructive")} />
      </span>
      <p className="text-sm font-medium text-foreground">
        {error ? errorText : empty ? emptyText : noMatchesText}
      </p>
      {error && retry && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4 border-white/10 bg-card/80 hover:border-primary/60"
          onPress={retry}
        >
          <RotateCcw className="size-3.5" />
          {t("hardware.retry")}
        </Button>
      )}
      {!error && reset && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4 border-white/10 bg-card/80 hover:border-primary/60"
          onPress={reset}
        >
          {t("hardware.filters.reset")}
        </Button>
      )}
    </div>
  );
}

function FilterPillButton({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={cn(
        "inline-flex cursor-pointer items-center whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        active
          ? "border-primary/60 bg-primary/15 text-primary"
          : "border-border/60 bg-card/40 text-muted-foreground hover:border-primary/60 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function HardwareOffersSection({
  id,
  search,
  update,
}: {
  id: string;
  search: HardwareDetailSearch;
  update: (patch: Partial<HardwareDetailSearch>, replace?: boolean) => void;
}) {
  const { t } = useTranslation();
  const { country } = useCountry();
  const { locale } = useLocale();
  const [draftState, setDraftState] = useState({ base: search.q, value: search.q });
  const draft = draftState.base === search.q ? draftState.value : search.q;

  useEffect(() => {
    if (draft === search.q) return;
    const timer = setTimeout(() => update({ q: draft }, true), 300);
    return () => clearTimeout(timer);
  }, [draft, search.q, update]);

  const query = useQuery(
    hardwareOffersQueryOptions({
      id,
      country: country || "US",
      locale,
      platform: search.platform,
      tier: search.tier,
      mode: search.mode,
      includeGeneric: search.includeGeneric,
      sort: search.sort,
      offerType: search.offerType,
      title: search.q,
      page: search.page,
      limit: search.pageSize,
    }),
  );

  const total = query.data?.total ?? null;
  const pages = total !== null ? Math.max(1, Math.ceil(total / search.pageSize)) : null;
  const canGoNext = query.data?.hasMore ?? (pages !== null && search.page < pages);
  const compatibility = query.data?.compatibility ?? null;

  useEffect(() => {
    if (!query.isSuccess || query.isPlaceholderData) return;
    if (query.data.page !== search.page) {
      update({ page: query.data.page }, true);
      return;
    }
    if (pages !== null && !query.data.hasMore && search.page > pages) {
      update({ page: pages }, true);
    }
  }, [
    query.isSuccess,
    query.isPlaceholderData,
    query.data?.page,
    query.data?.hasMore,
    search.page,
    pages,
    update,
  ]);

  const filtered = Boolean(
    search.q ||
    search.offerType ||
    search.platform ||
    search.tier ||
    search.mode !== "playable" ||
    !search.includeGeneric ||
    search.sort !== "releaseDate",
  );
  const reset = () => {
    setDraftState({ base: "", value: "" });
    update({
      q: "",
      offerType: "",
      platform: "",
      tier: "",
      mode: "playable",
      includeGeneric: true,
      sort: "releaseDate",
    });
  };

  const modes: Array<{ value: HardwareCompatibilityMode; label: string; hint: string }> = [
    {
      value: "playable",
      label: t("hardware.compatibility.modes.playable"),
      hint: t("hardware.compatibility.hints.playable"),
    },
    {
      value: "strict",
      label: t("hardware.compatibility.modes.strict"),
      hint: t("hardware.compatibility.hints.strict"),
    },
    {
      value: "borderline",
      label: t("hardware.compatibility.modes.borderline"),
      hint: t("hardware.compatibility.hints.borderline"),
    },
    {
      value: "exact",
      label: t("hardware.compatibility.modes.exact"),
      hint: t("hardware.compatibility.hints.exact"),
    },
  ];

  const sortOptions: Array<{ value: HardwareOffersSort; label: string }> = [
    { value: "releaseDate", label: t("hardware.sort.releaseDate") },
    { value: "lastModifiedDate", label: t("hardware.sort.lastModifiedDate") },
    { value: "creationDate", label: t("hardware.sort.creationDate") },
  ];

  const activeModeHint = modes.find((m) => m.value === search.mode)?.hint ?? "";

  return (
    <div className="space-y-4">
      {/* Compatibility mode & generic toggle */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-white/10 bg-card/50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="me-1 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <SlidersHorizontal className="size-3.5" aria-hidden="true" />
              {t("hardware.compatibility.label")}:
            </span>
            {modes.map((m) => (
              <FilterPillButton
                key={m.value}
                active={search.mode === m.value}
                title={m.hint}
                onClick={() => update({ mode: m.value })}
              >
                {m.label}
              </FilterPillButton>
            ))}
          </div>

          {search.mode !== "exact" && (
            <FilterPillButton
              active={search.includeGeneric}
              title={t("hardware.compatibility.includeGenericHint")}
              onClick={() => update({ includeGeneric: !search.includeGeneric })}
            >
              {t("hardware.compatibility.includeGeneric")}
            </FilterPillButton>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Info className="size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
          <span>{activeModeHint}</span>
          {compatibility && search.mode !== "exact" && !compatibility.hasScore && (
            <span className="rounded-md border border-amber-400/25 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200">
              {t("hardware.compatibility.noScoreNotice")}
            </span>
          )}
        </div>
      </div>

      {/* Search, Offer Type, Sort, View Toggle */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            className="h-10 rounded-full border-white/10 bg-card/80 ps-10 pe-4 text-sm shadow-sm transition-colors duration-150 hover:border-primary/60 focus-visible:border-primary"
            type="search"
            maxLength={200}
            value={draft}
            onChange={(event) => setDraftState({ base: search.q, value: event.target.value })}
            aria-label={t("hardware.filters.searchOffersPlaceholder")}
            placeholder={t("hardware.filters.searchOffersPlaceholder")}
          />
        </div>

        <Select
          aria-label={t("hardware.filters.offerType")}
          selectedKey={search.offerType || ALL_OFFER_TYPES_KEY}
          onSelectionChange={(key) => {
            if (key === null) return;
            const next = String(key);
            update({ offerType: next === ALL_OFFER_TYPES_KEY ? "" : next });
          }}
        >
          <SelectTrigger className="h-10 min-w-40 rounded-full border-white/10 bg-card/80 px-4 text-sm hover:border-primary/60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="min-w-44">
            <SelectItem id={ALL_OFFER_TYPES_KEY}>{t("hardware.filters.allOfferTypes")}</SelectItem>
            {offerTypeValues.map((offerType) => (
              <SelectItem key={offerType} id={offerType}>
                {offersDictionary[offerType]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          aria-label={t("hardware.sort.label")}
          selectedKey={search.sort}
          onSelectionChange={(key) => {
            if (key === null) return;
            update({ sort: String(key) as HardwareOffersSort });
          }}
        >
          <SelectTrigger className="h-10 min-w-44 rounded-full border-white/10 bg-card/80 px-4 text-sm hover:border-primary/60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="min-w-48">
            {sortOptions.map((option) => (
              <SelectItem key={option.value} id={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-card/80 p-1 shadow-sm"
          aria-label={t("hardware.tabs.offers")}
        >
          <Button
            size="sm"
            variant={search.view === "cards" ? "default" : "ghost"}
            aria-pressed={search.view === "cards"}
            className={cn(
              "h-8 rounded-md px-3 text-xs font-medium",
              search.view !== "cards" && "text-muted-foreground hover:text-foreground",
            )}
            onPress={() => update({ view: "cards" })}
          >
            <LayoutGrid className="size-3.5" />
            {t("hardware.views.cards")}
          </Button>
          <Button
            size="sm"
            variant={search.view === "list" ? "default" : "ghost"}
            aria-pressed={search.view === "list"}
            className={cn(
              "h-8 rounded-md px-3 text-xs font-medium",
              search.view !== "list" && "text-muted-foreground hover:text-foreground",
            )}
            onPress={() => update({ view: "list" })}
          >
            <List className="size-3.5" />
            {t("hardware.views.list")}
          </Button>
        </div>

        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full text-muted-foreground hover:text-foreground"
            onPress={reset}
          >
            {t("hardware.filters.reset")}
          </Button>
        )}
      </div>

      <div
        className="flex min-h-6 items-center justify-between text-xs text-muted-foreground"
        role="status"
        aria-live="polite"
      >
        <span className="font-medium tabular-nums">
          {query.data && total !== null
            ? t("hardware.pagination.totalResults", { count: total })
            : ""}
        </span>
        {query.isFetching && !query.isPending && (
          <span className="inline-flex items-center gap-1.5">
            <RefreshCw className="size-3 animate-spin" />
            {t("common.loading")}
          </span>
        )}
      </div>

      {query.isPending ? (
        <HardwareQueryState loading variant={search.view === "cards" ? "cards" : "rows"} />
      ) : query.isError ? (
        <HardwareQueryState
          error
          errorText={t("hardware.offers.error")}
          retry={() => void query.refetch()}
        />
      ) : !query.data.elements.length ? (
        <HardwareQueryState
          empty={!filtered}
          emptyText={t("hardware.offers.empty")}
          noMatchesText={t("hardware.offers.noMatches")}
          reset={filtered ? reset : undefined}
        />
      ) : (
        <div
          aria-busy={query.isFetching}
          className={cn("transition-opacity duration-150", query.isPlaceholderData && "opacity-60")}
        >
          {search.view === "cards" ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {query.data.elements.map((offer) => (
                <OfferCard key={offer.id} offer={offer} size="md" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {query.data.elements.map((offer) => (
                <OfferListItem key={offer.id} game={offer} />
              ))}
            </div>
          )}
        </div>
      )}

      {query.data &&
        (total === null ? query.data.elements.length > 0 : total > 0) &&
        !query.isError && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-5">
            <div className="flex items-center gap-2.5 text-xs font-medium text-muted-foreground">
              <span>{t("hardware.pagination.perPage")}</span>
              <Select
                aria-label={t("hardware.pagination.perPage")}
                selectedKey={String(search.pageSize)}
                onSelectionChange={(key) => {
                  if (key === null) return;
                  update({ pageSize: Number(key) });
                }}
              >
                <SelectTrigger className="h-9 min-w-18 rounded-full border-white/10 bg-card/80 px-3 text-xs hover:border-primary/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="min-w-20">
                  {[20, 40, 60].map((size) => (
                    <SelectItem key={size} id={String(size)}>
                      {String(size)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full border-white/10 bg-card/80 px-4 transition-colors hover:border-primary/60"
                isDisabled={search.page <= 1 || query.isPlaceholderData}
                onPress={() => update({ page: search.page - 1 })}
              >
                {t("hardware.pagination.previous")}
              </Button>
              <span className="px-1 text-xs font-medium tabular-nums text-muted-foreground">
                {pages !== null
                  ? t("hardware.pagination.pageOf", { page: search.page, pages })
                  : t("hardware.pagination.page", { page: search.page })}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full border-white/10 bg-card/80 px-4 transition-colors hover:border-primary/60"
                isDisabled={!canGoNext || query.isPlaceholderData}
                onPress={() => update({ page: search.page + 1 })}
              >
                {t("hardware.pagination.next")}
              </Button>
            </div>
          </div>
        )}
    </div>
  );
}

function HardwareItemsSection({
  id,
  platform,
  tier,
  onResetContextFilters,
}: {
  id: string;
  platform: HardwareDetailSearch["platform"];
  tier: HardwareDetailSearch["tier"];
  onResetContextFilters: () => void;
}) {
  const { t } = useTranslation();
  const [page, setPage] = useState({ pageIndex: 0, pageSize: 20 });
  const [filters, setFilters] = useState<ColumnFiltersState>([]);

  const updateFilters: typeof setFilters = (next) => {
    setFilters(next);
    setPage((current) => ({ ...current, pageIndex: 0 }));
  };

  const query = useQuery(
    hardwareItemsQueryOptions({
      id,
      platform,
      tier,
      filters,
      page: page.pageIndex + 1,
      limit: page.pageSize,
    }),
  );

  const itemsData = query.data;
  const hasFilters = filters.length > 0 || Boolean(platform) || Boolean(tier);
  const effectivePage =
    itemsData && !query.isPlaceholderData && itemsData.page - 1 !== page.pageIndex
      ? { ...page, pageIndex: itemsData.page - 1 }
      : page;

  if (query.isPending) {
    return <HardwareQueryState loading variant="rows" />;
  }

  if (query.isError) {
    return (
      <HardwareQueryState
        error
        errorText={t("hardware.items.error")}
        retry={() => void query.refetch()}
      />
    );
  }

  return (
    <div
      aria-busy={query.isFetching}
      className={cn(
        "space-y-3 transition-opacity duration-150",
        editorialTableSurface,
        query.isPlaceholderData && "opacity-60",
      )}
    >
      <DataTable
        columns={columns}
        data={itemsData?.elements ?? []}
        setPage={setPage}
        page={effectivePage}
        total={itemsData?.total ?? null}
        hasMore={itemsData?.hasMore}
        cursorMode
        isPlaceholderData={query.isPlaceholderData}
        filters={filters}
        setFilters={updateFilters}
        emptyContent={
          <HardwareQueryState
            empty={!hasFilters}
            emptyText={t("hardware.items.empty")}
            noMatchesText={t("hardware.items.noMatches")}
            reset={
              hasFilters
                ? () => {
                    updateFilters([]);
                    onResetContextFilters();
                  }
                : undefined
            }
          />
        }
      />
    </div>
  );
}

function HardwareDetailPage() {
  const { t } = useTranslation();
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { country } = useCountry();
  const { locale } = useLocale();

  const update = useCallback(
    (patch: Partial<HardwareDetailSearch>, replace = false) =>
      void navigate({
        search: (previous) =>
          cleanHardwareDetailSearch(
            updateHardwareDetailSearch(previous, patch),
          ) as HardwareDetailSearch,
        replace,
        resetScroll: false,
      }),
    [navigate],
  );

  const hardwareQuery = useQuery(hardwareDetailQueryOptions(id));
  const offersPreviewQuery = useQuery({
    ...hardwareOffersQueryOptions({
      id,
      country: country || "US",
      locale,
      platform: search.platform,
      tier: search.tier,
      mode: search.mode,
      includeGeneric: search.includeGeneric,
      sort: search.sort,
      offerType: search.offerType,
      title: search.q,
      page: search.page,
      limit: search.pageSize,
    }),
    enabled: search.tab === "offers" && Boolean(hardwareQuery.data),
  });

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (hardwareQuery.data) {
      const name = getHardwareDisplayName(hardwareQuery.data);
      document.title = t("hardware.meta.title", { name });
    } else if (hardwareQuery.isError && isHardwareNotFoundError(hardwareQuery.error)) {
      document.title = t("hardware.notFoundTitle");
    }
  }, [hardwareQuery.data, hardwareQuery.isError, hardwareQuery.error, t]);

  if (hardwareQuery.isPending) {
    return (
      <main className="mx-auto flex min-h-[85vh] w-full max-w-[1600px] flex-col gap-6 px-4 py-6 md:px-8">
        <HardwareDetailSkeleton />
      </main>
    );
  }

  if (hardwareQuery.isError || !hardwareQuery.data) {
    const isNotFound = isHardwareNotFoundError(hardwareQuery.error);
    return (
      <main className="mx-auto flex min-h-[85vh] w-full max-w-[1600px] flex-col gap-6 px-4 py-6 md:px-8">
        <section
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-white/10 bg-card/80 p-6 shadow-sm"
        >
          <div className="flex items-center gap-2.5 text-foreground">
            <AlertCircle className="size-5 text-destructive" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {isNotFound ? t("hardware.notFoundTitle") : t("hardware.errorTitle")}
            </h1>
          </div>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {isNotFound ? t("hardware.notFoundDescription") : t("hardware.errorDescription")}
          </p>
          {!isNotFound && (
            <Button
              variant="outline"
              size="sm"
              className="mt-1 border-white/10 bg-card/80 hover:border-primary/60"
              onPress={() => void hardwareQuery.refetch()}
            >
              <RotateCcw className="size-3.5" />
              {t("hardware.retry")}
            </Button>
          )}
        </section>
      </main>
    );
  }

  const hardware = hardwareQuery.data;
  const isScoreMode = search.tab === "offers" && search.mode !== "exact";
  const compatibility = offersPreviewQuery.data?.compatibility;
  const offersTotal = offersPreviewQuery.data?.total ?? null;
  const effectivePlatform = search.platform || compatibility?.platform || "";
  const effectiveTier = search.tier || compatibility?.tier || (isScoreMode ? "minimum" : "");

  return (
    <main className="mx-auto flex min-h-[85vh] w-full max-w-[1600px] flex-col gap-8 px-4 py-6 md:px-8">
      <HardwareHeader hardware={hardware} />

      <section className="flex flex-col gap-5">
        <Tabs
          selectedKey={search.tab}
          onSelectionChange={(key) => update({ tab: key === "items" ? "items" : "offers" })}
          className="gap-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-4">
            <TabsList className="h-9 rounded-lg border border-white/10 bg-card/80 p-1">
              <TabsTrigger id="offers" className="gap-1.5 px-3.5 py-1 text-sm">
                <span>{t("hardware.tabs.offers")}</span>
                {offersTotal !== null && (
                  <span className="rounded-full bg-background/70 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground">
                    {offersTotal}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger id="items" className="px-3.5 py-1 text-sm">
                {t("hardware.tabs.items")}
              </TabsTrigger>
            </TabsList>

            <div className="flex flex-wrap items-center gap-4">
              {search.tab === "offers" && (
                <FilterPillButton
                  active={search.offerType === "BASE_GAME"}
                  onClick={() =>
                    update({ offerType: search.offerType === "BASE_GAME" ? "" : "BASE_GAME" })
                  }
                >
                  {t("hardware.filters.baseGamesOnly")}
                </FilterPillButton>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="me-1 text-xs font-medium text-muted-foreground">
                  {t("hardware.filters.platform")}:
                </span>
                {!isScoreMode && (
                  <FilterPillButton
                    active={search.platform === ""}
                    onClick={() => update({ platform: "" })}
                  >
                    {t("hardware.filters.allPlatforms")}
                  </FilterPillButton>
                )}
                <FilterPillButton
                  active={
                    isScoreMode ? effectivePlatform === "windows" : search.platform === "windows"
                  }
                  onClick={() => update({ platform: "windows" })}
                >
                  {t("offerDetail.requirements.windows")}
                </FilterPillButton>
                <FilterPillButton
                  active={isScoreMode ? effectivePlatform === "macos" : search.platform === "macos"}
                  onClick={() => update({ platform: "macos" })}
                >
                  {t("offerDetail.requirements.macos")}
                </FilterPillButton>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="me-1 text-xs font-medium text-muted-foreground">
                  {t("hardware.filters.tier")}:
                </span>
                {!isScoreMode && (
                  <FilterPillButton
                    active={search.tier === ""}
                    onClick={() => update({ tier: "" })}
                  >
                    {t("hardware.filters.allTiers")}
                  </FilterPillButton>
                )}
                <FilterPillButton
                  active={isScoreMode ? effectiveTier === "minimum" : search.tier === "minimum"}
                  onClick={() => update({ tier: "minimum" })}
                >
                  {t("offerDetail.requirements.minimum")}
                </FilterPillButton>
                <FilterPillButton
                  active={
                    isScoreMode ? effectiveTier === "recommended" : search.tier === "recommended"
                  }
                  onClick={() => update({ tier: "recommended" })}
                >
                  {t("offerDetail.requirements.recommended")}
                </FilterPillButton>
              </div>
            </div>
          </div>

          <TabsContent id="offers">
            <HardwareOffersSection id={id} search={search} update={update} />
          </TabsContent>

          <TabsContent id="items">
            <HardwareItemsSection
              key={`${id}:${search.platform}:${search.tier}`}
              id={id}
              platform={search.platform}
              tier={search.tier}
              onResetContextFilters={() => update({ platform: "", tier: "" })}
            />
          </TabsContent>
        </Tabs>
      </section>
    </main>
  );
}
