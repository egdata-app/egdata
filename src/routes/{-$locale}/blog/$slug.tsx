import {
  ArrowLeft02Icon,
  ArrowRight01Icon,
  FileSearchIcon,
  InformationCircleIcon,
  SecurityLockIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { zodSearchValidator } from "@tanstack/router-zod-adapter";
import { z } from "zod";
import { Image } from "@/components/app/image";
import { Link } from "@/components/app/localized-link";
import { ArticleTypeBadge, PromotedArticleBadge } from "@/components/blog/article-type-badge";
import { BlogArticleContent } from "@/components/blog/blog-article-content";
import { BlogCard, formatBlogDate } from "@/components/blog/blog-card";
import { BlogFeaturedGames } from "@/components/blog/blog-featured-games";
import { BlogPreviewBanner } from "@/components/blog/blog-preview-banner";
import { BlogShareBar } from "@/components/blog/blog-share-bar";
import { BlogSources } from "@/components/blog/blog-sources";
import { BlogToc } from "@/components/blog/blog-toc";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocale } from "@/hooks/use-locale";
import { getBlogDisplayDate, parseBlogContent } from "@/lib/blog-content";
import { countBlogWords } from "@/lib/blog-json-ld";
import { generateBlogArticleMeta, type BlogArticleMetaInput } from "@/lib/generate-blog-meta";
import i18n, { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  blogArticleQueryOptions,
  blogArticlesListQueryOptions,
  type BlogArticleLookupResult,
} from "@/queries/blog";
import { isPromotedBlogArticle, type BlogArticle } from "@/types/blog";

const articleSearchSchema = z.object({
  preview: z
    .preprocess(
      (value) => (typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined),
      z.string().optional(),
    )
    .optional(),
});

export const Route = createFileRoute("/{-$locale}/blog/$slug")({
  validateSearch: zodSearchValidator(articleSearchSchema),

  loaderDeps: ({ search }) => ({
    preview: search.preview,
  }),

  loader: async ({ params, context, deps }) => {
    const { queryClient, locale } = context;
    const { slug } = params;
    const preview = deps.preview;
    const query = blogArticleQueryOptions(slug, preview);

    let lookup: BlogArticleLookupResult | null = null;

    if (import.meta.env.SSR) {
      lookup = await queryClient.ensureQueryData(query).catch(() => null);
    } else {
      lookup = queryClient.getQueryData(query.queryKey) ?? null;
      void queryClient.prefetchQuery(query);
    }

    let articleMeta: BlogArticleMetaInput | null = null;
    let wordCount = 0;

    if (lookup?.kind === "ok") {
      const { article } = lookup;
      wordCount = countBlogWords(article.content);
      articleMeta = {
        slug: article.slug,
        title: article.title,
        summary: article.summary,
        coverImage: article.coverImage,
        articleType: article.articleType,
        tags: article.tags,
        games: article.games,
        sources: article.sources,
        readingTimeMinutes: article.readingTimeMinutes,
        status: article.status,
        isPromoted: article.isPromoted,
        promotion: article.promotion,
        date: article.date,
        publishedAt: article.publishedAt,
        createdAt: article.createdAt,
        updatedAt: article.updatedAt,
      };
    }

    return {
      slug,
      preview,
      locale,
      isPreview: Boolean(preview || (lookup?.kind === "ok" && lookup.preview)),
      articleMeta,
      wordCount,
      lookupKind: lookup?.kind ?? null,
    };
  },

  headers: ({ loaderData }) => ({
    "Cache-Control": loaderData?.isPreview
      ? "private, no-store"
      : "public, s-maxage=120, stale-while-revalidate=600",
  }),

  head: ({ loaderData }) => {
    if (!loaderData) {
      return {};
    }

    if (loaderData.lookupKind === "invalid-preview") {
      return {
        meta: [
          { title: `${i18n.t("blog.preview.invalidTitle")} | ${i18n.t("blog.meta.siteSuffix")}` },
          { name: "robots", content: "noindex, nofollow" },
        ],
      };
    }

    if (loaderData.lookupKind === "not-found") {
      return {
        meta: [
          { title: `${i18n.t("blog.notFound.title")} | ${i18n.t("blog.meta.siteSuffix")}` },
          { name: "robots", content: "noindex, nofollow" },
        ],
      };
    }

    if (!loaderData.articleMeta) {
      return {};
    }

    return generateBlogArticleMeta(loaderData.articleMeta, {
      isPreview: loaderData.isPreview,
      locale: loaderData.locale,
      wordCount: loaderData.wordCount,
    });
  },

  component: BlogArticlePage,
});

function BlogArticleSkeleton() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-10 w-3/4" />
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="aspect-video w-full rounded-2xl" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
        <div className="space-y-4 lg:col-span-4">
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    </main>
  );
}

function BlogArticlePage() {
  const { t } = useTranslation();
  const { slug } = Route.useParams();
  const { preview } = Route.useSearch();
  const { data: lookup, isLoading, isError } = useQuery(blogArticleQueryOptions(slug, preview));

  if (isLoading) {
    return <BlogArticleSkeleton />;
  }

  if (lookup?.kind === "invalid-preview") {
    return (
      <main className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col items-center justify-center gap-5 px-4 py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
          <HugeiconsIcon icon={SecurityLockIcon} size={26} strokeWidth={1.7} aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            {t("blog.preview.invalidTitle")}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("blog.preview.invalidDescription")}
          </p>
        </div>
        <Link
          to="/{-$locale}/blog"
          search={{}}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <HugeiconsIcon icon={ArrowLeft02Icon} size={15} strokeWidth={1.9} aria-hidden="true" />
          <span>{t("blog.actions.backToBlog")}</span>
        </Link>
      </main>
    );
  }

  if (isError || !lookup || lookup.kind === "not-found") {
    return (
      <main className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col items-center justify-center gap-5 px-4 py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-card text-muted-foreground">
          <HugeiconsIcon icon={FileSearchIcon} size={26} strokeWidth={1.7} aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            {t("blog.notFound.title")}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("blog.notFound.description")}
          </p>
        </div>
        <Link
          to="/{-$locale}/blog"
          search={{}}
          className="inline-flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/15 px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          <HugeiconsIcon icon={ArrowLeft02Icon} size={15} strokeWidth={1.9} aria-hidden="true" />
          <span>{t("blog.actions.backToBlog")}</span>
        </Link>
      </main>
    );
  }

  return <BlogArticleView article={lookup.article} isPreview={lookup.preview} />;
}

function BlogArticleView({ article, isPreview }: { article: BlogArticle; isPreview: boolean }) {
  const { t } = useTranslation();
  const { locale, timezone } = useLocale();
  const isPromoted = isPromotedBlogArticle(article);

  const { segments, toc } = useMemo(
    () => parseBlogContent(article.content, { isPromoted }),
    [article.content, isPromoted],
  );

  const { data: relatedResponse } = useQuery({
    ...blogArticlesListQueryOptions({
      articleType: article.articleType,
      limit: 4,
    }),
    enabled: !isPreview,
  });

  const relatedArticles = useMemo(
    () => (relatedResponse?.data ?? []).filter((item) => item.slug !== article.slug).slice(0, 3),
    [relatedResponse?.data, article.slug],
  );

  const publishedIso = getBlogDisplayDate(article);
  const publishedLabel = formatBlogDate(publishedIso, locale, timezone);
  const updatedLabel = formatBlogDate(article.updatedAt, locale, timezone);
  const showUpdated = Boolean(updatedLabel && publishedLabel && updatedLabel !== publishedLabel);

  const customDisclosure = article.promotion?.disclosure?.trim();
  const promotionPartner = article.promotion?.partner?.trim();
  const promotionDisclosure = customDisclosure
    ? customDisclosure
    : article.promotion?.kind === "sponsored"
      ? promotionPartner
        ? t("blog.promoted.sponsoredDisclosureWithPartner", { partner: promotionPartner })
        : t("blog.promoted.sponsoredDisclosure")
      : promotionPartner
        ? t("blog.promoted.affiliateDisclosureWithPartner", { partner: promotionPartner })
        : t("blog.promoted.affiliateDisclosure");

  const hasSidebar = toc.length >= 2 || article.games.length > 0;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-4 py-6 sm:px-6 lg:py-8">
      {isPreview && <BlogPreviewBanner status={article.status} version={article.version} />}

      {/* Top Breadcrumb + Share */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link
            to="/{-$locale}/blog"
            search={{}}
            className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-primary"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>{t("blog.heading")}</span>
          </Link>
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={13}
            strokeWidth={1.8}
            className="text-muted-foreground/60"
            aria-hidden="true"
          />
          <Link
            to="/{-$locale}/blog"
            search={{ articleType: article.articleType }}
            className="font-medium transition-colors hover:text-primary"
          >
            {t(`blog.categories.${article.articleType}`)}
          </Link>
        </nav>

        <BlogShareBar slug={article.slug} title={article.title} />
      </div>

      {/* Article Header */}
      <article className="space-y-8">
        <header className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/{-$locale}/blog"
              search={{ articleType: article.articleType }}
              className="focus-visible:outline-none"
            >
              <ArticleTypeBadge articleType={article.articleType} size="md" />
            </Link>

            {isPromoted && <PromotedArticleBadge promotion={article.promotion} size="md" />}

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground tabular-nums">
              {publishedLabel && <time dateTime={publishedIso ?? undefined}>{publishedLabel}</time>}
              {showUpdated && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{t("blog.article.updatedOn", { date: updatedLabel })}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {t("blog.readingTime", { minutes: Math.max(1, article.readingTimeMinutes || 1) })}
              </span>
            </div>
          </div>

          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem]">
            {article.title}
          </h1>

          <p className="max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {article.summary}
          </p>

          {article.coverImage && (
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-card shadow-xl shadow-black/30">
              <Image
                src={article.coverImage}
                alt={article.title}
                width={1280}
                height={720}
                quality="high"
                priority="high"
                sizes="(min-width: 1280px) 1152px, 100vw"
                className="aspect-video w-full object-cover"
              />
            </div>
          )}
        </header>

        {/* Body + Sticky Sidebar */}
        <div
          className={hasSidebar ? "grid grid-cols-1 gap-10 lg:grid-cols-12" : "mx-auto max-w-3xl"}
        >
          <div className={hasSidebar ? "space-y-8 lg:col-span-8" : "space-y-8"}>
            {isPromoted && (
              <aside
                aria-label={t("blog.promoted.disclosureAriaLabel")}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-relaxed",
                  article.promotion?.kind === "affiliate"
                    ? "border-violet-400/30 bg-violet-500/10 text-violet-100/90"
                    : "border-amber-400/30 bg-amber-500/10 text-amber-100/90",
                )}
              >
                <HugeiconsIcon
                  icon={InformationCircleIcon}
                  size={16}
                  strokeWidth={1.8}
                  className={cn(
                    "mt-0.5 shrink-0",
                    article.promotion?.kind === "affiliate" ? "text-violet-300" : "text-amber-300",
                  )}
                  aria-hidden="true"
                />
                <p className="min-w-0">
                  <span>{promotionDisclosure}</span>{" "}
                  <Link
                    to="/{-$locale}/privacy"
                    hash="affiliate-links"
                    className={cn(
                      "font-semibold underline underline-offset-2 transition-colors",
                      article.promotion?.kind === "affiliate"
                        ? "text-violet-200 decoration-violet-300/40 hover:text-violet-100"
                        : "text-amber-200 decoration-amber-300/40 hover:text-amber-100",
                    )}
                  >
                    {t("blog.promoted.learnMore")}
                  </Link>
                </p>
              </aside>
            )}

            <BlogArticleContent segments={segments} games={article.games} />

            {/* Tags */}
            {article.tags.length > 0 && (
              <section
                aria-label={t("blog.article.tags")}
                className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-6"
              >
                <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("blog.article.tags")}
                </span>
                {article.tags.map((tag) => (
                  <Link
                    key={tag}
                    to="/{-$locale}/blog"
                    search={{ tag }}
                    className="inline-flex items-center rounded-full border border-border/70 bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    #{tag}
                  </Link>
                ))}
              </section>
            )}

            {/* Mobile Featured Games (above sources on small screens) */}
            {article.games.length > 0 && (
              <div className="lg:hidden">
                <BlogFeaturedGames games={article.games} />
              </div>
            )}

            {/* Sources */}
            <BlogSources sources={article.sources} />
          </div>

          {/* Desktop Sidebar */}
          {hasSidebar && (
            <aside className="hidden lg:col-span-4 lg:block">
              <div className="sticky top-24 flex max-h-[calc(100vh-7rem)] flex-col gap-5">
                <BlogToc
                  items={toc}
                  className={
                    article.games.length > 0 ? "max-h-[min(22rem,40vh)] shrink-0" : "min-h-0"
                  }
                />
                <BlogFeaturedGames games={article.games} className="min-h-0" />
              </div>
            </aside>
          )}
        </div>
      </article>

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <section
          aria-labelledby="blog-related-heading"
          className="space-y-6 border-t border-border/60 pt-10"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="blog-related-heading"
              className="font-display text-2xl font-bold tracking-tight text-foreground"
            >
              {t("blog.article.moreInCategory", {
                category: t(`blog.categories.${article.articleType}`),
              })}
            </h2>
            <Link
              to="/{-$locale}/blog"
              search={{ articleType: article.articleType }}
              className="text-xs font-semibold text-primary hover:underline"
            >
              {t("blog.actions.viewAll")}
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedArticles.map((related) => (
              <BlogCard key={related._id} article={related} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
