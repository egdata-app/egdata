import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  canAccessYearInReview,
  formatBytes,
  formatCurrencyFromMinorUnits,
  isYearInReviewBannerVisible,
  isYearInReviewPublic,
  parseSupportedYear,
} from "../../src/lib/year-in-review.ts";
import { YearInReviewSnapshotSchema } from "../../src/types/year-in-review.ts";

test("2026 Year in Review snapshot validates against schema with real aggregates", () => {
  const snapshotPath = path.resolve(process.cwd(), "src/data/year-in-review/2026.json");
  const raw = JSON.parse(fs.readFileSync(snapshotPath, "utf8"));
  const parsed = YearInReviewSnapshotSchema.parse(raw);

  assert.equal(parsed.year, 2026);
  assert.ok(parsed.hero.newReleases > 0);
  assert.ok(parsed.freeGames.totalSlots > 0);
  assert.ok(parsed.discounts.uniqueDiscountedOffers > 0);
  assert.ok(parsed.tech.totalVerifiedBuilds > 0);
  assert.equal(parsed.releases.byMonth.length, 12);
  assert.equal(parsed.freeGames.byMonth.length, 12);
  assert.equal(parsed.tech.byMonth.length, 12);
});

test("Year in Review visibility schedule opens on 2026-12-18T00:00:00Z", () => {
  assert.equal(isYearInReviewPublic(2026, new Date("2026-12-15T12:00:00.000Z")), false);
  assert.equal(isYearInReviewPublic(2026, new Date("2026-12-17T23:59:59.999Z")), false);
  assert.equal(isYearInReviewPublic(2026, new Date("2026-12-18T00:00:00.000Z")), true);
  assert.equal(isYearInReviewPublic(2025, new Date("2026-12-18T00:00:00.000Z")), false);
});

test("canAccessYearInReview allows dev mode or authenticated users before launch", () => {
  const preLaunch = new Date("2026-12-17T12:00:00.000Z");
  const postLaunch = new Date("2026-12-18T00:00:00.000Z");

  assert.equal(
    canAccessYearInReview({ year: 2026, isAuthenticated: false, isDev: false, now: preLaunch }),
    false,
  );
  assert.equal(
    canAccessYearInReview({ year: 2026, isAuthenticated: false, isDev: true, now: preLaunch }),
    true,
  );
  assert.equal(
    canAccessYearInReview({ year: 2026, isAuthenticated: true, isDev: false, now: preLaunch }),
    true,
  );
  assert.equal(
    canAccessYearInReview({ year: 2026, isAuthenticated: false, isDev: false, now: postLaunch }),
    true,
  );
});

test("Year in Review homepage banner is visible from Dec 18, 2026 through Jan 2027", () => {
  assert.equal(isYearInReviewBannerVisible(2026, new Date("2026-12-17T23:59:59.999Z")), false);
  assert.equal(isYearInReviewBannerVisible(2026, new Date("2026-12-18T00:00:00.000Z")), true);
  assert.equal(isYearInReviewBannerVisible(2026, new Date("2027-01-15T12:00:00.000Z")), true);
  assert.equal(isYearInReviewBannerVisible(2026, new Date("2027-02-01T00:00:00.000Z")), false);
});

test("parseSupportedYear accepts only supported 4-digit review years", () => {
  assert.equal(parseSupportedYear("2026"), 2026);
  assert.equal(parseSupportedYear(" 2026 "), 2026);
  assert.equal(parseSupportedYear("2020"), null);
  assert.equal(parseSupportedYear("2026a"), null);
  assert.equal(parseSupportedYear("abc"), null);
});

test("formatCurrencyFromMinorUnits respects zero-decimal currencies and formatBytes scales cleanly", () => {
  const usd = formatCurrencyFromMinorUnits(5999, "USD", "en-US");
  const jpy = formatCurrencyFromMinorUnits(209023, "JPY", "en-US");

  assert.match(usd, /59\.99/);
  assert.match(jpy, /209,023/);
  assert.equal(formatBytes(0), "0 B");
  assert.equal(formatBytes(1024 ** 3 * 120), "120 GB");
});
