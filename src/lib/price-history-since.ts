export type PriceHistoryTimeRange = "all" | "3y" | "1y";

const DAYS_BY_RANGE: Record<Exclude<PriceHistoryTimeRange, "all">, number> = {
  "1y": 365,
  "3y": 1095,
};

/**
 * Computes the `since` cutoff date snapped to UTC start-of-day (`00:00:00.000Z`)
 * so all visitors within the same UTC day share an identical cacheable query URL.
 */
export function calculateSinceDate(timeRange: PriceHistoryTimeRange, now: Date = new Date()): Date {
  const since = new Date(now.getTime());
  since.setUTCHours(0, 0, 0, 0);
  if (timeRange === "all") {
    return since;
  }

  const daysToSubtract = DAYS_BY_RANGE[timeRange] ?? 365;
  since.setUTCDate(since.getUTCDate() - daysToSubtract);
  return since;
}

export function getPriceHistorySinceIso(
  timeRange: PriceHistoryTimeRange,
  now: Date = new Date(),
): string | undefined {
  if (timeRange === "all") {
    return undefined;
  }
  return calculateSinceDate(timeRange, now).toISOString();
}
