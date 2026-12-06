export const FEATURE_FLAG_DEFAULTS = {
  blog: false,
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
};

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  ...FEATURE_FLAG_DEFAULTS,
};

export const FEATURE_FLAGS_QUERY_KEY = ["feature-flags"] as const;

export interface FeatureFlagContextInput {
  userId?: string | null;
  email?: string | null;
  country?: string | null;
  locale?: string | null;
}

export type FlagshipEvaluationContext = {
  targetingKey: string;
  authenticated: boolean;
  country?: string;
  locale?: string;
  userId?: string;
  email?: string;
};

const KNOWN_FLAG_NAMES = new Set<string>(Object.keys(FEATURE_FLAG_DEFAULTS));

export function isFeatureFlagName(value: string): value is FeatureFlagName {
  return KNOWN_FLAG_NAMES.has(value);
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
  const userId = input.userId?.trim() || undefined;
  const email = input.email?.trim() || undefined;
  const country = input.country?.trim() || undefined;
  const locale = input.locale?.trim() || undefined;

  return {
    targetingKey: userId ?? email ?? "anonymous",
    authenticated: Boolean(userId || email),
    ...(userId ? { userId } : {}),
    ...(email ? { email } : {}),
    ...(country ? { country } : {}),
    ...(locale ? { locale } : {}),
  };
}
