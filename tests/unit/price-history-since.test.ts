import assert from "node:assert/strict";
import test from "node:test";
import { calculateSinceDate, getPriceHistorySinceIso } from "../../src/lib/price-history-since.ts";

test("snaps 1y and 3y cutoffs to deterministic UTC midnight across the entire UTC day", () => {
  const morning = new Date("2026-12-30T00:00:00.001Z");
  const midday = new Date("2026-12-30T10:24:13.610Z");
  const lateNight = new Date("2026-12-30T23:59:59.999Z");

  assert.equal(getPriceHistorySinceIso("1y", morning), "2025-12-30T00:00:00.000Z");
  assert.equal(getPriceHistorySinceIso("1y", midday), "2025-12-30T00:00:00.000Z");
  assert.equal(getPriceHistorySinceIso("1y", lateNight), "2025-12-30T00:00:00.000Z");

  // 2024 is a leap year, so 1,095 UTC days before 2026-12-30 is 2023-12-31.
  assert.equal(getPriceHistorySinceIso("3y", morning), "2023-12-31T00:00:00.000Z");
  assert.equal(getPriceHistorySinceIso("3y", midday), "2023-12-31T00:00:00.000Z");
  assert.equal(getPriceHistorySinceIso("3y", lateNight), "2023-12-31T00:00:00.000Z");
});

test("uses the UTC calendar date rather than local timezone offsets and does not mutate input", () => {
  // 2026-12-30T01:30:00+05:00 is still 2026-12-29 in UTC.
  const input = new Date("2026-12-30T01:30:00.456+05:00");
  const originalMs = input.getTime();

  const since = calculateSinceDate("1y", input);
  assert.equal(since.toISOString(), "2025-12-29T00:00:00.000Z");
  assert.equal(input.getTime(), originalMs);
});

test("omits since ISO for the all-time range while snapping calculateSinceDate to UTC midnight", () => {
  const now = new Date("2026-12-30T15:42:19.123Z");

  assert.equal(getPriceHistorySinceIso("all", now), undefined);
  assert.equal(calculateSinceDate("all", now).toISOString(), "2026-12-30T00:00:00.000Z");
});
