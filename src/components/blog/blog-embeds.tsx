import { useQuery } from "@tanstack/react-query";
import { DateTime } from "luxon";
import {
  ArrowRightIcon,
  ExternalLinkIcon,
  GiftIcon,
  SparklesIcon,
  TagIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  TrophyIcon,
} from "lucide-react";
import { Image } from "@/components/app/image";
import { Link } from "@/components/app/localized-link";
import { useCountry } from "@/hooks/use-country";
import { useLocale } from "@/hooks/use-locale";
import { getBuyLink } from "@/lib/build-buy-link";
import { calculatePrice } from "@/lib/calculate-price";
import { getImage } from "@/lib/get-image";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { offerOnlyQueryOptions, offerPriceStatsQueryOptions } from "@/queries/offer";
import type { BlogArticleGame } from "@/types/blog";

const COLLECTION_LABEL_KEYS: Record<string, string> = {
  "top-sellers": "nav.topSellers",
  "most-played": "nav.mostPlayed",
  "top-wishlisted": "nav.topWishlisted",
  "top-new-releases": "nav.topNewReleases",
};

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
  const coverUrl = offer
    ? getImage(offer.keyImages, [
        "OfferImageWide",
        "DieselStoreFrontWide",
        "DieselGameBoxWide",
        "Featured",
        "OfferImageTall",
        "DieselGameBoxTall",
      ])?.url
    : undefined;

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
        className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-card/85 transition-[border-color,box-shadow,background-color] duration-200 hover:border-primary/50 hover:bg-card hover:shadow-lg hover:shadow-black/30 sm:flex-row"
      >
        <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-muted/40 sm:w-56">
          {coverUrl ? (
            <Image
              src={coverUrl}
              alt={title}
              width={480}
              height={270}
              quality="medium"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/15 via-card to-card text-xs font-medium text-muted-foreground">
              {t("common.appName")}
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-wider text-primary">
              <span>{t("blog.embeds.catalogOffer")}</span>
            </div>
            <h4 className="font-display text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
              {title}
            </h4>
            {offer?.seller?.name && (
              <p className="text-xs text-muted-foreground">{offer.seller.name}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 tabular-nums">
              {currentPrice ? (
                <>
                  {hasDiscount && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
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
                    <span className="rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                      {t("common.free")}
                    </span>
                  ) : (
                    <span className="text-sm font-semibold text-foreground">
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

            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
              {t("blog.embeds.viewOnEgdata")}
              <ArrowRightIcon
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </Link>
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
  const namespace = offer?.namespace ?? fallbackGame?.namespace;
  const formattedDeadline = formatDeadline(deadline, locale, timezone);
  const purchaseHref = namespace
    ? getBuyLink({
        offers: [{ id: offerId, namespace }],
        locale: locale || "en-US",
      })
    : null;

  return (
    <div className="not-prose my-6 flex flex-col justify-between gap-4 rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4 sm:flex-row sm:items-center sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
          <GiftIcon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-0.5">
          <p className="font-display text-sm font-semibold text-foreground sm:text-base">{title}</p>
          <p className="text-xs text-emerald-200/80">
            {formattedDeadline
              ? t("blog.embeds.claimUntil", { date: formattedDeadline })
              : t("blog.embeds.claimSubtitle")}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {purchaseHref ? (
          <a
            href={purchaseHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
          >
            <span>{t("blog.embeds.claimOnEpic")}</span>
            <ExternalLinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : null}
        <Link
          to="/{-$locale}/offers/$id"
          params={{ id: offerId }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-background/60 px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <span>{t("blog.embeds.offerPage")}</span>
          <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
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
  const resolvedCountry = country || activeCountry || "US";

  const { data: offer } = useQuery(offerOnlyQueryOptions(offerId, locale));
  const { data: priceStats } = useQuery(offerPriceStatsQueryOptions(offerId, resolvedCountry));

  const title = offer?.title ?? fallbackGame?.title ?? offerId;
  const formattedEndDate = formatDeadline(endDate, locale, timezone);

  const livePrice = priceStats?.current?.price;
  const resolvedPrice =
    price ||
    (livePrice
      ? livePrice.discountPrice === 0
        ? t("common.free")
        : formatCurrency(livePrice.discountPrice, livePrice.currencyCode, locale)
      : null);

  const resolvedOriginal =
    originalPrice ||
    (livePrice && livePrice.originalPrice > livePrice.discountPrice
      ? formatCurrency(livePrice.originalPrice, livePrice.currencyCode, locale)
      : null);

  const resolvedDiscount =
    discountPercent ||
    (livePrice && livePrice.originalPrice > 0 && livePrice.discountPrice < livePrice.originalPrice
      ? `${Math.round(
          ((livePrice.originalPrice - livePrice.discountPrice) / livePrice.originalPrice) * 100,
        )}%`
      : null);

  const normalizedDiscount = resolvedDiscount
    ? resolvedDiscount.startsWith("-")
      ? resolvedDiscount
      : `-${resolvedDiscount.replace(/%$/, "")}%`
    : null;

  return (
    <div className="not-prose my-6 rounded-xl border border-primary/25 bg-gradient-to-r from-primary/10 via-card/90 to-card/90 p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold uppercase tracking-wider text-primary">
              <TagIcon className="h-3 w-3" aria-hidden="true" />
              {t("blog.embeds.priceAlert")}
            </span>
            {isHistoricalLow && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[0.65rem] font-semibold text-amber-300">
                <SparklesIcon className="h-3 w-3" aria-hidden="true" />
                {t("blog.embeds.historicalLow")}
              </span>
            )}
            {country && (
              <span className="rounded border border-white/10 bg-background/60 px-1.5 py-0.5 text-[0.65rem] font-medium uppercase text-muted-foreground">
                {country}
              </span>
            )}
          </div>

          <p className="font-display text-base font-semibold text-foreground">{title}</p>

          {formattedEndDate && (
            <p className="text-xs text-muted-foreground">
              {t("blog.embeds.dealEnds", { date: formattedEndDate })}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            {normalizedDiscount && (
              <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
                {normalizedDiscount}
              </span>
            )}
            {resolvedOriginal && (
              <span className="text-sm text-muted-foreground line-through">{resolvedOriginal}</span>
            )}
            {resolvedPrice && (
              <span className="font-display text-xl font-bold text-foreground">
                {resolvedPrice}
              </span>
            )}
          </div>

          <Link
            to="/{-$locale}/offers/$id/price"
            params={{ id: offerId }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/35 bg-primary/15 px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            <span>{t("blog.embeds.priceHistory")}</span>
            <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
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
  const collectionLabelKey = COLLECTION_LABEL_KEYS[collectionId];
  const collectionName = collectionLabelKey
    ? t(collectionLabelKey)
    : formatCollectionFallbackName(collectionId);

  const numericDelta = delta ? Number.parseInt(delta, 10) : Number.NaN;
  const isPositiveDelta = Number.isFinite(numericDelta) && numericDelta > 0;
  const isNegativeDelta = Number.isFinite(numericDelta) && numericDelta < 0;

  return (
    <div className="not-prose my-6 flex flex-col justify-between gap-4 rounded-xl border border-violet-400/25 bg-violet-500/10 p-4 sm:flex-row sm:items-center sm:p-5">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-violet-400/35 bg-violet-500/20 font-display text-lg font-bold text-violet-200 tabular-nums">
          #{position}
        </div>

        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold uppercase tracking-wider text-violet-300">
              <TrophyIcon className="h-3 w-3" aria-hidden="true" />
              {collectionName}
            </span>
            {delta && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold tabular-nums",
                  isPositiveDelta
                    ? "bg-emerald-500/20 text-emerald-300"
                    : isNegativeDelta
                      ? "bg-rose-500/20 text-rose-300"
                      : "bg-white/10 text-foreground/80",
                )}
              >
                {isPositiveDelta && <TrendingUpIcon className="h-3 w-3" aria-hidden="true" />}
                {isNegativeDelta && <TrendingDownIcon className="h-3 w-3" aria-hidden="true" />}
                {isPositiveDelta ? `+${numericDelta}` : delta}
              </span>
            )}
          </div>
          <p className="font-display text-base font-semibold text-foreground">{title}</p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Link
          to="/{-$locale}/collections/$id"
          params={{ id: collectionId }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/30 bg-background/60 px-3 py-1.5 text-xs font-semibold text-violet-200 transition-colors hover:border-violet-400/60 hover:text-white"
        >
          <span>{t("blog.embeds.viewRanking")}</span>
        </Link>
        <Link
          to="/{-$locale}/offers/$id"
          params={{ id: offerId }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline px-2 py-1.5"
        >
          <span>{t("blog.embeds.offerPage")}</span>
          <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
