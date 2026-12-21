import { OfferEnebaBanner } from "@/components/app/offer-eneba-banner";
import { RegionalPricing } from "@/components/app/regional-pricing";
import { useLocale } from "@/hooks/use-locale";
import { generateOfferMeta, pickOfferMeta } from "@/lib/generate-offer-meta";
import { resolveOgImage } from "@/lib/og";
import { httpClient } from "@/lib/http-client";
import { offerOnlyQueryOptions, resolveQueryLocale } from "@/queries/offer";
import type { RegionalPrice } from "@/types/regional-pricing";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "@/lib/paraglide-react";
import i18n from "@/lib/i18n";

export const Route = createFileRoute("/{-$locale}/offers/$id/price")({
  component: () => {
    const { t } = useTranslation();
    const { id } = Route.useParams();
    const { locale } = useLocale();
    const { data: offer } = useQuery(offerOnlyQueryOptions(id, resolveQueryLocale(locale)));

    return (
      <section id="offer-information" className="h-full w-full">
        <div className="flex items-baseline justify-between gap-3 border-b border-border/60 pb-3 mb-5">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {t("offerDetail.price.title")}
          </h2>
        </div>
        <RegionalPricing id={id} />
        <OfferEnebaBanner
          key={id}
          offerId={id}
          namespace={offer?.namespace}
          offer={offer}
          variant="price"
          className="mt-8"
        />
      </section>
    );
  },

  loader: async ({ params, context }) => {
    const { id } = params;
    const { queryClient, country, locale, cookies } = context;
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
          section: "Prices",
        }).catch(() => null),
      ]);

      return {
        country,
        offerMeta: pickOfferMeta(offer),
        isOfferLoaded: true,
        ogImage,
      };
    }

    const regionalPricingQuery = {
      queryKey: ["regional-pricing", { id }],
      queryFn: () => httpClient.v1Get<RegionalPrice>(`/offers/${id}/regional-price`),
    };

    const cachedOffer = queryClient.getQueryData(offerQuery.queryKey);
    void queryClient.prefetchQuery(offerQuery);
    void queryClient.prefetchQuery(regionalPricingQuery);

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
      meta: generateOfferMeta(
        offerMeta,
        i18n.t("offerDetail.price.title"),
        country || "US",
        ogImage,
      ),
    };
  },
});
