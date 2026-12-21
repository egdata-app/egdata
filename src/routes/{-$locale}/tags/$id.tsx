import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { KeyImage, SingleOffer } from "@/types/single-offer";
import { z } from "zod";
import { zodSearchValidator } from "@tanstack/router-zod-adapter";
import { httpClient } from "@/lib/http-client";
import { pickKeyImages } from "@/lib/offer-projections";
import type { V1CursorPaginationMeta } from "@/lib/v1-adapters";
import { useCountry } from "@/hooks/use-country";
import { usePreferences } from "@/hooks/use-preferences";
import debounce from "lodash.debounce";
import { getImage } from "@/lib/get-image";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ArrowDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { GridIcon, ListBulletIcon } from "@radix-ui/react-icons";
import { OfferCard } from "@/components/app/offer-card";
import { OfferListItem } from "@/components/app/game-card";
import { useTranslation } from "@/lib/paraglide-react";
import i18n from "@/lib/i18n";
import {
  buildOgImageMetaTags,
  DEFAULT_OG_IMAGE_URL,
  resolveOgImage,
  type OgImageMeta,
} from "@/lib/og";

type SortBy =
  | "releaseDate"
  | "lastModifiedDate"
  | "effectiveDate"
  | "creationDate"
  | "viewableDate"
  | "pcReleaseDate"
  | "upcoming"
  | "price";

const sortByKeys: SortBy[] = [
  "releaseDate",
  "lastModifiedDate",
  "effectiveDate",
  "creationDate",
  "viewableDate",
  "pcReleaseDate",
  "upcoming",
  "price",
];

type PromotionPage = {
  elements: SingleOffer[];
  title: string;
  start: number;
  page: number;
  count: number | null;
  hasMore: boolean;
  nextCursor: string | null;
};

const fetchPromotionData = async ({
  id,
  country,
  cursor,
  sortBy,
  sortDir,
  query,
}: {
  id: string;
  country: string;
  cursor?: string;
  sortBy: SortBy | null;
  sortDir: "asc" | "desc" | null;
  query: "" | string;
}): Promise<PromotionPage> => {
  const envelope = await httpClient.v1GetEnvelope<
    SingleOffer[],
    V1CursorPaginationMeta & { title?: string; start?: number | null }
  >(`/promotions/${id}`, {
    params: {
      country,
      cursor,
      limit: 20,
      sortBy: sortBy || undefined,
      sortDir: sortDir || undefined,
      q: query !== "" ? query : undefined,
    },
  });
  const elements = Array.isArray(envelope?.data) ? envelope.data : [];
  const pagination = envelope?.meta?.pagination;
  return {
    elements,
    title: envelope?.meta?.title ?? id,
    start: envelope?.meta?.start ?? 0,
    page: 1,
    count: typeof pagination?.total === "number" ? pagination.total : null,
    hasMore: Boolean(pagination?.hasMore),
    nextCursor: pagination?.nextCursor ?? null,
  };
};

const searchParamsSchema = z.object({
  page: z.number().optional(),
  sortBy: z
    .enum([
      "releaseDate",
      "lastModifiedDate",
      "effectiveDate",
      "creationDate",
      "viewableDate",
      "pcReleaseDate",
      "upcoming",
      "price",
    ])
    .optional(),
  sortDir: z.enum(["asc", "desc"]).optional(),
  q: z.string().optional(),
  country: z.string().optional(),
});

const TAG_COVER_IMAGES = [
  "OfferImageWide",
  "featuredMedia",
  "DieselGameBoxWide",
  "DieselStoreFrontWide",
];

type TagCover = { keyImages: KeyImage[] };

const promotionCoverQueryOptions = (id: string) => ({
  queryKey: ["promotion-cover", { id }] as const,
  queryFn: () =>
    httpClient
      .v1Get<Pick<SingleOffer, "_id" | "id" | "namespace" | "title" | "keyImages">>(
        `/promotions/${id}/cover`,
      )
      .then((offer): TagCover => ({
        keyImages: pickKeyImages(offer.keyImages, [TAG_COVER_IMAGES]),
      }))
      .catch(() => null),
});

export const Route = createFileRoute("/{-$locale}/tags/$id")({
  component: RouteComponent,

  loaderDeps: ({ search }) => ({
    sortBy: search.sortBy ?? ("lastModifiedDate" as SortBy),
    sortDir: search.sortDir ?? ("desc" as const),
    q: search.q ?? "",
  }),

  loader: async ({ context, params, deps }) => {
    const { queryClient, country } = context;
    const { id } = params;
    const { sortBy, sortDir, q } = deps;

    const coverOptions = promotionCoverQueryOptions(id);
    const promotionQueryKey = [
      "promotion",
      { id, country, sortBy, sortDir, query: q, limit: 20 },
    ] as const;

    const promotionOptions = {
      queryKey: promotionQueryKey,
      queryFn: ({ pageParam }: { pageParam: string | undefined }) =>
        fetchPromotionData({
          id,
          country: country ?? "US",
          cursor: pageParam,
          sortBy,
          sortDir,
          query: q,
        }).catch(() => null),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage: PromotionPage | null) =>
        lastPage?.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
    };

    let cover: TagCover | null = null;
    let ogImage: OgImageMeta | null = null;

    if (import.meta.env.SSR) {
      const [coverResult, , ogResult] = await Promise.allSettled([
        queryClient.ensureQueryData(coverOptions),
        queryClient.prefetchInfiniteQuery(promotionOptions),
        resolveOgImage({
          kind: "tag",
          id,
          country: country ?? "US",
          locale: context.locale,
        }),
      ]);
      cover = coverResult.status === "fulfilled" ? coverResult.value : null;
      ogImage = ogResult.status === "fulfilled" ? ogResult.value : null;
    } else {
      cover = queryClient.getQueryData<TagCover | null>(coverOptions.queryKey) ?? null;
      void queryClient.prefetchQuery(coverOptions);
      void queryClient.prefetchInfiniteQuery(promotionOptions);
    }

    const cachedPromotion = queryClient.getQueryData<{
      pages: Array<PromotionPage | null>;
    }>(promotionQueryKey);
    const page0 = cachedPromotion?.pages?.[0];
    const promotionMeta = cachedPromotion
      ? page0
        ? {
            title: page0.title,
            count: page0.count ?? page0.elements.length,
          }
        : null
      : undefined;

    return {
      id,
      cover,
      promotionMeta,
      ogImage,
    };
  },

  validateSearch: zodSearchValidator(searchParamsSchema),

  head: ({ params, loaderData }) => {
    if (!loaderData || loaderData.promotionMeta === undefined) {
      return {};
    }

    const { promotionMeta, cover } = loaderData;

    if (!promotionMeta || !cover) {
      return {
        meta: [
          {
            title: i18n.t("tags.meta.notFoundTitle"),
          },
          {
            name: "description",
            content: i18n.t("tags.meta.notFoundDescription"),
          },
        ],
      };
    }

    const { title, count } = promotionMeta;

    const coverImage =
      getImage(cover?.keyImages || [], [
        "OfferImageWide",
        "featuredMedia",
        "DieselGameBoxWide",
        "DieselStoreFrontWide",
      ])?.url ?? DEFAULT_OG_IMAGE_URL;

    const pageTitle = i18n.t("tags.meta.title", { title });
    const socialTitle = i18n.t("tags.meta.socialTitle", { title });
    const description = i18n.t("tags.meta.description", { count, title });

    return {
      meta: [
        {
          title: pageTitle,
        },
        {
          name: "description",
          content: description,
        },
        {
          property: "og:title",
          content: socialTitle,
        },
        {
          property: "og:description",
          content: description,
        },
        {
          property: "og:type",
          content: "website",
        },
        {
          property: "og:site_name",
          content: "egdata.app",
        },
        {
          property: "og:url",
          content: `https://egdata.app/promotions/${params.id}`,
        },
        {
          name: "twitter:card",
          content: "summary_large_image",
        },
        {
          name: "twitter:title",
          content: socialTitle,
        },
        {
          name: "twitter:description",
          content: description,
        },
        ...buildOgImageMetaTags(loaderData?.ogImage, coverImage, socialTitle),
        //   {
        //     'script:ld+json': {
        //       '@context': 'https://schema.org',
        //       '@type': 'Event',
        //       name: title,
        //       description: `Checkout ${count} available offers for ${title} on egdata.app.`,
        //       image: coverImage,
        //       url: `https://egdata.app/promotions/${params.id}`,
        //       location: {
        //         url: `https://egdata.app/promotions/${params.id}`,
        //         name: title,
        //         image: coverImage,
        //       },
        //       organizer: {
        //         '@type': 'Organization',
        //         name: 'Epic Games',
        //         url: 'https://store.epicgames.com',
        //       },
        //       startDate:
        //         promotion.elements
        //           .find((game) =>
        //             game.price?.appliedRules.find((rule) => rule.startDate)
        //           )
        //           ?.price?.appliedRules.find((rule) => rule.startDate)?.startDate ??
        //         new Date(Date.now() - 86400000).toISOString(),
        //       offers: {
        //         '@type': 'AggregateOffer',
        //         availability: 'https://schema.org/InStock',
        //         priceCurrency:
        //           promotion.elements[0]?.price?.price.currencyCode ?? 'USD',
        //         lowPrice:
        //           Math.min(
        //             ...promotion.elements.map(
        //               (game) => game.price?.price.originalPrice ?? 0
        //             )
        //           ) / 100,
        //         highPrice:
        //           Math.max(
        //             ...promotion.elements.map(
        //               (game) => game.price?.price.originalPrice ?? 0
        //             )
        //           ) / 100,
        //         offerCount: count,
        //         offers: promotion.elements.map((game) => ({
        //           '@type': 'Offer',
        //           url: `https://egdata.app/offers/${game.id}`,
        //         })),
        //       },
        //     },
        //   },
      ],
    };
  },
});

function RouteComponent() {
  const { t } = useTranslation();
  const { country } = useCountry();
  const { view, setView } = usePreferences();
  const search = Route.useSearch();
  const [sortBy, setSortBy] = React.useState<SortBy>(search.sortBy ?? "lastModifiedDate");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">(search.sortDir ?? "desc");
  const [inputValue, setInputValue] = React.useState(search.q ?? "");
  const [query, setQuery] = React.useState(search.q ?? "");
  const debouncedSetQuery = debounce(setQuery, 500);
  const sortByDisplay: Record<SortBy, string> = {
    releaseDate: t("tags.sortBy.releaseDate"),
    lastModifiedDate: t("tags.sortBy.lastModifiedDate"),
    effectiveDate: t("tags.sortBy.effectiveDate"),
    creationDate: t("tags.sortBy.creationDate"),
    viewableDate: t("tags.sortBy.viewableDate"),
    pcReleaseDate: t("tags.sortBy.pcReleaseDate"),
    upcoming: t("tags.sortBy.upcoming"),
    price: t("tags.sortBy.price"),
  };
  const { cover: loaderCover, id } = Route.useLoaderData();
  const { data: coverData } = useQuery(promotionCoverQueryOptions(id));
  const cover = coverData ?? loaderCover;
  const {
    data: promotion,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetching,
  } = useInfiniteQuery({
    queryKey: ["promotion", { id, country, sortBy, sortDir, query, limit: 20 }],
    queryFn: ({ pageParam }) =>
      fetchPromotionData({
        id,
        country,
        cursor: pageParam as string | undefined,
        sortBy,
        sortDir,
        query,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage?.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
    placeholderData: keepPreviousData,
  });

  if (isLoading) {
    return <div>{t("tags.loading")}</div>;
  }

  if (!promotion) {
    return null;
  }
  const promotionPages = promotion.pages?.filter(Boolean) ?? [];
  const firstPromotionPage = promotionPages[0];

  if (!firstPromotionPage) {
    return null;
  }
  const promotionOffers = promotionPages.flatMap((page) =>
    Array.isArray(page.elements) ? page.elements : [],
  );

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(event.target.value);
    debouncedSetQuery(event.target.value);
  };

  return (
    <main className="container mx-auto">
      <div
        className="relative flex h-72 items-center overflow-hidden rounded-2xl bg-cover bg-center md:h-96"
        style={{
          backgroundImage: `url(${
            getImage(cover?.keyImages ?? [], [
              "OfferImageWide",
              "featuredMedia",
              "DieselGameBoxWide",
              "DieselStoreFrontWide",
            ])?.url ?? "/placeholder.webp"
          })`,
        }}
      >
        <div className="flex h-full w-full flex-col items-start justify-center bg-gradient-to-r from-black/80 to-black/30 p-5 text-foreground md:p-8">
          <h1 className="text-3xl font-bold leading-tight md:text-5xl">
            {firstPromotionPage.title}
          </h1>
          {firstPromotionPage.count !== null && (
            <p className="mt-4 text-lg">
              {t("tags.offersCount", { count: firstPromotionPage.count })}
            </p>
          )}
        </div>
      </div>

      <header className="mt-5 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div className="inline-flex flex-wrap items-center gap-2">
          <h2 className="text-2xl">{t("tags.results")}</h2>
          <span className="text-sm text-muted-foreground">
            {t("tags.resultsCount", { count: promotionOffers.length })}
          </span>
          {isFetching && (
            <svg
              className="animate-spin -ml-1 mr-3 h-5 w-5"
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
          )}
        </div>
        <div className="flex w-full flex-wrap gap-2 md:w-auto">
          <Input
            type="search"
            placeholder={t("tags.searchPlaceholder")}
            className="w-full cursor-text sm:w-[200px]"
            onChange={handleInputChange}
            value={inputValue}
          />
          <Select
            selectedKey={sortBy}
            onSelectionChange={(value) => setSortBy(String(value) as SortBy)}
          >
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue className="text-sm">{() => sortByDisplay[sortBy]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {sortByKeys.map((key) => (
                <SelectItem key={key} id={key}>
                  {sortByDisplay[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="h-9 w-9 p-0"
            onClick={() => setSortDir(sortDir === "asc" ? "desc" : "asc")}
          >
            <ArrowDownIcon
              className={cn(
                "h-5 w-5 transform transition-transform",
                sortDir === "asc" ? "-rotate-180" : "rotate-0",
              )}
              aria-hidden="true"
            />
          </Button>
          <Button
            variant="outline"
            className="h-9 w-9 p-0"
            onClick={() => setView(view === "grid" ? "list" : "grid")}
          >
            {view === "grid" ? (
              <ListBulletIcon className="h-5 w-5" aria-hidden="true" />
            ) : (
              <GridIcon className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </header>
      <div
        className={cn(
          "mt-8 grid gap-4",
          view === "grid" ? "grid-cols-1 lg:grid-cols-3 xl:grid-cols-5" : "grid-cols-1",
        )}
      >
        {promotionOffers.map((game) =>
          view === "grid" ? (
            <OfferCard offer={game} key={game.id} size="md" />
          ) : (
            <OfferListItem game={game} key={game.id} />
          ),
        )}
      </div>
      <div className="flex justify-center mt-8">
        <Button isDisabled={!hasNextPage} onPress={() => fetchNextPage()}>
          {isFetchingNextPage && (
            <svg
              className="animate-spin -ml-1 mr-3 h-5 w-5"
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
          )}
          {t("tags.loadMore")}
        </Button>
      </div>
    </main>
  );
}
