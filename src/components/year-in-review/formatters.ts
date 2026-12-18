export type ReviewRegionCode = "US" | "EURO" | "GB" | "JP" | "BR" | "CA" | "AU";

const EURO_COUNTRIES = new Set([
  "AD",
  "AT",
  "BE",
  "CY",
  "DE",
  "EE",
  "ES",
  "EURO",
  "EU",
  "FI",
  "FR",
  "GR",
  "HR",
  "IE",
  "IT",
  "LT",
  "LU",
  "LV",
  "MC",
  "MT",
  "NL",
  "PT",
  "SI",
  "SK",
  "SM",
  "VA",
]);

export function mapCountryToReviewRegion(country?: string | null): ReviewRegionCode {
  const normalized = (country || "US").trim().toUpperCase();

  if (EURO_COUNTRIES.has(normalized)) return "EURO";
  if (normalized === "GB" || normalized === "UK") return "GB";
  if (normalized === "JP") return "JP";
  if (normalized === "BR") return "BR";
  if (normalized === "CA") return "CA";
  if (normalized === "AU") return "AU";
  return "US";
}

export function formatReviewMonth(
  month: number,
  locale = "en-US",
  monthFormat: "short" | "long" = "short",
): string {
  const safeMonth = Math.min(12, Math.max(1, Math.trunc(month)));
  try {
    return new Intl.DateTimeFormat(locale || "en-US", {
      month: monthFormat,
      timeZone: "UTC",
    }).format(new Date(Date.UTC(2026, safeMonth - 1, 1)));
  } catch {
    return String(safeMonth);
  }
}

export function formatReviewDate(
  isoDate: string,
  locale = "en-US",
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
): string {
  const parsed = Date.parse(isoDate);
  if (!Number.isFinite(parsed)) {
    return isoDate;
  }

  try {
    return new Intl.DateTimeFormat(locale || "en-US", {
      ...options,
      timeZone: "UTC",
    }).format(new Date(parsed));
  } catch {
    return isoDate;
  }
}

export function formatReviewDateRange(startIso: string, endIso: string, locale = "en-US"): string {
  const start = formatReviewDate(startIso, locale, { month: "short", day: "numeric" });
  const end = formatReviewDate(endIso, locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${start} – ${end}`;
}
