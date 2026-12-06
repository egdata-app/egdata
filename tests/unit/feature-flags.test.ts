import assert from "node:assert/strict";
import test from "node:test";
import {
  buildFlagshipContext,
  DEFAULT_FEATURE_FLAGS,
  parseBooleanEnv,
  parseFeatureFlagOverrides,
} from "../../src/lib/feature-flags.ts";
import {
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
  assert.deepEqual(parseFeatureFlagOverrides(" blog = false "), {
    blog: false,
  });
  assert.deepEqual(parseFeatureFlagOverrides(""), {});
  assert.deepEqual(parseFeatureFlagOverrides(undefined), {});
});

test("buildFlagshipContext produces stable OpenFeature context for signed-in and anonymous visitors", () => {
  assert.deepEqual(
    buildFlagshipContext({
      userId: "user-42",
      email: "user@example.com",
      country: "ES",
      locale: "es-ES",
    }),
    {
      targetingKey: "user-42",
      authenticated: true,
      userId: "user-42",
      email: "user@example.com",
      country: "ES",
      locale: "es-ES",
    },
  );

  assert.deepEqual(buildFlagshipContext({ country: "US", locale: "en-US" }), {
    targetingKey: "anonymous",
    authenticated: false,
    country: "US",
    locale: "en-US",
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

  const overridden = await evaluateFeatureFlags(
    { country: "US", locale: "en-US" },
    { FEATURE_FLAGS_OVERRIDES: "blog=true" },
  );
  assert.deepEqual(overridden, { blog: true });
});
