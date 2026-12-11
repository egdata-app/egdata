import { useEffect, useMemo, useState } from "react";
import { Image } from "@/components/app/image";
import { Link } from "@/components/app/localized-link";
import { platformIcons } from "@/components/app/platform-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipTrigger } from "@/components/ui/tooltip";
import { useCountry } from "@/hooks/use-country";
import useExtension from "@/hooks/use-extension";
import { useLocale } from "@/hooks/use-locale";
import buildImageUrl, { buildSrcSet } from "@/lib/build-image-url";
import { getQueryClient } from "@/lib/client";
import {
  computeFranchiseSummary,
  filterAndSortFranchiseOffers,
  type FranchiseOfferCategory,
  type FranchiseOfferGroup,
  type FranchiseSortOption,
  type FranchiseSummary,
  getDuplicateTitleOfferIds,
  getOfferPricingState,
  groupFranchiseOffersByNamespace,
  type OfferPricingState,
  type OfferVariantTag,
  pickFranchiseHeroImage,
} from "@/lib/franchise-offers";
import { getFetchedQuery } from "@/lib/get-fetched-query";
import { getImage } from "@/lib/get-image";
import i18n from "@/lib/i18n";
import { offersDictionary } from "@/lib/offers-dictionary";
import { useTranslation } from "@/lib/paraglide-react";
import { timeAgo } from "@/lib/time-ago";
import { cn } from "@/lib/utils";
import { type FranchiseResponse, type FranchiseStats, getFranchise } from "@/queries/franchise";
import type { SingleOffer } from "@/types/single-offer";
import {
  dehydrate,
  type DehydratedState,
  HydrationBoundary,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Clock, Gift, Layers, RotateCcw, Search, Sparkles, Tag, Trophy } from "lucide-react";

const SORT_OPTIONS: readonly FranchiseSortOption[] = [
  "default",
  "release-desc",
  "release-asc",
  "price-asc",
  "price-desc",
  "discount-desc",
  "title-asc",
];

const PLATFORM_TAG_IDS = ["9547", "10719", "39071", "39070"] as const;

export const Route = createFileRoute("/{-$locale}/franchises/$id/")({
  component: () => {
    const { dehydratedState } = Route.useLoaderData() as {
      dehydratedState: DehydratedState;
      id: string;
      country: string;
    };

    return (
      <HydrationBoundary state={dehydratedState}>
        <FranchisePage />
      </HydrationBoundary>
    );
  },

  headers: () => ({
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600",
  }),

  loader: async ({ params, context }) => {
    const { id } = params;
    const { queryClient, country } = context;

    await queryClient.prefetchInfiniteQuery({
      queryKey: ["franchise", { id, country, limit: 20 }],
      queryFn: ({ pageParam }) =>
        getFranchise({
          slug: id,
          limit: 20,
          cursor: pageParam as string | undefined,
          country: country ?? "US",
        }).catch(() => null),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage: FranchiseResponse | null) =>
        lastPage?.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
    });

    return {
      id,
      dehydratedState: dehydrate(queryClient),
      country,
    };
  },

  head: (ctx) => {
    const { params } = ctx;
    const queryClient = getQueryClient();

    if (!ctx.loaderData) {
      return {
        meta: [
          {
            title: i18n.t("franchises.meta.notFoundTitle"),
            description: i18n.t("franchises.meta.notFoundDescription"),
          },
        ],
      };
    }

    const franchisePages = getFetchedQuery<{
      pages: FranchiseResponse[];
    }>(queryClient, ctx.loaderData.dehydratedState, [
      "franchise",
      { id: params.id, country: ctx.loaderData.country, limit: 20 },
    ]);

    const franchise = franchisePages?.pages[0];

    if (!franchise) {
      return {
        meta: [
          {
            title: i18n.t("franchises.meta.notFoundTitle"),
            description: i18n.t("franchises.meta.notFoundDescription"),
          },
        ],
      };
    }

    const heroImageUrl = pickFranchiseHeroImage(franchise.elements)?.url ?? "/placeholder.webp";

    return {
      meta: [
        {
          title: i18n.t("franchises.meta.title", { name: franchise.name }),
        },
        {
          name: "description",
          content: i18n.t("franchises.meta.description", { name: franchise.name }),
        },
        {
          name: "og:title",
          content: i18n.t("franchises.meta.title", { name: franchise.name }),
        },
        {
          name: "og:description",
          content: i18n.t("franchises.meta.description", { name: franchise.name }),
        },
        {
          name: "og:type",
          content: "website",
        },
        {
          name: "og:image",
          content: heroImageUrl,
        },
        {
          property: "twitter:title",
          content: i18n.t("franchises.meta.title", { name: franchise.name }),
        },
        {
          property: "twitter:description",
          content: i18n.t("franchises.meta.description", { name: franchise.name }),
        },
        {
          name: "twitter:image",
          content: heroImageUrl,
        },
      ],
    };
  },
});

function formatTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  if (hours < 1) return "< 1h";
  return `${hours}h`;
}

function FranchisePage() {
  const { t } = useTranslation();
  const { id } = Route.useParams();
  const { country } = useCountry();
  const [category, setCategory] = useState<FranchiseOfferCategory>("all");
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [sortBy, setSortBy] = useState<FranchiseSortOption>("default");
  const [searchQuery, setSearchQuery] = useState("");
  const [groupByGame, setGroupByGame] = useState(true);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, refetch } =
    useInfiniteQuery({
      queryKey: ["franchise", { id, country, limit: 20 }],
      queryFn: ({ pageParam }) =>
        getFranchise({
          slug: id,
          limit: 20,
          cursor: pageParam as string | undefined,
          country,
        }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage: FranchiseResponse) =>
        lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
    });

  const pages = useMemo(() => data?.pages?.filter(Boolean) ?? [], [data?.pages]);
  const franchise = pages[0];
  const stats = franchise?.stats;
  const allOffers = useMemo(
    () => pages.flatMap((page) => (Array.isArray(page.elements) ? page.elements : [])),
    [pages],
  );

  const summary = useMemo(() => computeFranchiseSummary(allOffers), [allOffers]);
  const duplicateTitleIds = useMemo(() => getDuplicateTitleOfferIds(allOffers), [allOffers]);
  const groupedAllOffers = useMemo(() => groupFranchiseOffersByNamespace(allOffers), [allOffers]);
  const hasDuplicateNamespaces = allOffers.length > groupedAllOffers.length;
  const variantTagsByOfferId = useMemo(() => {
    const map = new Map<string, OfferVariantTag[]>();
    for (const group of groupedAllOffers) {
      if (group.variants.length > 0) {
        map.set(group.primary.id, group.primaryTags);
        for (const variant of group.variants) {
          map.set(variant.offer.id, variant.tags);
        }
      }
    }
    return map;
  }, [groupedAllOffers]);
  const heroImage = useMemo(() => pickFranchiseHeroImage(allOffers), [allOffers]);
  const filteredOffers = useMemo(
    () =>
      filterAndSortFranchiseOffers(allOffers, {
        category,
        onSaleOnly,
        searchQuery,
        sortBy,
      }),
    [allOffers, category, onSaleOnly, searchQuery, sortBy],
  );
  const groupedFilteredOffers = useMemo(
    () => groupFranchiseOffersByNamespace(filteredOffers),
    [filteredOffers],
  );

  if (isLoading) {
    return <FranchisePageSkeleton />;
  }

  if (isError && !franchise) {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6">
        <Card className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 border-border/60 bg-card/80 p-8 text-center">
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {t("franchises.errorHeading")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("franchises.errorDescription")}</p>
          <Button onPress={() => refetch()} variant="default">
            {t("franchises.retry")}
          </Button>
        </Card>
      </main>
    );
  }

  if (!franchise || !franchise.name) {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6">
        <Card className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 border-border/60 bg-card/80 p-8 text-center">
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {t("franchises.notFoundHeading")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("franchises.notFoundDescription")}</p>
          <Link
            to="/{-$locale}/search"
            className="inline-flex h-8 items-center justify-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/85"
          >
            {t("franchises.browseSearch")}
          </Link>
        </Card>
      </main>
    );
  }

  const hasActiveFilters =
    category !== "all" || onSaleOnly || sortBy !== "default" || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setCategory("all");
    setOnSaleOnly(false);
    setSortBy("default");
    setSearchQuery("");
  };

  const renderedCount = groupByGame ? groupedFilteredOffers.length : filteredOffers.length;

  const gridClass =
    renderedCount <= 3
      ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 w-full"
      : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 w-full";

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6">
      <FranchiseHero
        franchise={franchise}
        stats={stats}
        summary={summary}
        heroImage={heroImage}
        onSaleOnly={onSaleOnly}
        onToggleOnSale={() => setOnSaleOnly((prev) => !prev)}
      />

      {allOffers.length > 1 && (
        <FranchiseToolbar
          totalLoaded={allOffers.length}
          totalOffers={franchise.total}
          hasNextPage={Boolean(hasNextPage)}
          summary={summary}
          category={category}
          onCategoryChange={setCategory}
          onSaleOnly={onSaleOnly}
          onToggleOnSale={() => setOnSaleOnly((prev) => !prev)}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          sortBy={sortBy}
          onSortByChange={setSortBy}
          hasDuplicateNamespaces={hasDuplicateNamespaces}
          groupByGame={groupByGame}
          onToggleGroupByGame={() => setGroupByGame((prev) => !prev)}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={resetFilters}
        />
      )}

      {filteredOffers.length === 0 && allOffers.length > 0 ? (
        <Card className="flex flex-col items-center gap-3 border-border/60 bg-card/70 p-10 text-center">
          <p className="font-display text-lg font-semibold text-foreground">
            {t("franchises.emptyFiltered.title")}
          </p>
          <p className="max-w-md text-sm text-muted-foreground">
            {t("franchises.emptyFiltered.description")}
          </p>
          <Button onPress={resetFilters} variant="outline" size="lg" className="mt-1">
            <RotateCcw className="size-3.5" />
            {t("franchises.filters.reset")}
          </Button>
        </Card>
      ) : (
        <div className={gridClass}>
          {groupByGame
            ? groupedFilteredOffers.map((group) => (
                <FranchiseOfferCard
                  key={group.key}
                  offer={group.primary}
                  group={group}
                  isDuplicateTitle={duplicateTitleIds.has(group.primary.id)}
                />
              ))
            : filteredOffers.map((offer) => (
                <FranchiseOfferCard
                  key={offer.id}
                  offer={offer}
                  variantTags={
                    duplicateTitleIds.has(offer.id) ? variantTagsByOfferId.get(offer.id) : undefined
                  }
                  isDuplicateTitle={duplicateTitleIds.has(offer.id)}
                />
              ))}
        </div>
      )}

      {hasNextPage && (
        <div className="flex items-center justify-center pt-2 w-full">
          <Button
            onPress={() => fetchNextPage()}
            variant="outline"
            size="lg"
            isDisabled={isFetchingNextPage || isLoading}
          >
            {isFetchingNextPage ? (
              <>
                <svg
                  className="size-4 animate-spin text-foreground"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                {t("franchises.loading")}
              </>
            ) : (
              t("franchises.loadMore")
            )}
          </Button>
        </div>
      )}
    </main>
  );
}

function FranchiseHero({
  franchise,
  stats,
  summary,
  heroImage,
  onSaleOnly,
  onToggleOnSale,
}: {
  franchise: FranchiseResponse;
  stats?: FranchiseStats;
  summary: FranchiseSummary;
  heroImage: { url: string; alt: string } | null;
  onSaleOnly: boolean;
  onToggleOnSale: () => void;
}) {
  const { t } = useTranslation();
  const { locale } = useLocale();

  const updatedTimestamp = franchise.lastUpdated ? Date.parse(franchise.lastUpdated) : Number.NaN;
  const updatedLabel = Number.isFinite(updatedTimestamp)
    ? timeAgo(new Date(updatedTimestamp))
    : null;

  const lowestPriceText = useMemo(() => {
    if (!summary.lowestPaidPrice) return null;
    const fmt = Intl.NumberFormat(locale, {
      style: "currency",
      currency: summary.lowestPaidPrice.currencyCode,
    });
    return t("franchises.startingFrom", {
      price: fmt.format(summary.lowestPaidPrice.amount),
    });
  }, [locale, summary.lowestPaidPrice, t]);

  const hasTimeToBeat = Boolean(
    stats &&
    (stats.totalTimeNormally > 0 || stats.totalTimeHastily > 0 || stats.totalTimeCompletely > 0),
  );

  return (
    <section className="group relative flex min-h-[260px] max-h-[420px] w-full items-end overflow-hidden rounded-2xl border border-border/60 bg-card/80 shadow-lg shadow-black/30 md:min-h-[340px]">
      {heroImage ? (
        <img
          src={buildImageUrl(heroImage.url, 1280, "high")}
          srcSet={buildSrcSet(heroImage.url, 1280, "high")}
          sizes="100vw"
          alt={heroImage.alt}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          loading="eager"
          decoding="async"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-card to-background" />
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/75 via-50% to-background/25" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-background/90 via-background/45 to-transparent" />

      <div className="relative z-10 flex w-full flex-col gap-3 p-6 md:p-10">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wider text-primary ring-1 ring-primary/30 backdrop-blur-sm">
            <Layers className="size-3" />
            {t("franchises.eyebrow")}
          </span>
          {updatedLabel && (
            <span className="text-xs text-muted-foreground" suppressHydrationWarning>
              {t("franchises.updated", { time: updatedLabel })}
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground drop-shadow-md md:text-5xl">
          {franchise.name}
        </h1>

        {summary.uniqueSellers.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {summary.uniqueSellers.slice(0, 4).map((seller) => (
              <Link
                key={seller.id}
                to="/{-$locale}/sellers/$id"
                params={{ id: seller.id }}
                className="rounded-md bg-card/70 px-2.5 py-1 text-xs font-medium text-muted-foreground ring-1 ring-border/60 backdrop-blur-sm transition-colors hover:border-primary/50 hover:text-foreground hover:ring-primary/40"
              >
                {seller.name}
              </Link>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/80 px-3 py-1 text-xs font-medium text-foreground backdrop-blur-sm tabular-nums">
            {t("franchises.offersCount", { count: franchise.total ?? 0 })}
          </span>

          {summary.onSaleCount > 0 && (
            <button
              type="button"
              onClick={onToggleOnSale}
              aria-pressed={onSaleOnly}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-sm transition-colors tabular-nums",
                onSaleOnly
                  ? "border-primary/60 bg-primary/25 text-foreground"
                  : "border-border/60 bg-card/80 text-foreground hover:border-primary/50",
              )}
            >
              <Tag className="size-3.5 text-primary" />
              {t("franchises.onSaleBadge", {
                count: summary.onSaleCount,
                discount: summary.maxDiscountPercent,
              })}
            </button>
          )}

          {lowestPriceText && (
            <span className="inline-flex items-center rounded-full border border-border/60 bg-card/80 px-3 py-1 text-xs font-medium text-foreground backdrop-blur-sm tabular-nums">
              {lowestPriceText}
            </span>
          )}

          {hasTimeToBeat && stats && (
            <TooltipTrigger>
              <button
                type="button"
                className="inline-flex cursor-help items-center gap-1.5 rounded-full border border-border/60 bg-card/80 px-3 py-1 text-xs font-medium text-foreground backdrop-blur-sm transition-colors hover:border-primary/50 tabular-nums"
              >
                <Clock className="size-3.5 text-muted-foreground" />
                <span>{t("franchises.timeToBeat")}:</span>
                <span>
                  {formatTime(stats.totalTimeHastily)} – {formatTime(stats.totalTimeCompletely)}
                </span>
              </button>
              <Tooltip>
                {t("franchises.timeToBeatBreakdown", {
                  hastily: formatTime(stats.totalTimeHastily),
                  normally: formatTime(stats.totalTimeNormally),
                  completely: formatTime(stats.totalTimeCompletely),
                })}
              </Tooltip>
            </TooltipTrigger>
          )}

          {stats && stats.totalAchievements > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/80 px-3 py-1 text-xs font-medium text-foreground backdrop-blur-sm tabular-nums">
              <Trophy className="size-3.5 text-muted-foreground" />
              <span>{t("franchises.achievements")}:</span>
              <span>
                {t("franchises.achievementsValue", {
                  count: stats.totalAchievements.toLocaleString(locale),
                  xp: stats.totalXp.toLocaleString(locale),
                })}
              </span>
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

function FranchiseToolbar({
  totalLoaded,
  totalOffers,
  hasNextPage,
  summary,
  category,
  onCategoryChange,
  onSaleOnly,
  onToggleOnSale,
  searchQuery,
  onSearchQueryChange,
  sortBy,
  onSortByChange,
  hasDuplicateNamespaces,
  groupByGame,
  onToggleGroupByGame,
  hasActiveFilters,
  onResetFilters,
}: {
  totalLoaded: number;
  totalOffers: number;
  hasNextPage: boolean;
  summary: FranchiseSummary;
  category: FranchiseOfferCategory;
  onCategoryChange: (category: FranchiseOfferCategory) => void;
  onSaleOnly: boolean;
  onToggleOnSale: () => void;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  sortBy: FranchiseSortOption;
  onSortByChange: (sort: FranchiseSortOption) => void;
  hasDuplicateNamespaces: boolean;
  groupByGame: boolean;
  onToggleGroupByGame: () => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}) {
  const { t } = useTranslation();

  const categoryLabels: Record<FranchiseOfferCategory, string> = {
    all: t("franchises.filters.all"),
    games: t("franchises.filters.games"),
    editions: t("franchises.filters.editions"),
    addons: t("franchises.filters.addons"),
    extras: t("franchises.filters.extras"),
  };

  const sortLabels: Record<FranchiseSortOption, string> = {
    default: t("franchises.sort.default"),
    "release-desc": t("franchises.sort.releaseDesc"),
    "release-asc": t("franchises.sort.releaseAsc"),
    "price-asc": t("franchises.sort.priceAsc"),
    "price-desc": t("franchises.sort.priceDesc"),
    "discount-desc": t("franchises.sort.discountDesc"),
    "title-asc": t("franchises.sort.titleAsc"),
  };

  const showCategoryChips = summary.nonEmptyCategories.length >= 2;
  const showSearchInput = totalLoaded >= 8;

  return (
    <section className="flex flex-col gap-3 border-b border-border/60 pb-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {showCategoryChips && (
            <>
              <button
                type="button"
                onClick={() => onCategoryChange("all")}
                aria-pressed={category === "all"}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors tabular-nums",
                  category === "all"
                    ? "border-primary/60 bg-primary/15 text-foreground"
                    : "border-border/60 bg-card/60 text-muted-foreground hover:border-border hover:text-foreground",
                )}
              >
                <span>{categoryLabels.all}</span>
                <span className="text-muted-foreground">{totalLoaded}</span>
              </button>
              {summary.nonEmptyCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onCategoryChange(cat)}
                  aria-pressed={category === cat}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors tabular-nums",
                    category === cat
                      ? "border-primary/60 bg-primary/15 text-foreground"
                      : "border-border/60 bg-card/60 text-muted-foreground hover:border-border hover:text-foreground",
                  )}
                >
                  <span>{categoryLabels[cat]}</span>
                  <span className="text-muted-foreground">{summary.categoryCounts[cat]}</span>
                </button>
              ))}
            </>
          )}

          {summary.onSaleCount > 0 && (
            <button
              type="button"
              onClick={onToggleOnSale}
              aria-pressed={onSaleOnly}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors tabular-nums",
                onSaleOnly
                  ? "border-primary/60 bg-primary/15 text-foreground"
                  : "border-border/60 bg-card/60 text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              <Tag className="size-3.5 text-primary" />
              <span>{t("franchises.filters.onSale")}</span>
              <span className="text-muted-foreground">{summary.onSaleCount}</span>
            </button>
          )}

          {hasDuplicateNamespaces && (
            <button
              type="button"
              onClick={onToggleGroupByGame}
              aria-pressed={groupByGame}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                groupByGame
                  ? "border-primary/60 bg-primary/15 text-foreground"
                  : "border-border/60 bg-card/60 text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              <Layers className="size-3.5 text-primary" />
              <span>{t("franchises.filters.groupByGame")}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          {showSearchInput && (
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder={t("franchises.filters.searchPlaceholder")}
                aria-label={t("franchises.filters.searchPlaceholder")}
                className="h-8 pl-8"
              />
            </div>
          )}

          <Select
            selectedKey={sortBy}
            onSelectionChange={(value) => {
              if (value != null) {
                onSortByChange(String(value) as FranchiseSortOption);
              }
            }}
          >
            <SelectTrigger
              className="h-8 w-full sm:w-[190px]"
              aria-label={t("franchises.sort.label")}
            >
              <SelectValue className="text-xs">{() => sortLabels[sortBy]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option} id={option}>
                  {sortLabels[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button onPress={onResetFilters} variant="ghost" size="sm" className="h-8">
              <RotateCcw className="size-3.5" />
              {t("franchises.filters.reset")}
            </Button>
          )}
        </div>
      </div>

      {hasNextPage && hasActiveFilters && (
        <p className="text-xs text-muted-foreground tabular-nums">
          {t("franchises.filters.loadedScopeHint", {
            loaded: totalLoaded,
            total: totalOffers,
          })}
        </p>
      )}
    </section>
  );
}

function formatVariantTagLabel(
  tag: OfferVariantTag,
  t: ReturnType<typeof useTranslation>["t"],
): string {
  switch (tag.kind) {
    case "pre-purchase":
      return t("franchises.card.prePurchase");
    case "expired":
      return t("franchises.card.expired");
    case "platform":
      return tag.platform;
    case "region":
      if (tag.mode === "whitelist" && tag.countries.length > 0 && tag.countries.length <= 3) {
        return t("franchises.card.regionOnly", { regions: tag.countries.join(", ") });
      }
      return t("franchises.card.regionRestricted");
    case "code-only":
      return t("franchises.card.codeOnly");
    case "edition":
      return (
        offersDictionary[tag.offerType as keyof typeof offersDictionary] ?? offersDictionary.UNKNOWN
      );
    case "giveaway":
      return t("franchises.card.giveaway");
    case "offer-id":
      return `#${tag.shortId}`;
  }
}

function getVariantTagClassName(tag: OfferVariantTag): string {
  switch (tag.kind) {
    case "expired":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "pre-purchase":
      return "border-primary/30 bg-primary/10 text-primary";
    case "giveaway":
      return "border-emerald-400/30 bg-emerald-500/10 text-emerald-300";
    case "offer-id":
      return "border-border/60 bg-muted/70 font-mono text-muted-foreground";
    default:
      return "border-border/60 bg-muted/60 text-muted-foreground";
  }
}

function getVariantPriceLabel(
  variantPricing: OfferPricingState,
  primaryPricing: OfferPricingState,
  locale: string | undefined,
  t: ReturnType<typeof useTranslation>["t"],
): string | null {
  const variantFree =
    variantPricing.isFree && (variantPricing.isReleased || variantPricing.isPreOrder);
  const primaryFree =
    primaryPricing.isFree && (primaryPricing.isReleased || primaryPricing.isPreOrder);

  if (variantFree && primaryFree) {
    return null;
  }

  if (variantFree) {
    return t("franchises.free");
  }

  if (variantPricing.currentAmount === null) {
    return null;
  }

  if (
    !primaryFree &&
    primaryPricing.currentAmount === variantPricing.currentAmount &&
    primaryPricing.currencyCode === variantPricing.currencyCode
  ) {
    return null;
  }

  return Intl.NumberFormat(locale, {
    style: "currency",
    currency: variantPricing.currencyCode,
  }).format(variantPricing.currentAmount);
}

function FranchiseOfferCard({
  offer,
  group,
  variantTags,
  isDuplicateTitle,
}: {
  offer: SingleOffer;
  group?: FranchiseOfferGroup;
  variantTags?: OfferVariantTag[];
  isDuplicateTitle: boolean;
}) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { addId, removeId, ownedStatus } = useExtension();
  const [showAllVariants, setShowAllVariants] = useState(false);

  useEffect(() => {
    addId(offer.id, offer.namespace);
    return () => removeId(offer.id, offer.namespace);
  }, [addId, removeId, offer.id, offer.namespace]);

  const owned = ownedStatus[`${offer.id}:${offer.namespace}`] === true;
  const pricing = useMemo(() => getOfferPricingState(offer), [offer]);

  const fmt = useMemo(
    () =>
      Intl.NumberFormat(locale, {
        style: "currency",
        currency: pricing.currencyCode,
      }),
    [locale, pricing.currencyCode],
  );

  const imageUrl =
    getImage(offer.keyImages, [
      "DieselGameBoxWide",
      "DieselStoreFrontWide",
      "Featured",
      "OfferImageWide",
    ])?.url ?? "/placeholder.webp";

  const offerTypeLabel =
    offersDictionary[offer.offerType as keyof typeof offersDictionary] ?? offersDictionary.UNKNOWN;

  const isEarlyAccess = useMemo(
    () => offer.tags?.some((tag) => tag?.id === "1310") ?? false,
    [offer.tags],
  );

  const platformTagIds = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const tag of offer.tags ?? []) {
      if (
        tag?.id &&
        (PLATFORM_TAG_IDS as readonly string[]).includes(tag.id) &&
        !seen.has(tag.id)
      ) {
        seen.add(tag.id);
        result.push(tag.id);
      }
    }
    return result;
  }, [offer.tags]);

  const showFreePrice = pricing.isFree && (pricing.isReleased || pricing.isPreOrder);
  const showComingSoonPrice =
    pricing.isUpcoming && (!pricing.price || pricing.hasPlaceholderPrice || pricing.isFree);

  const variants = group?.variants ?? [];
  const displayedTags = variants.length > 0 ? (group?.primaryTags ?? []) : (variantTags ?? []);
  const showFallbackDuplicateBadge =
    !group && variants.length === 0 && displayedTags.length === 0 && isDuplicateTitle;
  const visibleVariants = showAllVariants ? variants : variants.slice(0, 2);
  const hiddenVariantCount = variants.length - visibleVariants.length;

  return (
    <Card className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-border/60 bg-card/85 shadow-sm transition-[border-color,box-shadow,transform] duration-200 ease-out hover:border-primary/50 hover:shadow-lg hover:shadow-black/30">
      <Link
        to="/{-$locale}/offers/$id"
        params={{ id: offer.id }}
        className="group flex flex-1 flex-col select-none focus-visible:outline-none"
        aria-label={offer.title}
      >
        <div className="relative aspect-video overflow-hidden bg-muted/30">
          <Image
            src={imageUrl}
            alt={offer.title}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            width={640}
            height={360}
            quality="medium"
            loading="lazy"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card/90 via-transparent to-transparent" />

          {offer.offerType && (
            <span className="absolute top-2.5 left-2.5 rounded-md bg-background/80 px-2 py-0.5 text-[0.7rem] font-medium text-foreground/90 ring-1 ring-white/10 backdrop-blur-md">
              {offerTypeLabel}
            </span>
          )}

          <div className="absolute top-2.5 right-2.5 flex flex-wrap justify-end gap-1">
            {owned && (
              <Badge className="bg-emerald-500/90 text-[0.65rem] font-semibold text-emerald-950 shadow-sm">
                {t("franchises.card.owned")}
              </Badge>
            )}
            {isEarlyAccess && (
              <Badge className="bg-primary/90 text-[0.65rem] font-semibold text-primary-foreground shadow-sm">
                {t("franchises.card.earlyAccess")}
              </Badge>
            )}
            {pricing.isPreOrder && (
              <Badge className="bg-primary/90 text-[0.65rem] font-semibold text-primary-foreground shadow-sm">
                {t("franchises.card.prePurchase")}
              </Badge>
            )}
            {offer.giveaway && (
              <Badge className="bg-emerald-500/20 text-[0.65rem] font-semibold text-emerald-200 ring-1 ring-emerald-400/30 backdrop-blur-md">
                <Gift className="size-3" />
                {t("franchises.card.giveaway")}
              </Badge>
            )}
            {pricing.isUpcoming && (
              <Badge
                variant="secondary"
                className="bg-background/80 text-[0.65rem] font-medium text-muted-foreground ring-1 ring-white/10 backdrop-blur-md"
              >
                <Sparkles className="size-3" />
                {t("franchises.card.comingSoon")}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-3 p-4">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-base font-semibold leading-snug tracking-tight text-foreground line-clamp-2 transition-colors group-hover:text-primary group-focus-visible:text-primary">
              {offer.title}
            </h2>

            {(pricing.releaseYear !== null ||
              platformTagIds.length > 0 ||
              displayedTags.length > 0 ||
              showFallbackDuplicateBadge) && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                {pricing.releaseYear !== null && (
                  <span className="tabular-nums">{pricing.releaseYear}</span>
                )}
                {platformTagIds.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 [&_svg]:size-3.5">
                    {platformTagIds.map((tagId) => (
                      <span key={tagId}>{platformIcons[tagId]}</span>
                    ))}
                  </span>
                )}
                {displayedTags.map((tag, index) => (
                  <span
                    key={`${tag.kind}-${index}`}
                    className={cn(
                      "inline-flex items-center rounded border px-1.5 py-0.5 text-[0.65rem] font-medium leading-none",
                      getVariantTagClassName(tag),
                    )}
                  >
                    {formatVariantTagLabel(tag, t)}
                  </span>
                ))}
                {showFallbackDuplicateBadge && (
                  <TooltipTrigger>
                    <span className="rounded bg-muted/70 px-1.5 py-0.5 font-mono text-[0.65rem] text-muted-foreground ring-1 ring-border/60">
                      #{offer.id.slice(0, 6)}
                    </span>
                    <Tooltip>
                      {t("franchises.card.duplicateOfferTooltip", { id: offer.id })}
                    </Tooltip>
                  </TooltipTrigger>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/40 pt-2.5">
            <span className="min-w-0 truncate text-xs text-muted-foreground">
              {offer.seller?.name}
            </span>

            {(pricing.price || showComingSoonPrice) && (
              <div className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
                {pricing.hasDiscount && (
                  <>
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[0.7rem] font-semibold leading-none text-primary-foreground">
                      -{pricing.discountPercent}%
                    </span>
                    {pricing.originalAmount !== null && (
                      <span className="text-xs text-muted-foreground line-through">
                        {fmt.format(pricing.originalAmount)}
                      </span>
                    )}
                  </>
                )}

                {showFreePrice ? (
                  <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/20">
                    {t("franchises.free")}
                  </span>
                ) : showComingSoonPrice ? (
                  <span className="text-xs font-medium text-muted-foreground">
                    {t("franchises.card.comingSoon")}
                  </span>
                ) : (
                  pricing.currentAmount !== null && (
                    <span className="text-sm font-semibold text-foreground">
                      {fmt.format(pricing.currentAmount)}
                    </span>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </Link>

      {variants.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-border/40 bg-muted/20 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.7rem] font-medium text-muted-foreground tabular-nums">
              {t("franchises.card.otherOffers", { count: variants.length })}
            </span>
            {variants.length > 2 && (
              <button
                type="button"
                onClick={() => setShowAllVariants((prev) => !prev)}
                className="cursor-pointer text-[0.7rem] font-medium text-primary transition-colors hover:text-primary/80"
              >
                {showAllVariants
                  ? t("franchises.card.showLessVariants")
                  : t("franchises.card.moreVariants", { count: hiddenVariantCount })}
              </button>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            {visibleVariants.map((variant) => {
              const hasDistinctTitle =
                variant.offer.title.trim().toLowerCase() !== offer.title.trim().toLowerCase();
              const variantPricing = getOfferPricingState(variant.offer);
              const variantPriceLabel = getVariantPriceLabel(variantPricing, pricing, locale, t);

              return (
                <Link
                  key={variant.offer.id}
                  to="/{-$locale}/offers/$id"
                  params={{ id: variant.offer.id }}
                  className="group/variant flex items-center justify-between gap-2 rounded-md border border-border/50 bg-card/70 px-2.5 py-1.5 text-xs transition-colors hover:border-primary/50 hover:bg-card"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    {hasDistinctTitle && (
                      <span className="truncate font-medium text-foreground transition-colors group-hover/variant:text-primary">
                        {variant.offer.title}
                      </span>
                    )}
                    {variant.tags.map((tag, index) => (
                      <span
                        key={`${tag.kind}-${index}`}
                        className={cn(
                          "inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 text-[0.65rem] font-medium leading-none",
                          getVariantTagClassName(tag),
                        )}
                      >
                        {formatVariantTagLabel(tag, t)}
                      </span>
                    ))}
                  </div>
                  {variantPriceLabel && (
                    <span className="shrink-0 text-[0.7rem] font-semibold text-foreground tabular-nums">
                      {variantPriceLabel}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}

function FranchisePageSkeleton() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6">
      <Skeleton className="h-72 w-full rounded-2xl md:h-96" />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-16 rounded-full" />
          <Skeleton className="h-7 w-24 rounded-full" />
          <Skeleton className="h-7 w-24 rounded-full" />
        </div>
        <Skeleton className="h-8 w-44 rounded-md" />
      </div>
      <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col overflow-hidden rounded-xl border border-border/60 bg-card/70"
          >
            <Skeleton className="aspect-video w-full rounded-none" />
            <div className="flex flex-col gap-3 p-4">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/3" />
              <div className="flex items-center justify-between border-t border-border/40 pt-2.5">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-4 w-14" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
