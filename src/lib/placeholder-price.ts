import type { Price } from "@/types/price";
import type { SingleOffer } from "@/types/single-offer";

/**
 * Epic's $199.99 USD max-tier placeholder amounts in minor/API units per Epic pricing region.
 * Used when unreleased offers without `prePurchase` are listed with a placeholder price.
 */
const PLACEHOLDER_MIN_PRICE_BY_REGION: Readonly<Record<string, number>> = {
  AE: 51399,
  AFRICA: 8999,
  ANZ: 19999,
  AR: 8999,
  AU: 27999,
  BR2: 54099,
  CA: 22899,
  CH: 20369,
  CIS: 8999,
  CL2: 8170000,
  CN2: 61800,
  CO2: 41509900,
  CR2: 7570000,
  CZ: 429000,
  DK: 126900,
  EAST: 9319,
  EG: 9319,
  EURO: 17999,
  GB: 15899,
  HK2: 102688,
  HU: 7134000,
  ID2: 138399900,
  IL: 70595,
  IN2: 715900,
  JP: 19380,
  KR2: 204700,
  KZ: 3702000,
  LATAM: 7999,
  MIDEAST: 14439,
  MX2: 179999,
  MY2: 39999,
  NG: 8999,
  NO: 199900,
  NZ: 26399,
  PE2: 37999,
  PH2: 499999,
  PL: 82900,
  QA: 39999,
  RO: 87999,
  ROW: 19999,
  SE: 168900,
  SEA: 7999,
  SG2: 15888,
  TH2: 323900,
  TR: 277900,
  TW2: 276800,
  UA: 363900,
  US: 19999,
  UY2: 524900,
  VN2: 2090000,
  ZA2: 152999,
};

const PLACEHOLDER_MIN_PRICE_BY_CURRENCY: Readonly<Record<string, number>> = {
  EUR: 17999,
  USD: 19999,
  GBP: 15899,
  AUD: 27999,
  CAD: 22899,
  CHF: 20369,
  JPY: 19380,
  KRW: 204700,
  PLN: 82900,
  BRL: 54099,
  TRY: 277900,
  INR: 715900,
  UAH: 363900,
};

const USD_PAYOUT_PLACEHOLDER_THRESHOLD = 17999;

function toTimestamp(value: Date | string | number): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

export function isUnreleasedWithoutPrePurchase(
  offer: Pick<SingleOffer, "releaseDate" | "prePurchase"> | null | undefined,
  at: Date | string | number = new Date(),
): boolean {
  if (!offer || offer.prePurchase === true || !offer.releaseDate) {
    return false;
  }

  const releaseTs = toTimestamp(offer.releaseDate);
  const nowTs = toTimestamp(at);

  return Number.isFinite(releaseTs) && Number.isFinite(nowTs) && releaseTs > nowTs;
}

export function isPlaceholderPriceAmount(price: Price | null | undefined): boolean {
  if (!price?.price) {
    return false;
  }

  const amount = Math.max(price.price.originalPrice, price.price.discountPrice);
  if (!Number.isFinite(amount) || amount <= 0) {
    return false;
  }

  const regionKey = price.region?.toUpperCase();
  if (regionKey && regionKey in PLACEHOLDER_MIN_PRICE_BY_REGION) {
    return amount >= PLACEHOLDER_MIN_PRICE_BY_REGION[regionKey];
  }

  const currencyKey = price.price.currencyCode?.toUpperCase();
  if (currencyKey && currencyKey in PLACEHOLDER_MIN_PRICE_BY_CURRENCY) {
    return amount >= PLACEHOLDER_MIN_PRICE_BY_CURRENCY[currencyKey];
  }

  if (
    price.price.basePayoutCurrencyCode?.toUpperCase() === "USD" &&
    Number.isFinite(price.price.basePayoutPrice)
  ) {
    return price.price.basePayoutPrice >= USD_PAYOUT_PLACEHOLDER_THRESHOLD;
  }

  return false;
}

export function isPlaceholderPrice(
  offer: Pick<SingleOffer, "releaseDate" | "prePurchase"> | null | undefined,
  price: Price | null | undefined,
  at: Date | string | number = new Date(),
): boolean {
  return isUnreleasedWithoutPrePurchase(offer, at) && isPlaceholderPriceAmount(price);
}
