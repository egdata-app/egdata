import assert from "node:assert/strict";
import test from "node:test";
import {
  computeFranchiseSummary,
  computeOfferVariantTags,
  filterAndSortFranchiseOffers,
  getDuplicateTitleOfferIds,
  getOfferCategory,
  getOfferPricingState,
  groupFranchiseOffersByNamespace,
  isOfferExpired,
  pickFranchiseHeroImage,
} from "../../src/lib/franchise-offers.ts";
import type { Price } from "../../src/types/price.ts";
import type { SingleOffer } from "../../src/types/single-offer.ts";

const NOW = new Date("2026-12-11T10:00:00.000Z");

function makePrice(
  overrides: Partial<{
    originalPrice: number;
    discountPrice: number;
    discount: number;
    currencyCode: string;
    region: string;
    basePayoutPrice: number;
  }> = {},
): Price {
  const originalPrice = overrides.originalPrice ?? 2999;
  const discountPrice = overrides.discountPrice ?? originalPrice;
  const discount = overrides.discount ?? Math.max(0, originalPrice - discountPrice);

  return {
    country: "US",
    region: overrides.region ?? "US",
    namespace: "ns-1",
    offerId: "offer-1",
    price: {
      currencyCode: overrides.currencyCode ?? "USD",
      discount,
      discountPrice,
      originalPrice,
      basePayoutCurrencyCode: "USD",
      basePayoutPrice: overrides.basePayoutPrice ?? discountPrice,
      payoutCurrencyExchangeRate: 1,
    },
    appliedRules: [],
    updatedAt: "2026-12-10T00:00:00.000Z",
  };
}

function makeOffer(overrides: Partial<SingleOffer> = {}): SingleOffer {
  return {
    _id: "mongo-1",
    id: "offer-1",
    namespace: "ns-1",
    title: "Subnautica",
    description: "",
    longDescription: null,
    offerType: "BASE_GAME",
    effectiveDate: "2018-01-23T00:00:00.000Z",
    expiryDate: null,
    creationDate: "2018-01-23T00:00:00.000Z",
    lastModifiedDate: "2026-12-01T00:00:00.000Z",
    isCodeRedemptionOnly: false,
    keyImages: [],
    seller: { id: "seller-1", name: "Unknown Worlds Entertainment" },
    productSlug: null,
    urlSlug: null,
    url: null,
    tags: [],
    items: [],
    customAttributes: {},
    categories: [],
    developerDisplayName: null,
    publisherDisplayName: null,
    prePurchase: null,
    releaseDate: "2018-01-23T00:00:00.000Z",
    pcReleaseDate: null,
    viewableDate: "2018-01-23T00:00:00.000Z",
    countriesBlacklist: null,
    countriesWhitelist: null,
    refundType: "SELF_REFUNDABLE",
    offerMappings: null,
    price: makePrice(),
    giveaway: null,
    ...overrides,
  };
}

test("getOfferCategory classifies Epic offer types into franchise buckets", () => {
  assert.equal(getOfferCategory("BASE_GAME"), "games");
  assert.equal(getOfferCategory("EDITION"), "editions");
  assert.equal(getOfferCategory("BUNDLE"), "editions");
  assert.equal(getOfferCategory("DYNAMIC_BUNDLE"), "editions");
  assert.equal(getOfferCategory("Bundle"), "editions");
  assert.equal(getOfferCategory("DLC"), "addons");
  assert.equal(getOfferCategory("ADD_ON"), "addons");
  assert.equal(getOfferCategory("SEASON"), "addons");
  assert.equal(getOfferCategory("PASS"), "addons");
  assert.equal(getOfferCategory("DIGITAL_EXTRA"), "extras");
  assert.equal(getOfferCategory("UNKNOWN"), "extras");
  assert.equal(getOfferCategory(null), "extras");
});

test("getOfferPricingState computes discounts, free offers, placeholder dates, and placeholder prices", () => {
  const discounted = getOfferPricingState(
    makeOffer({
      price: makePrice({ originalPrice: 2999, discountPrice: 749 }),
    }),
    NOW,
  );
  assert.equal(discounted.hasDiscount, true);
  assert.equal(discounted.discountPercent, 75);
  assert.equal(discounted.currentAmount, 7.49);
  assert.equal(discounted.originalAmount, 29.99);
  assert.equal(discounted.isReleased, true);
  assert.equal(discounted.releaseYear, 2018);

  const freeOffer = getOfferPricingState(
    makeOffer({
      price: makePrice({ originalPrice: 0, discountPrice: 0 }),
    }),
    NOW,
  );
  assert.equal(freeOffer.isFree, true);
  assert.equal(freeOffer.hasDiscount, false);
  assert.equal(freeOffer.currentAmount, 0);

  const placeholderDateOffer = getOfferPricingState(
    makeOffer({
      releaseDate: "2099-01-01T00:00:00.000Z",
      prePurchase: false,
      price: makePrice({ originalPrice: 19999, discountPrice: 19999 }),
    }),
    NOW,
  );
  assert.equal(placeholderDateOffer.releaseTimestamp, null);
  assert.equal(placeholderDateOffer.releaseYear, null);
  assert.equal(placeholderDateOffer.isUpcoming, true);
  assert.equal(placeholderDateOffer.hasPlaceholderPrice, true);
  assert.equal(placeholderDateOffer.currentAmount, null);
});

test("getDuplicateTitleOfferIds flags duplicate titles regardless of casing or whitespace", () => {
  const offers = [
    makeOffer({ id: "sub2-a", title: "Subnautica 2" }),
    makeOffer({ id: "sub2-b", title: " subnautica 2 " }),
    makeOffer({ id: "sub1", title: "Subnautica" }),
  ];

  const duplicates = getDuplicateTitleOfferIds(offers);
  assert.equal(duplicates.has("sub2-a"), true);
  assert.equal(duplicates.has("sub2-b"), true);
  assert.equal(duplicates.has("sub1"), false);
});

test("pickFranchiseHeroImage prefers released BASE_GAME wide images and skips placeholders", () => {
  const offers = [
    makeOffer({
      id: "dlc-1",
      offerType: "DLC",
      keyImages: [{ type: "DieselGameBoxWide", url: "https://cdn.example.com/dlc.jpg", md5: "1" }],
    }),
    makeOffer({
      id: "upcoming-base",
      offerType: "BASE_GAME",
      releaseDate: "2027-06-01T00:00:00.000Z",
      keyImages: [
        { type: "DieselStoreFrontWide", url: "https://cdn.example.com/upcoming.jpg", md5: "2" },
      ],
    }),
    makeOffer({
      id: "released-base",
      offerType: "BASE_GAME",
      releaseDate: "2018-01-23T00:00:00.000Z",
      keyImages: [
        { type: "OfferImageWide", url: "https://cdn.example.com/released.jpg", md5: "3" },
      ],
    }),
  ];

  assert.deepEqual(pickFranchiseHeroImage(offers, NOW), {
    url: "https://cdn.example.com/released.jpg",
    alt: "Subnautica",
  });

  const noImages = [makeOffer({ keyImages: [] })];
  assert.equal(pickFranchiseHeroImage(noImages, NOW), null);
});

test("computeFranchiseSummary aggregates counts, discounts, lowest paid price, and unique sellers", () => {
  const offers = [
    makeOffer({
      id: "1",
      title: "Subnautica 2",
      offerType: "BASE_GAME",
      releaseDate: "2099-01-01T00:00:00.000Z",
      seller: { id: "krafton", name: "KRAFTON, Inc." },
      price: makePrice({ originalPrice: 2999, discountPrice: 2999 }),
    }),
    makeOffer({
      id: "2",
      title: "Subnautica 2",
      offerType: "BASE_GAME",
      releaseDate: "2099-01-01T00:00:00.000Z",
      seller: { id: "krafton", name: "KRAFTON, Inc." },
      price: makePrice({ originalPrice: 2999, discountPrice: 2999 }),
    }),
    makeOffer({
      id: "3",
      title: "Subnautica",
      offerType: "BASE_GAME",
      releaseDate: "2018-01-23T00:00:00.000Z",
      seller: { id: "uwe", name: "Unknown Worlds Entertainment" },
      price: makePrice({ originalPrice: 2999, discountPrice: 749 }),
    }),
    makeOffer({
      id: "4",
      title: "Subnautica Soundtrack",
      offerType: "DIGITAL_EXTRA",
      releaseDate: "2019-01-01T00:00:00.000Z",
      seller: { id: "uwe", name: "Unknown Worlds Entertainment" },
      price: makePrice({ originalPrice: 0, discountPrice: 0 }),
    }),
  ];

  const summary = computeFranchiseSummary(offers, NOW);
  assert.deepEqual(summary.categoryCounts, {
    games: 3,
    editions: 0,
    addons: 0,
    extras: 1,
  });
  assert.deepEqual(summary.nonEmptyCategories, ["games", "extras"]);
  assert.equal(summary.onSaleCount, 1);
  assert.equal(summary.maxDiscountPercent, 75);
  assert.deepEqual(summary.lowestPaidPrice, { amount: 7.49, currencyCode: "USD" });
  assert.equal(summary.hasFreeOffer, true);
  assert.deepEqual(summary.uniqueSellers, [
    { id: "krafton", name: "KRAFTON, Inc." },
    { id: "uwe", name: "Unknown Worlds Entertainment" },
  ]);
});

test("filterAndSortFranchiseOffers filters and pushes missing dates/prices to the end", () => {
  const offers = [
    makeOffer({
      id: "upcoming-placeholder",
      title: "Alpha Upcoming",
      offerType: "BASE_GAME",
      releaseDate: "2099-01-01T00:00:00.000Z",
      price: makePrice({ originalPrice: 19999, discountPrice: 19999 }),
    }),
    makeOffer({
      id: "dlc-sale",
      title: "Zeta DLC",
      offerType: "DLC",
      releaseDate: "2022-05-01T00:00:00.000Z",
      seller: { id: "s2", name: "Studio Beta" },
      price: makePrice({ originalPrice: 1999, discountPrice: 999 }),
    }),
    makeOffer({
      id: "base-old",
      title: "Classic Base",
      offerType: "BASE_GAME",
      releaseDate: "2018-01-23T00:00:00.000Z",
      price: makePrice({ originalPrice: 2999, discountPrice: 749 }),
    }),
  ];

  const addonsOnly = filterAndSortFranchiseOffers(
    offers,
    { category: "addons", onSaleOnly: false, searchQuery: "", sortBy: "default" },
    NOW,
  );
  assert.deepEqual(
    addonsOnly.map((o) => o.id),
    ["dlc-sale"],
  );

  const onSaleByDiscount = filterAndSortFranchiseOffers(
    offers,
    { category: "all", onSaleOnly: true, searchQuery: "", sortBy: "discount-desc" },
    NOW,
  );
  assert.deepEqual(
    onSaleByDiscount.map((o) => o.id),
    ["base-old", "dlc-sale"],
  );

  const byReleaseDesc = filterAndSortFranchiseOffers(
    offers,
    { category: "all", onSaleOnly: false, searchQuery: "", sortBy: "release-desc" },
    NOW,
  );
  assert.deepEqual(
    byReleaseDesc.map((o) => o.id),
    ["dlc-sale", "base-old", "upcoming-placeholder"],
  );

  const byPriceAsc = filterAndSortFranchiseOffers(
    offers,
    { category: "all", onSaleOnly: false, searchQuery: "", sortBy: "price-asc" },
    NOW,
  );
  assert.deepEqual(
    byPriceAsc.map((o) => o.id),
    ["base-old", "dlc-sale", "upcoming-placeholder"],
  );

  const bySellerQuery = filterAndSortFranchiseOffers(
    offers,
    { category: "all", onSaleOnly: false, searchQuery: "beta", sortBy: "default" },
    NOW,
  );
  assert.deepEqual(
    bySellerQuery.map((o) => o.id),
    ["dlc-sale"],
  );
});

test("isOfferExpired parses expiryDate and ignores placeholder years >= 2090", () => {
  assert.equal(isOfferExpired(makeOffer({ expiryDate: null }), NOW), false);
  assert.equal(isOfferExpired(makeOffer({ expiryDate: "2099-12-31T23:59:59.000Z" }), NOW), false);
  assert.equal(isOfferExpired(makeOffer({ expiryDate: "2026-12-11T10:00:00.000Z" }), NOW), true);
  assert.equal(isOfferExpired(makeOffer({ expiryDate: "2026-12-12T00:00:00.000Z" }), NOW), false);
  assert.equal(isOfferExpired(makeOffer({ expiryDate: "not-a-date" }), NOW), false);
});

test("groupFranchiseOffersByNamespace picks active Subnautica 2 release over expired prePurchase", () => {
  const expiredPrePurchase = makeOffer({
    id: "sub2-prepurchase",
    namespace: "ns-sub2",
    title: "Subnautica 2",
    offerType: "BASE_GAME",
    prePurchase: true,
    expiryDate: "2026-11-01T00:00:00.000Z",
    releaseDate: "2026-06-01T00:00:00.000Z",
  });
  const activeRelease = makeOffer({
    id: "sub2-active",
    namespace: "ns-sub2",
    title: "Subnautica 2",
    offerType: "BASE_GAME",
    prePurchase: false,
    expiryDate: null,
    releaseDate: "2026-12-01T00:00:00.000Z",
  });

  const groups = groupFranchiseOffersByNamespace([expiredPrePurchase, activeRelease], NOW);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].key, "ns-sub2");
  assert.equal(groups[0].primary.id, "sub2-active");
  assert.deepEqual(groups[0].primaryTags, []);
  assert.equal(groups[0].variants.length, 1);
  assert.equal(groups[0].variants[0].offer.id, "sub2-prepurchase");
  assert.deepEqual(groups[0].variants[0].tags, [{ kind: "pre-purchase" }, { kind: "expired" }]);
});

test("groupFranchiseOffersByNamespace differentiates multi-platform offers (Fall Guys Windows/Android/iOS)", () => {
  const androidOffer = makeOffer({
    id: "fg-android",
    namespace: "ns-fallguys",
    title: "Fall Guys",
    tags: [{ id: "39071", name: "Android" }],
  });
  const iosOffer = makeOffer({
    id: "fg-ios",
    namespace: "ns-fallguys",
    title: "Fall Guys",
    tags: [{ id: "39070", name: "iOS" }],
  });
  const windowsOffer = makeOffer({
    id: "fg-windows",
    namespace: "ns-fallguys",
    title: "Fall Guys",
    tags: [{ id: "9547", name: "Windows" }],
  });

  const groups = groupFranchiseOffersByNamespace([androidOffer, iosOffer, windowsOffer], NOW);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].primary.id, "fg-windows");
  assert.deepEqual(groups[0].primaryTags, [{ kind: "platform", platform: "Windows" }]);
  assert.deepEqual(
    groups[0].variants.map((v) => ({ id: v.offer.id, tags: v.tags })),
    [
      { id: "fg-android", tags: [{ kind: "platform", platform: "Android" }] },
      { id: "fg-ios", tags: [{ kind: "platform", platform: "iOS" }] },
    ],
  );
});

test("groupFranchiseOffersByNamespace tags region whitelist and blacklist differences", () => {
  const globalOffer = makeOffer({
    id: "global-offer",
    namespace: "ns-region",
    title: "Regional Game",
    countriesWhitelist: null,
    countriesBlacklist: null,
  });
  const jpKrOffer = makeOffer({
    id: "jpkr-offer",
    namespace: "ns-region",
    title: "Regional Game",
    countriesWhitelist: ["JP", "KR"],
    countriesBlacklist: null,
  });
  const blacklistedOffer = makeOffer({
    id: "blacklist-offer",
    namespace: "ns-region",
    title: "Regional Game",
    countriesWhitelist: null,
    countriesBlacklist: ["CN", "DE"],
  });

  const groups = groupFranchiseOffersByNamespace([jpKrOffer, blacklistedOffer, globalOffer], NOW);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].primary.id, "global-offer");
  assert.deepEqual(groups[0].primaryTags, []);
  assert.deepEqual(
    groups[0].variants.map((v) => ({ id: v.offer.id, tags: v.tags })),
    [
      {
        id: "blacklist-offer",
        tags: [{ kind: "region", mode: "blacklist", countries: ["CN", "DE"] }],
      },
      {
        id: "jpkr-offer",
        tags: [{ kind: "region", mode: "whitelist", countries: ["JP", "KR"] }],
      },
    ],
  );
});

test("groupFranchiseOffersByNamespace tags code-only, edition, and giveaway variants in same namespace", () => {
  const baseOffer = makeOffer({
    id: "base-1",
    namespace: "ns-mix",
    title: "Epic Game",
    offerType: "BASE_GAME",
    isCodeRedemptionOnly: false,
  });
  const codeOnlyOffer = makeOffer({
    id: "code-1",
    namespace: "ns-mix",
    title: "Epic Game",
    offerType: "BASE_GAME",
    isCodeRedemptionOnly: true,
  });
  const editionOffer = makeOffer({
    id: "edition-1",
    namespace: "ns-mix",
    title: "Epic Game Deluxe Edition",
    offerType: "EDITION",
    isCodeRedemptionOnly: false,
    giveaway: {
      id: "gw-1",
      namespace: "ns-mix",
      startDate: "2026-12-10T00:00:00.000Z",
      endDate: "2026-12-17T00:00:00.000Z",
    },
  });

  const groups = groupFranchiseOffersByNamespace([editionOffer, codeOnlyOffer, baseOffer], NOW);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].primary.id, "base-1");
  assert.deepEqual(groups[0].primaryTags, []);
  assert.deepEqual(
    groups[0].variants.map((v) => ({ id: v.offer.id, tags: v.tags })),
    [
      { id: "code-1", tags: [{ kind: "code-only" }] },
      {
        id: "edition-1",
        tags: [{ kind: "edition", offerType: "EDITION" }, { kind: "giveaway" }],
      },
    ],
  );
});

test("computeOfferVariantTags falls back to short offer-id only for identical-title variants with no other tags", () => {
  const offerA = makeOffer({
    id: "aaa111222333",
    namespace: "ns-dup",
    title: "Identical Game",
  });
  const offerB = makeOffer({
    id: "bbb444555666",
    namespace: "ns-dup",
    title: " identical game ",
  });
  const distinctTitleOffer = makeOffer({
    id: "ccc777888999",
    namespace: "ns-dup",
    title: "Different Title",
  });

  const groups = groupFranchiseOffersByNamespace([offerB, offerA], NOW);
  assert.equal(groups[0].primary.id, "aaa111222333");
  assert.deepEqual(groups[0].primaryTags, []);
  assert.deepEqual(groups[0].variants[0].tags, [{ kind: "offer-id", shortId: "bbb444" }]);

  assert.deepEqual(
    computeOfferVariantTags([offerA, distinctTitleOffer], distinctTitleOffer, offerA, NOW),
    [],
  );
});
