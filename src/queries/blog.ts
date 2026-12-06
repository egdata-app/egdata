import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { httpClient, type HttpError, type V1Envelope } from "@/lib/http-client";
import type {
  BlogArticle,
  BlogArticleSummary,
  BlogArticleType,
  BlogDetailMeta,
  BlogListFilters,
  BlogListMeta,
} from "@/types/blog";

export const DEFAULT_BLOG_PAGE_SIZE = 12;

export interface FetchBlogArticlesParams extends BlogListFilters {
  limit?: number;
  cursor?: string;
}

export type BlogArticleLookupResult =
  | {
      kind: "ok";
      article: BlogArticle;
      preview: boolean;
    }
  | {
      kind: "not-found";
    }
  | {
      kind: "invalid-preview";
    };

function getHttpStatus(error: unknown): number | undefined {
  if (error && typeof error === "object" && "status" in error) {
    const status = (error as HttpError).status;
    return typeof status === "number" ? status : undefined;
  }
  return undefined;
}

export async function fetchBlogArticles(
  params: FetchBlogArticlesParams = {},
): Promise<V1Envelope<BlogArticleSummary[], BlogListMeta>> {
  const limit = params.limit ?? DEFAULT_BLOG_PAGE_SIZE;

  return httpClient.v1GetEnvelope<BlogArticleSummary[], BlogListMeta>("/blog", {
    params: {
      limit,
      cursor: params.cursor,
      articleType: params.articleType,
      tag: params.tag?.trim() || undefined,
      offerId: params.offerId?.trim() || undefined,
    },
  });
}

export async function fetchBlogArticle(
  slug: string,
  options?: { preview?: string },
): Promise<BlogArticleLookupResult> {
  const previewToken = options?.preview?.trim();

  try {
    const envelope = await httpClient.v1GetEnvelope<BlogArticle, BlogDetailMeta>(
      `/blog/${encodeURIComponent(slug)}`,
      {
        params: previewToken ? { preview: previewToken } : undefined,
      },
    );

    if (!envelope?.data) {
      return { kind: "not-found" };
    }

    return {
      kind: "ok",
      article: envelope.data,
      preview: Boolean(envelope.meta?.preview),
    };
  } catch (error) {
    const status = getHttpStatus(error);
    if (status === 404) {
      return { kind: "not-found" };
    }
    if (status === 403 && previewToken) {
      return { kind: "invalid-preview" };
    }
    throw error;
  }
}

export const blogArticlesInfiniteQueryOptions = (
  filters: BlogListFilters & { limit?: number } = {},
) => {
  const limit = filters.limit ?? DEFAULT_BLOG_PAGE_SIZE;
  const articleType = filters.articleType;
  const tag = filters.tag?.trim() || undefined;
  const offerId = filters.offerId?.trim() || undefined;

  return infiniteQueryOptions({
    queryKey: ["blog", "list", { articleType, tag, offerId, limit }],
    queryFn: ({ pageParam }) =>
      fetchBlogArticles({
        articleType,
        tag,
        offerId,
        limit,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      const pagination = lastPage.meta?.pagination;
      if (!pagination?.hasMore || !pagination.nextCursor) {
        return undefined;
      }
      return pagination.nextCursor;
    },
    staleTime: 60_000,
  });
};

export const blogArticlesListQueryOptions = (
  params: {
    articleType?: BlogArticleType;
    tag?: string;
    offerId?: string;
    limit?: number;
  } = {},
) => {
  const limit = params.limit ?? 4;
  const articleType = params.articleType;
  const tag = params.tag?.trim() || undefined;
  const offerId = params.offerId?.trim() || undefined;

  return queryOptions({
    queryKey: ["blog", "slice", { articleType, tag, offerId, limit }],
    queryFn: () =>
      fetchBlogArticles({
        articleType,
        tag,
        offerId,
        limit,
      }),
    staleTime: 60_000,
  });
};

export const blogArticleQueryOptions = (slug: string, preview?: string) => {
  const previewToken = preview?.trim() || undefined;

  return queryOptions({
    queryKey: ["blog", "article", { slug, preview: previewToken ?? null }],
    queryFn: () => fetchBlogArticle(slug, { preview: previewToken }),
    staleTime: previewToken ? 0 : 120_000,
    retry: (failureCount, error) => {
      const status = getHttpStatus(error);
      if (status === 403 || status === 404) {
        return false;
      }
      return failureCount < 1;
    },
  });
};
