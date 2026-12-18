import {
  ArrowRight02Icon,
  ArrowUpRight01Icon,
  ChartLineData02Icon,
  Clock01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { DateTime } from "luxon";
import { useEffect, useRef, useState } from "react";
import { Image } from "@/components/app/image";
import { Link } from "@/components/app/localized-link";
import { EnebaLogo } from "@/components/icons/eneba";
import { EnebaPlatformIcon } from "@/components/icons/eneba-platform-icon";
import { EpicTrophyIcon } from "@/components/icons/epic-trophy";
import { Tooltip, TooltipTrigger } from "@/components/ui/tooltip";
import { useCountry } from "@/hooks/use-country";
import { useLocale } from "@/hooks/use-locale";
import type { BlogOfferBundleBlock, BlogRankingBadgeSegment } from "@/lib/blog-content";
import { getBuyLink } from "@/lib/build-buy-link";
import { calculatePrice } from "@/lib/calculate-price";
import {
  formatEnebaPrice,
  formatEnebaRegion,
  getActiveEnebaPromo,
  getEnebaPlatformDisplayName,
  getVisibleEnebaOffers,
  isGlobalEnebaListing,
  resolveActivationCountryLabel,
  selectPrimaryEnebaOffer,
} from "@/lib/eneba";
import { getImage } from "@/lib/get-image";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { offerEnebaQueryOptions } from "@/queries/eneba";
import {
  offerOnlyQueryOptions,
  offerPriceStatsQueryOptions,
  resolveQueryLocale,
} from "@/queries/offer";
import type { BlogArticleGame } from "@/types/blog";
import type { EnebaOfferListing, EnebaPlatform } from "@/types/eneba";
import {
  CatalogOfferGlyph,
  DealsGlyph,
  FreeGamesGlyph,
  HistoricalLowGlyph,
  RankDeltaGlyph,
} from "./blog-icons";

const COLLECTION_LABEL_KEYS: Record<string, string> = {
  "top-sellers": "nav.topSellers",
  "most-played": "nav.mostPlayed",
  "top-wishlisted": "nav.topWishlisted",
  "top-new-releases": "nav.topNewReleases",
};

const SECONDARY_PILL_CLASS =
  "inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-foreground/85 transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

const PRIMARY_PILL_CLASS =
  "inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

function formatCurrency(amount: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale || "en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(calculatePrice(amount, currency));
  } catch {
    return `${calculatePrice(amount, currency).toFixed(2)} ${currency}`;
  }
}

function formatDeadline(
  iso: string | undefined,
  locale?: string,
  timezone?: string,
): string | null {
  if (!iso) return null;
  const parsed = DateTime.fromISO(iso, { zone: "utc" });
  if (!parsed.isValid) return iso;
  return parsed
    .setZone(timezone || "UTC")
    .setLocale(locale || "en-US")
    .toLocaleString(DateTime.DATETIME_MED);
}

function formatCollectionFallbackName(collectionId: string): string {
  return collectionId
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function normalizeDiscountLabel(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const cleaned = trimmed.replace(/^[-+]/, "").replace(/%$/, "");
  return `-${cleaned}%`;
}

function useOfferCover(keyImages: Parameters<typeof getImage>[0] | undefined): string | undefined {
  if (!keyImages) return undefined;
  return getImage(keyImages, [
    "OfferImageWide",
    "DieselStoreFrontWide",
    "DieselGameBoxWide",
    "Featured",
    "Thumbnail",
    "OfferImageTall",
    "DieselGameBoxTall",
  ])?.url;
}

function DeltaPill({ delta }: { delta?: string }) {
  if (!delta) return null;
  const numericDelta = Number.parseInt(delta, 10);
  const isPositive = Number.isFinite(numericDelta) && numericDelta > 0;
  const isNegative = Number.isFinite(numericDelta) && numericDelta < 0;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold tabular-nums",
        isPositive
          ? "border border-emerald-400/25 bg-emerald-500/15 text-emerald-300"
          : isNegative
            ? "border border-rose-400/25 bg-rose-500/15 text-rose-300"
            : "border border-white/10 bg-white/10 text-foreground/80",
      )}
    >
      {isPositive && <RankDeltaGlyph direction="up" className="h-2.5 w-2.5" />}
      {isNegative && <RankDeltaGlyph direction="down" className="h-2.5 w-2.5" />}
      <span>{isPositive ? `+${numericDelta}` : delta}</span>
    </span>
  );
}

function CompactCoverThumb({ coverUrl, alt }: { coverUrl?: string; alt: string }) {
  return (
    <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-muted/40">
      {coverUrl ? (
        <Image
          src={coverUrl}
          alt={alt}
          width={240}
          height={135}
          quality="low"
          style={{ height: "100%", aspectRatio: "auto" }}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/15 via-card to-card text-muted-foreground/60">
          <CatalogOfferGlyph className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}

function RankingStripItem({ badge }: { badge: BlogRankingBadgeSegment }) {
  const { t } = useTranslation();
  const collectionLabelKey = COLLECTION_LABEL_KEYS[badge.collectionId];
  const collectionName = collectionLabelKey
    ? t(collectionLabelKey)
    : formatCollectionFallbackName(badge.collectionId);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center justify-center rounded-md border border-violet-400/35 bg-violet-500/20 px-2 py-0.5 font-display text-xs font-bold text-violet-200 tabular-nums">
          #{badge.position}
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground/90">
          <EpicTrophyIcon className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
          <span>{collectionName}</span>
        </span>
        <DeltaPill delta={badge.delta} />
      </div>

      <Link
        to="/{-$locale}/collections/$id"
        params={{ id: badge.collectionId }}
        className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 transition-colors hover:text-violet-200"
      >
        <span>{t("blog.embeds.viewRanking")}</span>
        <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} strokeWidth={1.9} aria-hidden="true" />
      </Link>
    </div>
  );
}

/**
 * Unified spotlight card rendered when multiple consecutive embeds target the same `offerId`
 * (e.g. `<OfferCard />` + `<PriceCallout />` + `<RankingBadge />` + `<ClaimButton />`).
 */
export function BlogOfferSpotlightBundle({
  bundle,
  fallbackGame,
}: {
  bundle: BlogOfferBundleBlock;
  fallbackGame?: BlogArticleGame;
}) {
  const { t } = useTranslation();
  const { locale, timezone } = useLocale();
  const { country: activeCountry } = useCountry();

  const { offerId, claimButton, priceCallout, rankingBadges } = bundle;
  const userCountry = activeCountry || "US";

  const { data: offer } = useQuery(offerOnlyQueryOptions(offerId, locale));
  const { data: priceStats } = useQuery(offerPriceStatsQueryOptions(offerId, userCountry));

  const title = offer?.title ?? fallbackGame?.title ?? offerId;
  const coverUrl = useOfferCover(offer?.keyImages);
  const namespace = offer?.namespace ?? bundle.namespace ?? fallbackGame?.namespace;

  const livePrice = priceStats?.current?.price;
  const liveIsFree = livePrice?.discountPrice === 0;
  const liveHasDiscount = Boolean(
    livePrice && livePrice.originalPrice > 0 && livePrice.discountPrice < livePrice.originalPrice,
  );
  const liveDiscountPct =
    liveHasDiscount && livePrice
      ? Math.round(
          ((livePrice.originalPrice - livePrice.discountPrice) / livePrice.originalPrice) * 100,
        )
      : 0;

  const primaryPriceLabel = livePrice
    ? liveIsFree
      ? t("common.free")
      : formatCurrency(livePrice.discountPrice, livePrice.currencyCode, locale)
    : (priceCallout?.price ?? null);

  const primaryOriginalLabel =
    liveHasDiscount && livePrice
      ? formatCurrency(livePrice.originalPrice, livePrice.currencyCode, locale)
      : !livePrice
        ? (priceCallout?.originalPrice ?? null)
        : null;

  const primaryDiscountLabel = liveHasDiscount
    ? `-${liveDiscountPct}%`
    : !livePrice
      ? normalizeDiscountLabel(priceCallout?.discountPercent)
      : null;

  const snapshotCountry = priceCallout?.country?.toUpperCase();
  const showSnapshotReference = Boolean(
    livePrice &&
    priceCallout?.price &&
    snapshotCountry &&
    snapshotCountry !== userCountry.toUpperCase() &&
    priceCallout.price !== primaryPriceLabel,
  );

  const purchaseHref =
    claimButton && namespace
      ? getBuyLink({
          offers: [{ id: offerId, namespace }],
          locale: locale || "en-US",
        })
      : null;

  const formattedDeadline = formatDeadline(
    claimButton?.deadline ?? priceCallout?.endDate,
    locale,
    timezone,
  );
  const leadRank = rankingBadges[0];
  const hasFooterStrip = rankingBadges.length > 0 || Boolean(formattedDeadline);

  const accentBorderClass = claimButton
    ? "border-emerald-400/25 hover:border-emerald-400/45"
    : priceCallout?.isHistoricalLow
      ? "border-amber-400/25 hover:border-amber-400/45"
      : "border-white/10 hover:border-primary/45";

  return (
    <div className="not-prose my-7">
      <div
        className={cn(
          "group relative overflow-hidden rounded-2xl border bg-card/90 shadow-lg shadow-black/25 transition-[border-color,box-shadow] duration-200 hover:shadow-xl hover:shadow-black/35",
          accentBorderClass,
        )}
      >
        <div className="flex flex-col sm:flex-row">
          {/* Edge-to-edge Cover Artwork */}
          <Link
            to="/{-$locale}/offers/$id"
            params={{ id: offerId }}
            aria-label={title}
            className="relative aspect-video w-full shrink-0 overflow-hidden bg-muted/40 sm:aspect-auto sm:w-56 sm:self-stretch md:w-64"
          >
            {coverUrl ? (
              <Image
                src={coverUrl}
                alt={title}
                width={560}
                height={315}
                quality="medium"
                style={{ height: "100%", aspectRatio: "auto" }}
                className="h-full w-full object-cover transition-transform duration-300 ease-out will-change-transform group-hover:scale-[1.04]"
              />
            ) : (
              <div className="flex h-full min-h-[150px] w-full items-center justify-center bg-gradient-to-br from-primary/15 via-card to-card text-muted-foreground/60">
                <CatalogOfferGlyph className="h-7 w-7" />
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card/85 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:via-transparent sm:to-card/90" />

            {leadRank && (
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-background/80 px-2.5 py-0.5 font-display text-xs font-bold text-violet-200 shadow-sm backdrop-blur-md tabular-nums">
                <EpicTrophyIcon className="h-3 w-3 text-violet-300" aria-hidden="true" />#
                {leadRank.position}
              </span>
            )}
          </Link>

          {/* Main Details */}
          <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-wider">
                <span className={claimButton ? "text-emerald-300" : "text-primary"}>
                  {claimButton ? t("blog.embeds.claimOffer") : t("blog.embeds.catalogOffer")}
                </span>
                {offer?.seller?.name && (
                  <>
                    <span className="text-muted-foreground/50" aria-hidden="true">
                      ·
                    </span>
                    <span className="truncate font-medium normal-case tracking-normal text-muted-foreground">
                      {offer.seller.name}
                    </span>
                  </>
                )}
                {priceCallout?.isHistoricalLow && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[0.65rem] font-semibold normal-case tracking-normal text-amber-300">
                    <HistoricalLowGlyph className="h-3.5 w-3.5" />
                    {t("blog.embeds.historicalLow")}
                  </span>
                )}
              </div>

              <Link
                to="/{-$locale}/offers/$id"
                params={{ id: offerId }}
                className="block focus-visible:outline-none"
              >
                <h4 className="font-display text-lg font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-xl">
                  {title}
                </h4>
              </Link>
            </div>

            {/* Unified Price + Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
                {primaryDiscountLabel && (
                  <span className="rounded-md bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                    {primaryDiscountLabel}
                  </span>
                )}
                {primaryOriginalLabel && (
                  <span className="text-xs text-muted-foreground line-through">
                    {primaryOriginalLabel}
                  </span>
                )}
                {primaryPriceLabel ? (
                  liveIsFree ? (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                      {primaryPriceLabel}
                    </span>
                  ) : (
                    <span className="font-display text-lg font-bold text-foreground">
                      {primaryPriceLabel}
                    </span>
                  )
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {t("blog.embeds.viewOfferDetails")}
                  </span>
                )}
                {showSnapshotReference && (
                  <span className="rounded-md border border-white/10 bg-background/60 px-1.5 py-0.5 text-[0.65rem] font-medium text-muted-foreground">
                    {snapshotCountry} {priceCallout?.price}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {priceCallout && (
                  <Link
                    to="/{-$locale}/offers/$id/price"
                    params={{ id: offerId }}
                    className={SECONDARY_PILL_CLASS}
                  >
                    <HugeiconsIcon
                      icon={ChartLineData02Icon}
                      size={14}
                      strokeWidth={1.9}
                      className="text-primary"
                      aria-hidden="true"
                    />
                    <span>{t("blog.embeds.priceHistory")}</span>
                  </Link>
                )}

                {purchaseHref ? (
                  <>
                    <Link
                      to="/{-$locale}/offers/$id"
                      params={{ id: offerId }}
                      className={SECONDARY_PILL_CLASS}
                    >
                      <span>{t("blog.embeds.offerPage")}</span>
                    </Link>
                    <a
                      href={purchaseHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-300"
                    >
                      <span>{t("blog.embeds.claimOnEpic")}</span>
                      <HugeiconsIcon
                        icon={ArrowUpRight01Icon}
                        size={14}
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    </a>
                  </>
                ) : (
                  <Link
                    to="/{-$locale}/offers/$id"
                    params={{ id: offerId }}
                    className={PRIMARY_PILL_CLASS}
                  >
                    <span>{t("blog.embeds.viewOnEgdata")}</span>
                    <HugeiconsIcon
                      icon={ArrowRight02Icon}
                      size={14}
                      strokeWidth={2}
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Integrated Footer Metrics Strip */}
        {hasFooterStrip && (
          <div className="space-y-2 border-t border-white/[0.07] bg-background/45 px-4 py-2.5 sm:px-5">
            {rankingBadges.map((badge, idx) => (
              <RankingStripItem key={`${badge.collectionId}-${idx}`} badge={badge} />
            ))}

            {formattedDeadline && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <HugeiconsIcon
                  icon={Clock01Icon}
                  size={14}
                  strokeWidth={1.8}
                  className={cn("shrink-0", claimButton ? "text-emerald-300" : "text-primary")}
                  aria-hidden="true"
                />
                <span>
                  {claimButton
                    ? t("blog.embeds.claimUntil", { date: formattedDeadline })
                    : t("blog.embeds.dealEnds", { date: formattedDeadline })}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function BlogOfferCardEmbed({
  offerId,
  fallbackGame,
}: {
  offerId: string;
  namespace?: string;
  fallbackGame?: BlogArticleGame;
}) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { country } = useCountry();

  const { data: offer } = useQuery(offerOnlyQueryOptions(offerId, locale));
  const { data: priceStats } = useQuery(offerPriceStatsQueryOptions(offerId, country));

  const title = offer?.title ?? fallbackGame?.title ?? offerId;
  const coverUrl = useOfferCover(offer?.keyImages);

  const currentPrice = priceStats?.current?.price;
  const isFree = currentPrice?.discountPrice === 0;
  const hasDiscount =
    currentPrice &&
    currentPrice.originalPrice > 0 &&
    currentPrice.discountPrice < currentPrice.originalPrice;
  const discountPct = hasDiscount
    ? Math.round(
        ((currentPrice.originalPrice - currentPrice.discountPrice) / currentPrice.originalPrice) *
          100,
      )
    : 0;

  return (
    <div className="not-prose my-6">
      <Link
        to="/{-$locale}/offers/$id"
        params={{ id: offerId }}
        className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-card/90 shadow-md shadow-black/20 transition-[border-color,box-shadow,background-color] duration-200 hover:border-primary/50 hover:bg-card hover:shadow-xl hover:shadow-black/30 sm:flex-row"
      >
        <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-muted/40 sm:aspect-auto sm:w-56 sm:self-stretch">
          {coverUrl ? (
            <Image
              src={coverUrl}
              alt={title}
              width={480}
              height={270}
              quality="medium"
              style={{ height: "100%", aspectRatio: "auto" }}
              className="h-full w-full object-cover transition-transform duration-300 ease-out will-change-transform group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full min-h-[132px] w-full items-center justify-center bg-gradient-to-br from-primary/15 via-card to-card text-muted-foreground/60">
              <CatalogOfferGlyph className="h-6 w-6" />
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card/80 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:via-transparent sm:to-card/90" />
        </div>

        <div className="flex flex-1 flex-col justify-between gap-3.5 p-4 sm:p-5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-wider text-primary">
              <span>{t("blog.embeds.catalogOffer")}</span>
              {offer?.seller?.name && (
                <>
                  <span className="text-muted-foreground/50" aria-hidden="true">
                    ·
                  </span>
                  <span className="truncate font-medium normal-case tracking-normal text-muted-foreground">
                    {offer.seller.name}
                  </span>
                </>
              )}
            </div>
            <h4 className="font-display text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
              {title}
            </h4>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-2 tabular-nums">
              {currentPrice ? (
                <>
                  {hasDiscount && (
                    <span className="rounded-md bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                      -{discountPct}%
                    </span>
                  )}
                  {hasDiscount && (
                    <span className="text-xs text-muted-foreground line-through">
                      {formatCurrency(
                        currentPrice.originalPrice,
                        currentPrice.currencyCode,
                        locale,
                      )}
                    </span>
                  )}
                  {isFree ? (
                    <span className="rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                      {t("common.free")}
                    </span>
                  ) : (
                    <span className="font-display text-lg font-bold text-foreground">
                      {formatCurrency(
                        currentPrice.discountPrice,
                        currentPrice.currencyCode,
                        locale,
                      )}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {t("blog.embeds.viewOfferDetails")}
                </span>
              )}
            </div>

            <span className={PRIMARY_PILL_CLASS}>
              <span>{t("blog.embeds.viewOnEgdata")}</span>
              <HugeiconsIcon
                icon={ArrowRight02Icon}
                size={14}
                strokeWidth={2}
                className="transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}

export function BlogEnebaCardEmbed({
  offerId,
  namespace,
  platform,
  fallbackGame,
}: {
  offerId: string;
  namespace?: string;
  platform?: string;
  fallbackGame?: BlogArticleGame;
}) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { country: activeCountry } = useCountry();
  const country = activeCountry || "US";
  const resolvedLocale = resolveQueryLocale(locale);
  const [copiedPromoCode, setCopiedPromoCode] = useState(false);
  const promoCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (promoCopyTimerRef.current) {
        clearTimeout(promoCopyTimerRef.current);
      }
    };
  }, []);

  const { data: offer } = useQuery(offerOnlyQueryOptions(offerId, resolvedLocale));
  const { data: enebaData, isError: isEnebaError } = useQuery(
    offerEnebaQueryOptions(offerId, country, resolvedLocale),
  );

  const title = offer?.title ?? fallbackGame?.title ?? offerId;
  const coverUrl = useOfferCover(offer?.keyImages);

  const visibleAllOffers = enebaData ? getVisibleEnebaOffers(enebaData, "all") : [];
  const normalizedPlatform = platform?.trim().toLowerCase();
  const hasRequestedPlatform = Boolean(
    normalizedPlatform && visibleAllOffers.some((item) => item.platform === normalizedPlatform),
  );
  const listing = enebaData?.available
    ? hasRequestedPlatform
      ? selectPrimaryEnebaOffer(enebaData, normalizedPlatform as EnebaPlatform)
      : selectPrimaryEnebaOffer(enebaData, "all")
    : null;

  if (isEnebaError || !enebaData || !enebaData.available || !listing) {
    return (
      <BlogOfferCardEmbed offerId={offerId} namespace={namespace} fallbackGame={fallbackGame} />
    );
  }

  const platformName = getEnebaPlatformDisplayName(listing.platform, listing.platformLabel);
  const regionLabel = formatEnebaRegion(listing.region, listing.activatableCountries);
  const activationCountryName = resolveActivationCountryLabel(
    enebaData.country || country,
    resolvedLocale,
  );
  const targetUrl =
    (listing as EnebaOfferListing & { referralUrl?: string | null }).referralUrl || listing.url;

  const activePromo = getActiveEnebaPromo();
  const basePriceLabel = formatEnebaPrice(
    listing.priceAmount,
    listing.priceCurrency,
    resolvedLocale,
  );
  const discountedAmount =
    activePromo && typeof listing.priceAmount === "number" && Number.isFinite(listing.priceAmount)
      ? listing.priceAmount * (1 - activePromo.discountPercent / 100)
      : null;
  const discountedPriceLabel =
    discountedAmount !== null
      ? formatEnebaPrice(discountedAmount, listing.priceCurrency, resolvedLocale)
      : null;

  const handleCopyPromoCode = async () => {
    if (!activePromo) {
      return;
    }

    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        return;
      }
      await navigator.clipboard.writeText(activePromo.code);
      setCopiedPromoCode(true);
      if (promoCopyTimerRef.current) {
        clearTimeout(promoCopyTimerRef.current);
      }
      promoCopyTimerRef.current = setTimeout(() => {
        setCopiedPromoCode(false);
      }, 2000);
      try {
        window.umami?.track("eneba-promo-copy", {
          code: activePromo.code,
          offerId,
          country,
          source: "blog",
        });
      } catch {
        // Analytics should never block user feedback
      }
    } catch {
      // Clipboard writes may fail in restricted browser contexts
    }
  };

  return (
    <div className="not-prose my-7">
      <aside
        aria-label={t("offerDetail.eneba.ariaLabel")}
        className="group relative overflow-hidden rounded-2xl border border-[#7C4DFF]/30 bg-card/90 shadow-lg shadow-black/25 transition-[border-color,box-shadow,background-color] duration-200 hover:border-[#8B5CF6]/50 hover:bg-card hover:shadow-xl hover:shadow-black/35"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(70,24,172,0.14)_0%,rgba(43,18,97,0.06)_52%,transparent_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-[#7C4DFF]/60 via-[#5825CC]/25 to-transparent"
        />

        {/* Top Row: Cover + Title + Offer Page + Affiliate Badge */}
        <div className="relative z-10 flex flex-col sm:flex-row">
          <Link
            to="/{-$locale}/offers/$id"
            params={{ id: offerId }}
            aria-label={title}
            className="relative aspect-video w-full shrink-0 overflow-hidden bg-muted/40 sm:aspect-auto sm:w-52 sm:self-stretch md:w-60"
          >
            {coverUrl ? (
              <Image
                src={coverUrl}
                alt={title}
                width={520}
                height={292}
                quality="medium"
                style={{ height: "100%", aspectRatio: "auto" }}
                className="h-full w-full object-cover transition-transform duration-300 ease-out will-change-transform group-hover:scale-[1.04]"
              />
            ) : (
              <div className="flex h-full min-h-[132px] w-full items-center justify-center bg-gradient-to-br from-[#7C4DFF]/15 via-card to-card text-muted-foreground/60">
                <CatalogOfferGlyph className="h-6 w-6" />
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card/85 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:via-transparent sm:to-card/90" />
          </Link>

          <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <EnebaLogo className="h-3.5 w-auto shrink-0 text-foreground/95" />
                  {offer?.seller?.name && (
                    <>
                      <span className="text-muted-foreground/50" aria-hidden="true">
                        ·
                      </span>
                      <span className="truncate text-xs font-medium text-muted-foreground">
                        {offer.seller.name}
                      </span>
                    </>
                  )}
                </div>

                <TooltipTrigger delay={50}>
                  <Link
                    to="/{-$locale}/privacy"
                    hash="affiliate-links"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-background/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-[#7C4DFF]/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C4DFF]/50"
                  >
                    {t("offerDetail.eneba.partnerBadge")}
                  </Link>
                  <Tooltip>
                    <p className="max-w-xs text-xs leading-relaxed">
                      {t("offerDetail.eneba.affiliateDisclosure")}
                    </p>
                  </Tooltip>
                </TooltipTrigger>
              </div>

              <Link
                to="/{-$locale}/offers/$id"
                params={{ id: offerId }}
                className="block focus-visible:outline-none"
              >
                <h4 className="font-display text-lg font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-xl">
                  {title}
                </h4>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                {t("offerDetail.eneba.subtitle")}
              </span>
              <Link
                to="/{-$locale}/offers/$id"
                params={{ id: offerId }}
                className={SECONDARY_PILL_CLASS}
              >
                <span>{t("blog.embeds.offerPage")}</span>
                <HugeiconsIcon
                  icon={ArrowRight02Icon}
                  size={14}
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Eneba Action Bar */}
        <div className="relative z-10 flex flex-col gap-3 border-t border-[#7C4DFF]/25 bg-[#4618AC]/18 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#7C4DFF]/30 bg-background/60 text-foreground/95">
              <EnebaPlatformIcon platform={listing.platform} className="size-4.5" />
            </div>

            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-semibold text-foreground">
                  {platformName}
                </span>
                {regionLabel && (
                  <span className="rounded-md border border-white/10 bg-background/55 px-1.5 py-0.5 text-[11px] font-medium text-foreground/85">
                    {regionLabel}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-xs text-[#63E3C2]/90">
                <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-[#63E3C2]" />
                <span className="truncate">
                  {isGlobalEnebaListing(listing)
                    ? t("offerDetail.eneba.globalActivation")
                    : t("offerDetail.eneba.activatableIn", { country: activationCountryName })}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
            {basePriceLabel && (
              <div className="flex items-baseline gap-1.5 tabular-nums">
                {activePromo && discountedPriceLabel ? (
                  <>
                    <span className="text-xs text-muted-foreground line-through">
                      {basePriceLabel}
                    </span>
                    <span className="font-display text-lg font-bold leading-none tracking-tight text-[#E9D5FF]">
                      {discountedPriceLabel}
                    </span>
                  </>
                ) : (
                  <span className="font-display text-lg font-bold leading-none tracking-tight text-foreground">
                    {basePriceLabel}
                  </span>
                )}
              </div>
            )}

            {activePromo && (
              <button
                type="button"
                onClick={handleCopyPromoCode}
                aria-label={t("offerDetail.eneba.promo.copyAriaLabel", {
                  code: activePromo.code,
                })}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#7C4DFF]/45 bg-[#4618AC]/35 px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors duration-150 hover:border-[#8B5CF6]/70 hover:bg-[#4618AC]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C4DFF]/50"
              >
                <span className="rounded bg-[#7C4DFF]/30 px-1 py-0.5 text-[10px] font-bold leading-none tabular-nums text-[#E9D5FF]">
                  -{activePromo.discountPercent}%
                </span>
                <span className="font-mono tracking-wider text-[#E9D5FF]">{activePromo.code}</span>
                <span className="inline-flex items-center gap-1 border-s border-white/15 ps-1.5 text-[11px] font-medium text-foreground/90">
                  {copiedPromoCode ? (
                    <>
                      <Check className="size-3 text-[#63E3C2]" aria-hidden="true" />
                      <span className="text-[#63E3C2]">{t("offerDetail.eneba.promo.copied")}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3 text-muted-foreground" aria-hidden="true" />
                      <span>{t("offerDetail.eneba.promo.copy")}</span>
                    </>
                  )}
                </span>
              </button>
            )}

            <a
              href={targetUrl}
              target="_blank"
              rel="sponsored noopener noreferrer"
              onClick={() => {
                try {
                  window.umami?.track("eneba-referral-click", {
                    offerId,
                    country,
                    platform: listing.platform,
                    region: listing.region,
                    price: listing.priceAmount,
                    currency: listing.priceCurrency,
                    source: "blog",
                  });
                } catch {
                  // Analytics should never block navigation
                }
              }}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#7C4DFF] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-[#4618AC]/30 transition-colors duration-150 hover:bg-[#6D3DF5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/60"
            >
              <span>{t("offerDetail.eneba.viewDeal")}</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}

export function BlogClaimButtonEmbed({
  offerId,
  deadline,
  fallbackGame,
}: {
  offerId: string;
  deadline?: string;
  fallbackGame?: BlogArticleGame;
}) {
  const { t } = useTranslation();
  const { locale, timezone } = useLocale();
  const { data: offer } = useQuery(offerOnlyQueryOptions(offerId, locale));

  const title = offer?.title ?? fallbackGame?.title ?? t("blog.embeds.claimOffer");
  const coverUrl = useOfferCover(offer?.keyImages);
  const namespace = offer?.namespace ?? fallbackGame?.namespace;
  const formattedDeadline = formatDeadline(deadline, locale, timezone);
  const purchaseHref = namespace
    ? getBuyLink({
        offers: [{ id: offerId, namespace }],
        locale: locale || "en-US",
      })
    : null;

  return (
    <div className="not-prose my-6 flex flex-col justify-between gap-4 rounded-2xl border border-emerald-400/25 bg-gradient-to-r from-emerald-500/12 via-card/90 to-card/90 p-4 shadow-md shadow-black/20 sm:flex-row sm:items-center sm:p-5">
      <div className="flex items-center gap-3.5">
        {coverUrl ? (
          <CompactCoverThumb coverUrl={coverUrl} alt={title} />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
            <FreeGamesGlyph className="h-6 w-6" />
          </div>
        )}
        <div className="min-w-0 space-y-0.5">
          <span className="inline-flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-emerald-300">
            <FreeGamesGlyph className="h-3.5 w-3.5" />
            {t("blog.embeds.claimOffer")}
          </span>
          <p className="truncate font-display text-base font-bold text-foreground">{title}</p>
          <p className="text-xs text-emerald-200/80">
            {formattedDeadline
              ? t("blog.embeds.claimUntil", { date: formattedDeadline })
              : t("blog.embeds.claimSubtitle")}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Link to="/{-$locale}/offers/$id" params={{ id: offerId }} className={SECONDARY_PILL_CLASS}>
          <span>{t("blog.embeds.offerPage")}</span>
        </Link>
        {purchaseHref && (
          <a
            href={purchaseHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-400 px-4 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
          >
            <span>{t("blog.embeds.claimOnEpic")}</span>
            <HugeiconsIcon
              icon={ArrowUpRight01Icon}
              size={14}
              strokeWidth={2.2}
              aria-hidden="true"
            />
          </a>
        )}
      </div>
    </div>
  );
}

export function BlogPriceCalloutEmbed({
  offerId,
  country,
  price,
  originalPrice,
  discountPercent,
  isHistoricalLow,
  endDate,
  fallbackGame,
}: {
  offerId: string;
  country?: string;
  price?: string;
  originalPrice?: string;
  discountPercent?: string;
  isHistoricalLow?: boolean;
  endDate?: string;
  fallbackGame?: BlogArticleGame;
}) {
  const { t } = useTranslation();
  const { locale, timezone } = useLocale();
  const { country: activeCountry } = useCountry();
  const userCountry = activeCountry || "US";

  const { data: offer } = useQuery(offerOnlyQueryOptions(offerId, locale));
  const { data: priceStats } = useQuery(offerPriceStatsQueryOptions(offerId, userCountry));

  const title = offer?.title ?? fallbackGame?.title ?? offerId;
  const coverUrl = useOfferCover(offer?.keyImages);
  const formattedEndDate = formatDeadline(endDate, locale, timezone);

  const livePrice = priceStats?.current?.price;
  const liveLabel = livePrice
    ? livePrice.discountPrice === 0
      ? t("common.free")
      : formatCurrency(livePrice.discountPrice, livePrice.currencyCode, locale)
    : null;

  const resolvedPrice = price || liveLabel;
  const resolvedOriginal =
    originalPrice ||
    (livePrice && livePrice.originalPrice > livePrice.discountPrice
      ? formatCurrency(livePrice.originalPrice, livePrice.currencyCode, locale)
      : null);

  const normalizedDiscount = normalizeDiscountLabel(
    discountPercent ||
      (livePrice && livePrice.originalPrice > 0 && livePrice.discountPrice < livePrice.originalPrice
        ? String(
            Math.round(
              ((livePrice.originalPrice - livePrice.discountPrice) / livePrice.originalPrice) * 100,
            ),
          )
        : null),
  );

  const showLiveLocalPrice = Boolean(
    price &&
    liveLabel &&
    country &&
    country.toUpperCase() !== userCountry.toUpperCase() &&
    liveLabel !== price,
  );

  return (
    <div className="not-prose my-6 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-card/90 to-card/90 p-4 shadow-md shadow-black/20 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3.5">
          <CompactCoverThumb coverUrl={coverUrl} alt={title} />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-primary">
                <DealsGlyph className="h-3.5 w-3.5" />
                {t("blog.embeds.priceAlert")}
              </span>
              {country && (
                <span className="rounded border border-white/10 bg-background/70 px-1.5 py-0.5 text-[0.625rem] font-semibold uppercase text-muted-foreground">
                  {country}
                </span>
              )}
              {isHistoricalLow && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[0.65rem] font-semibold text-amber-300">
                  <HistoricalLowGlyph className="h-3.5 w-3.5" />
                  {t("blog.embeds.historicalLow")}
                </span>
              )}
            </div>

            <Link
              to="/{-$locale}/offers/$id"
              params={{ id: offerId }}
              className="block truncate font-display text-base font-bold text-foreground transition-colors hover:text-primary"
            >
              {title}
            </Link>

            {formattedEndDate && (
              <p className="text-xs text-muted-foreground">
                {t("blog.embeds.dealEnds", { date: formattedEndDate })}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <div className="flex flex-col items-start tabular-nums sm:items-end">
            <div className="flex items-baseline gap-2">
              {normalizedDiscount && (
                <span className="rounded-md bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                  {normalizedDiscount}
                </span>
              )}
              {resolvedOriginal && (
                <span className="text-xs text-muted-foreground line-through">
                  {resolvedOriginal}
                </span>
              )}
              {resolvedPrice && (
                <span className="font-display text-xl font-bold text-foreground">
                  {resolvedPrice}
                </span>
              )}
            </div>
            {showLiveLocalPrice && (
              <span className="mt-0.5 text-[0.7rem] text-muted-foreground">
                {userCountry}: {liveLabel}
              </span>
            )}
          </div>

          <Link
            to="/{-$locale}/offers/$id/price"
            params={{ id: offerId }}
            className={SECONDARY_PILL_CLASS}
          >
            <HugeiconsIcon
              icon={ChartLineData02Icon}
              size={14}
              strokeWidth={1.9}
              className="text-primary"
              aria-hidden="true"
            />
            <span>{t("blog.embeds.priceHistory")}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function BlogRankingBadgeEmbed({
  offerId,
  collectionId,
  position,
  delta,
  fallbackGame,
}: {
  offerId: string;
  collectionId: string;
  position: number;
  delta?: string;
  fallbackGame?: BlogArticleGame;
}) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { data: offer } = useQuery(offerOnlyQueryOptions(offerId, locale));

  const title = offer?.title ?? fallbackGame?.title ?? offerId;
  const coverUrl = useOfferCover(offer?.keyImages);
  const collectionLabelKey = COLLECTION_LABEL_KEYS[collectionId];
  const collectionName = collectionLabelKey
    ? t(collectionLabelKey)
    : formatCollectionFallbackName(collectionId);

  return (
    <div className="not-prose my-6 flex flex-col justify-between gap-4 rounded-2xl border border-violet-400/25 bg-gradient-to-r from-violet-500/12 via-card/90 to-card/90 p-4 shadow-md shadow-black/20 sm:flex-row sm:items-center sm:p-5">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-12 min-w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-violet-400/35 bg-violet-500/20 px-2 font-display text-lg font-bold text-violet-200 tabular-nums">
          #{position}
        </div>

        <CompactCoverThumb coverUrl={coverUrl} alt={title} />

        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-violet-300">
              <EpicTrophyIcon className="h-3 w-3" aria-hidden="true" />
              {collectionName}
            </span>
            <DeltaPill delta={delta} />
          </div>
          <Link
            to="/{-$locale}/offers/$id"
            params={{ id: offerId }}
            className="block truncate font-display text-base font-bold text-foreground transition-colors hover:text-primary"
          >
            {title}
          </Link>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Link
          to="/{-$locale}/collections/$id"
          params={{ id: collectionId }}
          className={SECONDARY_PILL_CLASS}
        >
          <span>{t("blog.embeds.viewRanking")}</span>
          <HugeiconsIcon
            icon={ArrowUpRight01Icon}
            size={14}
            strokeWidth={1.9}
            className="text-violet-300"
            aria-hidden="true"
          />
        </Link>
        <Link to="/{-$locale}/offers/$id" params={{ id: offerId }} className={SECONDARY_PILL_CLASS}>
          <span>{t("blog.embeds.offerPage")}</span>
          <HugeiconsIcon
            icon={ArrowRight02Icon}
            size={14}
            strokeWidth={1.9}
            className="text-primary"
            aria-hidden="true"
          />
        </Link>
      </div>
    </div>
  );
}

export function BlogTweetEmbed({
  tweetId,
  handle,
  author,
  url,
  text,
  imageUrl,
  publishedAt,
  quoteHandle,
  quoteAuthor,
  quoteText,
  quoteUrl,
  quoteImageUrl,
  quotePublishedAt,
  quoteIsVideo,
}: {
  tweetId: string;
  handle?: string;
  author?: string;
  url?: string;
  text?: string;
  imageUrl?: string;
  publishedAt?: string;
  quoteHandle?: string;
  quoteAuthor?: string;
  quoteText?: string;
  quoteUrl?: string;
  quoteImageUrl?: string;
  quotePublishedAt?: string;
  quoteIsVideo?: boolean;
}) {
  const { locale, timezone } = useLocale();
  const normalizedHandle = handle?.replace(/^@/, "").trim();
  const tweetUrl =
    url ||
    (normalizedHandle
      ? `https://x.com/${encodeURIComponent(normalizedHandle)}/status/${encodeURIComponent(tweetId)}`
      : `https://x.com/i/status/${encodeURIComponent(tweetId)}`);
  const formattedDate = formatDeadline(publishedAt, locale, timezone);

  const normalizedQuoteHandle = quoteHandle?.replace(/^@/, "").trim();
  const formattedQuoteDate = formatDeadline(quotePublishedAt, locale, timezone);
  const resolvedQuoteUrl = quoteUrl || tweetUrl;

  const quoteCardBody =
    quoteText || quoteImageUrl ? (
      <>
        <div className="flex items-center justify-between gap-2 px-3.5 pt-3 pb-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/70 text-foreground/90">
              <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 fill-current" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
              <span className="truncate font-display font-bold text-foreground">
                {quoteAuthor ||
                  (normalizedQuoteHandle ? `@${normalizedQuoteHandle}` : "Quoted Post")}
              </span>
              {normalizedQuoteHandle ? (
                <span className="truncate text-muted-foreground">@{normalizedQuoteHandle}</span>
              ) : null}
              {formattedQuoteDate ? (
                <>
                  <span className="text-muted-foreground/50" aria-hidden="true">
                    ·
                  </span>
                  <span className="truncate text-muted-foreground/80">{formattedQuoteDate}</span>
                </>
              ) : null}
            </div>
          </div>
          <HugeiconsIcon
            icon={ArrowUpRight01Icon}
            size={13}
            strokeWidth={1.9}
            className="shrink-0 text-muted-foreground/70 transition-colors group-hover/quote:text-primary"
            aria-hidden="true"
          />
        </div>

        {quoteText ? (
          <p className="whitespace-pre-line px-3.5 pb-3 text-sm leading-relaxed text-foreground/85">
            {quoteText}
          </p>
        ) : null}

        {quoteImageUrl ? (
          <div className="relative border-t border-white/10 bg-black/40">
            <img
              src={quoteImageUrl}
              alt={quoteAuthor ? `Quoted post media from ${quoteAuthor}` : "Quoted X post media"}
              loading="lazy"
              className="max-h-[380px] w-full object-cover"
            />
            {quoteIsVideo ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/75 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-sm">
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Watch video on X
                </span>
              </div>
            ) : null}
          </div>
        ) : null}
      </>
    ) : null;

  return (
    <article className="not-prose my-6 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-card/90 shadow-md shadow-black/25">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/70 text-foreground">
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="truncate font-display text-sm font-bold text-foreground">
                {author || (normalizedHandle ? `@${normalizedHandle}` : "X Post")}
              </span>
              {normalizedHandle ? (
                <span className="truncate text-xs text-muted-foreground">@{normalizedHandle}</span>
              ) : null}
            </div>
            {formattedDate ? (
              <p className="text-[0.72rem] text-muted-foreground/80">{formattedDate}</p>
            ) : null}
          </div>
        </div>

        <a
          href={tweetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(SECONDARY_PILL_CLASS, "shrink-0")}
        >
          <span>View on X</span>
          <HugeiconsIcon
            icon={ArrowUpRight01Icon}
            size={14}
            strokeWidth={1.9}
            className="text-foreground/70"
            aria-hidden="true"
          />
        </a>
      </div>

      <div className="space-y-3.5 px-4 py-4 sm:px-5">
        {text ? (
          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90 sm:text-[0.95rem]">
            {text}
          </p>
        ) : null}

        {quoteCardBody ? (
          <a
            href={resolvedQuoteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group/quote block overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] transition-colors hover:border-white/20 hover:bg-white/[0.045]"
          >
            {quoteCardBody}
          </a>
        ) : null}

        {imageUrl ? (
          <a
            href={tweetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block overflow-hidden rounded-xl border border-white/10 bg-black/40 transition-opacity hover:opacity-95"
          >
            <img
              src={imageUrl}
              alt={author ? `Post image from ${author}` : "Embedded X post media"}
              loading="lazy"
              className="max-h-[440px] w-full object-cover"
            />
          </a>
        ) : null}
      </div>
    </article>
  );
}
