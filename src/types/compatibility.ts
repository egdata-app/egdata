export interface OfferGeForceNow {
  available: boolean;
  status: string;
  gfnAppId: string;
  gfnTitle: string;
  gfnVariantId: string | null;
  osTypes: string[];
  availableStores: string[];
  matchMethod: string;
  confidence: number;
  lastSeenAt: string | null;
  updatedAt: string | null;
}

export interface OfferProtonDb {
  tier: string;
  trendingTier: string | null;
  bestReportedTier: string | null;
  score: number | null;
  confidence: string | null;
  total: number | null;
  fetchedAt: string | null;
}

export interface OfferSteamDeckTestItem {
  displayType: number;
  locToken: string;
}

export interface OfferSteamDeck {
  category: number;
  categoryLabel: string;
  steamosCategory: number | null;
  machineCategory: number | null;
  frameCategory: number | null;
  items: OfferSteamDeckTestItem[];
  fetchedAt: string | null;
}

export interface OfferPcGamingWikiVideo {
  widescreen: string | null;
  multimonitor: string | null;
  ultrawide: string | null;
  fourK: string | null;
  fov: string | null;
  windowed: string | null;
  borderless: string | null;
  anisotropic: string | null;
  antialiasing: string | null;
  upscaling: string | null;
  frameRate: string | null;
  vsync: string | null;
  hdr: string | null;
  rayTracing: string | null;
  colorBlind: string | null;
}

export interface OfferPcGamingWikiInput {
  keyRemapping: string | null;
  mouseAcceleration: string | null;
  mouseSensitivity: string | null;
  controllerSupport: string | null;
  fullController: string | null;
  controllerRemapping: string | null;
  xinput: string | null;
  dualshock4: string | null;
  dualsense: string | null;
  hapticFeedback: string | null;
  adaptiveTriggers: string | null;
}

export interface OfferPcGamingWikiNetwork {
  crossplay: string | null;
  localPlayers: string | null;
  lanPlayers: string | null;
  onlinePlayers: string | null;
  matchmaking: string | null;
  p2p: string | null;
  dedicatedServers: string | null;
}

export interface OfferPcGamingWikiCloudSaves {
  epicGamesLauncher: string | null;
  steam: string | null;
}

export interface OfferPcGamingWiki {
  pageId: number;
  pageTitle: string;
  pageUrl: string;
  availableOnEgs: boolean;
  drm: string[];
  engines: string[];
  video: OfferPcGamingWikiVideo;
  input: OfferPcGamingWikiInput;
  network: OfferPcGamingWikiNetwork;
  cloudSaves: OfferPcGamingWikiCloudSaves;
  fetchedAt: string | null;
  updatedAt: string | null;
}

export interface OfferCompatibility {
  offerId: string;
  steamAppId: number | null;
  geforceNow: OfferGeForceNow | null;
  protondb: OfferProtonDb | null;
  steamDeck: OfferSteamDeck | null;
  pcgamingwiki: OfferPcGamingWiki | null;
}
