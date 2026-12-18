import { queryOptions } from "@tanstack/react-query";
import { fetchOffer, resolveQueryLocale } from "@/queries/offer";

export function yearInReviewOfferQueryOptions(
  offerId: string,
  options?: { country?: string; locale?: string | null },
) {
  const resolvedCountry = options?.country || "US";
  const resolvedLocale = resolveQueryLocale(options?.locale);

  return queryOptions({
    queryKey: [
      "year-in-review",
      "offer",
      { id: offerId, country: resolvedCountry, locale: resolvedLocale },
    ],
    queryFn: () =>
      fetchOffer(offerId, {
        country: resolvedCountry,
        locale: resolvedLocale,
      }),
    staleTime: 5 * 60_000,
    retry: 1,
  });
}
