import assert from "node:assert/strict";
import test from "node:test";
import {
  buildFlagshipContext,
  DEFAULT_FEATURE_FLAGS,
  extractEpicAccountIdFromEmail,
  normalizeFeatureFlags,
  parseBooleanEnv,
  parseFeatureFlagOverrides,
} from "../../src/lib/feature-flags.ts";
import {
  buildRequestFeatureFlagContext,
  createFlagshipProviderOptions,
  evaluateFeatureFlags,
  resetFlagshipForTests,
} from "../../src/lib/feature-flags.server.ts";

test("parseBooleanEnv parses common boolean env representations", () => {
  assert.equal(parseBooleanEnv("true"), true);
  assert.equal(parseBooleanEnv("1"), true);
  assert.equal(parseBooleanEnv("YES"), true);
  assert.equal(parseBooleanEnv("false"), false);
  assert.equal(parseBooleanEnv("0"), false);
  assert.equal(parseBooleanEnv("off"), false);
  assert.equal(parseBooleanEnv("maybe"), undefined);
  assert.equal(parseBooleanEnv(undefined), undefined);
});

test("parseFeatureFlagOverrides parses known flags and ignores unknown or malformed entries", () => {
  assert.deepEqual(parseFeatureFlagOverrides("blog=true, unknown=true, malformed"), {
    blog: true,
  });
  assert.deepEqual(parseFeatureFlagOverrides("blog=true, eneba_banner=true"), {
    blog: true,
    eneba_banner: true,
  });
  assert.deepEqual(parseFeatureFlagOverrides(" blog = false "), {
    blog: false,
  });
  assert.deepEqual(parseFeatureFlagOverrides(""), {});
  assert.deepEqual(parseFeatureFlagOverrides(undefined), {});
});

test("extractEpicAccountIdFromEmail extracts account ID only for Epic synthetic emails", () => {
  assert.equal(
    extractEpicAccountIdFromEmail("ac7b3a70e3ce4652b49c38e648001d9e@accounts.epicgames.com"),
    "ac7b3a70e3ce4652b49c38e648001d9e",
  );
  assert.equal(extractEpicAccountIdFromEmail("user@example.com"), undefined);
  assert.equal(extractEpicAccountIdFromEmail(""), undefined);
  assert.equal(extractEpicAccountIdFromEmail(null), undefined);
});

test("normalizeFeatureFlags coerces partial or malformed API payloads safely", () => {
  assert.deepEqual(normalizeFeatureFlags({ blog: true, extra: "ignored" }), {
    blog: true,
    eneba_banner: false,
  });
  assert.deepEqual(normalizeFeatureFlags({ eneba_banner: true }), {
    blog: false,
    eneba_banner: true,
  });
  assert.deepEqual(normalizeFeatureFlags({ blog: "true", eneba_banner: 1 }), {
    blog: false,
    eneba_banner: false,
  });
  assert.deepEqual(normalizeFeatureFlags(null), DEFAULT_FEATURE_FLAGS);
});

test("buildFlagshipContext produces stable OpenFeature context for signed-in and anonymous visitors", () => {
  assert.deepEqual(
    buildFlagshipContext({
      userId: "user-42",
      email: "user@example.com",
      country: "es",
      locale: "es-ES",
    }),
    {
      targetingKey: "user-42",
      authenticated: true,
      userId: "user-42",
      email: "user@example.com",
      country: "ES",
      locale: "es-ES",
      language: "es",
    },
  );

  assert.deepEqual(
    buildFlagshipContext({
      authUserId: "ba-internal-id",
      email: "ac7b3a70e3ce4652b49c38e648001d9e@accounts.epicgames.com",
      username: "Nacho",
      userCreatedAt: new Date("2025-01-15T12:00:00.000Z"),
      isSupporter: true,
      hasDiscord: true,
      country: "ES",
      cfCountry: "es",
      locale: "es-ES",
      environment: "production",
      host: "egdata.app",
      deviceType: "desktop",
      isBot: false,
    }),
    {
      targetingKey: "ac7b3a70e3ce4652b49c38e648001d9e",
      authenticated: true,
      userId: "ac7b3a70e3ce4652b49c38e648001d9e",
      epicAccountId: "ac7b3a70e3ce4652b49c38e648001d9e",
      authUserId: "ba-internal-id",
      email: "ac7b3a70e3ce4652b49c38e648001d9e@accounts.epicgames.com",
      username: "Nacho",
      userCreatedAt: "2025-01-15T12:00:00.000Z",
      isSupporter: true,
      hasDiscord: true,
      country: "ES",
      cfCountry: "ES",
      locale: "es-ES",
      language: "es",
      environment: "production",
      host: "egdata.app",
      deviceType: "desktop",
      isBot: false,
    },
  );

  assert.deepEqual(buildFlagshipContext({ country: "US", locale: "en-US" }), {
    targetingKey: "anonymous",
    authenticated: false,
    country: "US",
    locale: "en-US",
    language: "en",
  });
});

test("buildRequestFeatureFlagContext derives Epic user, geo, device, bot, and environment attributes", () => {
  const headers = new Headers({
    "cf-ipcountry": "es",
    "sec-ch-ua-mobile": "?1",
    "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile",
  });

  const input = buildRequestFeatureFlagContext({
    headers,
    url: new URL("https://egdata.app/es-ES/sales"),
    session: {
      user: {
        id: "ba-user-1",
        email: "ac7b3a70e3ce4652b49c38e648001d9e@accounts.epicgames.com",
        name: "Nacho",
        createdAt: new Date("2025-02-01T00:00:00.000Z"),
      },
    },
    profile: {
      epicAccountId: "ac7b3a70e3ce4652b49c38e648001d9e",
      displayName: "NachoEpic",
      donations: [{ itemId: "item-1", namespace: "ns-1" }],
      discord: true,
    },
    country: "US",
    locale: "es-ES",
    timezone: "Europe/Madrid",
    env: { NODE_ENV: "production" },
  });

  assert.deepEqual(buildFlagshipContext(input), {
    targetingKey: "ac7b3a70e3ce4652b49c38e648001d9e",
    authenticated: true,
    userId: "ac7b3a70e3ce4652b49c38e648001d9e",
    epicAccountId: "ac7b3a70e3ce4652b49c38e648001d9e",
    authUserId: "ba-user-1",
    email: "ac7b3a70e3ce4652b49c38e648001d9e@accounts.epicgames.com",
    username: "NachoEpic",
    userCreatedAt: "2025-02-01T00:00:00.000Z",
    isSupporter: true,
    hasDiscord: true,
    country: "US",
    cfCountry: "ES",
    locale: "es-ES",
    language: "es",
    timezone: "Europe/Madrid",
    environment: "production",
    host: "egdata.app",
    deviceType: "mobile",
    isBot: false,
  });

  const devBotInput = buildRequestFeatureFlagContext({
    headers: {
      "cf-ipcountry": "XX",
      "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    },
    url: "http://localhost:3000/",
    country: "US",
    locale: "en-US",
    env: { NODE_ENV: "production" },
  });

  assert.deepEqual(buildFlagshipContext(devBotInput), {
    targetingKey: "anonymous",
    authenticated: false,
    country: "US",
    locale: "en-US",
    language: "en",
    environment: "development",
    host: "localhost",
    deviceType: "desktop",
    isBot: true,
  });
});

test("createFlagshipProviderOptions returns null when credentials are incomplete", () => {
  assert.equal(createFlagshipProviderOptions({}), null);
  assert.equal(
    createFlagshipProviderOptions({
      CLOUDFLARE_FLAGSHIP_APP_ID: "app-1",
      CLOUDFLARE_ACCOUNT_ID: "acc-1",
    }),
    null,
  );
});

test("createFlagshipProviderOptions defaults to remote HTTP mode with cacheTtl", () => {
  const options = createFlagshipProviderOptions({
    CLOUDFLARE_FLAGSHIP_APP_ID: "app-123",
    CLOUDFLARE_FLAGSHIP_ACCOUNT_ID: "acc-override",
    CLOUDFLARE_FLAGSHIP_AUTH_TOKEN: "tok-789",
    CLOUDFLARE_FLAGSHIP_CACHE_TTL_MS: "15000",
    CLOUDFLARE_FLAGSHIP_CACHE_MAX_SIZE: "250",
  });

  assert.ok(options);
  assert.equal("accountId" in options && options.accountId, "acc-override");
  assert.equal("localEvaluation" in options && options.localEvaluation, false);
  assert.equal("cacheTtl" in options && options.cacheTtl, 15_000);
  assert.equal("cacheMaxSize" in options && options.cacheMaxSize, 250);
  assert.equal("refreshInterval" in options, false);
});

test("createFlagshipProviderOptions supports opt-in localEvaluation without cacheTtl", () => {
  const options = createFlagshipProviderOptions({
    CLOUDFLARE_FLAGSHIP_APP_ID: "app-123",
    CLOUDFLARE_ACCOUNT_ID: "acc-456",
    CLOUDFLARE_FLAGSHIP_AUTH_TOKEN: "tok-789",
    CLOUDFLARE_FLAGSHIP_LOCAL_EVALUATION: "true",
    CLOUDFLARE_FLAGSHIP_REFRESH_INTERVAL_MS: "45000",
  });

  assert.ok(options);
  assert.equal("localEvaluation" in options && options.localEvaluation, true);
  assert.equal("refreshInterval" in options && options.refreshInterval, 45_000);
  assert.equal("cacheTtl" in options, false);
});

test("evaluateFeatureFlags falls back to defaults and applies FEATURE_FLAGS_OVERRIDES when unconfigured", async () => {
  await resetFlagshipForTests();

  const defaults = await evaluateFeatureFlags({ country: "US", locale: "en-US" }, {});
  assert.deepEqual(defaults, DEFAULT_FEATURE_FLAGS);
  assert.equal(defaults.blog, false);
  assert.equal(defaults.eneba_banner, false);

  const overridden = await evaluateFeatureFlags(
    { country: "US", locale: "en-US" },
    { FEATURE_FLAGS_OVERRIDES: "blog=true" },
  );
  assert.deepEqual(overridden, { blog: true, eneba_banner: false });

  const enebaOverridden = await evaluateFeatureFlags(
    { country: "US", locale: "en-US" },
    { FEATURE_FLAGS_OVERRIDES: "eneba_banner=true" },
  );
  assert.deepEqual(enebaOverridden, { blog: false, eneba_banner: true });
});
