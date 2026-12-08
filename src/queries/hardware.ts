import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { httpClient, type HttpError } from "@/lib/http-client";
import { toArray } from "@/lib/offer-projections";
import {
  fetchV1CursorPageAt,
  type V1CursorPaginationMeta,
  type V1SandboxPaginatedResult,
} from "@/lib/v1-adapters";
import { resolveQueryLocale } from "@/queries/offer";
import type {
  HardwareCompatibilityMeta,
  HardwareCompatibilityMode,
  HardwareEntry,
  HardwareFilterPlatform,
  HardwareFilterTier,
  HardwareKind,
  HardwareOffersSort,
} from "@/types/hardware";
import type { OfferRequirements } from "@/types/offer-requirements";
import type { SingleItem } from "@/types/single-item";
import type { SingleOffer } from "@/types/single-offer";

export type HardwareOffersPage = {
  elements: SingleOffer[];
  page: number;
  limit: number;
  count: number;
  hasMore: boolean;
  total: number | null;
  compatibility: HardwareCompatibilityMeta | null;
};

export type HardwareListPage = V1SandboxPaginatedResult<HardwareEntry>;

export function isHardwareNotFoundError(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && (error as HttpError).status === 404);
}

export const offerRequirementsQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["offer", "requirements", { id }],
    queryFn: ({ signal }) =>
      httpClient
        .v1Get<OfferRequirements>(`/offers/${encodeURIComponent(id)}/requirements`, { signal })
        .catch(() => null),
    staleTime: 5 * 60_000,
    retry: false,
  });

export const hardwareDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["hardware", "detail", { id }],
    queryFn: ({ signal }) =>
      httpClient.v1Get<HardwareEntry>(`/hardware/${encodeURIComponent(id)}`, { signal }),
    staleTime: 5 * 60_000,
    retry: (failureCount, error) => (isHardwareNotFoundError(error) ? false : failureCount < 2),
  });

export function hardwareListQueryOptions(params: {
  kind?: "" | HardwareKind;
  manufacturer?: string;
  q?: string;
  page: number;
  limit: number;
}) {
  const kind = params.kind || undefined;
  const manufacturer = params.manufacturer?.trim() || undefined;
  const q = params.q?.trim() || undefined;
  const limit = params.limit;

  const scopeKey = `hardware-list:${kind ?? ""}:${manufacturer ?? ""}:${q ?? ""}:${limit}`;

  return queryOptions({
    queryKey: [
      "hardware",
      "list",
      {
        kind: kind ?? "",
        manufacturer: manufacturer ?? "",
        q: q ?? "",
        page: params.page,
        limit,
      },
    ],
    queryFn: async ({ signal }) => {
      const { envelope, resolvedPage, hasMore, total } = await fetchV1CursorPageAt<
        HardwareEntry[],
        V1CursorPaginationMeta
      >(
        (cursor) =>
          httpClient.v1GetEnvelope<HardwareEntry[], V1CursorPaginationMeta>("/hardware", {
            params: {
              kind,
              manufacturer,
              q,
              limit,
              cursor,
            },
            signal,
          }),
        params.page,
        scopeKey,
      );

      const elements = toArray(envelope?.data);
      return {
        elements,
        page: resolvedPage,
        limit: envelope?.meta?.pagination?.limit ?? limit,
        count: total ?? elements.length,
        hasMore,
        total,
      } satisfies HardwareListPage;
    },
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });
}

export function hardwareOffersQueryOptions(params: {
  id: string;
  country: string;
  locale?: string | null;
  platform?: "" | HardwareFilterPlatform;
  tier?: "" | HardwareFilterTier;
  mode?: HardwareCompatibilityMode;
  includeGeneric?: boolean;
  sort?: HardwareOffersSort;
  offerType?: string;
  title?: string;
  page: number;
  limit: number;
}) {
  const country = params.country || "US";
  const locale = resolveQueryLocale(params.locale);
  const platform = params.platform || undefined;
  const tier = params.tier || undefined;
  const mode = params.mode || "playable";
  const includeGeneric = mode !== "exact" ? (params.includeGeneric ?? true) : undefined;
  const sort = params.sort || "releaseDate";
  const offerType = params.offerType?.trim() || undefined;
  const title = params.title?.trim() || undefined;
  const limit = params.limit;

  const scopeKey = `hardware-offers:${params.id}:${country}:${locale}:${platform ?? ""}:${tier ?? ""}:${mode}:${includeGeneric ?? ""}:${sort}:${offerType ?? ""}:${title ?? ""}:${limit}`;

  return queryOptions({
    queryKey: [
      "hardware",
      "offers",
      {
        id: params.id,
        country,
        locale,
        platform: platform ?? "",
        tier: tier ?? "",
        mode,
        includeGeneric: includeGeneric ?? null,
        sort,
        offerType: offerType ?? "",
        title: title ?? "",
        page: params.page,
        limit,
      },
    ],
    queryFn: async ({ signal }) => {
      const { envelope, resolvedPage, hasMore, total } = await fetchV1CursorPageAt<
        SingleOffer[],
        V1CursorPaginationMeta & { compatibility?: HardwareCompatibilityMeta }
      >(
        (cursor) =>
          httpClient.v1GetEnvelope<
            SingleOffer[],
            V1CursorPaginationMeta & { compatibility?: HardwareCompatibilityMeta }
          >(`/hardware/${encodeURIComponent(params.id)}/offers`, {
            params: {
              country,
              locale,
              platform,
              tier,
              mode,
              includeGeneric,
              sort,
              offerType,
              title,
              limit,
              cursor,
            },
            signal,
          }),
        params.page,
        scopeKey,
      );

      const elements = toArray(envelope?.data);
      const compatibility = envelope?.meta?.compatibility ?? null;
      return {
        elements,
        page: resolvedPage,
        limit: envelope?.meta?.pagination?.limit ?? limit,
        count: total ?? elements.length,
        hasMore,
        total,
        compatibility,
      } satisfies HardwareOffersPage;
    },
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function hardwareItemsQueryOptions(params: {
  id: string;
  platform?: "" | HardwareFilterPlatform;
  tier?: "" | HardwareFilterTier;
  filters: Array<{ id: string; value: unknown }>;
  page: number;
  limit: number;
}) {
  const platform = params.platform || undefined;
  const tier = params.tier || undefined;
  const filterParams: Record<string, string> = {};

  for (const filter of params.filters) {
    if (Array.isArray(filter.value)) {
      if (filter.value.length > 0) {
        filterParams[filter.id] = filter.value.join(",");
      }
    } else if (filter.value !== undefined && filter.value !== null && filter.value !== "") {
      filterParams[filter.id] = String(filter.value);
    }
  }

  const scopeKey = `hardware-items:${params.id}:${platform ?? ""}:${tier ?? ""}:${params.limit}:${JSON.stringify(filterParams)}`;

  return queryOptions({
    queryKey: [
      "hardware",
      "items",
      {
        id: params.id,
        platform: platform ?? "",
        tier: tier ?? "",
        filters: params.filters,
        page: params.page,
        limit: params.limit,
      },
    ],
    queryFn: async ({ signal }) => {
      const { envelope, resolvedPage, hasMore, total } = await fetchV1CursorPageAt<
        SingleItem[],
        V1CursorPaginationMeta
      >(
        (cursor) =>
          httpClient.v1GetEnvelope<SingleItem[], V1CursorPaginationMeta>(
            `/hardware/${encodeURIComponent(params.id)}/items`,
            {
              params: {
                platform,
                tier,
                ...filterParams,
                limit: params.limit,
                cursor,
              },
              signal,
            },
          ),
        params.page,
        scopeKey,
      );

      const elements = toArray(envelope?.data);
      return {
        elements,
        page: resolvedPage,
        limit: envelope?.meta?.pagination?.limit ?? params.limit,
        count: total ?? elements.length,
        hasMore,
        total,
      } satisfies V1SandboxPaginatedResult<SingleItem>;
    },
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}
