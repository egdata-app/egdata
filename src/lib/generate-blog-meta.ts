import i18n from "@/lib/i18n";
import { canonicalUrl, createCanonicalLink, createSeoMeta } from "@/lib/seo";
import { getBlogDisplayDate } from "@/lib/blog-content";
import type { BlogArticle, BlogArticleType } from "@/types/blog";

export function generateBlogIndexMeta(filters?: { articleType?: BlogArticleType; tag?: string }) {
  const categoryLabel = filters?.articleType
    ? i18n.t(`blog.categories.${filters.articleType}`)
    : null;

  const title = categoryLabel
    ? i18n.t("blog.meta.categoryTitle", { category: categoryLabel })
    : filters?.tag
      ? i18n.t("blog.meta.tagTitle", { tag: filters.tag })
      : i18n.t("blog.meta.title");

  const description = categoryLabel
    ? i18n.t("blog.meta.categoryDescription", { category: categoryLabel })
    : i18n.t("blog.meta.description");

  return {
    meta: createSeoMeta({
      title,
      description,
      path: "/blog",
      type: "website",
    }),
    links: [createCanonicalLink("/blog")],
  };
}

export function generateBlogArticleMeta(article: BlogArticle, options?: { isPreview?: boolean }) {
  const path = `/blog/${encodeURIComponent(article.slug)}`;
  const isUnlisted = Boolean(options?.isPreview || article.status !== "published");
  const publishedTime = getBlogDisplayDate(article);
  const categoryLabel = i18n.t(`blog.categories.${article.articleType}`);

  const baseMeta = createSeoMeta({
    title: `${article.title} | ${i18n.t("blog.meta.siteSuffix")}`,
    description: article.summary,
    path,
    image: article.coverImage || null,
    imageAlt: article.title,
    type: "article",
  });

  const articleMeta: Array<React.JSX.IntrinsicElements["meta"] | { title: string }> = [
    ...baseMeta,
    { property: "article:section", content: categoryLabel },
  ];

  if (publishedTime) {
    articleMeta.push({ property: "article:published_time", content: publishedTime });
  }

  if (article.updatedAt) {
    articleMeta.push({ property: "article:modified_time", content: article.updatedAt });
  }

  for (const tag of article.tags) {
    articleMeta.push({ property: "article:tag", content: tag });
  }

  if (isUnlisted) {
    articleMeta.push({ name: "robots", content: "noindex, nofollow" });
  }

  return {
    meta: articleMeta,
    links: isUnlisted ? [] : [createCanonicalLink(path)],
  };
}

export function buildBlogArticleJsonLd(article: BlogArticle) {
  const path = `/blog/${encodeURIComponent(article.slug)}`;
  const publishedTime = getBlogDisplayDate(article);

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.summary,
    ...(article.coverImage ? { image: [article.coverImage] } : {}),
    ...(publishedTime ? { datePublished: publishedTime } : {}),
    ...(article.updatedAt ? { dateModified: article.updatedAt } : {}),
    url: canonicalUrl(path),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl(path),
    },
    author: {
      "@type": "Organization",
      name: "EGDATA",
      url: "https://egdata.app",
    },
    publisher: {
      "@type": "Organization",
      name: "EGDATA",
      url: "https://egdata.app",
      logo: {
        "@type": "ImageObject",
        url: "https://cdn.egdata.app/logo_simple_white_clean.png",
      },
    },
    ...(article.tags.length > 0 ? { keywords: article.tags.join(", ") } : {}),
  };
}
