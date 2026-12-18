import assert from "node:assert/strict";
import test from "node:test";
import {
  ACTIVE_ENEBA_PROMO,
  EPIC_CREATOR_CODE_ID,
  buildEpicCreatorReferralUrl,
  formatEnebaPrice,
  formatEnebaRegion,
  getActiveEnebaPromo,
  getEnebaPlatformDisplayName,
  getLowestEnebaPrice,
  getVisibleEnebaOffers,
  isEpicStoreCheaperThanEneba,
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

test("selectPrimaryEnebaOffer picks cheapest listing within the preferred platform pool", () => {
  const epicGlobal = makeListing({
    slug: "epic-chivalry-2-global",
    title: "Chivalry II Epic Games Key GLOBAL",
    platform: "epic",
    platformLabel: "Epic Games",
    region: "global",
    priceAmount: 5.54,
  });
  const epicEurope = makeListing({
    slug: "epic-chivalry-2-europe",
    title: "Chivalry II Epic Games Key EUROPE",
    platform: "epic",
    platformLabel: "Epic Games",
    region: "europe",
    activatableCountries: ["ES", "DE", "FR"],
    priceAmount: 5.27,
  });
  const steamGlobal = makeListing({
    slug: "steam-chivalry-2-global",
    title: "Chivalry 2 Steam Key GLOBAL",
    platform: "steam",
    platformLabel: "Steam",
    region: "global",
    priceAmount: 3.57,
  });

  const mixedData: OfferEnebaData = {
    offerId: "offer-chivalry",
    available: true,
    country: "ES",
    edition: "standard",
    matchMethod: "exact_publisher",
    confidence: 0.98,
    availablePlatforms: ["epic", "steam"],
    lowestPriceEur: 3.57,
    bestOffer: epicGlobal,
    offers: [epicGlobal, epicEurope, steamGlobal],
    updatedAt: "2026-12-09T12:00:00.000Z",
  };

  // All prefers Epic pool and picks the cheapest Epic offer (5.27), never the 3.57 Steam price
  assert.equal(selectPrimaryEnebaOffer(mixedData, "all")?.slug, epicEurope.slug);
  assert.equal(selectPrimaryEnebaOffer(mixedData, "epic")?.slug, epicEurope.slug);
  assert.equal(selectPrimaryEnebaOffer(mixedData, "steam")?.slug, steamGlobal.slug);

  // When no Epic offer exists, All picks the cheapest listing across remaining platforms
  const steamWindowsData: OfferEnebaData = {
    ...mixedData,
    availablePlatforms: ["windows", "steam"],
    bestOffer: makeListing({
      slug: "windows-chivalry-2",
      platform: "windows",
      platformLabel: "Microsoft Store",
      priceAmount: 9.99,
    }),
    offers: [
      makeListing({
        slug: "windows-chivalry-2",
        platform: "windows",
        platformLabel: "Microsoft Store",
        priceAmount: 9.99,
      }),
      steamGlobal,
    ],
  };

  assert.equal(selectPrimaryEnebaOffer(steamWindowsData, "all")?.slug, steamGlobal.slug);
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

test("buildEpicCreatorReferralUrl resolves slugs, bundles, attribution params, and unavailable states", () => {
  const nowMs = Date.parse("2026-12-10T12:00:00Z");

  assert.equal(
    buildEpicCreatorReferralUrl(
      {
        namespace: "ns-alan",
        offerType: "BASE_GAME",
        customAttributes: { "com.epicgames.app.productSlug": { value: "alan-wake-2-pp" } },
      },
      nowMs,
    ),
    `https://store.epicgames.com/product/alan-wake-2?utm_source=egdata.app&epic_creator_id=${EPIC_CREATOR_CODE_ID}&epic_game_id=ns-alan`,
  );

  assert.equal(
    buildEpicCreatorReferralUrl(
      {
        namespace: "ns-bundle",
        offerType: "DYNAMIC_BUNDLE",
        offerMappings: [{ pageSlug: "chivalry-trilogy" }],
      },
      nowMs,
    ),
    `https://store.epicgames.com/bundles/chivalry-trilogy?utm_source=egdata.app&epic_creator_id=${EPIC_CREATOR_CODE_ID}&epic_game_id=ns-bundle`,
  );

  assert.equal(
    buildEpicCreatorReferralUrl(
      {
        namespace: "ns-dlc",
        offerType: "DLC",
        urlSlug: "/game-dlc-pack",
        expiryDate: "2026-12-15T00:00:00Z",
      },
      nowMs,
    ),
    `https://store.epicgames.com/product/game-dlc-pack?utm_source=egdata.app&epic_creator_id=${EPIC_CREATOR_CODE_ID}&epic_game_id=ns-dlc`,
  );

  assert.equal(
    buildEpicCreatorReferralUrl({ namespace: "ue", urlSlug: "unreal-asset" }, nowMs),
    null,
  );
  assert.equal(
    buildEpicCreatorReferralUrl(
      { namespace: "ns-code", isCodeRedemptionOnly: true, urlSlug: "code-only" },
      nowMs,
    ),
    null,
  );
  assert.equal(
    buildEpicCreatorReferralUrl(
      { namespace: "ns-exp", urlSlug: "expired-offer", expiryDate: "2026-12-01T00:00:00Z" },
      nowMs,
    ),
    null,
  );
});

test("isEpicStoreCheaperThanEneba compares matching currencies and treats free EGS as cheaper", () => {
  assert.equal(isEpicStoreCheaperThanEneba(9.99, "EUR", 14.99, "EUR"), true);
  assert.equal(isEpicStoreCheaperThanEneba(14.99, "USD", 14.99, "usd"), false);
  assert.equal(isEpicStoreCheaperThanEneba(19.99, "EUR", 14.99, "EUR"), false);
  assert.equal(isEpicStoreCheaperThanEneba(0, "USD", 4.99, "EUR"), true);
  assert.equal(isEpicStoreCheaperThanEneba(0, "USD", 0, "EUR"), false);
  assert.equal(isEpicStoreCheaperThanEneba(9.99, "USD", 14.99, "EUR"), false);
  assert.equal(isEpicStoreCheaperThanEneba(null, "EUR", 14.99, "EUR"), false);
});

test("getActiveEnebaPromo returns HOHOHO12 before expiry and null at/after expiry", () => {
  assert.equal(ACTIVE_ENEBA_PROMO.code, "HOHOHO12");
  assert.equal(ACTIVE_ENEBA_PROMO.discountPercent, 12);
  assert.equal(ACTIVE_ENEBA_PROMO.expiresAt, "2026-12-21T14:00:00Z");

  assert.deepEqual(getActiveEnebaPromo(new Date("2026-12-18T12:00:00Z")), ACTIVE_ENEBA_PROMO);
  assert.deepEqual(getActiveEnebaPromo(new Date("2026-12-21T13:59:59Z")), ACTIVE_ENEBA_PROMO);
  assert.equal(getActiveEnebaPromo(new Date("2026-12-21T14:00:00Z")), null);
  assert.equal(getActiveEnebaPromo(new Date("2026-12-22T00:00:00Z")), null);
});
