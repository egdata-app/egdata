export const FEATURE_FLAG_DEFAULTS = {
  blog: false,
  eneba_banner: false,
} as const;

export type FeatureFlagName = keyof typeof FEATURE_FLAG_DEFAULTS;

export type FeatureFlags = {
  [K in FeatureFlagName]: boolean;
};

/**
 * Mapping from typed application flag names to their Cloudflare Flagship keys.
 */
export const FEATURE_FLAG_KEYS: Record<FeatureFlagName, string> = {
  blog: "blog",
  eneba_banner: "eneba_banner",
};

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  ...FEATURE_FLAG_DEFAULTS,
};

export const FEATURE_FLAGS_QUERY_KEY = ["feature-flags"] as const;

export interface FeatureFlagContextInput {
  userId?: string | null;
  epicAccountId?: string | null;
  authUserId?: string | null;
  email?: string | null;
  username?: string | null;
  userCreatedAt?: string | Date | null;
  isSupporter?: boolean | null;
  hasDiscord?: boolean | null;
  country?: string | null;
  cfCountry?: string | null;
  locale?: string | null;
  language?: string | null;
  timezone?: string | null;
  environment?: string | null;
  host?: string | null;
  deviceType?: "mobile" | "desktop" | null;
  isBot?: boolean | null;
}

export type FlagshipEvaluationContext = {
  targetingKey: string;
  authenticated: boolean;
  userId?: string;
  epicAccountId?: string;
  authUserId?: string;
  email?: string;
  username?: string;
  userCreatedAt?: string;
  isSupporter?: boolean;
  hasDiscord?: boolean;
  country?: string;
  cfCountry?: string;
  locale?: string;
  language?: string;
  timezone?: string;
  environment?: string;
  host?: string;
  deviceType?: "mobile" | "desktop";
  isBot?: boolean;
};

const KNOWN_FLAG_NAMES = new Set<string>(Object.keys(FEATURE_FLAG_DEFAULTS));
const EPIC_EMAIL_SUFFIX = "@accounts.epicgames.com";

export function isFeatureFlagName(value: string): value is FeatureFlagName {
  return KNOWN_FLAG_NAMES.has(value);
}

export function extractEpicAccountIdFromEmail(email?: string | null): string | undefined {
  const trimmed = email?.trim();
  if (!trimmed) return undefined;
  if (!trimmed.toLowerCase().endsWith(EPIC_EMAIL_SUFFIX)) return undefined;
  const accountId = trimmed.slice(0, trimmed.length - EPIC_EMAIL_SUFFIX.length).trim();
  return accountId || undefined;
}

export function normalizeFeatureFlags(raw: unknown): FeatureFlags {
  const normalized: FeatureFlags = { ...DEFAULT_FEATURE_FLAGS };
  if (!raw || typeof raw !== "object") {
    return normalized;
  }

  const record = raw as Record<string, unknown>;
  for (const name of Object.keys(FEATURE_FLAG_DEFAULTS) as FeatureFlagName[]) {
    if (typeof record[name] === "boolean") {
      normalized[name] = record[name];
    }
  }

  return normalized;
}

function normalizeIsoDate(value?: string | Date | null): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value.toISOString();
  }
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

export function parseBooleanEnv(value: string | undefined): boolean | undefined {
  if (value === undefined) return undefined;
  const normalized = value.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  return undefined;
}

/**
 * Parses comma-separated local/dev overrides such as `FEATURE_FLAGS_OVERRIDES=blog=true`.
 */
export function parseFeatureFlagOverrides(raw: string | undefined): Partial<FeatureFlags> {
  if (!raw || !raw.trim()) {
    return {};
  }

  const overrides: Partial<FeatureFlags> = {};

  for (const entry of raw.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;

    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = trimmed.slice(0, eqIndex).trim();
    const rawValue = trimmed.slice(eqIndex + 1).trim();
    if (!isFeatureFlagName(key)) continue;

    const parsed = parseBooleanEnv(rawValue);
    if (parsed !== undefined) {
      overrides[key] = parsed;
    }
  }

  return overrides;
}

export function buildFlagshipContext(input: FeatureFlagContextInput): FlagshipEvaluationContext {
  const email = input.email?.trim() || undefined;
  const epicAccountId = input.epicAccountId?.trim() || extractEpicAccountIdFromEmail(email);
  const authUserId = input.authUserId?.trim() || undefined;
  const userId = epicAccountId ?? input.userId?.trim() ?? authUserId;
  const username = input.username?.trim() || undefined;
  const userCreatedAt = normalizeIsoDate(input.userCreatedAt);
  const country = input.country?.trim().toUpperCase() || undefined;
  const cfCountry = input.cfCountry?.trim().toUpperCase() || undefined;
  const locale = input.locale?.trim() || undefined;
  const language =
    input.language?.trim().toLowerCase() ||
    (locale ? locale.split(/[-_]/)[0]?.toLowerCase() || undefined : undefined);
  const timezone = input.timezone?.trim() || undefined;
  const environment = input.environment?.trim().toLowerCase() || undefined;
  const host = input.host?.trim().toLowerCase() || undefined;
  const deviceType =
    input.deviceType === "mobile" || input.deviceType === "desktop" ? input.deviceType : undefined;

  return {
    targetingKey: userId ?? email ?? "anonymous",
    authenticated: Boolean(userId || email),
    ...(userId ? { userId } : {}),
    ...(epicAccountId ? { epicAccountId } : {}),
    ...(authUserId ? { authUserId } : {}),
    ...(email ? { email } : {}),
    ...(username ? { username } : {}),
    ...(userCreatedAt ? { userCreatedAt } : {}),
    ...(typeof input.isSupporter === "boolean" ? { isSupporter: input.isSupporter } : {}),
    ...(typeof input.hasDiscord === "boolean" ? { hasDiscord: input.hasDiscord } : {}),
    ...(country ? { country } : {}),
    ...(cfCountry ? { cfCountry } : {}),
    ...(locale ? { locale } : {}),
    ...(language ? { language } : {}),
    ...(timezone ? { timezone } : {}),
    ...(environment ? { environment } : {}),
    ...(host ? { host } : {}),
    ...(deviceType ? { deviceType } : {}),
    ...(typeof input.isBot === "boolean" ? { isBot: input.isBot } : {}),
  };
}
