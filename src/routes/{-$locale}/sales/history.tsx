import { useState, type FormEvent } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { zodSearchValidator } from "@tanstack/router-zod-adapter";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  Calendar,
  Loader2,
  Percent,
  RefreshCw,
  Search,
  Tag,
  X,
} from "lucide-react";
import { z } from "zod";
import { Image } from "@/components/app/image";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useCountry } from "@/hooks/use-country";
import { useLocale } from "@/hooks/use-locale";
import buildImageUrl from "@/lib/build-image-url";
import { calculatePrice } from "@/lib/calculate-price";
import { getEffectivePrice } from "@/lib/effective-price";
import { getImage } from "@/lib/get-image";
import i18n, { useTranslation } from "@/lib/i18n";
import { createSeoMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
  getSaleHistoryErrorStatus,
  saleHistoryInfiniteQueryOptions,
  type SaleHistoryOffer,
  type SaleHistorySortBy,
  type SaleHistorySortDir,
} from "@/queries/sale-history";

const SORT_OPTIONS: readonly SaleHistorySortBy[] = ["discountPct", "price", "releaseDate", "title"];

const saleHistorySearchSchema = z.object({
  name: z.string().optional(),
  q: z.string().optional(),
  sortBy: z.enum(["discountPct", "price", "releaseDate", "title"]).optional(),
  sortDir: z.enum(["asc", "desc"]).optional(),
});

function formatSaleDateRange(startIso?: string, endIso?: string, locale = "en-US"): string | null {
  if (!startIso || !endIso) return null;
  const startMs = Date.parse(startIso);
  const endMs = Date.parse(endIso);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    return null;
  }

  try {
    const formatter = new Intl.DateTimeFormat(locale || "en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
    if (typeof formatter.formatRange === "function") {
      return formatter.formatRange(new Date(startMs), new Date(endMs));
    }
    return `${formatter.format(new Date(startMs))} – ${formatter.format(new Date(endMs))}`;
  } catch {
    return `${startIso.slice(0, 10)} – ${endIso.slice(0, 10)}`;
  }
}

function formatSaleMoney(amount: number, currencyCode = "USD", locale = "en-US"): string {
  const normalizedCurrency = currencyCode || "USD";
  const majorValue = calculatePrice(amount, normalizedCurrency);

  try {
    return new Intl.NumberFormat(locale || "en-US", {
      style: "currency",
      currency: normalizedCurrency,
    }).format(majorValue);
  } catch {
    return `${majorValue.toFixed(2)} ${normalizedCurrency}`;
  }
}

export const Route = createFileRoute("/{-$locale}/sales/history")({
  validateSearch: zodSearchValidator(saleHistorySearchSchema),

  beforeLoad: ({ search, params }) => {
    if (!search.name || !search.name.trim()) {
      throw redirect({
        to: "/{-$locale}/sales",
        params: { locale: params.locale },
      });
    }
  },

  loaderDeps: ({ search }) => ({
    name: search.name?.trim() ?? "",
    q: search.q?.trim() || undefined,
    sortBy: search.sortBy ?? ("discountPct" as SaleHistorySortBy),
    sortDir: search.sortDir ?? ("desc" as SaleHistorySortDir),
  }),

  loader: async ({ context, deps }) => {
    const country = context.country ?? "US";
    const locale = context.locale;
    const query = saleHistoryInfiniteQueryOptions({
      name: deps.name,
      q: deps.q,
      sortBy: deps.sortBy,
      sortDir: deps.sortDir,
      country,
      locale,
    });

    if (import.meta.env.SSR) {
      await context.queryClient.prefetchInfiniteQuery(query).catch(() => undefined);
    } else {
      void context.queryClient.prefetchInfiniteQuery(query);
    }

    const cached = context.queryClient.getQueryData(query.queryKey);
    const saleMeta = cached?.pages[0]?.meta?.sale ?? null;

    return {
      name: deps.name,
      q: deps.q,
      sortBy: deps.sortBy,
      sortDir: deps.sortDir,
      country,
      locale,
      saleMeta,
    };
  },

  head: ({ loaderData }) => {
    const saleName = loaderData?.saleMeta?.name ?? loaderData?.name ?? "";
    const title = saleName
      ? i18n.t("sales.history.meta.title", { title: saleName })
      : i18n.t("sales.history.errors.notFound");
    const description = saleName
      ? i18n.t("sales.history.meta.description", { title: saleName })
      : i18n.t("sales.history.errors.notFound");

    return {
      meta: createSeoMeta({
        title,
        description,
        path: "/sales/history",
        image: loaderData?.saleMeta?.coverImage ?? undefined,
        imageAlt: saleName || undefined,
        type: "website",
      }),
    };
  },

  component: SaleHistoryPage,
});

function SaleHistoryPage() {
  const { t } = useTranslation();
  const { country } = useCountry();
  const { locale } = useLocale();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const loaderData = Route.useLoaderData();

  const name = search.name?.trim() || loaderData.name;
  const activeQuery = search.q?.trim() || undefined;
  const sortBy: SaleHistorySortBy = search.sortBy ?? "discountPct";
  const sortDir: SaleHistorySortDir = search.sortDir ?? "desc";
  const activeCountry = country ?? loaderData.country ?? "US";
  const activeLocale = locale || loaderData.locale || "en-US";

  const {
    data,
    error,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery(
    saleHistoryInfiniteQueryOptions({
      name,
      q: activeQuery,
      sortBy,
      sortDir,
      country: activeCountry,
      locale: activeLocale,
    }),
  );

  const firstPageMeta = data?.pages[0]?.meta;
  const saleMeta = firstPageMeta?.sale ?? loaderData.saleMeta;
  const offers = data?.pages.flatMap((page) => page.data ?? []) ?? [];
  const paginationTotal = data?.pages[0]?.meta?.pagination?.total;
  const errorStatus = isError ? getSaleHistoryErrorStatus(error) : undefined;
  const isNotFound = isError && errorStatus === 404;

  const fallbackOfferCover =
    offers.length > 0
      ? getImage(offers[0].keyImages, [
          "OfferImageWide",
          "featuredMedia",
          "DieselGameBoxWide",
          "DieselStoreFrontWide",
          "OfferImageTall",
          "DieselGameBoxTall",
        ]).url
      : "/placeholder.webp";

  const coverUrl = saleMeta?.coverImage || fallbackOfferCover || "/placeholder.webp";
  const saleTitle = saleMeta?.name || name;
  const dateRange = formatSaleDateRange(saleMeta?.startDate, saleMeta?.endDate, activeLocale);

  const sortLabels: Record<SaleHistorySortBy, string> = {
    discountPct: t("sales.history.sort.discountPct"),
    price: t("sales.history.sort.price"),
    releaseDate: t("sales.history.sort.releaseDate"),
    title: t("sales.history.sort.title"),
  };

  const applySearchQuery = (rawValue: string) => {
    const nextQ = rawValue.trim() || undefined;
    void navigate({
      search: (prev) => ({
        ...prev,
        name,
        q: nextQ,
      }),
    });
  };

  const handleClearSearch = () => {
    applySearchQuery("");
  };

  const handleSortByChange = (nextSortBy: SaleHistorySortBy) => {
    void navigate({
      search: (prev) => ({
        ...prev,
        name,
        sortBy: nextSortBy,
      }),
    });
  };

  const handleToggleSortDir = () => {
    void navigate({
      search: (prev) => ({
        ...prev,
        name,
        sortDir: sortDir === "asc" ? "desc" : "asc",
      }),
    });
  };

  if (isLoading && !saleMeta) {
    return <SaleHistorySkeleton />;
  }

  if (isNotFound) {
    return (
      <main className="mx-auto flex min-h-[70vh] w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-white/10 bg-card/80 px-6 py-20 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-background/70 text-muted-foreground">
            <Tag className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {t("sales.history.errors.notFound")}
            </h1>
            <p className="max-w-md text-sm text-muted-foreground">
              {t("sales.history.errors.notFoundDescription", { name })}
            </p>
          </div>
          <Link
            to="/{-$locale}/sales"
            className="inline-flex items-center gap-2 rounded-lg border border-border/70 bg-background/70 px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>{t("sales.history.actions.backToSales")}</span>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6">
      {/* Editorial Hero Banner */}
      <section className="group relative flex min-h-72 items-end overflow-hidden rounded-2xl border border-white/10 bg-card/80 shadow-lg shadow-black/30 md:min-h-96">
        <img
          src={buildImageUrl(coverUrl, 1280, "high")}
          alt={saleTitle}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          loading="eager"
          decoding="async"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/75 via-45% to-background/25" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-background/90 via-background/45 to-transparent" />

        <div className="relative z-10 flex w-full flex-col items-start justify-between gap-6 p-6 text-foreground md:p-10">
          <Link
            to="/{-$locale}/sales"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-background/65 px-3 py-1 text-xs font-medium text-foreground/90 backdrop-blur-md transition-colors hover:border-primary/60 hover:text-primary"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>{t("sales.history.actions.backToSales")}</span>
          </Link>

          <div className="flex w-full flex-col items-start gap-3">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
              <span>{t("sales.history.labels.historicalArchive")}</span>
            </span>

            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight md:text-5xl">
              {saleTitle}
            </h1>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {dateRange ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-3.5 py-1 text-xs font-medium text-muted-foreground ring-1 ring-white/10 backdrop-blur-sm sm:text-sm">
                  <Calendar className="size-3.5 text-primary/80" aria-hidden="true" />
                  <span>{dateRange}</span>
                </span>
              ) : null}

              {typeof saleMeta?.offerCount === "number" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-3.5 py-1 text-xs font-medium text-muted-foreground ring-1 ring-white/10 backdrop-blur-sm tabular-nums sm:text-sm">
                  <Tag className="size-3.5 text-primary/80" aria-hidden="true" />
                  <span>
                    {t("sales.history.labels.offersCount", {
                      count: saleMeta.offerCount.toLocaleString(activeLocale),
                    })}
                  </span>
                </span>
              ) : null}

              {typeof saleMeta?.averageDiscountPct === "number" &&
              saleMeta.averageDiscountPct > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3.5 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/25 backdrop-blur-sm tabular-nums sm:text-sm">
                  <Percent className="size-3.5" aria-hidden="true" />
                  <span>
                    {t("sales.history.labels.avgDiscount", {
                      pct: Math.round(saleMeta.averageDiscountPct),
                    })}
                  </span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Sort Bar */}
      <section className="flex flex-col gap-3 border-b border-border/60 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <SaleHistorySearchForm
          key={activeQuery ?? ""}
          initialQuery={activeQuery ?? ""}
          onSubmit={applySearchQuery}
          onClear={handleClearSearch}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          {typeof paginationTotal === "number" && (
            <span className="me-1 text-xs font-medium text-muted-foreground tabular-nums">
              {t("sales.history.labels.showingCount", {
                shown: offers.length.toLocaleString(activeLocale),
                total: paginationTotal.toLocaleString(activeLocale),
              })}
            </span>
          )}

          <div className="flex items-center gap-2">
            <Select
              aria-label={t("sales.history.filters.sortAriaLabel")}
              placeholder={t("sales.history.filters.sortByPlaceholder")}
              value={sortBy}
              onChange={(value) => {
                if (value !== null) {
                  handleSortByChange(String(value) as SaleHistorySortBy);
                }
              }}
            >
              <SelectTrigger className="h-9 w-[170px] rounded-lg border-border/70 bg-card/80 transition-colors hover:border-primary/50 hover:bg-card">
                <SelectValue>{() => sortLabels[sortBy]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option} id={option}>
                    {sortLabels[option]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              onPress={handleToggleSortDir}
              aria-label={
                sortDir === "asc"
                  ? t("sales.history.filters.sortDirectionAsc")
                  : t("sales.history.filters.sortDirectionDesc")
              }
              className="h-9 w-9 shrink-0 rounded-lg border-border/70 bg-card/80 p-0 transition-colors hover:border-primary/50 hover:bg-card"
            >
              <ArrowDown
                className={cn(
                  "size-4 transition-transform duration-200 ease-out",
                  sortDir === "asc" ? "rotate-180" : "rotate-0",
                )}
                aria-hidden="true"
              />
            </Button>
          </div>
        </div>
      </section>

      {/* Loading Grid */}
      {isLoading && (
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <SaleHistoryCardSkeleton key={index} />
          ))}
        </section>
      )}

      {/* Error State */}
      {!isLoading && isError && (
        <section className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-destructive/30 bg-card/80 px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-destructive/30 bg-destructive/15 text-destructive">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {t("sales.history.errors.loadFailedTitle")}
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {t("sales.history.errors.loadFailedDescription")}
            </p>
          </div>
          <Button variant="outline" size="lg" onPress={() => void refetch()}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            <span>{t("sales.history.actions.retry")}</span>
          </Button>
        </section>
      )}

      {/* Empty State */}
      {!isLoading && !isError && offers.length === 0 && (
        <section className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-white/10 bg-card/70 px-6 py-20 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-background/70 text-muted-foreground">
            <Tag className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-foreground">
              {t("sales.history.empty.title")}
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {activeQuery
                ? t("sales.history.empty.filteredDescription", { query: activeQuery })
                : t("sales.history.empty.description")}
            </p>
          </div>
          {activeQuery ? (
            <Button variant="outline" size="lg" onPress={handleClearSearch}>
              {t("sales.history.actions.clearSearch")}
            </Button>
          ) : null}
        </section>
      )}

      {/* Offer Grid */}
      {!isLoading && !isError && offers.length > 0 && (
        <div className="flex flex-col gap-8">
          <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {offers.map((offer) => (
              <SaleHistoryOfferCard key={offer.id} offer={offer} locale={activeLocale} />
            ))}
          </section>

          {hasNextPage && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="lg"
                isDisabled={isFetchingNextPage}
                onPress={() => void fetchNextPage()}
                className="h-10 px-6 text-sm"
              >
                {isFetchingNextPage ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>{t("sales.history.actions.loadingMore")}</span>
                  </>
                ) : (
                  <span>{t("sales.history.actions.loadMore")}</span>
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}

function SaleHistorySearchForm({
  initialQuery,
  onSubmit,
  onClear,
}: {
  initialQuery: string;
  onSubmit: (query: string) => void;
  onClear: () => void;
}) {
  const { t } = useTranslation();
  const [searchInput, setSearchInput] = useState(initialQuery);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(searchInput);
  };

  const handleClear = () => {
    setSearchInput("");
    if (initialQuery) {
      onClear();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-1 items-center gap-2 sm:max-w-md">
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder={t("sales.history.filters.searchPlaceholder")}
          aria-label={t("sales.history.filters.searchAriaLabel")}
          className="h-9 rounded-lg border-border/70 bg-card/80 ps-8 pe-8 text-xs sm:text-sm"
        />
        {(searchInput || initialQuery) && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onPress={handleClear}
            aria-label={t("sales.history.actions.clearSearch")}
            className="absolute end-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden="true" />
          </Button>
        )}
      </div>
      <Button type="submit" variant="secondary" size="lg" className="h-9 px-3.5">
        {t("sales.history.actions.search")}
      </Button>
    </form>
  );
}

function SaleHistoryOfferCard({ offer, locale }: { offer: SaleHistoryOffer; locale: string }) {
  const { t } = useTranslation();

  const artwork = getImage(offer.keyImages, [
    "OfferImageTall",
    "DieselGameBoxTall",
    "Thumbnail",
    "DieselStoreFrontTall",
    "OfferImageWide",
    "DieselGameBoxWide",
  ]);

  const { salePrice } = offer;
  const discountPct = Math.round(salePrice.discountPct);
  const hasDiscount = discountPct > 0 && salePrice.originalPrice > salePrice.discountPrice;

  const liveEffectivePrice = getEffectivePrice(offer.price);
  const liveDiscountPrice = liveEffectivePrice?.price?.discountPrice;
  const liveCurrencyCode = liveEffectivePrice?.price?.currencyCode;
  const hasDifferentLivePrice =
    typeof liveDiscountPrice === "number" &&
    typeof liveCurrencyCode === "string" &&
    (liveDiscountPrice !== salePrice.discountPrice || liveCurrencyCode !== salePrice.currencyCode);

  return (
    <Link
      to="/{-$locale}/offers/$id"
      params={{ id: offer.id }}
      aria-label={offer.title}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border/70 bg-card/75 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg hover:shadow-black/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden border-b border-border/50 bg-muted/40">
        <Image
          src={artwork.url}
          alt={offer.title}
          width={400}
          height={533}
          quality="medium"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />

        {hasDiscount ? (
          <span className="absolute end-2.5 top-2.5 rounded-md bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground shadow-sm tabular-nums">
            {`-${discountPct}%`}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
        <div className="space-y-1">
          <h2 className="line-clamp-2 font-display text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-base">
            {offer.title}
          </h2>
          {offer.seller?.name ? (
            <p className="truncate text-xs text-muted-foreground">{offer.seller.name}</p>
          ) : null}
        </div>

        <div className="space-y-1.5 border-t border-border/40 pt-2.5 tabular-nums">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.7rem] text-muted-foreground">
              {t("sales.history.labels.salePrice")}
            </span>
            <div className="inline-flex items-center gap-1.5">
              {hasDiscount ? (
                <span className="text-xs text-muted-foreground line-through">
                  {formatSaleMoney(salePrice.originalPrice, salePrice.currencyCode, locale)}
                </span>
              ) : null}
              {salePrice.discountPrice === 0 ? (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
                  {t("sales.history.labels.free")}
                </span>
              ) : (
                <span className="text-sm font-bold text-foreground">
                  {formatSaleMoney(salePrice.discountPrice, salePrice.currencyCode, locale)}
                </span>
              )}
            </div>
          </div>

          {hasDifferentLivePrice ? (
            <p className="text-end text-[0.7rem] text-muted-foreground/85">
              {t("sales.history.labels.currentPrice", {
                price:
                  liveDiscountPrice === 0
                    ? t("sales.history.labels.free")
                    : formatSaleMoney(liveDiscountPrice, liveCurrencyCode, locale),
              })}
            </p>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

function SaleHistoryCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-card/80">
      <Skeleton className="aspect-[3/4] w-full rounded-none" />
      <div className="space-y-2.5 p-3.5">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-1/2" />
        <div className="flex items-center justify-between border-t border-border/40 pt-2.5">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
    </div>
  );
}

function SaleHistorySkeleton() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6">
      <Skeleton className="h-72 w-full rounded-2xl md:h-96" />
      <div className="flex flex-col gap-3 border-b border-border/60 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-9 w-full sm:max-w-md" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-[170px]" />
          <Skeleton className="h-9 w-9" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <SaleHistoryCardSkeleton key={index} />
        ))}
      </div>
    </main>
  );
}
