import { createFileRoute } from "@tanstack/react-router";
import { useQueries } from "@tanstack/react-query";
import { httpClient } from "@/lib/http-client";
import {
  sellerCoverQueryOptions,
  sellerLandingQueryOptions,
  type SellerBannerOffer,
} from "@/queries/seller";
import { useCountry } from "@/hooks/use-country";
import { getImage } from "@/lib/get-image";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchContainer } from "@/components/search/SearchContainer";
import buildImageUrl, { buildSrcSet } from "@/lib/build-image-url";
import { useTranslation } from "@/lib/paraglide-react";
import i18n from "@/lib/i18n";
import { formSchema } from "@/stores/searchStore";
import { zodSearchValidator } from "@tanstack/router-zod-adapter";

interface SellerStats {
  offers: number;
  items: number;
  games: number;
  freegames: number;
  seller: {
    _id: string;
    name: string;
    igdb_id?: number;
    logo?: {
      _id: string;
      url: string;
      height: number;
      width: number;
      checksum: string;
      animated: boolean;
      alpha_channel: boolean;
    };
    createdAt?: string;
    updatedAt?: string;
  };
}

export const Route = createFileRoute("/{-$locale}/sellers/$id")({
  component: RouteComponent,

  headers: () => ({
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600",
  }),

  loader: async ({ context, params }) => {
    const { queryClient, country } = context;
    const { id } = params;

    const landingOptions = sellerLandingQueryOptions(id, country);
    const statsOptions = {
      queryKey: ["seller:stats", { id }] as const,
      queryFn: async () => httpClient.v1Get<SellerStats>(`/sellers/${id}/stats`).catch(() => null),
    };

    if (import.meta.env.SSR) {
      await Promise.allSettled([
        queryClient.prefetchQuery(landingOptions),
        queryClient.prefetchQuery(statsOptions),
      ]);
    } else {
      void queryClient.prefetchQuery(landingOptions);
      void queryClient.prefetchQuery(sellerCoverQueryOptions(id, country));
      void queryClient.prefetchQuery(statsOptions);
    }

    const seller = queryClient.getQueryData<SellerBannerOffer[]>(landingOptions.queryKey);
    const stats = queryClient.getQueryData<SellerStats | null>(statsOptions.queryKey);
    const hasLoaded = seller !== undefined || stats !== undefined;
    const sellerName = hasLoaded
      ? (seller?.[0]?.seller?.name ?? stats?.seller?.name ?? null)
      : undefined;

    return {
      id,
      sellerName,
      country,
    };
  },

  validateSearch: zodSearchValidator(formSchema),

  head: ({ loaderData }) => {
    if (!loaderData || loaderData.sellerName === undefined) {
      return {};
    }

    const { sellerName } = loaderData;

    if (!sellerName)
      return {
        meta: [
          {
            title: i18n.t("sellers.meta.notFoundTitle"),
          },
          {
            name: "description",
            content: i18n.t("sellers.meta.notFoundDescription"),
          },
        ],
      };

    return {
      meta: [
        {
          title: i18n.t("sellers.meta.title", { name: sellerName }),
        },
      ],
    };
  },
});

function RouteComponent() {
  const { t } = useTranslation();
  const { id } = Route.useParams();
  const { country } = useCountry();
  const navigate = Route.useNavigate();
  const search = Route.useSearch();

  const [sellerData, coverData, statsData] = useQueries({
    queries: [
      sellerLandingQueryOptions(id, country),
      sellerCoverQueryOptions(id, country),
      {
        queryKey: ["seller:stats", { id }],
        queryFn: () => httpClient.v1Get<SellerStats>(`/sellers/${id}/stats`),
      },
    ],
  });

  const { data, isLoading } = sellerData;
  const { data: cover } = coverData;
  const { data: stats } = statsData;

  if (isLoading || !data) {
    return <SellerPageSkeleton />;
  }

  const sellerName = data[0]?.seller?.name ?? stats?.seller.name;

  if (!sellerName) {
    return (
      <div className="min-h-[85vh] flex items-center justify-center px-4">
        <h1 className="text-4xl font-display font-bold tracking-tight">{t("sellers.notFound")}</h1>
      </div>
    );
  }

  const featuredCover = cover?.[0] ?? data[0];
  const bannerImage = featuredCover
    ? getImage(featuredCover.keyImages, [
        "DieselGameBoxWide",
        "DieselStoreFrontWide",
        "OfferImageWide",
      ])?.url
    : null;

  const logoUrl = stats?.seller?.logo?.url
    ? stats.seller.logo.url.startsWith("//")
      ? `https:${stats.seller.logo.url}`
      : stats.seller.logo.url
    : null;

  const statsItems = [
    stats ? { label: t("sellers.stats.offers"), value: stats.offers } : null,
    stats ? { label: t("sellers.stats.games"), value: stats.games } : null,
    stats ? { label: t("sellers.stats.items"), value: stats.items } : null,
    stats && stats.freegames > 0
      ? { label: t("sellers.stats.freeGames"), value: stats.freegames }
      : null,
  ].filter(Boolean) as { label: string; value: number }[];

  return (
    <div className="min-h-[85vh]">
      {/* Cinematic Banner */}
      <section className="group relative w-full h-[42vh] max-h-[440px] min-h-[280px] overflow-hidden rounded-xl border border-border/60 bg-card/80 shadow-sm transition-[box-shadow,border-color,background-color] duration-200 ease-out hover:border-primary/50">
        {bannerImage ? (
          <img
            src={buildImageUrl(bannerImage, 1280, "high")}
            srcSet={buildSrcSet(bannerImage, 1280)}
            sizes="100vw"
            alt={featuredCover?.title ?? t("sellers.bannerAlt", { name: sellerName })}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            loading="eager"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full bg-card/80" />
        )}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, hsl(224 18% 9%) 0%, hsl(224 18% 9% / 0.65) 45%, hsl(224 18% 9% / 0.3) 100%)",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 p-6 md:p-10">
          <div className="flex items-end gap-4">
            {logoUrl && (
              <img
                src={logoUrl}
                alt={t("sellers.logoAlt", { name: sellerName })}
                className="w-16 h-16 md:w-20 md:h-20 rounded-xl object-contain bg-card/80 backdrop-blur-sm p-2 border border-border/60 shrink-0 shadow-sm transition-[box-shadow,border-color,background-color] duration-200 ease-out group-hover:border-primary/50"
                loading="eager"
              />
            )}
            <div className="space-y-2.5">
              <h1 className="text-3xl md:text-5xl font-display font-bold tracking-tight text-foreground drop-shadow-lg">
                {sellerName}
              </h1>
              {statsItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {statsItems.map((s) => (
                    <span
                      key={s.label}
                      className="inline-flex items-center gap-1.5 rounded-full bg-card/80 backdrop-blur-sm border border-border/60 px-3 py-1 text-xs transition-colors duration-150 hover:border-primary/50"
                    >
                      <span className="font-semibold tabular-nums text-foreground">
                        {s.value.toLocaleString()}
                      </span>
                      <span className="text-muted-foreground">{s.label}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Offers */}
      <section className="mt-10 border-t border-border/60 pt-8">
        <SearchContainer
          contextId={`seller-${id}`}
          fixedParams={{ seller: id }}
          controls={{ showSeller: false }}
          title={t("sellers.offersTitle", { name: sellerName })}
          initialSearch={search}
          onSearchChange={(search) => {
            navigate({
              to: "/{-$locale}/sellers/$id",
              params: { id },
              search: {
                ...search,
                seller: undefined,
              },
              resetScroll: false,
            });
          }}
        />
      </section>
    </div>
  );
}

function SellerPageSkeleton() {
  return (
    <div className="min-h-[85vh]">
      <Skeleton className="w-full h-[440px] rounded-xl" />
      <section className="mt-10 border-t border-border/60 pt-8">
        <Skeleton className="w-48 h-7 mb-4" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
          ))}
        </div>
      </section>
    </div>
  );
}
