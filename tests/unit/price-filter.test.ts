import assert from "node:assert/strict";
import test from "node:test";
import { getPriceFilterBounds } from "../../src/lib/price-filter.ts";
import type { SinglePrice } from "../../src/types/price.ts";

function makePrice(currencyCode: string, rate: number, precision = 2): SinglePrice {
  return {
    currencyCode,
    discount: 0,
    discountPrice: 1000,
    originalPrice: 1000,
    basePayoutCurrencyCode: "USD",
    basePayoutPrice: 1000,
    payoutCurrencyExchangeRate: rate,
    precision,
  };
}

test("keeps the 1,000 limit for USD", () => {
  assert.deepEqual(getPriceFilterBounds([makePrice("USD", 1)]), {
    max: 1000,
    currency: "USD",
    precision: 2,
  });
});

test("scales the limit to the currency's value", () => {
  assert.equal(getPriceFilterBounds([makePrice("TRY", 0.021178364183150493)])?.max, 50_000);
  assert.equal(getPriceFilterBounds([makePrice("EUR", 1.140797189075726)])?.max, 900);
});

test("handles currencies without decimals", () => {
  assert.deepEqual(getPriceFilterBounds([makePrice("JPY", 0.6132335806708775, 0)]), {
    max: 200_000,
    currency: "JPY",
    precision: 0,
  });
});

test("uses the most common currency when a region mixes them", () => {
  const krw = makePrice("KRW", 0.06755159252879388, 0);
  assert.equal(getPriceFilterBounds([makePrice("USD", 1), krw, krw])?.currency, "KRW");
});

test("returns null when no offer has a usable price", () => {
  assert.equal(getPriceFilterBounds([]), null);
  assert.equal(getPriceFilterBounds([null, undefined, makePrice("TRY", 0)]), null);
});
