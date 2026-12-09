import assert from "node:assert/strict";
import test from "node:test";
import { getBundlePricingSummary } from "../../src/lib/bundle-pricing.ts";
import type { AppliedRule, Price } from "../../src/types/price.ts";

function makeRule(startDate: string, endDate: string): AppliedRule {
  return {
    id: `${startDate}-${endDate}`,
    name: "Sale",
    namespace: "namespace",
    promotionStatus: "ACTIVE",
    startDate,
    endDate,
    saleType: "REGULAR",
    regionIds: ["US"],
    discountSetting: {
      discountType: "PERCENTAGE",
      discountValue: null,
      discountPercentage: 50,
    },
    promotionSetting: {
      promotionType: "SIMPLE",
      discountOffers: [{ offerId: "offer" }],
    },
  };
}

function makePrice({
  currencyCode = "USD",
  discount = 0,
  discountPrice = 2617,
  originalPrice = discountPrice,
  appliedRules = [],
}: Partial<{
  currencyCode: string;
  discount: number;
  discountPrice: number;
  originalPrice: number;
  appliedRules: AppliedRule[];
}> = {}): Price {
  return {
    country: "US",
    region: "US",
    namespace: "namespace",
    offerId: "offer",
    updatedAt: "2026-12-09T22:00:00.000Z",
    appliedRules,
    price: {
      currencyCode,
      discount,
      discountPrice,
      originalPrice,
      basePayoutCurrencyCode: currencyCode,
      basePayoutPrice: discountPrice,
      payoutCurrencyExchangeRate: 1,
    },
  };
}

test("returns unavailable comparison without faking zero when bundlePrice is null (USD)", () => {
  const summary = getBundlePricingSummary({
    totalPrice: makePrice({ currencyCode: "USD", discountPrice: 2617 }),
    bundlePrice: null,
  });

  assert.deepEqual(summary, {
    totalPrice: { amount: 26.17, currencyCode: "USD" },
    bundlePrice: null,
    comparison: "unavailable",
    difference: null,
    differenceCurrencyCode: null,
  });
});

test("preserves totalPrice currency when bundlePrice is null in a non-USD region", () => {
  const summary = getBundlePricingSummary({
    totalPrice: makePrice({ currencyCode: "EUR", discountPrice: 5077 }),
    bundlePrice: null,
  });

  assert.deepEqual(summary, {
    totalPrice: { amount: 50.77, currencyCode: "EUR" },
    bundlePrice: null,
    comparison: "unavailable",
    difference: null,
    differenceCurrencyCode: null,
  });
});

test("treats an explicit zero bundlePrice record as free and computes savings", () => {
  const summary = getBundlePricingSummary({
    totalPrice: makePrice({ currencyCode: "USD", discountPrice: 2617 }),
    bundlePrice: makePrice({
      currencyCode: "USD",
      discountPrice: 0,
      originalPrice: 2617,
      discount: 2617,
    }),
  });

  assert.deepEqual(summary, {
    totalPrice: { amount: 26.17, currencyCode: "USD" },
    bundlePrice: { amount: 0, currencyCode: "USD" },
    comparison: "bundle_cheaper",
    difference: 26.17,
    differenceCurrencyCode: "USD",
  });
});

test("computes exact minor-unit savings when bundle is cheaper than individual offers", () => {
  const summary = getBundlePricingSummary({
    totalPrice: makePrice({ currencyCode: "USD", discountPrice: 2617 }),
    bundlePrice: makePrice({ currencyCode: "USD", discountPrice: 1999 }),
  });

  assert.deepEqual(summary, {
    totalPrice: { amount: 26.17, currencyCode: "USD" },
    bundlePrice: { amount: 19.99, currencyCode: "USD" },
    comparison: "bundle_cheaper",
    difference: 6.18,
    differenceCurrencyCode: "USD",
  });
});

test("reports individual_cheaper when bundlePrice exceeds totalPrice", () => {
  const summary = getBundlePricingSummary({
    totalPrice: makePrice({ currencyCode: "USD", discountPrice: 1499 }),
    bundlePrice: makePrice({ currencyCode: "USD", discountPrice: 1999 }),
  });

  assert.deepEqual(summary, {
    totalPrice: { amount: 14.99, currencyCode: "USD" },
    bundlePrice: { amount: 19.99, currencyCode: "USD" },
    comparison: "individual_cheaper",
    difference: 5,
    differenceCurrencyCode: "USD",
  });
});

test("reports equal comparison with zero difference when prices match", () => {
  const summary = getBundlePricingSummary({
    totalPrice: makePrice({ currencyCode: "USD", discountPrice: 1999 }),
    bundlePrice: makePrice({ currencyCode: "USD", discountPrice: 1999 }),
  });

  assert.deepEqual(summary, {
    totalPrice: { amount: 19.99, currencyCode: "USD" },
    bundlePrice: { amount: 19.99, currencyCode: "USD" },
    comparison: "equal",
    difference: 0,
    differenceCurrencyCode: "USD",
  });
});

test("returns unavailable when totalPrice is missing or currencies differ", () => {
  assert.deepEqual(
    getBundlePricingSummary({
      totalPrice: null,
      bundlePrice: makePrice({ currencyCode: "USD", discountPrice: 1999 }),
    }),
    {
      totalPrice: null,
      bundlePrice: { amount: 19.99, currencyCode: "USD" },
      comparison: "unavailable",
      difference: null,
      differenceCurrencyCode: null,
    },
  );

  assert.deepEqual(
    getBundlePricingSummary({
      totalPrice: makePrice({ currencyCode: "EUR", discountPrice: 2000 }),
      bundlePrice: makePrice({ currencyCode: "USD", discountPrice: 1999 }),
    }),
    {
      totalPrice: { amount: 20, currencyCode: "EUR" },
      bundlePrice: { amount: 19.99, currencyCode: "USD" },
      comparison: "unavailable",
      difference: null,
      differenceCurrencyCode: null,
    },
  );
});

test("handles zero-decimal currencies and expired discount rules via getEffectivePrice", () => {
  const summary = getBundlePricingSummary({
    totalPrice: makePrice({ currencyCode: "JPY", discountPrice: 3000 }),
    bundlePrice: makePrice({
      currencyCode: "JPY",
      discount: 1500,
      discountPrice: 1500,
      originalPrice: 3500,
      appliedRules: [makeRule("2026-12-01T00:00:00.000Z", "2026-12-08T00:00:00.000Z")],
    }),
    at: "2026-12-09T22:00:00.000Z",
  });

  assert.deepEqual(summary, {
    totalPrice: { amount: 3000, currencyCode: "JPY" },
    bundlePrice: { amount: 3500, currencyCode: "JPY" },
    comparison: "individual_cheaper",
    difference: 500,
    differenceCurrencyCode: "JPY",
  });
});
