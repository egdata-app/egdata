import type { Price } from "@/types/price";
import type { SingleOffer } from "@/types/single-offer";
import { calculatePrice } from "./calculate-price.ts";
import { getEffectivePrice } from "./effective-price.ts";
import { getImage } from "./get-image.ts";
import { isPlaceholderPrice } from "./placeholder-price.ts";

export type FranchiseOfferCategory = "all" | "games" | "editions" | "addons" | "extras";
export type FranchiseOfferBucket = Exclude<FranchiseOfferCategory, "all">;
export type FranchiseSortOption =
  | "default"
  | "release-desc"
  | "release-asc"
  | "price-asc"
  | "price-desc"
  | "discount-desc"
  | "title-asc";

export interface OfferPricingState {
  price: Price | null;
  hasPlaceholderPrice: boolean;
  isPreOrder: boolean;
  isReleased: boolean;
  isUpcoming: boolean;
  isFree: boolean;
  hasDiscount: boolean;
  discountPercent: number;
  currentAmount: number | null;
  originalAmount: number | null;
  currencyCode: string;
  releaseTimestamp: number | null;
  releaseYear: number | null;
}

export interface FranchiseSummary {
  categoryCounts: Record<FranchiseOfferBucket, number>;
  nonEmptyCategories: FranchiseOfferBucket[];
  onSaleCount: number;
  maxDiscountPercent: number;
  lowestPaidPrice: { amount: number; currencyCode: string } | null;
  hasFreeOffer: boolean;
  uniqueSellers: Array<{ id: string; name: string }>;
}

export interface FranchiseFilterOptions {
  category: FranchiseOfferCategory;
  onSaleOnly: boolean;
  searchQuery: string;
  sortBy: FranchiseSortOption;
}

const CATEGORY_ORDER: readonly FranchiseOfferBucket[] = ["games", "editions", "addons", "extras"];

const EDITION_TYPES = new Set(["EDITION", "BUNDLE", "DYNAMIC_BUNDLE", "Bundle"]);
const ADDON_TYPES = new Set(["DLC", "ADD_ON", "SEASON", "PASS", "EXPERIENCE"]);

/**
 * Classifies an Epic offerType into a high-level franchise filter bucket.
 */
export function getOfferCategory(offerType: string | null | undefined): FranchiseOfferBucket {
  if (offerType === "BASE_GAME") {
    return "games";
  }

  if (offerType && EDITION_TYPES.has(offerType)) {
    return "editions";
  }

  if (offerType && ADDON_TYPES.has(offerType)) {
    return "addons";
  }

  return "extras";
}

function parseReleaseDate(
  releaseDate: string | null | undefined,
): { timestamp: number; year: number } | null {
  if (!releaseDate) {
    return null;
  }

  const parsed = new Date(releaseDate);
  const timestamp = parsed.getTime();
  if (!Number.isFinite(timestamp)) {
    return null;
  }

  const year = parsed.getUTCFullYear();
  // Epic uses distant future placeholder dates (e.g. 2099-01-01) for unannounced release windows.
  if (year >= 2090) {
    return null;
  }

  return { timestamp, year };
}

/**
 * Computes normalized pricing, discount, and release-status flags for a franchise offer card.
 */
export function getOfferPricingState(
  offer: SingleOffer,
  now: Date = new Date(),
): OfferPricingState {
  const price = getEffectivePrice(offer.price, now) ?? null;
  const hasPlaceholderPrice = isPlaceholderPrice(offer, price, now);
  const release = parseReleaseDate(offer.releaseDate);
  const releaseTimestamp = release?.timestamp ?? null;
  const releaseYear = release?.year ?? null;

  const isPreOrder = Boolean(offer.prePurchase);
  const isReleased = releaseTimestamp !== null && releaseTimestamp <= now.getTime();
  const isUpcoming = !isReleased && !isPreOrder;

  const validPrice = price !== null && !hasPlaceholderPrice ? price : null;
  const isFree = validPrice !== null && validPrice.price.discountPrice === 0;
  const hasDiscount =
    validPrice !== null &&
    validPrice.price.originalPrice > 0 &&
    validPrice.price.discountPrice < validPrice.price.originalPrice;

  const discountPercent =
    hasDiscount && validPrice
      ? Math.round(
          ((validPrice.price.originalPrice - validPrice.price.discountPrice) /
            validPrice.price.originalPrice) *
            100,
        )
      : 0;

  const currencyCode = price?.price.currencyCode || "USD";
  const currentAmount = validPrice
    ? calculatePrice(validPrice.price.discountPrice, currencyCode)
    : null;
  const originalAmount = validPrice
    ? calculatePrice(validPrice.price.originalPrice, currencyCode)
    : null;

  return {
    price,
    hasPlaceholderPrice,
    isPreOrder,
    isReleased,
    isUpcoming,
    isFree,
    hasDiscount,
    discountPercent,
    currentAmount,
    originalAmount,
    currencyCode,
    releaseTimestamp,
    releaseYear,
  };
}

/**
 * Returns the IDs of offers that share a normalized title with at least one other offer in the list.
 */
export function getDuplicateTitleOfferIds(offers: SingleOffer[]): Set<string> {
  const byTitle = new Map<string, string[]>();

  for (const offer of offers) {
    const key = offer.title.trim().toLowerCase();
    if (!key) continue;
    const ids = byTitle.get(key);
    if (ids) {
      ids.push(offer.id);
    } else {
      byTitle.set(key, [offer.id]);
    }
  }

  const duplicates = new Set<string>();
  for (const ids of byTitle.values()) {
    if (ids.length > 1) {
      for (const id of ids) {
        duplicates.add(id);
      }
    }
  }

  return duplicates;
}

/**
 * Picks wide key art for the franchise hero banner, preferring released base games.
 */
export function pickFranchiseHeroImage(
  offers: SingleOffer[],
  now: Date = new Date(),
): { url: string; alt: string } | null {
  const nowTs = now.getTime();
  const baseGames = offers.filter((offer) => offer.offerType === "BASE_GAME");
  const releasedBaseGames = baseGames.filter((offer) => {
    const release = parseReleaseDate(offer.releaseDate);
    return release !== null && release.timestamp <= nowTs;
  });
  const otherBaseGames = baseGames.filter((offer) => !releasedBaseGames.includes(offer));
  const remainingOffers = offers.filter((offer) => offer.offerType !== "BASE_GAME");

  const candidates = [...releasedBaseGames, ...otherBaseGames, ...remainingOffers];

  for (const offer of candidates) {
    const image = getImage(offer.keyImages, [
      "DieselGameBoxWide",
      "DieselStoreFrontWide",
      "OfferImageWide",
      "Featured",
    ]);
    if (image.type !== "placeholder" && image.url) {
      return { url: image.url, alt: offer.title };
    }
  }

  return null;
}

/**
 * Summarizes category counts, active discounts, entry price, and unique sellers from loaded offers.
 */
export function computeFranchiseSummary(
  offers: SingleOffer[],
  now: Date = new Date(),
): FranchiseSummary {
  const categoryCounts: Record<FranchiseOfferBucket, number> = {
    games: 0,
    editions: 0,
    addons: 0,
    extras: 0,
  };

  let onSaleCount = 0;
  let maxDiscountPercent = 0;
  let lowestPaidPrice: { amount: number; currencyCode: string } | null = null;
  let hasFreeOffer = false;

  const seenSellerIds = new Set<string>();
  const uniqueSellers: Array<{ id: string; name: string }> = [];

  for (const offer of offers) {
    categoryCounts[getOfferCategory(offer.offerType)] += 1;

    if (offer.seller?.id && offer.seller?.name && !seenSellerIds.has(offer.seller.id)) {
      seenSellerIds.add(offer.seller.id);
      uniqueSellers.push({ id: offer.seller.id, name: offer.seller.name });
    }

    const pricing = getOfferPricingState(offer, now);

    if (pricing.hasDiscount) {
      onSaleCount += 1;
      if (pricing.discountPercent > maxDiscountPercent) {
        maxDiscountPercent = pricing.discountPercent;
      }
    }

    const isPurchasable =
      pricing.isReleased ||
      pricing.isPreOrder ||
      (pricing.currentAmount !== null && pricing.currentAmount > 0 && !pricing.hasPlaceholderPrice);

    if (isPurchasable && pricing.isFree) {
      hasFreeOffer = true;
    }

    if (
      isPurchasable &&
      pricing.currentAmount !== null &&
      pricing.currentAmount > 0 &&
      (lowestPaidPrice === null || pricing.currentAmount < lowestPaidPrice.amount)
    ) {
      lowestPaidPrice = {
        amount: pricing.currentAmount,
        currencyCode: pricing.currencyCode,
      };
    }
  }

  const nonEmptyCategories = CATEGORY_ORDER.filter((category) => categoryCounts[category] > 0);

  return {
    categoryCounts,
    nonEmptyCategories,
    onSaleCount,
    maxDiscountPercent,
    lowestPaidPrice,
    hasFreeOffer,
    uniqueSellers,
  };
}

/**
 * Filters and sorts loaded franchise offers while keeping null dates/prices at the end.
 */
export function filterAndSortFranchiseOffers(
  offers: SingleOffer[],
  options: FranchiseFilterOptions,
  now: Date = new Date(),
): SingleOffer[] {
  const normalizedQuery = options.searchQuery.trim().toLowerCase();

  const entries = offers
    .map((offer) => ({
      offer,
      category: getOfferCategory(offer.offerType),
      pricing: getOfferPricingState(offer, now),
    }))
    .filter(({ offer, category, pricing }) => {
      if (options.category !== "all" && category !== options.category) {
        return false;
      }

      if (options.onSaleOnly && !pricing.hasDiscount) {
        return false;
      }

      if (normalizedQuery) {
        const titleMatches = offer.title.toLowerCase().includes(normalizedQuery);
        const sellerMatches = (offer.seller?.name ?? "").toLowerCase().includes(normalizedQuery);
        if (!titleMatches && !sellerMatches) {
          return false;
        }
      }

      return true;
    });

  if (options.sortBy === "default") {
    return entries.map((entry) => entry.offer);
  }

  entries.sort((a, b) => {
    switch (options.sortBy) {
      case "release-desc": {
        const ta = a.pricing.releaseTimestamp;
        const tb = b.pricing.releaseTimestamp;
        if (ta === null && tb === null) return 0;
        if (ta === null) return 1;
        if (tb === null) return -1;
        return tb - ta;
      }
      case "release-asc": {
        const ta = a.pricing.releaseTimestamp;
        const tb = b.pricing.releaseTimestamp;
        if (ta === null && tb === null) return 0;
        if (ta === null) return 1;
        if (tb === null) return -1;
        return ta - tb;
      }
      case "price-asc": {
        const pa = a.pricing.currentAmount;
        const pb = b.pricing.currentAmount;
        if (pa === null && pb === null) return 0;
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pa - pb;
      }
      case "price-desc": {
        const pa = a.pricing.currentAmount;
        const pb = b.pricing.currentAmount;
        if (pa === null && pb === null) return 0;
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pb - pa;
      }
      case "discount-desc": {
        if (b.pricing.discountPercent !== a.pricing.discountPercent) {
          return b.pricing.discountPercent - a.pricing.discountPercent;
        }
        const pa = a.pricing.currentAmount ?? Number.POSITIVE_INFINITY;
        const pb = b.pricing.currentAmount ?? Number.POSITIVE_INFINITY;
        return pa - pb;
      }
      case "title-asc":
        return a.offer.title.localeCompare(b.offer.title);
      default:
        return 0;
    }
  });

  return entries.map((entry) => entry.offer);
}
