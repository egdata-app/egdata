import { getBlogDisplayDate } from "./blog-content.ts";
import {
  isPromotedBlogArticle,
  type BlogArticle,
  type BlogArticleSummary,
  type BlogArticleType,
} from "../types/blog.ts";

const SITE_URL = "https://egdata.app";
const DEFAULT_IMAGE = "https://cdn.egdata.app/placeholder-1080.webp";
const LOGO_URL = "https://cdn.egdata.app/logo_simple_white_clean.png";

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const BLOG_URL = `${SITE_URL}/blog`;
const BLOG_ID = `${BLOG_URL}#blog`;

const ORGANIZATION_NODE = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: "EGDATA",
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: LOGO_URL,
  },
} as const;

const AUTHOR_NODE = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: "EGDATA",
  url: SITE_URL,
} as const;

function buildCanonicalUrl(path = "/"): string {
  if (!path || path === "/") return SITE_URL;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getSchemaTypeForArticle(
  articleType: BlogArticleType,
  isPromoted = false,
): "NewsArticle" | "BlogPosting" {
  if (isPromoted) {
    return "BlogPosting";
  }
  return articleType === "news" ? "NewsArticle" : "BlogPosting";
}

export function countBlogWords(html: string): number {
  if (!html || !html.trim()) return 0;
  const plain = html
    .replace(/<div\b[^>]*data-type=[^>]*>\s*<\/div>/gi, " ")
    .replace(/<\/?(?:strong|b|em|i|u|s|a|code|span|small|mark|sub|sup)\b[^>]*>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .trim();

  if (!plain) return 0;
  return plain.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}

export interface BlogArticleJsonLdOptions {
  categoryLabel?: string;
  blogLabel?: string;
  locale?: string;
  wordCount?: number;
}

export type BlogArticleJsonLdInput = Pick<
  BlogArticleSummary,
  | "slug"
  | "title"
  | "summary"
  | "coverImage"
  | "articleType"
  | "tags"
  | "games"
  | "sources"
  | "readingTimeMinutes"
  | "isPromoted"
  | "promotion"
  | "date"
  | "publishedAt"
  | "createdAt"
  | "updatedAt"
> & {
  content?: string;
};

export type BlogIndexJsonLdArticle = Pick<
  BlogArticleSummary,
  | "slug"
  | "title"
  | "summary"
  | "coverImage"
  | "articleType"
  | "isPromoted"
  | "promotion"
  | "date"
  | "publishedAt"
  | "createdAt"
>;

export function buildBlogArticleJsonLd(
  article: BlogArticle | BlogArticleJsonLdInput,
  options: BlogArticleJsonLdOptions = {},
) {
  const path = `/blog/${encodeURIComponent(article.slug)}`;
  const articleUrl = buildCanonicalUrl(path);
  const categoryUrl = `${BLOG_URL}?articleType=${encodeURIComponent(article.articleType)}`;
  const publishedTime = getBlogDisplayDate(article);
  const modifiedTime = article.updatedAt ?? publishedTime;
  const categoryLabel = options.categoryLabel || article.articleType;
  const blogLabel = options.blogLabel || "Blog";
  const inLanguage = options.locale || "en-US";
  const readingMinutes = Math.max(1, Math.round(article.readingTimeMinutes || 1));
  const wordCount =
    typeof options.wordCount === "number"
      ? options.wordCount
      : typeof article.content === "string"
        ? countBlogWords(article.content)
        : 0;

  const uniqueGames = Array.from(
    new Map(
      article.games
        .filter((game) => Boolean(game.offerId && game.title))
        .map((game) => [game.offerId, game]),
    ).values(),
  );

  const citations = Array.from(
    new Set(article.sources.map((source) => source.url).filter((url) => isSafeHttpUrl(url))),
  );
  const isPromoted = isPromotedBlogArticle(article);
  const sponsorPartner = article.promotion?.partner?.trim();

  const articleNode = {
    "@type": getSchemaTypeForArticle(article.articleType, isPromoted),
    "@id": `${articleUrl}#article`,
    url: articleUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    isPartOf: {
      "@type": "Blog",
      "@id": BLOG_ID,
      name: "EGDATA Blog",
      url: BLOG_URL,
    },
    headline: article.title,
    description: article.summary,
    image: [article.coverImage || DEFAULT_IMAGE],
    ...(publishedTime ? { datePublished: publishedTime } : {}),
    ...(modifiedTime ? { dateModified: modifiedTime } : {}),
    articleSection: categoryLabel,
    inLanguage,
    isAccessibleForFree: true,
    timeRequired: `PT${readingMinutes}M`,
    ...(wordCount > 0 ? { wordCount } : {}),
    author: AUTHOR_NODE,
    publisher: ORGANIZATION_NODE,
    ...(sponsorPartner
      ? {
          sponsor: {
            "@type": "Organization",
            name: sponsorPartner,
          },
        }
      : {}),
    ...(article.tags.length > 0 ? { keywords: article.tags } : {}),
    ...(uniqueGames.length > 0
      ? {
          about: uniqueGames.map((game) => ({
            "@type": "VideoGame",
            name: game.title,
            url: buildCanonicalUrl(`/offers/${encodeURIComponent(game.offerId)}`),
          })),
        }
      : {}),
    ...(citations.length > 0 ? { citation: citations } : {}),
  };

  const breadcrumbNode = {
    "@type": "BreadcrumbList",
    "@id": `${articleUrl}#breadcrumb`,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "EGDATA",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: blogLabel,
        item: BLOG_URL,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: categoryLabel,
        item: categoryUrl,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: article.title,
        item: articleUrl,
      },
    ],
  };

  return {
    "@context": "https://schema.org",
    "@graph": [articleNode, breadcrumbNode],
  };
}

export interface BlogIndexJsonLdOptions {
  title: string;
  description: string;
  blogLabel?: string;
  locale?: string;
  articleType?: BlogArticleType;
  categoryLabel?: string;
  tag?: string;
  categoryLabelResolver?: (type: BlogArticleType) => string;
}

export function buildBlogIndexJsonLd(
  articles: BlogIndexJsonLdArticle[],
  options: BlogIndexJsonLdOptions,
) {
  const inLanguage = options.locale || "en-US";
  const blogLabel = options.blogLabel || "Blog";

  const indexUrl = options.articleType
    ? `${BLOG_URL}?articleType=${encodeURIComponent(options.articleType)}`
    : options.tag
      ? `${BLOG_URL}?tag=${encodeURIComponent(options.tag)}`
      : BLOG_URL;

  const visibleArticles = articles.slice(0, 12);

  const blogNode = {
    "@type": "Blog",
    "@id": BLOG_ID,
    url: indexUrl,
    name: options.title,
    description: options.description,
    inLanguage,
    publisher: ORGANIZATION_NODE,
    ...(visibleArticles.length > 0
      ? {
          blogPost: visibleArticles.map((article) => {
            const url = buildCanonicalUrl(`/blog/${encodeURIComponent(article.slug)}`);
            const publishedTime = getBlogDisplayDate(article);
            const section =
              options.categoryLabelResolver?.(article.articleType) ?? article.articleType;
            return {
              "@type": getSchemaTypeForArticle(article.articleType, isPromotedBlogArticle(article)),
              headline: article.title,
              description: article.summary,
              url,
              image: [article.coverImage || DEFAULT_IMAGE],
              ...(publishedTime ? { datePublished: publishedTime } : {}),
              articleSection: section,
              author: AUTHOR_NODE,
            };
          }),
        }
      : {}),
  };

  const breadcrumbItems: Array<{
    "@type": "ListItem";
    position: number;
    name: string;
    item: string;
  }> = [
    {
      "@type": "ListItem",
      position: 1,
      name: "EGDATA",
      item: SITE_URL,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: blogLabel,
      item: BLOG_URL,
    },
  ];

  if (options.articleType) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 3,
      name: options.categoryLabel || options.articleType,
      item: `${BLOG_URL}?articleType=${encodeURIComponent(options.articleType)}`,
    });
  } else if (options.tag) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 3,
      name: `#${options.tag}`,
      item: `${BLOG_URL}?tag=${encodeURIComponent(options.tag)}`,
    });
  }

  const breadcrumbNode = {
    "@type": "BreadcrumbList",
    "@id": `${indexUrl}#breadcrumb`,
    itemListElement: breadcrumbItems,
  };

  const graph: Array<Record<string, unknown>> = [blogNode, breadcrumbNode];

  if (visibleArticles.length > 0) {
    graph.push({
      "@type": "ItemList",
      "@id": `${indexUrl}#list`,
      itemListOrder: "https://schema.org/ItemListOrderDescending",
      numberOfItems: visibleArticles.length,
      itemListElement: visibleArticles.map((article, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: buildCanonicalUrl(`/blog/${encodeURIComponent(article.slug)}`),
        name: article.title,
      })),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
