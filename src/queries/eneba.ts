import { normalizeEnebaCountry } from "@/lib/eneba";
import { httpClient } from "@/lib/http-client";
import { resolveQueryLocale } from "@/queries/offer";
import type { OfferEnebaData } from "@/types/eneba";
import { queryOptions } from "@tanstack/react-query";

export const offerEnebaQueryOptions = (
  id: string,
  country?: string | null,
  locale?: string | null,
) => {
  const resolvedCountry = normalizeEnebaCountry(country);
  const resolvedLocale = resolveQueryLocale(locale);

  return queryOptions({
    queryKey: ["offer", "eneba", { id, country: resolvedCountry, locale: resolvedLocale }] as const,
    queryFn: () =>
      httpClient
        .v1Get<OfferEnebaData>(`/offers/${id}/eneba`, {
          params: {
            country: resolvedCountry,
            locale: resolvedLocale,
          },
        })
        .catch(() => null),
    staleTime: 5 * 60_000,
    retry: false,
  });
};
