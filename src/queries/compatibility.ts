import { queryOptions } from "@tanstack/react-query";
import { httpClient } from "@/lib/http-client";
import type { OfferCompatibility } from "@/types/compatibility";

export const offerCompatibilityQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["offer", "compatibility", { id }],
    queryFn: ({ signal }) =>
      httpClient
        .v1Get<OfferCompatibility>(`/offers/${encodeURIComponent(id)}/compatibility`, { signal })
        .catch(() => null),
    staleTime: 5 * 60_000,
    retry: false,
  });
