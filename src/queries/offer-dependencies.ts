import { queryOptions } from "@tanstack/react-query";
import { httpClient } from "@/lib/http-client";
import type { OfferDependencies } from "@/types/offer-dependencies";

export const offerDependenciesQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["offer", "dependencies", { id }],
    queryFn: ({ signal }) =>
      httpClient
        .v1Get<OfferDependencies>(`/offers/${encodeURIComponent(id)}/dependencies`, { signal })
        .catch(() => null),
    staleTime: 5 * 60_000,
    retry: false,
  });
