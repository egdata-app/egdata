import type { Price } from "@/types/price";

type PriceDetails = Price["price"];

export type PriceFilterBounds = {
  /** Upper limit of the filter, in major currency units. */
  max: number;
  currency: string;
  /** Decimal digits between the currency's major units and the API's minor units. */
  precision: number;
};

/** Upper limit of the filter in USD cents. Other currencies use its equivalent. */
const MAX_USD_CENTS = 100_000;

export const DEFAULT_PRICE_FILTER_BOUNDS: PriceFilterBounds = {
  max: 1000,
  currency: "USD",
  precision: 2,
};

/** Rounds up to one significant digit, e.g. 47,217 becomes 50,000. */
function roundUpToLeadingDigit(value: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / magnitude) * magnitude;
}

/**
 * Derives the price filter limits from the prices of the listed offers. Some regions mix
 * currencies, so the most common one wins. Returns null when no offer has a usable price.
 */
export function getPriceFilterBounds(
  prices: Array<PriceDetails | null | undefined>,
): PriceFilterBounds | null {
  const byCurrency = new Map<string, { price: PriceDetails; count: number }>();
  for (const price of prices) {
    // The exchange rate converts the currency's minor units to USD cents.
    if (
      !price?.currencyCode ||
      price.basePayoutCurrencyCode !== "USD" ||
      !(price.payoutCurrencyExchangeRate > 0)
    ) {
      continue;
    }
    const entry = byCurrency.get(price.currencyCode);
    if (entry) {
      entry.count += 1;
    } else {
      byCurrency.set(price.currencyCode, { price, count: 1 });
    }
  }

  const [mostCommon] = [...byCurrency.values()].sort((a, b) => b.count - a.count);
  if (!mostCommon) return null;

  const { currencyCode, payoutCurrencyExchangeRate, precision = 2 } = mostCommon.price;
  return {
    max: roundUpToLeadingDigit(MAX_USD_CENTS / payoutCurrencyExchangeRate / 10 ** precision),
    currency: currencyCode,
    precision,
  };
}
