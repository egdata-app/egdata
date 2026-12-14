import i18n from "@/lib/i18n";
import { createCanonicalLink, createSeoMeta } from "@/lib/seo";
import { getBlogDisplayDate } from "@/lib/blog-content";
import {
  buildBlogArticleJsonLd,
  buildBlogIndexJsonLd,
  serializeJsonLd,
  type BlogArticleJsonLdInput,
  type BlogIndexJsonLdArticle,
} from "@/lib/blog-json-ld";
import type { BlogArticleStatus, BlogArticleType } from "@/types/blog";

export { buildBlogArticleJsonLd, buildBlogIndexJsonLd, serializeJsonLd };

export type BlogArticleMetaInput = Omit<BlogArticleJsonLdInput, "content"> & {
  status: BlogArticleStatus;
};

export function generateBlogIndexMeta(filters?: {
  articleType?: BlogArticleType;
  tag?: string;
  articles?: BlogIndexJsonLdArticle[];
  locale?: string;
}) {
  const categoryLabel = filters?.articleType
    ? i18n.t(`blog.categories.${filters.articleType}`)
    : undefined;

  const title = categoryLabel
    ? i18n.t("blog.meta.categoryTitle", { category: categoryLabel })
    : filters?.tag
      ? i18n.t("blog.meta.tagTitle", { tag: filters.tag })
      : i18n.t("blog.meta.title");

  const description = categoryLabel
    ? i18n.t("blog.meta.categoryDescription", { category: categoryLabel })
    : i18n.t("blog.meta.description");

  const jsonLd = buildBlogIndexJsonLd(filters?.articles ?? [], {
    title,
    description,
    blogLabel: i18n.t("blog.heading"),
    locale: filters?.locale ?? i18n.language,
    articleType: filters?.articleType,
    categoryLabel,
    tag: filters?.tag,
    categoryLabelResolver: (type) => i18n.t(`blog.categories.${type}`),
  });

  return {
    meta: createSeoMeta({
      title,
      description,
      path: "/blog",
      type: "website",
    }),
    links: [createCanonicalLink("/blog")],
    scripts: [
      {
        type: "application/ld+json",
        children: serializeJsonLd(jsonLd),
      },
    ],
  };
}

export function generateBlogArticleMeta(
  article: BlogArticleMetaInput,
  options?: { isPreview?: boolean; locale?: string; wordCount?: number },
) {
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

  const scripts = isUnlisted
    ? []
    : [
        {
          type: "application/ld+json",
          children: serializeJsonLd(
            buildBlogArticleJsonLd(article, {
              categoryLabel,
              blogLabel: i18n.t("blog.heading"),
              locale: options?.locale ?? i18n.language,
              wordCount: options?.wordCount,
            }),
          ),
        },
      ];

  return {
    meta: articleMeta,
    links: isUnlisted ? [] : [createCanonicalLink(path)],
    scripts,
  };
}
