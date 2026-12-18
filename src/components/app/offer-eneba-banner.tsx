import { ArrowUpRight, Check, ChevronDown, Copy } from "lucide-react";
import { DateTime } from "luxon";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { EnebaLogo } from "@/components/icons/eneba";
import { EnebaPlatformIcon } from "@/components/icons/eneba-platform-icon";
import { Link } from "@/components/app/localized-link";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tooltip, TooltipTrigger } from "@/components/ui/tooltip";
import { useCountry } from "@/hooks/use-country";
import { useFeatureFlag } from "@/hooks/use-feature-flags";
import { useLocale } from "@/hooks/use-locale";
import {
  ENEBA_NON_EPIC_NOTICE_STORAGE_KEY,
  buildEpicCreatorReferralUrl,
  computeEnebaSavingsPercent,
  formatEnebaPrice,
  formatEnebaRegion,
  getActiveEnebaPromo,
  getEnebaPlatformDisplayName,
  getLowestEnebaPrice,
  getVisibleEnebaOffers,
  isEpicStoreCheaperThanEneba,
  isGlobalEnebaListing,
  resolveActivationCountryLabel,
  selectPrimaryEnebaOffer,
  shouldConfirmNonEpicEnebaListing,
  type EpicOfferLinkInput,
} from "@/lib/eneba";
import { calculatePrice } from "@/lib/calculate-price";
import { getEffectivePrice } from "@/lib/effective-price";
import { internalNamespaces } from "@/lib/internal-namespaces";
import { useTranslation } from "@/lib/paraglide-react";
import { cn } from "@/lib/utils";
import { offerEnebaQueryOptions } from "@/queries/eneba";
import { offerPriceStatsQueryOptions, resolveQueryLocale } from "@/queries/offer";
import type { EnebaOfferListing, EnebaPlatform } from "@/types/eneba";

interface OfferEnebaBannerProps {
  offerId: string;
  namespace?: string;
  offer?: EpicOfferLinkInput | null;
  variant?: "header" | "price";
  className?: string;
}

function isNonEpicNoticeDismissed(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return window.localStorage.getItem(ENEBA_NON_EPIC_NOTICE_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function dismissNonEpicNotice(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(ENEBA_NON_EPIC_NOTICE_STORAGE_KEY, "true");
  } catch {
    // Storage writes may fail in restricted browser contexts
  }
}

function trackEnebaClick({
  offerId,
  namespace,
  listing,
  variant,
}: {
  offerId: string;
  namespace?: string;
  listing: EnebaOfferListing;
  variant: "header" | "price";
}) {
  try {
    window.umami?.track("eneba-referral-click", {
      offerId,
      namespace,
      platform: listing.platform,
      region: listing.region,
      priceEur: listing.priceAmount,
      placement: variant,
    });
  } catch {
    // Analytics should never block navigation
  }
}

function trackEpicReferralClick({
  offerId,
  namespace,
  price,
  currency,
  variant,
}: {
  offerId: string;
  namespace?: string;
  price: number | null;
  currency: string;
  variant: "header" | "price";
}) {
  try {
    window.umami?.track("epic-referral-click", {
      offerId,
      namespace,
      price,
      currency,
      placement: variant,
    });
  } catch {
    // Analytics should never block navigation
  }
}

export function OfferEnebaBanner({
  offerId,
  namespace,
  offer,
  variant = "header",
  className,
}: OfferEnebaBannerProps) {
  const { t } = useTranslation();
  const enebaBannerEnabled = useFeatureFlag("eneba_banner");
  const { country } = useCountry();
  const { locale, timezone } = useLocale();
  const resolvedLocale = resolveQueryLocale(locale);
  const [selectedPlatform, setSelectedPlatform] = useState<EnebaPlatform | "all">("all");
  const [isExpanded, setIsExpanded] = useState(false);
  const [pendingListing, setPendingListing] = useState<EnebaOfferListing | null>(null);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [copiedPromoCode, setCopiedPromoCode] = useState(false);
  const promoCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const checkboxId = useId();

  useEffect(() => {
    return () => {
      if (promoCopyTimerRef.current) {
        clearTimeout(promoCopyTimerRef.current);
      }
    };
  }, []);

  const isInternal = Boolean(namespace && internalNamespaces.includes(namespace));

  const { data } = useQuery({
    ...offerEnebaQueryOptions(offerId, country, resolvedLocale),
    enabled: enebaBannerEnabled && !isInternal,
  });

  const { data: priceStats } = useQuery({
    ...offerPriceStatsQueryOptions(offerId, country),
    enabled: enebaBannerEnabled && !isInternal,
  });

  if (!enebaBannerEnabled || isInternal || !data || !data.available) {
    return null;
  }

  const validAllOffers = getVisibleEnebaOffers(data, "all");
  if (validAllOffers.length === 0) {
    return null;
  }

  const effectivePlatform: EnebaPlatform | "all" =
    selectedPlatform === "all" || data.availablePlatforms.includes(selectedPlatform)
      ? selectedPlatform
      : "all";

  const visibleOffers = getVisibleEnebaOffers(data, effectivePlatform);
  const primaryOffer = selectPrimaryEnebaOffer(data, effectivePlatform);

  if (!primaryOffer) {
    return null;
  }

  const platformNamesByKey = new Map<EnebaPlatform, string>();
  for (const offer of validAllOffers) {
    if (!platformNamesByKey.has(offer.platform)) {
      platformNamesByKey.set(
        offer.platform,
        getEnebaPlatformDisplayName(offer.platform, offer.platformLabel),
      );
    }
  }

  const primaryPlatformName = getEnebaPlatformDisplayName(
    primaryOffer.platform,
    primaryOffer.platformLabel,
  );
  const primaryRegionLabel = formatEnebaRegion(
    primaryOffer.region,
    primaryOffer.activatableCountries,
  );
  const activationCountryName = resolveActivationCountryLabel(
    data.country || country,
    resolvedLocale,
  );

  const displayPriceAmount = primaryOffer.priceAmount;
  const displayPriceCurrency = primaryOffer.priceCurrency;
  const displayPrice = formatEnebaPrice(displayPriceAmount, displayPriceCurrency, resolvedLocale);

  const epicEffectivePrice = getEffectivePrice(priceStats?.current);
  const epicDiscountPrice = epicEffectivePrice?.price.discountPrice;
  const epicCurrency = epicEffectivePrice?.price.currencyCode || "USD";
  const epicMajorAmount =
    typeof epicDiscountPrice === "number" ? calculatePrice(epicDiscountPrice, epicCurrency) : null;
  const epicPriceLabel =
    typeof epicDiscountPrice === "number"
      ? epicDiscountPrice === 0
        ? t("offerDetail.eneba.epicFree")
        : formatEnebaPrice(epicMajorAmount, epicCurrency, resolvedLocale)
      : null;
  const savingsPercent = computeEnebaSavingsPercent(
    displayPriceAmount,
    displayPriceCurrency,
    epicMajorAmount,
    epicCurrency,
  );

  const epicReferralUrl = buildEpicCreatorReferralUrl(offer);
  const canHighlightEpic =
    Boolean(epicReferralUrl) && (effectivePlatform === "all" || effectivePlatform === "epic");
  const isEpicCheaperThanPrimary =
    canHighlightEpic &&
    isEpicStoreCheaperThanEneba(
      epicMajorAmount,
      epicCurrency,
      primaryOffer.priceAmount,
      primaryOffer.priceCurrency,
    );
  const lowestAllVisible = getLowestEnebaPrice(visibleOffers);
  const isEpicCheaperThanAllVisible =
    isEpicCheaperThanPrimary &&
    (lowestAllVisible === null ||
      isEpicStoreCheaperThanEneba(
        epicMajorAmount,
        epicCurrency,
        lowestAllVisible.amount,
        lowestAllVisible.currency,
      ));

  const secondaryOffers = isEpicCheaperThanPrimary
    ? visibleOffers
    : visibleOffers.filter((item) => item.slug !== primaryOffer.slug);
  const lowestSecondaryPrice = getLowestEnebaPrice(secondaryOffers);
  const showLowestSecondaryPrice =
    lowestSecondaryPrice !== null &&
    (isEpicCheaperThanPrimary ||
      primaryOffer.priceAmount === null ||
      lowestSecondaryPrice.amount < primaryOffer.priceAmount);
  const lowestSecondaryPriceLabel = showLowestSecondaryPrice
    ? formatEnebaPrice(lowestSecondaryPrice.amount, lowestSecondaryPrice.currency, resolvedLocale)
    : null;

  const activePromo = !isEpicCheaperThanPrimary ? getActiveEnebaPromo() : null;
  const promoExpiryLabel = activePromo
    ? (() => {
        const parsed = DateTime.fromISO(activePromo.expiresAt, { zone: "utc" });
        if (!parsed.isValid) {
          return null;
        }
        return parsed
          .setZone(timezone || "UTC")
          .setLocale(resolvedLocale || "en-US")
          .toLocaleString(DateTime.DATETIME_MED);
      })()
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
        });
      } catch {
        // Analytics should never block user feedback
      }
    } catch {
      // Clipboard writes may fail in restricted browser contexts
    }
  };

  const handleListingClick = (event: MouseEvent<HTMLAnchorElement>, listing: EnebaOfferListing) => {
    const isModifiedClick =
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;

    if (
      !isModifiedClick &&
      shouldConfirmNonEpicEnebaListing(listing.platform, isNonEpicNoticeDismissed())
    ) {
      event.preventDefault();
      setDontShowAgain(false);
      setPendingListing(listing);
      return;
    }

    trackEnebaClick({
      offerId,
      namespace,
      listing,
      variant,
    });
  };

  const pendingPlatformName = pendingListing
    ? getEnebaPlatformDisplayName(pendingListing.platform, pendingListing.platformLabel)
    : "";
  const pendingRegionLabel = pendingListing
    ? formatEnebaRegion(pendingListing.region, pendingListing.activatableCountries)
    : "";
  const pendingPriceLabel = pendingListing
    ? formatEnebaPrice(pendingListing.priceAmount, pendingListing.priceCurrency, resolvedLocale)
    : null;

  return (
    <>
      <aside
        aria-label={
          isEpicCheaperThanPrimary
            ? t("offerDetail.eneba.epicStoreTitle")
            : t("offerDetail.eneba.ariaLabel")
        }
        className={cn(
          "@container/eneba relative w-full overflow-hidden rounded-xl border bg-card/80 text-card-foreground shadow-sm transition-[border-color,box-shadow,background-color] duration-200 ease-out hover:bg-card hover:shadow-lg hover:shadow-black/30",
          isEpicCheaperThanPrimary
            ? "border-primary/30 hover:border-primary/50"
            : "border-[#7C4DFF]/25 hover:border-[#8B5CF6]/45",
          variant === "header" ? "p-3.5" : "p-5 sm:p-6",
          className,
        )}
      >
        {/* Subtle store atmosphere blended into egdata's dark-slate card */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0",
            isEpicCheaperThanPrimary
              ? "bg-[linear-gradient(135deg,rgba(0,120,242,0.14)_0%,rgba(0,120,242,0.05)_52%,transparent_100%)]"
              : "bg-[linear-gradient(135deg,rgba(70,24,172,0.16)_0%,rgba(43,18,97,0.07)_52%,transparent_100%)]",
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -end-10 -top-12 size-40 rounded-full blur-3xl",
            isEpicCheaperThanPrimary ? "bg-primary/14" : "bg-[#5825CC]/14",
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r to-transparent",
            isEpicCheaperThanPrimary
              ? "from-primary/55 via-primary/25"
              : "from-[#7C4DFF]/55 via-[#5825CC]/25",
          )}
        />

        <div
          className={cn("relative z-10 flex flex-col", variant === "header" ? "gap-2.5" : "gap-3")}
        >
          {/* Top header row: in @xl+ containers, platform chips sit inline between logo and affiliate pill */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-white/8 pb-2.5">
            <div className="order-1 flex min-w-0 items-center gap-2">
              {isEpicCheaperThanPrimary ? (
                <>
                  <EnebaPlatformIcon
                    platform="epic"
                    className="size-4 shrink-0 text-foreground/95"
                  />
                  <span className="truncate text-xs font-semibold text-foreground/95">
                    {t("offerDetail.eneba.epicStoreTitle")}
                  </span>
                </>
              ) : (
                <EnebaLogo className="h-4 w-auto shrink-0 text-foreground/95" />
              )}
              <span aria-hidden="true" className="text-xs text-muted-foreground/50">
                •
              </span>
              <span className="truncate text-xs font-medium text-muted-foreground">
                {isEpicCheaperThanPrimary
                  ? t("offerDetail.eneba.epicHighlightSubtitle")
                  : variant === "price"
                    ? t("offerDetail.eneba.priceSectionHeading")
                    : t("offerDetail.eneba.subtitle")}
              </span>
            </div>

            {data.availablePlatforms.length > 1 && (
              <div className="order-3 flex w-full flex-wrap items-center gap-1.5 pt-0.5 @xl/eneba:order-2 @xl/eneba:ms-auto @xl/eneba:w-auto @xl/eneba:pt-0">
                <button
                  type="button"
                  onClick={() => setSelectedPlatform("all")}
                  aria-pressed={effectivePlatform === "all"}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2",
                    isEpicCheaperThanPrimary
                      ? "focus-visible:ring-primary/50"
                      : "focus-visible:ring-[#7C4DFF]/50",
                    effectivePlatform === "all"
                      ? isEpicCheaperThanPrimary
                        ? "border-primary/50 bg-primary/20 text-foreground"
                        : "border-[#7C4DFF]/50 bg-[#4618AC]/25 text-foreground"
                      : "border-white/10 bg-background/40 text-muted-foreground hover:border-white/20 hover:text-foreground",
                  )}
                >
                  {t("offerDetail.eneba.allPlatforms")}
                </button>
                {data.availablePlatforms.map((platform) => {
                  const active = effectivePlatform === platform;
                  const label =
                    platformNamesByKey.get(platform) ?? getEnebaPlatformDisplayName(platform);
                  return (
                    <button
                      key={platform}
                      type="button"
                      onClick={() => setSelectedPlatform(platform)}
                      aria-pressed={active}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2",
                        isEpicCheaperThanPrimary
                          ? "focus-visible:ring-primary/50"
                          : "focus-visible:ring-[#7C4DFF]/50",
                        active
                          ? isEpicCheaperThanPrimary
                            ? "border-primary/50 bg-primary/20 text-foreground"
                            : "border-[#7C4DFF]/50 bg-[#4618AC]/25 text-foreground"
                          : "border-white/10 bg-background/40 text-muted-foreground hover:border-white/20 hover:text-foreground",
                      )}
                    >
                      <EnebaPlatformIcon platform={platform} className="size-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="order-2 @xl/eneba:order-3">
              <TooltipTrigger delay={50}>
                <Link
                  to="/{-$locale}/privacy"
                  hash="affiliate-links"
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border border-white/10 bg-background/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2",
                    isEpicCheaperThanPrimary
                      ? "hover:border-primary/40 focus-visible:ring-primary/50"
                      : "hover:border-[#7C4DFF]/40 focus-visible:ring-[#7C4DFF]/50",
                  )}
                >
                  {t("offerDetail.eneba.partnerBadge")}
                </Link>
                <Tooltip>
                  <p className="max-w-xs text-xs leading-relaxed">
                    {isEpicCheaperThanPrimary
                      ? t("offerDetail.eneba.epicAffiliateDisclosure")
                      : t("offerDetail.eneba.affiliateDisclosure")}
                  </p>
                </Tooltip>
              </TooltipTrigger>
            </div>
          </div>

          {/* Primary listing row */}
          {isEpicCheaperThanPrimary && epicReferralUrl ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-background/60 text-foreground/90">
                  <EnebaPlatformIcon platform="epic" className="size-4.5" />
                </div>

                <div className="flex min-w-0 flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {t("offerDetail.eneba.epicStoreTitle")}
                    </span>
                    <span className="rounded-md border border-white/10 bg-background/55 px-1.5 py-0.5 text-[11px] font-medium text-foreground/85">
                      {t("offerDetail.eneba.officialStoreBadge")}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-[#63E3C2]/90">
                    <span
                      aria-hidden="true"
                      className="size-1.5 shrink-0 rounded-full bg-[#63E3C2]"
                    />
                    <span className="truncate">
                      {t("offerDetail.eneba.epicDirectRegion", {
                        country: activationCountryName,
                      })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                {(epicPriceLabel || displayPrice) && (
                  <div className="flex flex-col items-start gap-0.5 sm:items-end">
                    {epicPriceLabel && (
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-lg font-bold leading-none tracking-tight tabular-nums text-foreground">
                          {epicPriceLabel}
                        </span>
                        {isEpicCheaperThanAllVisible && (
                          <span className="inline-flex items-center rounded-full border border-[#63E3C2]/30 bg-[#63E3C2]/12 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#63E3C2]">
                            {t("offerDetail.eneba.bestPriceBadge")}
                          </span>
                        )}
                      </div>
                    )}
                    {displayPrice && (
                      <span className="text-[11px] leading-none text-muted-foreground tabular-nums">
                        {t("offerDetail.eneba.enebaComparePrice", { price: displayPrice })}
                      </span>
                    )}
                  </div>
                )}

                <a
                  href={epicReferralUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  onClick={() =>
                    trackEpicReferralClick({
                      offerId,
                      namespace,
                      price: epicMajorAmount,
                      currency: epicCurrency,
                      variant,
                    })
                  }
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-primary/45 bg-primary/18 px-3.5 py-2 text-xs font-semibold text-sky-200 transition-[background-color,border-color,color] duration-150 hover:border-primary/70 hover:bg-primary/28 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                >
                  <span>{t("offerDetail.eneba.viewOnEpic")}</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-background/60 text-foreground/90">
                  <EnebaPlatformIcon platform={primaryOffer.platform} className="size-4.5" />
                </div>

                <div className="flex min-w-0 flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {t("offerDetail.eneba.platformKey", { platform: primaryPlatformName })}
                    </span>
                    {primaryRegionLabel && (
                      <span className="rounded-md border border-white/10 bg-background/55 px-1.5 py-0.5 text-[11px] font-medium text-foreground/85">
                        {primaryRegionLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-[#63E3C2]/90">
                    <span
                      aria-hidden="true"
                      className="size-1.5 shrink-0 rounded-full bg-[#63E3C2]"
                    />
                    <span className="truncate">
                      {isGlobalEnebaListing(primaryOffer)
                        ? t("offerDetail.eneba.globalActivation")
                        : t("offerDetail.eneba.activatableIn", { country: activationCountryName })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                {(displayPrice || epicPriceLabel) && (
                  <div className="flex flex-col items-start gap-0.5 sm:items-end">
                    {displayPrice && (
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-lg font-bold leading-none tracking-tight tabular-nums text-foreground">
                          {displayPrice}
                        </span>
                        {savingsPercent !== null && (
                          <span className="inline-flex items-center rounded-full border border-[#63E3C2]/30 bg-[#63E3C2]/12 px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums text-[#63E3C2]">
                            -{savingsPercent}%
                          </span>
                        )}
                      </div>
                    )}
                    {epicPriceLabel && (
                      <span className="text-[11px] leading-none text-muted-foreground tabular-nums">
                        {t("offerDetail.eneba.epicStorePrice", { price: epicPriceLabel })}
                      </span>
                    )}
                  </div>
                )}

                <a
                  href={primaryOffer.url}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  onClick={(event) => handleListingClick(event, primaryOffer)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#FAD318]/35 bg-[#FAD318]/14 px-3.5 py-2 text-xs font-semibold text-[#FDE68A] transition-[background-color,border-color,color] duration-150 hover:border-[#FAD318]/60 hover:bg-[#FAD318]/22 hover:text-[#FEF08A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAD318]/50"
                >
                  <span>{t("offerDetail.eneba.viewDeal")}</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}

          {activePromo && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#7C4DFF]/35 bg-[#4618AC]/20 px-3 py-2">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <span className="inline-flex shrink-0 items-center rounded-md border border-[#7C4DFF]/50 bg-[#7C4DFF]/25 px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums text-[#E9D5FF]">
                  -{activePromo.discountPercent}%
                </span>
                <span className="text-xs font-medium text-foreground/95">
                  {t("offerDetail.eneba.promo.label", { discount: activePromo.discountPercent })}
                </span>
                {promoExpiryLabel && (
                  <span className="text-[11px] text-muted-foreground">
                    · {t("offerDetail.eneba.promo.validUntil", { date: promoExpiryLabel })}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleCopyPromoCode}
                aria-label={t("offerDetail.eneba.promo.copyAriaLabel", {
                  code: activePromo.code,
                })}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#7C4DFF]/45 bg-[#4618AC]/35 px-2.5 py-1 text-xs font-semibold text-foreground transition-colors duration-150 hover:border-[#8B5CF6]/70 hover:bg-[#4618AC]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C4DFF]/50"
              >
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
            </div>
          )}

          {/* Price tab: descriptive note + full compact listing comparison */}
          {variant === "price" && (
            <div className="flex flex-col gap-2 border-t border-white/8 pt-3">
              {isEpicCheaperThanPrimary ? (
                <div className="flex items-center gap-2">
                  <EnebaLogo className="h-3.5 w-auto shrink-0 text-foreground/90" />
                  <p className="text-xs text-muted-foreground">
                    {t("offerDetail.eneba.priceSectionDescription", {
                      country: activationCountryName,
                    })}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {t("offerDetail.eneba.priceSectionDescription", {
                    country: activationCountryName,
                  })}
                </p>
              )}
              <div className="divide-y divide-white/8 rounded-lg border border-white/10 bg-background/45">
                {visibleOffers.map((listing) => (
                  <EnebaCompactRow
                    key={listing.slug}
                    listing={listing}
                    locale={resolvedLocale}
                    onSelect={(event) => handleListingClick(event, listing)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Header variant: subtle expandable list for secondary offers */}
          {variant === "header" && secondaryOffers.length > 0 && (
            <div className="border-t border-white/8 pt-2.5">
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                aria-expanded={isExpanded}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2",
                  isEpicCheaperThanPrimary
                    ? "focus-visible:ring-primary/50"
                    : "focus-visible:ring-[#7C4DFF]/50",
                )}
              >
                <span>
                  {isExpanded
                    ? t("offerDetail.eneba.hideOptions")
                    : isEpicCheaperThanPrimary
                      ? lowestSecondaryPriceLabel
                        ? t("offerDetail.eneba.enebaOptionsFrom", {
                            count: secondaryOffers.length,
                            price: lowestSecondaryPriceLabel,
                          })
                        : t("offerDetail.eneba.enebaOptions", { count: secondaryOffers.length })
                      : lowestSecondaryPriceLabel
                        ? t("offerDetail.eneba.moreOptionsFrom", {
                            count: secondaryOffers.length,
                            price: lowestSecondaryPriceLabel,
                          })
                        : t("offerDetail.eneba.moreOptions", { count: secondaryOffers.length })}
                </span>
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-150",
                    isExpanded && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>

              {isExpanded && (
                <div className="mt-2.5 divide-y divide-white/8 rounded-lg border border-white/10 bg-background/45">
                  {secondaryOffers.map((listing) => (
                    <EnebaCompactRow
                      key={listing.slug}
                      listing={listing}
                      locale={resolvedLocale}
                      onSelect={(event) => handleListingClick(event, listing)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {pendingListing && (
        <Dialog
          isOpen={Boolean(pendingListing)}
          onOpenChange={(open) => {
            if (!open) {
              setPendingListing(null);
            }
          }}
          className="w-[min(calc(100%-2rem),30rem)] sm:max-w-[30rem] overflow-hidden border border-[#7C4DFF]/30 bg-card p-5 text-card-foreground sm:p-6"
        >
          <DialogHeader className="min-w-0">
            <div className="flex items-center gap-2.5 pe-7">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-background/60 text-foreground">
                <EnebaPlatformIcon platform={pendingListing.platform} className="size-4" />
              </div>
              <DialogTitle className="min-w-0 font-display text-sm font-semibold leading-snug text-foreground">
                {t("offerDetail.eneba.nonEpicDialog.title", {
                  platform: pendingPlatformName,
                })}
              </DialogTitle>
            </div>
            <DialogDescription className="break-words pt-1.5 text-xs leading-relaxed text-muted-foreground">
              {t("offerDetail.eneba.nonEpicDialog.description", {
                platform: pendingPlatformName,
              })}
            </DialogDescription>
          </DialogHeader>

          <div className="flex w-full min-w-0 items-center justify-between gap-3 rounded-lg border border-white/10 bg-background/50 px-3.5 py-2.5">
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <EnebaPlatformIcon
                platform={pendingListing.platform}
                className="mt-0.5 size-4 text-muted-foreground"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="line-clamp-2 text-xs font-medium leading-snug text-foreground/95">
                  {pendingListing.title}
                </span>
                {pendingRegionLabel && (
                  <span className="w-fit rounded border border-white/10 bg-background/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {pendingRegionLabel}
                  </span>
                )}
              </div>
            </div>
            {pendingPriceLabel && (
              <span className="shrink-0 font-display text-sm font-bold tabular-nums text-foreground">
                {pendingPriceLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <Checkbox
              id={checkboxId}
              isSelected={dontShowAgain}
              onChange={setDontShowAgain}
              className="border-white/25 bg-background/60"
            />
            <label
              htmlFor={checkboxId}
              className="cursor-pointer select-none text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("offerDetail.eneba.nonEpicDialog.dontShowAgain")}
            </label>
          </div>

          <DialogFooter className="items-stretch pt-1 sm:items-center">
            <DialogClose variant="outline" className="h-9 px-3.5 text-xs font-medium">
              {t("offerDetail.eneba.nonEpicDialog.cancel")}
            </DialogClose>
            <a
              href={pendingListing.url}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => {
                if (dontShowAgain) {
                  dismissNonEpicNotice();
                }
                trackEnebaClick({
                  offerId,
                  namespace,
                  listing: pendingListing,
                  variant,
                });
                setPendingListing(null);
              }}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#FAD318]/35 bg-[#FAD318]/14 px-3.5 text-xs font-semibold text-[#FDE68A] transition-[background-color,border-color,color] duration-150 hover:border-[#FAD318]/60 hover:bg-[#FAD318]/22 hover:text-[#FEF08A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAD318]/50"
            >
              <span>
                {t("offerDetail.eneba.nonEpicDialog.continue", {
                  platform: pendingPlatformName,
                })}
              </span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          </DialogFooter>
        </Dialog>
      )}
    </>
  );
}

function EnebaCompactRow({
  listing,
  locale,
  onSelect,
}: {
  listing: EnebaOfferListing;
  locale: string;
  onSelect: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const regionLabel = formatEnebaRegion(listing.region, listing.activatableCountries);
  const priceLabel = formatEnebaPrice(listing.priceAmount, listing.priceCurrency, locale);

  return (
    <a
      href={listing.url}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onClick={onSelect}
      className="group/row flex items-center justify-between gap-3 px-3 py-2 text-xs transition-colors duration-150 hover:bg-[#4618AC]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#7C4DFF]/50"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <EnebaPlatformIcon
          platform={listing.platform}
          className="size-3.5 text-muted-foreground transition-colors group-hover/row:text-foreground"
        />
        <span className="truncate font-medium text-foreground/90 group-hover/row:text-foreground">
          {listing.title}
        </span>
        {regionLabel && (
          <span className="hidden shrink-0 rounded border border-white/10 bg-background/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-flex">
            {regionLabel}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {priceLabel && (
          <span className="font-display font-semibold tabular-nums text-foreground">
            {priceLabel}
          </span>
        )}
        <ArrowUpRight
          className="size-3.5 text-muted-foreground transition-colors group-hover/row:text-[#FDE68A]"
          aria-hidden="true"
        />
      </div>
    </a>
  );
}
