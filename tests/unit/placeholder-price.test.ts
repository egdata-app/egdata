import assert from "node:assert/strict";
import test from "node:test";
import {
  isPlaceholderPrice,
  isPlaceholderPriceAmount,
  isUnreleasedWithoutPrePurchase,
} from "../../src/lib/placeholder-price.ts";
import type { Price } from "../../src/types/price.ts";
import type { SingleOffer } from "../../src/types/single-offer.ts";

const NOW = "2026-12-11T10:00:00.000Z";

function makeOffer(
  overrides: Partial<Pick<SingleOffer, "releaseDate" | "prePurchase">> = {},
): Pick<SingleOffer, "releaseDate" | "prePurchase"> {
  return {
    releaseDate: "2099-01-01T00:00:00Z",
    prePurchase: null,
    ...overrides,
  };
}

function makePrice(
  overrides: Partial<{
    region: string;
    currencyCode: string;
    originalPrice: number;
    discountPrice: number;
    basePayoutCurrencyCode: string;
    basePayoutPrice: number;
  }> = {},
): Price {
  const originalPrice = overrides.originalPrice ?? 17999;
  const discountPrice = overrides.discountPrice ?? originalPrice;

  return {
    country: "ES",
    region: overrides.region ?? "EURO",
    namespace: "8dcf147ffaf84332b9da8bff604f0a37",
    offerId: "9dbe7d8335cf43f9ae00fed264d6a93e",
    appliedRules: [],
    updatedAt: "2026-12-11T01:33:51.116Z",
    price: {
      currencyCode: overrides.currencyCode ?? "EUR",
      discount: 0,
      discountPrice,
      originalPrice,
      basePayoutCurrencyCode: overrides.basePayoutCurrencyCode ?? "USD",
      basePayoutPrice: overrides.basePayoutPrice ?? 20533,
      payoutCurrencyExchangeRate: 1,
    },
  };
}

test("detects placeholder prices at or above the $199.99 tier across Epic regions", () => {
  const unreleased = makeOffer();
  const cases = [
    { region: "EURO", currencyCode: "EUR", originalPrice: 17999 },
    { region: "US", currencyCode: "USD", originalPrice: 19999 },
    { region: "GB", currencyCode: "GBP", originalPrice: 15899 },
    { region: "JP", currencyCode: "JPY", originalPrice: 19380 },
    { region: "TR", currencyCode: "TRY", originalPrice: 277900 },
    { region: "BR2", currencyCode: "BRL", originalPrice: 54099 },
    { region: "IN2", currencyCode: "INR", originalPrice: 715900 },
    { region: "LATAM", currencyCode: "USD", originalPrice: 7999 },
    { region: "US", currencyCode: "USD", originalPrice: 999900 },
  ];

  for (const item of cases) {
    assert.equal(
      isPlaceholderPrice(unreleased, makePrice(item), NOW),
      true,
      `Expected ${item.region} ${item.originalPrice} ${item.currencyCode} to be flagged as placeholder`,
    );
  }
});

test("allows normal prices below the placeholder threshold on unreleased offers", () => {
  const unreleased = makeOffer();
  const cases = [
    { region: "EURO", currencyCode: "EUR", originalPrice: 3599 },
    { region: "US", currencyCode: "USD", originalPrice: 3999 },
    { region: "EURO", currencyCode: "EUR", originalPrice: 2699 },
    { region: "EURO", currencyCode: "EUR", originalPrice: 6999 },
    { region: "EURO", currencyCode: "EUR", originalPrice: 0 },
  ];

  for (const item of cases) {
    assert.equal(
      isPlaceholderPrice(unreleased, makePrice(item), NOW),
      false,
      `Expected ${item.region} ${item.originalPrice} ${item.currencyCode} not to be flagged`,
    );
  }
});

test("does not flag unreleased offers with prePurchase enabled", () => {
  const prePurchaseOffer = makeOffer({ prePurchase: true });
  assert.equal(
    isPlaceholderPrice(
      prePurchaseOffer,
      makePrice({ region: "EURO", currencyCode: "EUR", originalPrice: 17999 }),
      NOW,
    ),
    false,
  );
  assert.equal(
    isPlaceholderPrice(
      prePurchaseOffer,
      makePrice({ region: "US", currencyCode: "USD", originalPrice: 19999 }),
      NOW,
    ),
    false,
  );
});

test("does not flag already released offers regardless of price", () => {
  const released = makeOffer({ releaseDate: "2026-10-29T02:00:00Z" });
  assert.equal(
    isPlaceholderPrice(
      released,
      makePrice({ region: "EURO", currencyCode: "EUR", originalPrice: 17999 }),
      NOW,
    ),
    false,
  );
  assert.equal(
    isPlaceholderPrice(
      released,
      makePrice({ region: "US", currencyCode: "USD", originalPrice: 19999 }),
      NOW,
    ),
    false,
  );
});

test("handles missing or malformed releaseDate safely", () => {
  assert.equal(isUnreleasedWithoutPrePurchase(null, NOW), false);
  assert.equal(isUnreleasedWithoutPrePurchase({ releaseDate: "", prePurchase: null }, NOW), false);
  assert.equal(
    isUnreleasedWithoutPrePurchase({ releaseDate: "not-a-date", prePurchase: null }, NOW),
    false,
  );
  assert.equal(
    isPlaceholderPrice(
      { releaseDate: "invalid", prePurchase: null },
      makePrice({ region: "EURO", currencyCode: "EUR", originalPrice: 17999 }),
      NOW,
    ),
    false,
  );
});

test("falls back from unknown region to currency and then USD basePayoutPrice", () => {
  assert.equal(
    isPlaceholderPriceAmount(
      makePrice({ region: "UNKNOWN_REGION", currencyCode: "EUR", originalPrice: 17999 }),
    ),
    true,
  );
  assert.equal(
    isPlaceholderPriceAmount(
      makePrice({ region: "UNKNOWN_REGION", currencyCode: "USD", originalPrice: 19999 }),
    ),
    true,
  );
  assert.equal(
    isPlaceholderPriceAmount(
      makePrice({
        region: "UNKNOWN_REGION",
        currencyCode: "XYZ",
        originalPrice: 50000,
        basePayoutCurrencyCode: "USD",
        basePayoutPrice: 17999,
      }),
    ),
    true,
  );
  assert.equal(
    isPlaceholderPriceAmount(
      makePrice({
        region: "UNKNOWN_REGION",
        currencyCode: "XYZ",
        originalPrice: 50000,
        basePayoutCurrencyCode: "USD",
        basePayoutPrice: 6999,
      }),
    ),
    false,
  );
});
