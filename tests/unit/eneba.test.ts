import assert from "node:assert/strict";
import test from "node:test";
import {
  formatEnebaPrice,
  formatEnebaRegion,
  getEnebaPlatformDisplayName,
  getLowestEnebaPrice,
  getVisibleEnebaOffers,
  isGlobalEnebaListing,
  isValidEnebaUrl,
  normalizeEnebaCountry,
  resolveActivationCountryLabel,
  selectPrimaryEnebaOffer,
  shouldConfirmNonEpicEnebaListing,
  computeEnebaSavingsPercent,
} from "../../src/lib/eneba.ts";
import type { EnebaOfferListing, OfferEnebaData } from "../../src/types/eneba.ts";

function makeListing(overrides: Partial<EnebaOfferListing> = {}): EnebaOfferListing {
  return {
    slug: "epic-games-alan-wake-2-global",
    title: "Alan Wake 2 Epic Games Key GLOBAL",
    platform: "epic",
    platformLabel: "Epic Games",
    region: "global",
    activatableCountries: ["*"],
    priceAmount: 24.99,
    priceCurrency: "EUR",
    url: "https://www.eneba.com/us/epic-games-alan-wake-2-global?af_id=egdata",
    ...overrides,
  };
}

test("normalizeEnebaCountry normalizes ISO-2 codes and falls back to US", () => {
  assert.equal(normalizeEnebaCountry("es"), "ES");
  assert.equal(normalizeEnebaCountry(" gb "), "GB");
  assert.equal(normalizeEnebaCountry("invalid"), "US");
  assert.equal(normalizeEnebaCountry(""), "US");
  assert.equal(normalizeEnebaCountry(null), "US");
});

test("isGlobalEnebaListing detects global regions and wildcard countries", () => {
  assert.equal(isGlobalEnebaListing({ region: "global", activatableCountries: ["US"] }), true);
  assert.equal(isGlobalEnebaListing({ region: "europe", activatableCountries: ["*"] }), true);
  assert.equal(
    isGlobalEnebaListing({ region: "united_states", activatableCountries: ["US"] }),
    false,
  );
});

test("formatEnebaRegion formats known slugs and unknown snake/kebab regions", () => {
  assert.equal(formatEnebaRegion("global"), "Global");
  assert.equal(formatEnebaRegion("united_states"), "United States");
  assert.equal(formatEnebaRegion("north_america"), "North America");
  assert.equal(formatEnebaRegion("latam"), "LATAM");
  assert.equal(formatEnebaRegion("central_europe"), "Central Europe");
  assert.equal(formatEnebaRegion("", ["*"]), "Global");
});

test("formatEnebaPrice handles valid, null, and invalid currency inputs", () => {
  const formatted = formatEnebaPrice(8.29, "EUR", "en-US");
  assert.ok(formatted && formatted.includes("8.29"));
  assert.equal(formatEnebaPrice(null, "EUR", "en-US"), null);
  assert.equal(formatEnebaPrice(Number.NaN, "EUR", "en-US"), null);
  const fallback = formatEnebaPrice(12.5, "INVALID_CUR", "en-US");
  assert.ok(fallback && fallback.includes("12.50"));
});

test("getEnebaPlatformDisplayName prefers non-empty label and falls back to platform map", () => {
  assert.equal(getEnebaPlatformDisplayName("windows", "Microsoft Store"), "Microsoft Store");
  assert.equal(getEnebaPlatformDisplayName("ubisoft", ""), "Ubisoft Connect");
  assert.equal(getEnebaPlatformDisplayName("battlenet"), "Battle.net");
});

test("isValidEnebaUrl allows only https URLs", () => {
  assert.equal(isValidEnebaUrl("https://www.eneba.com/steam-key"), true);
  assert.equal(isValidEnebaUrl("http://www.eneba.com/steam-key"), false);
  assert.equal(isValidEnebaUrl("javascript:alert(1)"), false);
  assert.equal(isValidEnebaUrl(null), false);
});

test("getVisibleEnebaOffers and selectPrimaryEnebaOffer handle multi-platform responses", () => {
  const epicListing = makeListing();
  const steamListing = makeListing({
    slug: "steam-alan-wake-2-us",
    title: "Alan Wake 2 Steam Key UNITED STATES",
    platform: "steam",
    platformLabel: "Steam",
    region: "united_states",
    activatableCountries: ["US"],
    priceAmount: 18.5,
    url: "https://www.eneba.com/us/steam-alan-wake-2-us?af_id=egdata",
  });
  const invalidListing = makeListing({
    slug: "bad-url",
    platform: "gog",
    url: "http://insecure.example.com/bad",
  });

  const data: OfferEnebaData = {
    offerId: "offer-1",
    available: true,
    country: "US",
    edition: "standard",
    matchMethod: "exact_publisher",
    confidence: 0.96,
    availablePlatforms: ["epic", "steam"],
    lowestPriceEur: 18.5,
    bestOffer: epicListing,
    offers: [epicListing, steamListing, invalidListing],
    updatedAt: "2026-12-09T10:18:32.797Z",
  };

  assert.equal(getVisibleEnebaOffers(data, "all").length, 2);
  assert.equal(getVisibleEnebaOffers(data, "steam").length, 1);
  assert.equal(selectPrimaryEnebaOffer(data, "all")?.slug, epicListing.slug);
  assert.equal(selectPrimaryEnebaOffer(data, "steam")?.slug, steamListing.slug);
  assert.equal(selectPrimaryEnebaOffer(data, "gog"), null);

  assert.deepEqual(getLowestEnebaPrice(getVisibleEnebaOffers(data, "all")), {
    amount: 18.5,
    currency: "EUR",
  });
});

test("resolveActivationCountryLabel resolves region names safely", () => {
  assert.equal(resolveActivationCountryLabel("US", "en-US"), "United States");
  assert.equal(resolveActivationCountryLabel("ES", "en-US"), "Spain");
});

test("shouldConfirmNonEpicEnebaListing prompts only for non-epic platforms unless dismissed", () => {
  assert.equal(shouldConfirmNonEpicEnebaListing("epic", false), false);
  assert.equal(shouldConfirmNonEpicEnebaListing("epic", true), false);
  assert.equal(shouldConfirmNonEpicEnebaListing("steam", false), true);
  assert.equal(shouldConfirmNonEpicEnebaListing("windows", false), true);
  assert.equal(shouldConfirmNonEpicEnebaListing("steam", true), false);
});

test("computeEnebaSavingsPercent calculates exact savings only for matching currencies when Eneba is cheaper", () => {
  assert.equal(computeEnebaSavingsPercent(7.2, "EUR", 19.99, "EUR"), 64);
  assert.equal(computeEnebaSavingsPercent(10.86, "usd", 19.99, "USD"), 46);
  assert.equal(computeEnebaSavingsPercent(25, "EUR", 19.99, "EUR"), null);
  assert.equal(computeEnebaSavingsPercent(19.99, "EUR", 19.99, "EUR"), null);
  assert.equal(computeEnebaSavingsPercent(7.2, "EUR", 0, "EUR"), null);
  assert.equal(computeEnebaSavingsPercent(7.2, "EUR", 19.99, "USD"), null);
  assert.equal(computeEnebaSavingsPercent(null, "EUR", 19.99, "EUR"), null);
});
