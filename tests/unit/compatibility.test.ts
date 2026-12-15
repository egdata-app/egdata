import assert from "node:assert/strict";
import test from "node:test";
import {
  cleanPcGamingWikiList,
  extractPcGamingWikiCloudSaveItems,
  extractPcGamingWikiInputItems,
  extractPcGamingWikiNetworkItems,
  extractPcGamingWikiVideoItems,
  formatGeForceNowOsTypes,
  getGeForceNowUrl,
  getProtonDbUrl,
  getSteamStoreUrl,
  hasGeForceNowSignal,
  hasPcGamingWikiData,
  hasPlayabilityCompatibility,
  hasProtonDbSignal,
  hasSteamDeckSignal,
  normalizePcGamingWikiValue,
  normalizeProtonDbTier,
  normalizeSteamDeckCategory,
} from "../../src/lib/compatibility.ts";
import type {
  OfferCompatibility,
  OfferGeForceNow,
  OfferPcGamingWiki,
  OfferProtonDb,
  OfferSteamDeck,
} from "../../src/types/compatibility.ts";

function makeGeForceNow(overrides: Partial<OfferGeForceNow> = {}): OfferGeForceNow {
  return {
    available: true,
    status: "AVAILABLE",
    gfnAppId: "100123456",
    gfnTitle: "Cyberpunk 2077",
    gfnVariantId: null,
    osTypes: ["WINDOWS", "MACOS"],
    availableStores: ["EPIC"],
    matchMethod: "title",
    confidence: 0.99,
    lastSeenAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeProtonDb(overrides: Partial<OfferProtonDb> = {}): OfferProtonDb {
  return {
    tier: "gold",
    trendingTier: "platinum",
    bestReportedTier: "platinum",
    score: 0.82,
    confidence: "strong",
    total: 420,
    fetchedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeSteamDeck(overrides: Partial<OfferSteamDeck> = {}): OfferSteamDeck {
  return {
    category: 3,
    categoryLabel: "verified",
    steamosCategory: 3,
    machineCategory: null,
    frameCategory: null,
    items: [],
    fetchedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makePcGamingWiki(overrides: Partial<OfferPcGamingWiki> = {}): OfferPcGamingWiki {
  return {
    pageId: 12345,
    pageTitle: "Test Game",
    pageUrl: "https://www.pcgamingwiki.com/wiki/Test_Game",
    availableOnEgs: true,
    drm: [],
    engines: [],
    video: {
      widescreen: null,
      multimonitor: null,
      ultrawide: null,
      fourK: null,
      fov: null,
      windowed: null,
      borderless: null,
      anisotropic: null,
      antialiasing: null,
      upscaling: null,
      frameRate: null,
      vsync: null,
      hdr: null,
      rayTracing: null,
      colorBlind: null,
    },
    input: {
      keyRemapping: null,
      mouseAcceleration: null,
      mouseSensitivity: null,
      controllerSupport: null,
      fullController: null,
      controllerRemapping: null,
      xinput: null,
      dualshock4: null,
      dualsense: null,
      hapticFeedback: null,
      adaptiveTriggers: null,
    },
    network: {
      crossplay: null,
      localPlayers: null,
      lanPlayers: null,
      onlinePlayers: null,
      matchmaking: null,
      p2p: null,
      dedicatedServers: null,
    },
    cloudSaves: {
      epicGamesLauncher: null,
      steam: null,
    },
    fetchedAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeCompatibility(overrides: Partial<OfferCompatibility> = {}): OfferCompatibility {
  return {
    offerId: "offer-1",
    steamAppId: 1091500,
    geforceNow: null,
    protondb: null,
    steamDeck: null,
    pcgamingwiki: null,
    ...overrides,
  };
}

test("GeForce NOW signal detection, URL generation, and OS formatting", () => {
  assert.equal(hasGeForceNowSignal(null), false);
  assert.equal(hasGeForceNowSignal(makeGeForceNow({ available: false })), false);
  assert.equal(hasGeForceNowSignal(makeGeForceNow({ available: true })), true);

  assert.equal(
    getGeForceNowUrl(makeGeForceNow({ gfnAppId: "100999" })),
    "https://play.geforcenow.com/mall/#/deeplink?game-id=100999",
  );
  assert.equal(
    getGeForceNowUrl(makeGeForceNow({ gfnAppId: "   " })),
    "https://www.nvidia.com/en-us/geforce-now/games/",
  );

  assert.deepEqual(
    formatGeForceNowOsTypes(["WINDOWS", "macos", "Windows", "CHROMEOS", "  ", "CustomOS"]),
    ["Windows", "macOS", "ChromeOS", "CustomOS"],
  );
});

test("ProtonDB tier normalization and URL generation", () => {
  assert.equal(normalizeProtonDbTier("Platinum"), "platinum");
  assert.equal(normalizeProtonDbTier(" gold "), "gold");
  assert.equal(normalizeProtonDbTier("silver"), "silver");
  assert.equal(normalizeProtonDbTier("bronze"), "bronze");
  assert.equal(normalizeProtonDbTier("borked"), "borked");
  assert.equal(normalizeProtonDbTier("native"), "native");
  assert.equal(normalizeProtonDbTier("pending"), null);
  assert.equal(normalizeProtonDbTier("unknown"), null);
  assert.equal(normalizeProtonDbTier(null), null);

  assert.equal(hasProtonDbSignal(makeProtonDb({ tier: "pending" })), false);
  assert.equal(hasProtonDbSignal(makeProtonDb({ tier: "gold" })), true);

  assert.equal(getProtonDbUrl(1091500), "https://www.protondb.com/app/1091500");
  assert.equal(getProtonDbUrl(0), null);
  assert.equal(getProtonDbUrl(null), null);
});

test("Steam Deck category normalization and URL generation", () => {
  assert.equal(normalizeSteamDeckCategory(makeSteamDeck({ category: 3, categoryLabel: "verified" })), "verified");
  assert.equal(normalizeSteamDeckCategory(makeSteamDeck({ category: 2, categoryLabel: "Playable" })), "playable");
  assert.equal(
    normalizeSteamDeckCategory(makeSteamDeck({ category: 1, categoryLabel: "unsupported" })),
    "unsupported",
  );
  assert.equal(normalizeSteamDeckCategory(makeSteamDeck({ category: 0, categoryLabel: "unknown" })), null);
  assert.equal(normalizeSteamDeckCategory(makeSteamDeck({ category: 3, categoryLabel: "" })), "verified");
  assert.equal(normalizeSteamDeckCategory(makeSteamDeck({ category: 2, categoryLabel: "" })), "playable");
  assert.equal(normalizeSteamDeckCategory(makeSteamDeck({ category: 1, categoryLabel: "" })), "unsupported");

  assert.equal(hasSteamDeckSignal(makeSteamDeck({ category: 0, categoryLabel: "unknown" })), false);
  assert.equal(hasSteamDeckSignal(makeSteamDeck({ category: 2, categoryLabel: "playable" })), true);

  assert.equal(getSteamStoreUrl(1091500), "https://store.steampowered.com/app/1091500");
  assert.equal(getSteamStoreUrl(-1), null);
  assert.equal(getSteamStoreUrl(null), null);
});

test("hasPlayabilityCompatibility requires at least one meaningful signal", () => {
  assert.equal(hasPlayabilityCompatibility(null), false);
  assert.equal(hasPlayabilityCompatibility(makeCompatibility()), false);
  assert.equal(
    hasPlayabilityCompatibility(
      makeCompatibility({
        geforceNow: makeGeForceNow({ available: false }),
        protondb: makeProtonDb({ tier: "pending" }),
        steamDeck: makeSteamDeck({ category: 0, categoryLabel: "unknown" }),
      }),
    ),
    false,
  );
  assert.equal(
    hasPlayabilityCompatibility(makeCompatibility({ geforceNow: makeGeForceNow({ available: true }) })),
    true,
  );
  assert.equal(
    hasPlayabilityCompatibility(makeCompatibility({ protondb: makeProtonDb({ tier: "silver" }) })),
    true,
  );
  assert.equal(
    hasPlayabilityCompatibility(makeCompatibility({ steamDeck: makeSteamDeck({ categoryLabel: "playable" }) })),
    true,
  );
});

test("PCGamingWiki value normalization filters empty/unknown/n/a and categorizes statuses", () => {
  assert.equal(normalizePcGamingWikiValue(null), null);
  assert.equal(normalizePcGamingWikiValue(""), null);
  assert.equal(normalizePcGamingWikiValue("   "), null);
  assert.equal(normalizePcGamingWikiValue("unknown"), null);
  assert.equal(normalizePcGamingWikiValue("Unknown"), null);
  assert.equal(normalizePcGamingWikiValue("n/a"), null);
  assert.equal(normalizePcGamingWikiValue("N/A"), null);
  assert.equal(normalizePcGamingWikiValue("none"), null);

  assert.deepEqual(normalizePcGamingWikiValue("true"), { status: "supported", raw: "true" });
  assert.deepEqual(normalizePcGamingWikiValue("YES"), { status: "supported", raw: "YES" });
  assert.deepEqual(normalizePcGamingWikiValue("false"), { status: "unsupported", raw: "false" });
  assert.deepEqual(normalizePcGamingWikiValue("no"), { status: "unsupported", raw: "no" });
  assert.deepEqual(normalizePcGamingWikiValue("limited"), { status: "limited", raw: "limited" });
  assert.deepEqual(normalizePcGamingWikiValue("hackable"), { status: "hackable", raw: "hackable" });
  assert.deepEqual(normalizePcGamingWikiValue("2-4"), {
    status: "value",
    raw: "2-4",
    displayValue: "2-4",
  });
});

test("PCGamingWiki list cleaning, section extraction, and hasPcGamingWikiData", () => {
  assert.deepEqual(cleanPcGamingWikiList(["Denuvo", "unknown", "n/a", "denuvo", "Epic Games"]), [
    "Denuvo",
    "Epic Games",
  ]);

  assert.equal(hasPcGamingWikiData(null), false);
  assert.equal(hasPcGamingWikiData(makePcGamingWiki()), false);
  assert.equal(
    hasPcGamingWikiData(
      makePcGamingWiki({
        drm: ["unknown", "n/a"],
        video: {
          ...makePcGamingWiki().video,
          hdr: "unknown",
          rayTracing: "n/a",
        },
      }),
    ),
    false,
  );

  const rich = makePcGamingWiki({
    drm: ["Epic Games"],
    engines: ["Unreal Engine 5"],
    cloudSaves: { epicGamesLauncher: "true", steam: "unknown" },
    video: {
      ...makePcGamingWiki().video,
      ultrawide: "true",
      hdr: "limited",
      fov: "hackable",
      frameRate: "120 FPS+",
      rayTracing: "false",
      colorBlind: "unknown",
    },
    input: {
      ...makePcGamingWiki().input,
      dualsense: "true",
      adaptiveTriggers: "n/a",
    },
    network: {
      ...makePcGamingWiki().network,
      crossplay: "true",
      onlinePlayers: "2-4",
    },
  });

  assert.equal(hasPcGamingWikiData(rich), true);
  assert.deepEqual(
    extractPcGamingWikiCloudSaveItems(rich.cloudSaves).map((item) => [item.key, item.value.status]),
    [["epicGamesLauncher", "supported"]],
  );
  assert.deepEqual(
    extractPcGamingWikiVideoItems(rich.video).map((item) => [item.key, item.value.status]),
    [
      ["ultrawide", "supported"],
      ["fov", "hackable"],
      ["frameRate", "value"],
      ["hdr", "limited"],
      ["rayTracing", "unsupported"],
    ],
  );
  assert.deepEqual(
    extractPcGamingWikiInputItems(rich.input).map((item) => [item.key, item.value.status]),
    [["dualsense", "supported"]],
  );
  assert.deepEqual(
    extractPcGamingWikiNetworkItems(rich.network).map((item) => [item.key, item.value.status]),
    [
      ["crossplay", "supported"],
      ["onlinePlayers", "value"],
    ],
  );
});
