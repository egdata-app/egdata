import { calculatePrice } from "./calculate-price.ts";

export const SUPPORTED_YEAR_IN_REVIEW_YEARS = [2026] as const;
export type SupportedReviewYear = (typeof SUPPORTED_YEAR_IN_REVIEW_YEARS)[number];

export const LATEST_YEAR_IN_REVIEW: SupportedReviewYear = 2026;

export const YEAR_IN_REVIEW_BANNER_COOKIE_PREFIX = "egdata_year_in_review_banner_dismissed_";

export function getYearInReviewBannerDismissedCookieName(year: number): string {
  return `${YEAR_IN_REVIEW_BANNER_COOKIE_PREFIX}${year}`;
}

export function getYearInReviewBannerDismissedStorageKey(year: number): string {
  return `egdata:year-in-review-banner-dismissed:${year}`;
}

export function isYearInReviewBannerDismissedFromCookies(
  cookies: Record<string, string | undefined> | undefined,
  year: number,
): boolean {
  if (!cookies) {
    return false;
  }
  return cookies[getYearInReviewBannerDismissedCookieName(year)] === "1";
}

export function parseDismissedFromCookieHeader(
  cookieHeader: string | null | undefined,
  year: number,
): boolean {
  if (!cookieHeader) {
    return false;
  }
  const targetName = getYearInReviewBannerDismissedCookieName(year);
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const name = trimmed.slice(0, eqIdx).trim();
    if (name !== targetName) continue;
    const value = trimmed.slice(eqIdx + 1).trim();
    return value === "1";
  }
  return false;
}

export const YEAR_IN_REVIEW_RELEASE_SCHEDULE: Record<
  SupportedReviewYear,
  { publicAt: string; bannerEndAt: string }
> = {
  2026: {
    publicAt: "2026-12-18T00:00:00.000Z",
    bannerEndAt: "2027-02-01T00:00:00.000Z",
  },
};

export function parseSupportedYear(raw: string): SupportedReviewYear | null {
  const trimmed = raw.trim();
  if (!/^\d{4}$/.test(trimmed)) {
    return null;
  }

  const parsed = Number.parseInt(trimmed, 10);
  return (SUPPORTED_YEAR_IN_REVIEW_YEARS as readonly number[]).includes(parsed)
    ? (parsed as SupportedReviewYear)
    : null;
}

export function isYearInReviewPublic(year: number, now: Date = new Date()): boolean {
  const schedule = YEAR_IN_REVIEW_RELEASE_SCHEDULE[year as SupportedReviewYear];
  if (!schedule) {
    return false;
  }

  return now.getTime() >= Date.parse(schedule.publicAt);
}

export function canAccessYearInReview({
  year,
  isAuthenticated,
  isDev = false,
  now = new Date(),
}: {
  year: number;
  isAuthenticated: boolean;
  isDev?: boolean;
  now?: Date;
}): boolean {
  return Boolean(isDev) || isAuthenticated || isYearInReviewPublic(year, now);
}

export function isYearInReviewBannerVisible(year: number, now: Date = new Date()): boolean {
  const schedule = YEAR_IN_REVIEW_RELEASE_SCHEDULE[year as SupportedReviewYear];
  if (!schedule) {
    return false;
  }

  const currentMs = now.getTime();
  return currentMs >= Date.parse(schedule.publicAt) && currentMs < Date.parse(schedule.bannerEndAt);
}

export function formatCurrencyFromMinorUnits(
  amountMinor: number,
  currencyCode = "USD",
  locale = "en-US",
): string {
  const normalizedCurrency = currencyCode || "USD";
  const majorValue = calculatePrice(amountMinor, normalizedCurrency);

  try {
    return new Intl.NumberFormat(locale || "en-US", {
      style: "currency",
      currency: normalizedCurrency,
      maximumFractionDigits: majorValue % 1 === 0 ? 0 : 2,
    }).format(majorValue);
  } catch {
    return `${majorValue.toFixed(2)} ${normalizedCurrency}`;
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  return `${value >= 100 ? value.toFixed(0) : value.toFixed(1)} ${units[exponent]}`;
}
