import { useQuery } from "@tanstack/react-query";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "../ui/carousel";
import { httpClient } from "@/lib/http-client";
import { Skeleton } from "../ui/skeleton";
import { OfferCard } from "@/components/app/offer-card";
import type { SingleOffer } from "@/types/single-offer";
import { useCountry } from "@/hooks/use-country";
import { ArrowUpIcon } from "@radix-ui/react-icons";
import { useState } from "react";
import type { Price } from "@/types/price";
import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { buttonVariants } from "../ui/button";
import { cn } from "@/lib/utils";
import { EqualIcon } from "lucide-react";
import { EGSIcon } from "../icons/egs";
import { Link } from "@/components/app/localized-link";
import { useLocale } from "@/hooks/use-locale";
import { getBuyLink } from "@/lib/get-build-link";
import { useTranslation } from "@/lib/paraglide-react";
import { getBundlePricingSummary } from "@/lib/bundle-pricing";

const trackEvent = (offers: { id: string; namespace: string }[], type: "bundle" | "single") => {
  window.umami?.track(`bundle-${type}`, {
    offers: offers.map((offer) => {
      return {
        id: offer.id,
        namespace: offer.namespace,
      };
    }),
  });
};

export function Bundle({ id, offer }: { id: string; offer: SingleOffer }) {
  const { t } = useTranslation();
  const { country } = useCountry();
  const { locale } = useLocale();
  const [api, setApi] = useState<CarouselApi>();
  const {
    data: collection,
    isError,
    isLoading,
  } = useQuery({
    queryKey: ["bundle-offers", { id, country }],
    queryFn: () =>
      httpClient.v1Get<{
        offers: SingleOffer[];
        totalPrice: Price | null;
        bundlePrice: Price | null;
      }>(`/offers/${id}/bundle`, {
        params: { country },
      }),
  });

  const handlePreviousSlide = () => {
    api?.scrollPrev();
  };

  const handleNextSlide = () => {
    api?.scrollNext();
  };

  if (isLoading) {
    return (
      <div className="w-full">
        <hr className="my-4" />
        <div className="flex justify-between items-center">
          <h4 className="text-xl font-bold text-left inline-flex group items-center gap-2">
            {t("components.bundle.collectionOffers")}
          </h4>
          <div className="flex gap-2">
            <button
              onClick={handlePreviousSlide}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-card text-muted-foreground hover:bg-muted focus:outline-none focus:ring focus:ring-ring/50 disabled:opacity-50"
              type="button"
            >
              <ArrowUpIcon className="w-5 h-5 transform -rotate-90" />
            </button>
            <button
              onClick={handleNextSlide}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-card text-muted-foreground hover:bg-muted focus:outline-none focus:ring focus:ring-ring/50 disabled:opacity-50"
              type="button"
            >
              <ArrowUpIcon className="w-5 h-5 transform rotate-90" />
            </button>
          </div>
        </div>
        <Carousel
          opts={{
            align: "start",
          }}
          className="w-full"
        >
          <CarouselContent>
            {Array.from({ length: 5 }).map((_, index) => (
              <CarouselItem
                key={`skeleton-collection-${id}-${
                  // biome-ignore lint/suspicious/noArrayIndexKey: This is the loading skeleton
                  index
                }`}
                className="md:basis-1/2 lg:basis-1/4"
              >
                <div className="p-1">
                  <Skeleton className="h-[500px] w-[300px]" />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </div>
    );
  }

  if (isError) return null;

  const pricing = getBundlePricingSummary({
    totalPrice: collection?.totalPrice,
    bundlePrice: collection?.bundlePrice,
  });

  const formatCurrency = (amount: number, currencyCode: string) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
    }).format(amount);

  const buyIndividually =
    pricing.comparison === "individual_cheaper" && (collection?.offers.length ?? 0) > 0;
  const showComparisonBadge =
    (pricing.comparison === "bundle_cheaper" || pricing.comparison === "individual_cheaper") &&
    pricing.difference !== null &&
    Boolean(pricing.differenceCurrencyCode);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2">
      <div className="w-full flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <h4 className="text-xl font-bold text-left inline-flex group items-center gap-2">
            {t("components.bundle.bundleOffers")}
            <span className="text-xs opacity-50">
              {t("components.bundle.offersCount", { count: collection?.offers.length })}
            </span>
          </h4>
          <div className="flex gap-2">
            <button
              onClick={handlePreviousSlide}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-card text-muted-foreground hover:bg-muted focus:outline-none focus:ring focus:ring-ring/50 disabled:opacity-50"
              type="button"
            >
              <ArrowUpIcon className="w-5 h-5 transform -rotate-90" />
            </button>
            <button
              onClick={handleNextSlide}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-card text-muted-foreground hover:bg-muted focus:outline-none focus:ring focus:ring-ring/50 disabled:opacity-50"
              type="button"
            >
              <ArrowUpIcon className="w-5 h-5 transform rotate-90" />
            </button>
          </div>
        </div>
        <Carousel
          opts={{
            align: "start",
          }}
          className="w-full"
          setApi={setApi}
        >
          <CarouselContent>
            {collection?.offers.map((offer) => (
              <CarouselItem key={offer.id} className="md:basis-1/2 lg:basis-1/3">
                <div className="p-1">
                  <OfferCard offer={offer} size="sm" />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </div>
      <div className="w-full flex flex-row gap-4 items-center justify-center">
        <EqualIcon className="size-10 inline-block" />
        <Card className="w-full min-w-[200px] max-w-[400px]">
          <CardContent className="p-6">
            <h3 className="text-2xl font-bold mb-4">{t("components.bundle.bundlePriceTitle")}</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span>{t("components.bundle.totalValueLabel")}</span>
                {pricing.totalPrice ? (
                  <span className="font-semibold">
                    {formatCurrency(pricing.totalPrice.amount, pricing.totalPrice.currencyCode)}
                  </span>
                ) : (
                  <span className="font-normal text-muted-foreground">
                    {t("common.notAvailable")}
                  </span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span>{t("components.bundle.bundlePriceLabel")}</span>
                {pricing.bundlePrice ? (
                  <span className="font-semibold">
                    {formatCurrency(pricing.bundlePrice.amount, pricing.bundlePrice.currencyCode)}
                  </span>
                ) : (
                  <span className="font-normal text-muted-foreground">
                    {t("common.notAvailable")}
                  </span>
                )}
              </div>
              {showComparisonBadge &&
                pricing.difference !== null &&
                pricing.differenceCurrencyCode && (
                  <div className="flex justify-between items-center">
                    <span>
                      {pricing.comparison === "bundle_cheaper"
                        ? t("components.bundle.youSave")
                        : t("components.bundle.youPayMore")}
                    </span>
                    <Badge
                      className={cn(
                        "text-lg py-1 ease-in-out duration-300 transition-colors",
                        pricing.comparison === "bundle_cheaper"
                          ? "bg-badge font-bold hover:bg-badge"
                          : "bg-red-400 font-bold hover:bg-red-500",
                      )}
                    >
                      {formatCurrency(pricing.difference, pricing.differenceCurrencyCode)}
                    </Badge>
                  </div>
                )}
              <div className="pt-4">
                <Link
                  to={getBuyLink({
                    offers: buyIndividually ? (collection?.offers ?? []) : [offer],
                  })}
                  className={buttonVariants({
                    className:
                      "inline-flex items-center gap-2 w-full bg-black text-foreground hover:bg-card border",
                  })}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={() => {
                    trackEvent(
                      buyIndividually ? (collection?.offers ?? []) : [offer],
                      buyIndividually ? "single" : "bundle",
                    );
                  }}
                >
                  <EGSIcon className="w-5 h-5" />
                  <span>
                    {buyIndividually
                      ? t("components.bundle.buyIndividually")
                      : t("components.bundle.buyBundle")}
                  </span>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
