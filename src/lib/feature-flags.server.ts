import {
  FlagshipServerProvider,
  type FlagshipServerProviderOptions,
} from "@cloudflare/flagship/server";
import { OpenFeature, type Client } from "@openfeature/server-sdk";
import {
  buildFlagshipContext,
  DEFAULT_FEATURE_FLAGS,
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

type EnvRecord = Record<string, string | undefined>;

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
        resolved[name] = await client.getBooleanValue(key, defaultValue, evaluationContext);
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
