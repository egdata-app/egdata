import {
  FlagshipServerProvider,
  type FlagshipServerProviderOptions,
} from "@cloudflare/flagship/server";
import { OpenFeature, type Client } from "@openfeature/server-sdk";
import {
  buildFlagshipContext,
  DEFAULT_FEATURE_FLAGS,
  extractEpicAccountIdFromEmail,
  FEATURE_FLAG_KEYS,
  parseBooleanEnv,
  parseFeatureFlagOverrides,
  type FeatureFlagContextInput,
  type FeatureFlagName,
  type FeatureFlags,
} from "./feature-flags.ts";

const DEFAULT_REFRESH_INTERVAL_MS = 30_000;
const DEFAULT_CACHE_TTL_MS = 30_000;
const DEFAULT_CACHE_MAX_SIZE = 1_000;
const DEFAULT_TIMEOUT_MS = 3_000;
const INIT_RETRY_BACKOFF_MS = 60_000;
const PROVIDER_DOMAIN = "egdata-flagship";

const BOT_USER_AGENT_PATTERN =
  /bot|crawl|spider|slurp|semrush|ahrefs|mj12bot|bytespider|gptbot|claudebot|facebookexternalhit|discordbot|whatsapp|telegrambot|bingpreview|googleother|yandex|duckduckbot/i;
const MOBILE_USER_AGENT_PATTERN = /mobile|android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;

type EnvRecord = Record<string, string | undefined>;
type HeadersLike = Headers | Record<string, string | string[] | undefined>;

export interface RequestFeatureFlagContextOptions {
  headers?: HeadersLike;
  url?: URL | string | null;
  session?: {
    user?: {
      id?: string | null;
      email?: string | null;
      name?: string | null;
      createdAt?: string | Date | null;
    } | null;
  } | null;
  profile?: {
    epicAccountId?: string | null;
    displayName?: string | null;
    donations?: unknown[] | null;
    discord?: boolean | null;
  } | null;
  country?: string | null;
  locale?: string | null;
  timezone?: string | null;
  env?: EnvRecord;
}

function getHeaderValue(headers: HeadersLike | undefined, name: string): string | undefined {
  if (!headers) return undefined;
  if (typeof (headers as Headers).get === "function") {
    return (headers as Headers).get(name)?.trim() || undefined;
  }
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers as Record<string, string | string[] | undefined>)) {
    if (k.toLowerCase() === lower) {
      const value = Array.isArray(v) ? v[0] : v;
      return typeof value === "string" ? value.trim() || undefined : undefined;
    }
  }
  return undefined;
}

function resolveHostname(
  url: URL | string | null | undefined,
  headers?: HeadersLike,
): string | undefined {
  if (url instanceof URL) {
    return url.hostname.toLowerCase() || undefined;
  }
  if (typeof url === "string" && url.trim()) {
    try {
      return new URL(url).hostname.toLowerCase() || undefined;
    } catch {
      // fall through to host header
    }
  }
  const hostHeader = getHeaderValue(headers, "x-forwarded-host") || getHeaderValue(headers, "host");
  if (!hostHeader) return undefined;
  return hostHeader.split(",")[0]?.trim().replace(/:\d+$/, "").toLowerCase() || undefined;
}

function resolveEnvironment(host: string | undefined, env: EnvRecord): string {
  const explicit =
    env.APP_ENV?.trim() || env.CLOUDFLARE_FLAGSHIP_ENV?.trim() || env.COOLIFY_ENV?.trim();
  if (explicit) {
    return explicit.toLowerCase();
  }

  if (host) {
    if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) {
      return "development";
    }
    if (
      host.startsWith("staging.") ||
      host.startsWith("preview.") ||
      host.startsWith("dev.") ||
      host.includes(".staging.")
    ) {
      return "staging";
    }
  }

  return env.NODE_ENV?.trim().toLowerCase() || "production";
}

function resolveDeviceType(headers?: HeadersLike): "mobile" | "desktop" | undefined {
  const chMobile = getHeaderValue(headers, "sec-ch-ua-mobile");
  if (chMobile === "?1") return "mobile";
  if (chMobile === "?0") return "desktop";

  const userAgent = getHeaderValue(headers, "user-agent");
  if (!userAgent) return undefined;
  return MOBILE_USER_AGENT_PATTERN.test(userAgent) ? "mobile" : "desktop";
}

function resolveIsBot(headers?: HeadersLike): boolean | undefined {
  const userAgent = getHeaderValue(headers, "user-agent");
  if (!userAgent) return undefined;
  return BOT_USER_AGENT_PATTERN.test(userAgent);
}

/**
 * Builds a normalized `FeatureFlagContextInput` from an incoming SSR or API request,
 * ensuring identical evaluation context across SSR and `/api/feature-flags`.
 */
export function buildRequestFeatureFlagContext({
  headers,
  url,
  session,
  profile,
  country,
  locale,
  timezone,
  env = typeof process !== "undefined" ? process.env : {},
}: RequestFeatureFlagContextOptions): FeatureFlagContextInput {
  const user = session?.user ?? null;
  const email = user?.email ?? null;
  const epicAccountId = profile?.epicAccountId || extractEpicAccountIdFromEmail(email) || null;
  const host = resolveHostname(url, headers);
  const cfCountryRaw = getHeaderValue(headers, "cf-ipcountry");
  const cfCountry =
    cfCountryRaw && cfCountryRaw.toUpperCase() !== "XX" ? cfCountryRaw.toUpperCase() : undefined;

  return {
    userId: epicAccountId ?? user?.id ?? null,
    epicAccountId,
    authUserId: user?.id ?? null,
    email,
    username: profile?.displayName ?? user?.name ?? null,
    userCreatedAt: user?.createdAt ?? null,
    isSupporter: profile ? (profile.donations?.length ?? 0) > 0 : undefined,
    hasDiscord: typeof profile?.discord === "boolean" ? profile.discord : undefined,
    country: country ?? null,
    cfCountry,
    locale: locale ?? null,
    timezone: timezone ?? null,
    environment: resolveEnvironment(host, env),
    host,
    deviceType: resolveDeviceType(headers),
    isBot: resolveIsBot(headers),
  };
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Resolves `@cloudflare/flagship/server` provider options from environment variables.
 * Returns `null` when required credentials (`CLOUDFLARE_FLAGSHIP_APP_ID`,
 * `CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_FLAGSHIP_ACCOUNT_ID`, and
 * `CLOUDFLARE_FLAGSHIP_AUTH_TOKEN`) are not configured.
 */
export function createFlagshipProviderOptions(
  env: EnvRecord = typeof process !== "undefined" ? process.env : {},
): FlagshipServerProviderOptions | null {
  const appId = env.CLOUDFLARE_FLAGSHIP_APP_ID?.trim();
  const accountId = env.CLOUDFLARE_FLAGSHIP_ACCOUNT_ID?.trim() || env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const authToken = env.CLOUDFLARE_FLAGSHIP_AUTH_TOKEN?.trim();

  if (!appId || !accountId || !authToken) {
    return null;
  }

  const localEvaluation = parseBooleanEnv(env.CLOUDFLARE_FLAGSHIP_LOCAL_EVALUATION) ?? false;
  const timeout = parsePositiveInt(env.CLOUDFLARE_FLAGSHIP_TIMEOUT_MS, DEFAULT_TIMEOUT_MS);
  const endpoint = env.CLOUDFLARE_FLAGSHIP_ENDPOINT?.trim() || undefined;
  const logging = parseBooleanEnv(env.CLOUDFLARE_FLAGSHIP_LOGGING) ?? false;

  if (localEvaluation) {
    const refreshInterval = parsePositiveInt(
      env.CLOUDFLARE_FLAGSHIP_REFRESH_INTERVAL_MS,
      DEFAULT_REFRESH_INTERVAL_MS,
    );

    return {
      appId,
      accountId,
      authToken,
      localEvaluation: true,
      refreshInterval,
      timeout,
      logging,
      ...(endpoint ? { endpoint } : {}),
    };
  }

  const cacheTtl = parsePositiveInt(env.CLOUDFLARE_FLAGSHIP_CACHE_TTL_MS, DEFAULT_CACHE_TTL_MS);
  const cacheMaxSize = parsePositiveInt(
    env.CLOUDFLARE_FLAGSHIP_CACHE_MAX_SIZE,
    DEFAULT_CACHE_MAX_SIZE,
  );

  return {
    appId,
    accountId,
    authToken,
    localEvaluation: false,
    cacheTtl,
    cacheMaxSize,
    timeout,
    logging,
    ...(endpoint ? { endpoint } : {}),
  };
}

let clientInstance: Client | null = null;
let initPromise: Promise<Client | null> | null = null;
let nextRetryAt = 0;

async function getFlagshipClient(env?: EnvRecord): Promise<Client | null> {
  if (clientInstance) {
    return clientInstance;
  }

  const now = Date.now();
  if (now < nextRetryAt) {
    return null;
  }

  if (initPromise) {
    return initPromise;
  }

  const options = createFlagshipProviderOptions(env);
  if (!options) {
    return null;
  }

  initPromise = (async () => {
    try {
      const provider = new FlagshipServerProvider(options);
      await OpenFeature.setProviderAndWait(PROVIDER_DOMAIN, provider);
      clientInstance = OpenFeature.getClient(PROVIDER_DOMAIN);
      console.info("[feature-flags] Cloudflare Flagship initialized", {
        mode: "localEvaluation" in options && options.localEvaluation ? "local" : "http",
      });
      return clientInstance;
    } catch (error) {
      nextRetryAt = Date.now() + INIT_RETRY_BACKOFF_MS;
      console.error("[feature-flags] Failed to initialize Cloudflare Flagship; using defaults", {
        message: error instanceof Error ? error.message : String(error),
      });
      return null;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

/**
 * Evaluates all registered application feature flags on the server.
 * Falls back safely to `DEFAULT_FEATURE_FLAGS` when Flagship is unconfigured or unavailable,
 * and applies any `FEATURE_FLAGS_OVERRIDES` entries last.
 */
export async function evaluateFeatureFlags(
  contextInput: FeatureFlagContextInput = {},
  env: EnvRecord = typeof process !== "undefined" ? process.env : {},
): Promise<FeatureFlags> {
  const overrides = parseFeatureFlagOverrides(env.FEATURE_FLAGS_OVERRIDES);
  const flagNames = Object.keys(FEATURE_FLAG_KEYS) as FeatureFlagName[];

  const client = await getFlagshipClient(env);
  if (!client) {
    return {
      ...DEFAULT_FEATURE_FLAGS,
      ...overrides,
    };
  }

  const evaluationContext = buildFlagshipContext(contextInput);
  const resolved = { ...DEFAULT_FEATURE_FLAGS };

  await Promise.all(
    flagNames.map(async (name) => {
      if (overrides[name] !== undefined) {
        resolved[name] = overrides[name];
        return;
      }

      const key = FEATURE_FLAG_KEYS[name];
      const defaultValue = DEFAULT_FEATURE_FLAGS[name];

      try {
        const details = await client.getBooleanDetails(key, defaultValue, evaluationContext);
        if (details.errorCode) {
          console.warn("[feature-flags] Flag evaluation returned an error; using default", {
            flag: key,
            errorCode: details.errorCode,
            errorMessage: details.errorMessage,
            reason: details.reason,
          });
        }
        resolved[name] = details.value;
      } catch (error) {
        console.warn("[feature-flags] Failed to evaluate flag; using default", {
          flag: key,
          message: error instanceof Error ? error.message : String(error),
        });
        resolved[name] = defaultValue;
      }
    }),
  );

  return resolved;
}

/**
 * Resets cached provider state (for unit tests).
 */
export async function resetFlagshipForTests(): Promise<void> {
  clientInstance = null;
  initPromise = null;
  nextRetryAt = 0;
  await OpenFeature.clearProviders();
}
