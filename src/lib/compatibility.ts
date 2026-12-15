import type {
  OfferCompatibility,
  OfferGeForceNow,
  OfferPcGamingWiki,
  OfferPcGamingWikiCloudSaves,
  OfferPcGamingWikiInput,
  OfferPcGamingWikiNetwork,
  OfferPcGamingWikiVideo,
  OfferProtonDb,
  OfferSteamDeck,
} from "../types/compatibility.ts";

export type ProtonDbTier = "native" | "platinum" | "gold" | "silver" | "bronze" | "borked";

export type SteamDeckCategory = "verified" | "playable" | "unsupported";

export type PcGamingWikiValueStatus =
  | "supported"
  | "unsupported"
  | "limited"
  | "hackable"
  | "value";

export interface NormalizedPcGamingWikiValue {
  status: PcGamingWikiValueStatus;
  raw: string;
  displayValue?: string;
}

export interface PcGamingWikiSpecItem<K extends string = string> {
  key: K;
  value: NormalizedPcGamingWikiValue;
}

const PROTONDB_TIERS: ReadonlySet<string> = new Set<ProtonDbTier>([
  "native",
  "platinum",
  "gold",
  "silver",
  "bronze",
  "borked",
]);

const STEAM_DECK_CATEGORIES: ReadonlySet<string> = new Set<SteamDeckCategory>([
  "verified",
  "playable",
  "unsupported",
]);

const IGNORED_PCGW_VALUES: ReadonlySet<string> = new Set(["unknown", "n/a", "na", "none", "-"]);

const GFN_OS_LABELS: Record<string, string> = {
  windows: "Windows",
  macos: "macOS",
  osx: "macOS",
  chromeos: "ChromeOS",
  android: "Android",
  ios: "iOS",
  linux: "Linux",
  shield: "SHIELD",
  tv: "TV",
};

export const PCGW_VIDEO_KEYS = [
  "widescreen",
  "ultrawide",
  "multimonitor",
  "fourK",
  "fov",
  "windowed",
  "borderless",
  "frameRate",
  "vsync",
  "hdr",
  "rayTracing",
  "upscaling",
  "antialiasing",
  "anisotropic",
  "colorBlind",
] as const satisfies readonly (keyof OfferPcGamingWikiVideo)[];

export const PCGW_INPUT_KEYS = [
  "keyRemapping",
  "mouseSensitivity",
  "mouseAcceleration",
  "controllerSupport",
  "fullController",
  "controllerRemapping",
  "xinput",
  "dualshock4",
  "dualsense",
  "hapticFeedback",
  "adaptiveTriggers",
] as const satisfies readonly (keyof OfferPcGamingWikiInput)[];

export const PCGW_NETWORK_KEYS = [
  "crossplay",
  "onlinePlayers",
  "localPlayers",
  "lanPlayers",
  "matchmaking",
  "p2p",
  "dedicatedServers",
] as const satisfies readonly (keyof OfferPcGamingWikiNetwork)[];

export const PCGW_CLOUD_SAVES_KEYS = [
  "epicGamesLauncher",
  "steam",
] as const satisfies readonly (keyof OfferPcGamingWikiCloudSaves)[];

export function hasGeForceNowSignal(
  geforceNow: OfferGeForceNow | null | undefined,
): geforceNow is OfferGeForceNow {
  return Boolean(geforceNow && geforceNow.available === true);
}

export function getGeForceNowUrl(geforceNow: OfferGeForceNow): string {
  const appId = geforceNow.gfnAppId?.trim();
  if (appId) {
    return `https://play.geforcenow.com/mall/#/deeplink?game-id=${encodeURIComponent(appId)}`;
  }
  return "https://www.nvidia.com/en-us/geforce-now/games/";
}

export function formatGeForceNowOsTypes(osTypes: readonly string[] | null | undefined): string[] {
  if (!Array.isArray(osTypes) || osTypes.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of osTypes) {
    const trimmed = typeof raw === "string" ? raw.trim() : "";
    if (!trimmed) continue;
    const mapped = GFN_OS_LABELS[trimmed.toLowerCase()] ?? trimmed;
    const dedupeKey = mapped.toLowerCase();
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      result.push(mapped);
    }
  }

  return result;
}

export function normalizeProtonDbTier(tier: string | null | undefined): ProtonDbTier | null {
  if (typeof tier !== "string") return null;
  const normalized = tier.trim().toLowerCase();
  if (PROTONDB_TIERS.has(normalized)) {
    return normalized as ProtonDbTier;
  }
  return null;
}

export function hasProtonDbSignal(
  protondb: OfferProtonDb | null | undefined,
): protondb is OfferProtonDb {
  return normalizeProtonDbTier(protondb?.tier) !== null;
}

export function getProtonDbUrl(steamAppId: number | null | undefined): string | null {
  if (typeof steamAppId !== "number" || !Number.isInteger(steamAppId) || steamAppId <= 0) {
    return null;
  }
  return `https://www.protondb.com/app/${steamAppId}`;
}

export function normalizeSteamDeckCategory(
  steamDeck: OfferSteamDeck | null | undefined,
): SteamDeckCategory | null {
  if (!steamDeck) return null;

  if (typeof steamDeck.categoryLabel === "string") {
    const label = steamDeck.categoryLabel.trim().toLowerCase();
    if (STEAM_DECK_CATEGORIES.has(label)) {
      return label as SteamDeckCategory;
    }
  }

  switch (steamDeck.category) {
    case 3:
      return "verified";
    case 2:
      return "playable";
    case 1:
      return "unsupported";
    default:
      return null;
  }
}

export function hasSteamDeckSignal(
  steamDeck: OfferSteamDeck | null | undefined,
): steamDeck is OfferSteamDeck {
  return normalizeSteamDeckCategory(steamDeck) !== null;
}

export function getSteamStoreUrl(steamAppId: number | null | undefined): string | null {
  if (typeof steamAppId !== "number" || !Number.isInteger(steamAppId) || steamAppId <= 0) {
    return null;
  }
  return `https://store.steampowered.com/app/${steamAppId}`;
}

export function hasPlayabilityCompatibility(
  compatibility: OfferCompatibility | null | undefined,
): compatibility is OfferCompatibility {
  if (!compatibility) return false;
  return (
    hasGeForceNowSignal(compatibility.geforceNow) ||
    hasProtonDbSignal(compatibility.protondb) ||
    hasSteamDeckSignal(compatibility.steamDeck)
  );
}

export function normalizePcGamingWikiValue(
  value: string | null | undefined,
): NormalizedPcGamingWikiValue | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (IGNORED_PCGW_VALUES.has(lower)) {
    return null;
  }

  if (lower === "true" || lower === "yes") {
    return { status: "supported", raw: trimmed };
  }
  if (lower === "false" || lower === "no") {
    return { status: "unsupported", raw: trimmed };
  }
  if (lower === "limited") {
    return { status: "limited", raw: trimmed };
  }
  if (lower === "hackable") {
    return { status: "hackable", raw: trimmed };
  }

  return {
    status: "value",
    raw: trimmed,
    displayValue: trimmed,
  };
}

export function cleanPcGamingWikiList(values: readonly string[] | null | undefined): string[] {
  if (!Array.isArray(values) || values.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of values) {
    const trimmed = typeof item === "string" ? item.trim() : "";
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (IGNORED_PCGW_VALUES.has(lower)) continue;
    if (!seen.has(lower)) {
      seen.add(lower);
      result.push(trimmed);
    }
  }

  return result;
}

function extractSectionItems<T extends object, K extends keyof T & string>(
  section: T | null | undefined,
  keys: readonly K[],
): PcGamingWikiSpecItem<K>[] {
  if (!section) return [];
  const items: PcGamingWikiSpecItem<K>[] = [];

  for (const key of keys) {
    const raw = section[key];
    const normalized = normalizePcGamingWikiValue(typeof raw === "string" ? raw : null);
    if (normalized) {
      items.push({ key, value: normalized });
    }
  }

  return items;
}

export function extractPcGamingWikiVideoItems(
  video: OfferPcGamingWikiVideo | null | undefined,
): PcGamingWikiSpecItem<keyof OfferPcGamingWikiVideo>[] {
  return extractSectionItems(video, PCGW_VIDEO_KEYS);
}

export function extractPcGamingWikiInputItems(
  input: OfferPcGamingWikiInput | null | undefined,
): PcGamingWikiSpecItem<keyof OfferPcGamingWikiInput>[] {
  return extractSectionItems(input, PCGW_INPUT_KEYS);
}

export function extractPcGamingWikiNetworkItems(
  network: OfferPcGamingWikiNetwork | null | undefined,
): PcGamingWikiSpecItem<keyof OfferPcGamingWikiNetwork>[] {
  return extractSectionItems(network, PCGW_NETWORK_KEYS);
}

export function extractPcGamingWikiCloudSaveItems(
  cloudSaves: OfferPcGamingWikiCloudSaves | null | undefined,
): PcGamingWikiSpecItem<keyof OfferPcGamingWikiCloudSaves>[] {
  return extractSectionItems(cloudSaves, PCGW_CLOUD_SAVES_KEYS);
}

export function hasPcGamingWikiData(
  pcgamingwiki: OfferPcGamingWiki | null | undefined,
): pcgamingwiki is OfferPcGamingWiki {
  if (!pcgamingwiki) return false;
  return (
    cleanPcGamingWikiList(pcgamingwiki.drm).length > 0 ||
    cleanPcGamingWikiList(pcgamingwiki.engines).length > 0 ||
    extractPcGamingWikiCloudSaveItems(pcgamingwiki.cloudSaves).length > 0 ||
    extractPcGamingWikiVideoItems(pcgamingwiki.video).length > 0 ||
    extractPcGamingWikiInputItems(pcgamingwiki.input).length > 0 ||
    extractPcGamingWikiNetworkItems(pcgamingwiki.network).length > 0
  );
}
