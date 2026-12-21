import { httpClient } from "@/lib/http-client";
import type { SingleOffer } from "@/types/single-offer";

type TopSection = {
  elements: SingleOffer[];
  page: number;
  limit: number;
  total: number;
};

export const getTopSection = async (slug: string): Promise<TopSection> => {
  const data = await httpClient.v1Get<SingleOffer[] | TopSection | null>(`/offers/${slug}`, {
    params: {
      limit: 2,
    },
  });
  const elements = Array.isArray(data) ? data : Array.isArray(data?.elements) ? data.elements : [];

  return {
    elements,
    page: !Array.isArray(data) && typeof data?.page === "number" ? data.page : 1,
    limit: !Array.isArray(data) && typeof data?.limit === "number" ? data.limit : 2,
    total: !Array.isArray(data) && typeof data?.total === "number" ? data.total : elements.length,
  };
};
