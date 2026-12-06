import type { V1PaginationMeta } from "@/lib/v1-adapters";

export const BLOG_ARTICLE_TYPES = [
  "free-games",
  "deals",
  "news",
  "rankings",
  "backend-spotlight",
  "roundup",
  "monthly-stats",
] as const;

export type BlogArticleType = (typeof BLOG_ARTICLE_TYPES)[number];

export type BlogArticleStatus = "draft" | "published" | "archived";

export interface BlogArticleGame {
  offerId: string;
  namespace: string;
  title: string;
}

export interface BlogArticleSource {
  label: string;
  url: string;
}

export interface BlogArticleSummary {
  _id: string;
  slug: string;
  title: string;
  summary: string;
  coverImage: string;
  articleType: BlogArticleType;
  tags: string[];
  games: BlogArticleGame[];
  sources: BlogArticleSource[];
  readingTimeMinutes: number;
  status: BlogArticleStatus;
  date: string | null;
  publishedAt: string | null;
  version: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface BlogArticle extends BlogArticleSummary {
  content: string;
}

export interface BlogListFilters {
  articleType?: BlogArticleType;
  tag?: string;
  offerId?: string;
}

export interface BlogListMeta {
  pagination?: V1PaginationMeta;
  filters?: {
    articleType: BlogArticleType | null;
    tag: string | null;
    offerId: string | null;
  };
}

export interface BlogDetailMeta {
  preview: boolean;
}

export function isBlogArticleType(value: unknown): value is BlogArticleType {
  return typeof value === "string" && (BLOG_ARTICLE_TYPES as readonly string[]).includes(value);
}
