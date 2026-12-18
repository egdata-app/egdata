import { infiniteQueryOptions } from "@tanstack/react-query";
import { httpClient, type HttpError, type V1Envelope } from "@/lib/http-client";
import type { SingleOffer } from "@/types/single-offer";

export type SaleHistorySortBy = "discountPct" | "price" | "releaseDate" | "title";
export type SaleHistorySortDir = "asc" | "desc";

export interface SaleHistoryPrice {
  originalPrice: number;
  discountPrice: number;
  discount: number;
  discountPct: number;
  currencyCode: string;
}

export interface SaleHistoryOffer extends SingleOffer {
  salePrice: SaleHistoryPrice;
}

export interface SaleHistoryMeta {
  country: string;
  region: string;
  locale: string;
  sale: {
    name: string;
    startDate: string;
    endDate: string;
    offerCount: number;
    averageDiscountPct: number;
    coverImage: string | null;
  };
  pagination: {
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
    total?: number;
  };
}

export interface FetchSaleHistoryParams {
  name: string;
  q?: string;
  sortBy?: SaleHistorySortBy;
  sortDir?: SaleHistorySortDir;
  country?: string;
  locale?: string;
  limit?: number;
  cursor?: string;
}

export const DEFAULT_SALE_HISTORY_LIMIT = 24;

export function getSaleHistoryErrorStatus(error: unknown): number | undefined {
  if (error && typeof error === "object" && "status" in error) {
    const status = (error as HttpError).status;
    return typeof status === "number" ? status : undefined;
  }
  return undefined;
}

export async function fetchSaleHistory(
  params: FetchSaleHistoryParams,
): Promise<V1Envelope<SaleHistoryOffer[], SaleHistoryMeta>> {
  const name = params.name.trim();
  const q = params.q?.trim() || undefined;
  const limit = params.limit ?? DEFAULT_SALE_HISTORY_LIMIT;

  return httpClient.v1GetEnvelope<SaleHistoryOffer[], SaleHistoryMeta>("/sales/history", {
    params: {
      name,
      q,
      sortBy: params.sortBy,
      sortDir: params.sortDir,
      country: params.country,
      locale: params.locale,
      limit,
      cursor: params.cursor,
    },
    timeout: 15_000,
  });
}

export const saleHistoryInfiniteQueryOptions = (params: Omit<FetchSaleHistoryParams, "cursor">) => {
  const name = params.name.trim();
  const q = params.q?.trim() || undefined;
  const sortBy: SaleHistorySortBy = params.sortBy ?? "discountPct";
  const sortDir: SaleHistorySortDir = params.sortDir ?? "desc";
  const country = params.country ?? "US";
  const locale = params.locale;
  const limit = params.limit ?? DEFAULT_SALE_HISTORY_LIMIT;

  return infiniteQueryOptions({
    queryKey: ["sale-history", { name, q, sortBy, sortDir, country, locale, limit }] as const,
    queryFn: ({ pageParam }) =>
      fetchSaleHistory({
        name,
        q,
        sortBy,
        sortDir,
        country,
        locale,
        limit,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.meta.pagination.hasMore
        ? (lastPage.meta.pagination.nextCursor ?? undefined)
        : undefined,
    enabled: name.length > 0,
    staleTime: 60_000,
    retry: (failureCount, error) => {
      const status = getSaleHistoryErrorStatus(error);
      if (status === 404 || status === 400) {
        return false;
      }
      return failureCount < 1;
    },
  });
};
