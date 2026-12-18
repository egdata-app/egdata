import { getCountryName } from "./country-names.ts";
import type { EnebaOfferListing, EnebaPlatform, OfferEnebaData } from "../types/eneba.ts";

export const ENEBA_NON_EPIC_NOTICE_STORAGE_KEY = "egdata:eneba-non-epic-notice-dismissed";
export const EPIC_CREATOR_CODE_ID = "ac7b3a70e3ce4652b49c38e648001d9e";

export interface EnebaPromoCode {
  code: string;
  discountPercent: number;
  expiresAt: string; // ISO UTC
}

export const ACTIVE_ENEBA_PROMO: EnebaPromoCode = {
  code: "HOHOHO12",
  discountPercent: 12,
  expiresAt: "2026-12-21T14:00:00Z", // Dec 21, 11:00 GMT-3
};

export function getActiveEnebaPromo(now: Date = new Date()): EnebaPromoCode | null {
  return now.getTime() < Date.parse(ACTIVE_ENEBA_PROMO.expiresAt) ? ACTIVE_ENEBA_PROMO : null;
}

export interface EpicOfferLinkInput {
  namespace?: string | null;
  offerType?: string | null;
  customAttributes?: Record<string, { value?: string | null } | undefined> | null;
  offerMappings?: Array<{ pageSlug?: string | null }> | null;
  urlSlug?: string | null;
  productSlug?: string | null;
  isCodeRedemptionOnly?: boolean | null;
  expiryDate?: string | null;
}

const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;

const REGION_LABELS: Record<string, string> = {
  global: "Global",
  united_states: "United States",
  usa: "United States",
  us: "United States",
  north_america: "North America",
  europe: "Europe",
  eu: "Europe",
  united_kingdom: "United Kingdom",
  uk: "United Kingdom",
  latam: "LATAM",
  emea: "EMEA",
  cis: "CIS",
  row: "Rest of World",
  sea: "Southeast Asia",
  apac: "Asia-Pacific",
};

const PLATFORM_DISPLAY_NAMES: Record<EnebaPlatform, string> = {
  epic: "Epic Games",
  steam: "Steam",
  gog: "GOG",
  ubisoft: "Ubisoft Connect",
  ea: "EA App",
  windows: "Microsoft Store",
  rockstar: "Rockstar Games",
  battlenet: "Battle.net",
  bethesda: "Bethesda.net",
  zenimax: "ZeniMax",
  other_pc: "PC",
};

/**
 * Normalizes a pricing/activation country code for `/v1/offers/{id}/eneba`.
 */
export function normalizeEnebaCountry(country?: string | null): string {
  const normalized = country?.trim().toUpperCase();
  if (normalized && COUNTRY_CODE_PATTERN.test(normalized)) {
    return normalized;
  }
  return "US";
}

/**
 * Returns true when an Eneba listing can be activated globally.
 */
export function isGlobalEnebaListing(
  listing: Pick<EnebaOfferListing, "region" | "activatableCountries">,
): boolean {
  return (
    listing.region.trim().toLowerCase() === "global" || listing.activatableCountries.includes("*")
  );
}

/**
 * Formats an Eneba region slug into a concise human-readable label.
 */
export function formatEnebaRegion(region: string, activatableCountries?: string[]): string {
  const normalized = region.trim().toLowerCase();
  if (!normalized) {
    return activatableCountries?.includes("*") ? "Global" : "";
  }
  if (REGION_LABELS[normalized]) {
    return REGION_LABELS[normalized];
  }
  return normalized
    .split(/[_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Formats an Eneba price amount and currency for display using Intl.NumberFormat.
 */
export function formatEnebaPrice(
  amount: number | null | undefined,
  currency: string | null | undefined,
  locale: string,
): string | null {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    return null;
  }

  const resolvedCurrency = currency?.trim().toUpperCase() || "EUR";
  try {
    return new Intl.NumberFormat(locale || "en-US", {
      style: "currency",
      currency: resolvedCurrency,
    }).format(amount);
  } catch {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "EUR",
      }).format(amount);
    } catch {
      return `${amount.toFixed(2)} ${resolvedCurrency}`;
    }
  }
}

/**
 * Resolves a human-readable launcher/store name for an Eneba platform.
 */
export function getEnebaPlatformDisplayName(
  platform: EnebaPlatform,
  fallbackLabel?: string | null,
): string {
  const trimmed = fallbackLabel?.trim();
  if (trimmed) {
    return trimmed;
  }
  return PLATFORM_DISPLAY_NAMES[platform] ?? "PC";
}

/**
 * Ensures outbound Eneba referral URLs use HTTPS.
 */
export function isValidEnebaUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Returns valid-URL Eneba listings filtered by the active platform selection.
 */
export function getVisibleEnebaOffers(
  data: OfferEnebaData,
  selectedPlatform: EnebaPlatform | "all",
): EnebaOfferListing[] {
  return data.offers.filter((offer) => {
    if (!isValidEnebaUrl(offer.url)) {
      return false;
    }
    return selectedPlatform === "all" || offer.platform === selectedPlatform;
  });
}

/**
 * Picks the primary Eneba listing for the current platform filter.
 * When viewing all platforms, prefers Epic Games listings when available and
 * selects the lowest-priced valid listing within the chosen pool.
 */
export function selectPrimaryEnebaOffer(
  data: OfferEnebaData,
  selectedPlatform: EnebaPlatform | "all",
): EnebaOfferListing | null {
  const visible = getVisibleEnebaOffers(data, selectedPlatform);
  if (visible.length === 0) {
    return null;
  }

  const epicVisible =
    selectedPlatform === "all" ? visible.filter((offer) => offer.platform === "epic") : [];
  const candidates = epicVisible.length > 0 ? epicVisible : visible;
  const preferredSlug = data.bestOffer?.slug ?? null;

  let best: EnebaOfferListing | null = null;

  for (const candidate of candidates) {
    const hasFinitePrice =
      typeof candidate.priceAmount === "number" && Number.isFinite(candidate.priceAmount);
    if (!hasFinitePrice) {
      continue;
    }

    const bestHasFinitePrice =
      best !== null && typeof best.priceAmount === "number" && Number.isFinite(best.priceAmount);

    if (!bestHasFinitePrice || candidate.priceAmount! < best!.priceAmount!) {
      best = candidate;
    } else if (candidate.priceAmount === best!.priceAmount && candidate.slug === preferredSlug) {
      best = candidate;
    }
  }

  if (best) {
    return best;
  }

  if (preferredSlug) {
    const preferred = candidates.find((candidate) => candidate.slug === preferredSlug);
    if (preferred) {
      return preferred;
    }
  }

  return candidates[0] ?? null;
}

/**
 * Returns the lowest finite listing price and currency from a list of Eneba offers.
 */
export function getLowestEnebaPrice(
  offers: EnebaOfferListing[],
): { amount: number; currency: string } | null {
  let lowest: { amount: number; currency: string } | null = null;

  for (const offer of offers) {
    if (typeof offer.priceAmount !== "number" || !Number.isFinite(offer.priceAmount)) {
      continue;
    }
    if (!lowest || offer.priceAmount < lowest.amount) {
      lowest = {
        amount: offer.priceAmount,
        currency: offer.priceCurrency?.trim() || "EUR",
      };
    }
  }

  return lowest;
}

/**
 * Returns true when clicking an Eneba listing should show the non-Epic launcher reminder.
 */
export function shouldConfirmNonEpicEnebaListing(
  platform: EnebaPlatform,
  dismissed: boolean,
): boolean {
  return platform !== "epic" && !dismissed;
}

/**
 * Computes percentage savings when comparing Eneba vs Epic prices in the same currency.
 * Returns null if currencies differ, Epic is free/zero, or Eneba is not strictly cheaper.
 */
export function computeEnebaSavingsPercent(
  enebaAmount: number | null | undefined,
  enebaCurrency: string | null | undefined,
  epicAmount: number | null | undefined,
  epicCurrency: string | null | undefined,
): number | null {
  if (
    typeof enebaAmount !== "number" ||
    !Number.isFinite(enebaAmount) ||
    typeof epicAmount !== "number" ||
    !Number.isFinite(epicAmount)
  ) {
    return null;
  }

  const normalizedEneba = enebaCurrency?.trim().toUpperCase();
  const normalizedEpic = epicCurrency?.trim().toUpperCase();
  if (!normalizedEneba || !normalizedEpic || normalizedEneba !== normalizedEpic) {
    return null;
  }

  if (epicAmount <= 0 || enebaAmount < 0 || enebaAmount >= epicAmount) {
    return null;
  }

  const percent = Math.round(((epicAmount - enebaAmount) / epicAmount) * 100);
  if (percent < 1 || percent > 99) {
    return null;
  }

  return percent;
}

/**
 * Resolves a localized country name for activation notices.
 */
export function resolveActivationCountryLabel(countryCode: string, locale: string): string {
  const normalized = normalizeEnebaCountry(countryCode);
  try {
    if (typeof Intl.DisplayNames === "function") {
      const displayNames = new Intl.DisplayNames([locale || "en-US"], { type: "region" });
      const resolved = displayNames.of(normalized);
      if (resolved) {
        return resolved;
      }
    }
  } catch {
    // Fall back to static map below
  }

  return getCountryName(normalized) || normalized;
}

/**
 * Builds a direct Epic Games Store URL with the site's Support-A-Creator
 * attribution parameters, or returns null when the offer cannot be purchased on EGS.
 */
export function buildEpicCreatorReferralUrl(
  offer: EpicOfferLinkInput | null | undefined,
  nowMs = Date.now(),
): string | null {
  if (!offer || offer.namespace === "ue" || offer.isCodeRedemptionOnly === true) {
    return null;
  }

  if (typeof offer.expiryDate === "string" && offer.expiryDate.trim()) {
    const expiryMs = Date.parse(offer.expiryDate);
    if (Number.isFinite(expiryMs) && expiryMs < nowMs) {
      return null;
    }
  }

  const urlType: "product" | "url" = offer.offerType === "BASE_GAME" ? "product" : "url";
  const isBundle = offer.offerType === "BUNDLE" || offer.offerType === "DYNAMIC_BUNDLE";
  const urlNamespace = isBundle ? "bundles" : "product";
  const rawSlug =
    offer.customAttributes?.["com.epicgames.app.productSlug"]?.value ??
    offer.offerMappings?.[0]?.pageSlug ??
    offer.urlSlug ??
    (urlType === "product" ? offer.productSlug : offer.urlSlug);

  if (typeof rawSlug !== "string") {
    return null;
  }

  const normalizedSlug = rawSlug.replaceAll("-pp", "").trim().replace(/^\/+/, "");
  if (!normalizedSlug) {
    return null;
  }

  try {
    const url = new URL(`https://store.epicgames.com/${urlNamespace}/${normalizedSlug}`);
    url.searchParams.set("utm_source", "egdata.app");
    url.searchParams.set("epic_creator_id", EPIC_CREATOR_CODE_ID);
    const trimmedNamespace = offer.namespace?.trim();
    if (trimmedNamespace) {
      url.searchParams.set("epic_game_id", trimmedNamespace);
    }
    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Returns true when the current Epic Games Store price is strictly cheaper than
 * the compared Eneba price (in matching currencies, or free vs any paid listing).
 */
export function isEpicStoreCheaperThanEneba(
  epicAmount: number | null | undefined,
  epicCurrency: string | null | undefined,
  enebaAmount: number | null | undefined,
  enebaCurrency: string | null | undefined,
): boolean {
  if (
    typeof epicAmount !== "number" ||
    !Number.isFinite(epicAmount) ||
    epicAmount < 0 ||
    typeof enebaAmount !== "number" ||
    !Number.isFinite(enebaAmount) ||
    enebaAmount < 0
  ) {
    return false;
  }

  if (epicAmount === 0 && enebaAmount > 0) {
    return true;
  }

  const normalizedEpic = epicCurrency?.trim().toUpperCase();
  const normalizedEneba = enebaCurrency?.trim().toUpperCase();
  if (!normalizedEpic || !normalizedEneba || normalizedEpic !== normalizedEneba) {
    return false;
  }

  return epicAmount < enebaAmount;
}
