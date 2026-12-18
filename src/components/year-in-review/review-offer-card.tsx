import { useQuery } from "@tanstack/react-query";
import { Link } from "@/components/app/localized-link";
import { Image } from "@/components/app/image";
import { useCountry } from "@/hooks/use-country";
import { useLocale } from "@/hooks/use-locale";
import { getEffectivePrice } from "@/lib/effective-price";
import { getImage } from "@/lib/getImage";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { formatCurrencyFromMinorUnits } from "@/lib/year-in-review";
import { yearInReviewOfferQueryOptions } from "@/queries/year-in-review";
import type { ReviewOfferRef } from "@/types/year-in-review";
import { useInView } from "./use-in-view";

const ACCENT_RING: Record<NonNullable<ReviewOfferCardProps["highlightAccent"]>, string> = {
  primary: "group-hover:border-primary/60",
  emerald: "group-hover:border-emerald-400/60",
  amber: "group-hover:border-amber-400/60",
  gold: "group-hover:border-yellow-400/60",
  violet: "group-hover:border-violet-400/60",
};

export interface ReviewOfferCardProps {
  offer: ReviewOfferRef;
  badge?: string;
  metricLabel?: string;
  metricValue?: string;
  snapshotPriceMinor?: number;
  snapshotOriginalPriceMinor?: number;
  snapshotDiscountPct?: number;
  snapshotCurrencyCode?: string;
  highlightAccent?: "emerald" | "amber" | "primary" | "gold" | "violet";
  className?: string;
}

export function ReviewOfferCard({
  offer,
  badge,
  metricLabel,
  metricValue,
  snapshotPriceMinor,
  snapshotOriginalPriceMinor,
  snapshotDiscountPct,
  snapshotCurrencyCode = "USD",
  highlightAccent = "primary",
  className,
}: ReviewOfferCardProps) {
  const { t } = useTranslation();
  const { country } = useCountry();
  const { locale } = useLocale();
  const { ref, inView } = useInView({ threshold: 0.05, rootMargin: "200px 0px", once: true });

  const { data: liveOffer, isFetched } = useQuery({
    ...yearInReviewOfferQueryOptions(offer.offerId, { country, locale }),
    enabled: inView,
  });

  const resolvedTitle = liveOffer?.title || offer.fallbackTitle;
  const resolvedSeller = liveOffer?.seller?.name || offer.sellerName;
  const liveImage = liveOffer
    ? getImage(liveOffer.keyImages, [
        "OfferImageTall",
        "Thumbnail",
        "DieselGameBoxTall",
        "DieselStoreFrontTall",
        "OfferImageWide",
      ])
    : null;
  const resolvedImage =
    liveImage && liveImage.url !== "/placeholder.webp"
      ? liveImage.url
      : offer.fallbackImage || "/placeholder.webp";

  const effectivePrice = liveOffer ? getEffectivePrice(liveOffer.price) : null;
  const hasLivePrice = Boolean(effectivePrice?.price);

  const liveDiscountPct =
    effectivePrice &&
    effectivePrice.price.discount > 0 &&
    effectivePrice.price.originalPrice > effectivePrice.price.discountPrice &&
    effectivePrice.price.originalPrice > 0
      ? Math.round(
          ((effectivePrice.price.originalPrice - effectivePrice.price.discountPrice) /
            effectivePrice.price.originalPrice) *
            100,
        )
      : 0;

  return (
    <div ref={ref} className={cn("h-full", className)}>
      <Link
        to="/{-$locale}/offers/$id"
        params={{ id: offer.offerId }}
        className="group flex h-full flex-col overflow-hidden rounded-xl border border-border/70 bg-card/75 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={resolvedTitle}
      >
        <div
          className={cn(
            "relative aspect-[3/4] w-full overflow-hidden border-b border-border/50 bg-muted/40 transition-colors",
            ACCENT_RING[highlightAccent],
          )}
        >
          <Image
            src={resolvedImage}
            alt={resolvedTitle}
            width={400}
            height={533}
            quality="medium"
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />

          {badge ? (
            <span className="absolute start-2.5 top-2.5 rounded-md bg-background/80 px-2 py-0.5 text-[0.68rem] font-semibold text-foreground ring-1 ring-white/10 backdrop-blur-md">
              {badge}
            </span>
          ) : null}

          {hasLivePrice && liveDiscountPct > 0 ? (
            <span className="absolute end-2.5 top-2.5 rounded-md bg-primary px-2 py-0.5 text-[0.68rem] font-bold text-primary-foreground shadow-sm tabular-nums">
              {`-${liveDiscountPct}%`}
            </span>
          ) : !hasLivePrice && snapshotDiscountPct && snapshotDiscountPct > 0 ? (
            <span className="absolute end-2.5 top-2.5 rounded-md bg-amber-500/90 px-2 py-0.5 text-[0.68rem] font-bold text-zinc-950 shadow-sm tabular-nums">
              {`-${Math.round(snapshotDiscountPct)}%`}
            </span>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
          <div className="space-y-1">
            <h3 className="line-clamp-2 font-display text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-base">
              {resolvedTitle}
            </h3>
            {resolvedSeller ? (
              <p className="truncate text-xs text-muted-foreground">{resolvedSeller}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 border-t border-border/40 pt-2.5">
            {metricLabel && metricValue ? (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">{metricLabel}</span>
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {metricValue}
                </span>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
              {hasLivePrice && effectivePrice ? (
                <>
                  <span className="text-[0.7rem] text-muted-foreground">
                    {t("yearInReview.offerCard.livePrice")}
                  </span>
                  <div className="inline-flex items-center gap-1.5">
                    {liveDiscountPct > 0 ? (
                      <span className="text-[0.7rem] text-muted-foreground line-through">
                        {formatCurrencyFromMinorUnits(
                          effectivePrice.price.originalPrice,
                          effectivePrice.price.currencyCode,
                          locale,
                        )}
                      </span>
                    ) : null}
                    {effectivePrice.price.discountPrice === 0 ? (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.7rem] font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
                        {t("yearInReview.offerCard.free")}
                      </span>
                    ) : (
                      <span className="font-semibold text-foreground">
                        {formatCurrencyFromMinorUnits(
                          effectivePrice.price.discountPrice,
                          effectivePrice.price.currencyCode,
                          locale,
                        )}
                      </span>
                    )}
                  </div>
                </>
              ) : snapshotPriceMinor !== undefined ? (
                <>
                  <span className="text-[0.7rem] text-muted-foreground">
                    {isFetched && liveOffer === null
                      ? t("yearInReview.offerCard.delisted")
                      : t("yearInReview.offerCard.snapshotPrice")}
                  </span>
                  <div className="inline-flex items-center gap-1.5">
                    {snapshotOriginalPriceMinor !== undefined &&
                    snapshotOriginalPriceMinor > snapshotPriceMinor ? (
                      <span className="text-[0.7rem] text-muted-foreground line-through">
                        {formatCurrencyFromMinorUnits(
                          snapshotOriginalPriceMinor,
                          snapshotCurrencyCode,
                          locale,
                        )}
                      </span>
                    ) : null}
                    <span className="font-semibold text-foreground">
                      {formatCurrencyFromMinorUnits(
                        snapshotPriceMinor,
                        snapshotCurrencyCode,
                        locale,
                      )}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-[0.7rem] text-muted-foreground">
                    {isFetched && liveOffer === null
                      ? t("yearInReview.offerCard.delisted")
                      : t("yearInReview.offerCard.viewOffer")}
                  </span>
                  <span className="font-medium text-primary">→</span>
                </>
              )}
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
