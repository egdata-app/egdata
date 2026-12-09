import type { Price } from "../types/price.ts";
import { calculatePrice } from "./calculate-price.ts";
import { getEffectivePrice } from "./effective-price.ts";

export interface ResolvedBundlePriceAmount {
  amount: number;
  currencyCode: string;
}

export type BundlePriceComparison =
  | "bundle_cheaper"
  | "individual_cheaper"
  | "equal"
  | "unavailable";

export interface BundlePricingSummary {
  totalPrice: ResolvedBundlePriceAmount | null;
  bundlePrice: ResolvedBundlePriceAmount | null;
  comparison: BundlePriceComparison;
  difference: number | null;
  differenceCurrencyCode: string | null;
}

interface InternalResolvedPrice extends ResolvedBundlePriceAmount {
  minorAmount: number;
}

function resolvePrice(
  price: Price | null | undefined,
  at: Date | string | number,
): InternalResolvedPrice | null {
  const effective = getEffectivePrice(price, at);
  const discountPrice = effective?.price?.discountPrice;
  const currencyCode = effective?.price?.currencyCode?.trim();

  if (typeof discountPrice !== "number" || !Number.isFinite(discountPrice) || !currencyCode) {
    return null;
  }

  return {
    minorAmount: discountPrice,
    amount: calculatePrice(discountPrice, currencyCode),
    currencyCode,
  };
}

function stripMinorAmount(
  resolved: InternalResolvedPrice | null,
): ResolvedBundlePriceAmount | null {
  if (!resolved) {
    return null;
  }

  return {
    amount: resolved.amount,
    currencyCode: resolved.currencyCode,
  };
}

/**
 * Computes bundle vs. individual pricing without coercing missing prices to zero.
 */
export function getBundlePricingSummary({
  totalPrice,
  bundlePrice,
  at = new Date(),
}: {
  totalPrice: Price | null | undefined;
  bundlePrice: Price | null | undefined;
  at?: Date | string | number;
}): BundlePricingSummary {
  const resolvedTotal = resolvePrice(totalPrice, at);
  const resolvedBundle = resolvePrice(bundlePrice, at);

  if (
    !resolvedTotal ||
    !resolvedBundle ||
    resolvedTotal.currencyCode !== resolvedBundle.currencyCode
  ) {
    return {
      totalPrice: stripMinorAmount(resolvedTotal),
      bundlePrice: stripMinorAmount(resolvedBundle),
      comparison: "unavailable",
      difference: null,
      differenceCurrencyCode: null,
    };
  }

  const rawMinorDiff = resolvedTotal.minorAmount - resolvedBundle.minorAmount;
  const currencyCode = resolvedBundle.currencyCode;
  const difference = calculatePrice(Math.abs(rawMinorDiff), currencyCode);

  let comparison: BundlePriceComparison = "equal";
  if (rawMinorDiff > 0) {
    comparison = "bundle_cheaper";
  } else if (rawMinorDiff < 0) {
    comparison = "individual_cheaper";
  }

  return {
    totalPrice: stripMinorAmount(resolvedTotal),
    bundlePrice: stripMinorAmount(resolvedBundle),
    comparison,
    difference,
    differenceCurrencyCode: currencyCode,
  };
}
