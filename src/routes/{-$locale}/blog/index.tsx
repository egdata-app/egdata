import {
  Alert02Icon,
  Cancel01Icon,
  File02Icon,
  Loading03Icon,
  RefreshIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { zodSearchValidator } from "@tanstack/router-zod-adapter";
import { z } from "zod";
import { Link } from "@/components/app/localized-link";
import { BLOG_ARTICLE_TYPE_META } from "@/components/blog/article-type-badge";
import {
  BlogCard,
  BlogCardSkeleton,
  BlogFeaturedCard,
  BlogFeaturedCardSkeleton,
} from "@/components/blog/blog-card";
import { Button } from "@/components/ui/button";
import { generateBlogIndexMeta } from "@/lib/generate-blog-meta";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { blogArticlesInfiniteQueryOptions } from "@/queries/blog";
import { BLOG_ARTICLE_TYPES, isBlogArticleType, type BlogArticleType } from "@/types/blog";

const blogSearchSchema = z.object({
  articleType: z
    .preprocess(
      (value) => (isBlogArticleType(value) ? value : undefined),
      z.enum(BLOG_ARTICLE_TYPES).optional(),
    )
    .optional(),
  tag: z
    .preprocess(
      (value) => (typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined),
      z.string().max(100).optional(),
    )
    .optional(),
  offerId: z
    .preprocess(
      (value) => (typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined),
      z.string().max(128).optional(),
    )
    .optional(),
});

const UNFILTERED_PAGE_SIZE = 13;
const FILTERED_PAGE_SIZE = 12;

function pageSizeForFilters(filters: {
  articleType?: BlogArticleType;
  tag?: string;
  offerId?: string;
}) {
  return !filters.articleType && !filters.tag && !filters.offerId
    ? UNFILTERED_PAGE_SIZE
    : FILTERED_PAGE_SIZE;
}

export const Route = createFileRoute("/{-$locale}/blog/")({
  validateSearch: zodSearchValidator(blogSearchSchema),

  loaderDeps: ({ search }) => ({
    articleType: search.articleType,
    tag: search.tag,
    offerId: search.offerId,
  }),

  headers: () => ({
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
  }),

  loader: async ({ context, deps }) => {
    const { queryClient, locale } = context;
    const limit = pageSizeForFilters(deps);
    const listQuery = blogArticlesInfiniteQueryOptions({
      articleType: deps.articleType,
      tag: deps.tag,
      offerId: deps.offerId,
      limit,
    });

    if (import.meta.env.SSR) {
      await queryClient.prefetchInfiniteQuery(listQuery).catch(() => undefined);
    } else {
      void queryClient.prefetchInfiniteQuery(listQuery);
    }

    const cached = queryClient.getQueryData(listQuery.queryKey);
    const initialArticles = (cached?.pages[0]?.data ?? []).slice(0, 12).map((article) => ({
      slug: article.slug,
      title: article.title,
      summary: article.summary,
      coverImage: article.coverImage,
      articleType: article.articleType,
      date: article.date,
      publishedAt: article.publishedAt,
      createdAt: article.createdAt,
    }));

    return {
      articleType: deps.articleType,
      tag: deps.tag,
      offerId: deps.offerId,
      articles: initialArticles,
      locale,
    };
  },

  head: ({ loaderData }) =>
    generateBlogIndexMeta({
      articleType: loaderData?.articleType,
      tag: loaderData?.tag,
      articles: loaderData?.articles,
      locale: loaderData?.locale,
    }),

  component: BlogIndexPage,
});

function BlogIndexPage() {
  const { t } = useTranslation();
  const { articleType, tag, offerId } = Route.useSearch();
  const hasFilters = Boolean(articleType || tag || offerId);
  const limit = pageSizeForFilters({ articleType, tag, offerId });

  const { data, isLoading, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery(
      blogArticlesInfiniteQueryOptions({
        articleType,
        tag,
        offerId,
        limit,
      }),
    );

  const articles = data?.pages.flatMap((page) => page.data ?? []) ?? [];
  const totalCount = data?.pages[0]?.meta?.pagination?.total ?? null;
  const featuredArticle = !hasFilters && articles.length > 0 ? articles[0] : null;
  const gridArticles = featuredArticle ? articles.slice(1) : articles;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:py-8">
      {/* Editorial Header */}
      <header className="flex flex-col gap-4 border-b border-border/60 pb-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
              <span>{t("blog.eyebrow")}</span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {t("blog.heading")}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t("blog.subheading")}
            </p>
          </div>

          {typeof totalCount === "number" && (
            <div className="shrink-0 text-sm font-medium text-muted-foreground tabular-nums">
              {t("blog.totalArticles", { count: totalCount })}
            </div>
          )}
        </div>

        {/* Category Filter Bar */}
        <nav
          aria-label={t("blog.filters.categoriesAriaLabel")}
          className="flex flex-wrap items-center gap-2 pt-1"
        >
          <Link
            to="/{-$locale}/blog"
            search={{ tag, offerId }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
              !articleType
                ? "border-primary/60 bg-primary/15 text-primary"
                : "border-border/70 bg-card/60 text-muted-foreground hover:border-white/20 hover:text-foreground",
            )}
          >
            {t("blog.filters.all")}
          </Link>

          {BLOG_ARTICLE_TYPES.map((type) => {
            const meta = BLOG_ARTICLE_TYPE_META[type];
            const Icon = meta.icon;
            const isActive = articleType === type;

            return (
              <Link
                key={type}
                to="/{-$locale}/blog"
                search={{
                  articleType: isActive ? undefined : type,
                  tag,
                  offerId,
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  isActive
                    ? meta.activePillClass
                    : "border-border/70 bg-card/60 text-muted-foreground hover:border-white/20 hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{t(meta.labelKey)}</span>
              </Link>
            );
          })}
        </nav>

        {/* Active Secondary Filter Chips */}
        {(tag || offerId) && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {tag && (
              <Link
                to="/{-$locale}/blog"
                search={{ articleType, offerId }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
              >
                <span>#{tag}</span>
                <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={2} aria-hidden="true" />
                <span className="sr-only">{t("blog.filters.clearTag")}</span>
              </Link>
            )}

            {offerId && (
              <Link
                to="/{-$locale}/blog"
                search={{ articleType, tag }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
              >
                <span>{t("blog.filters.offerFilter", { offerId })}</span>
                <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={2} aria-hidden="true" />
                <span className="sr-only">{t("blog.filters.clearOffer")}</span>
              </Link>
            )}

            <Link
              to="/{-$locale}/blog"
              search={{}}
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {t("blog.filters.clearAll")}
            </Link>
          </div>
        )}
      </header>

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-8">
          {!hasFilters && <BlogFeaturedCardSkeleton />}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <BlogCardSkeleton key={index} />
            ))}
          </div>
        </div>
      )}

      {/* Error State */}
      {!isLoading && isError && (
        <section className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-destructive/30 bg-card/80 px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-destructive/30 bg-destructive/15 text-destructive">
            <HugeiconsIcon icon={Alert02Icon} size={22} strokeWidth={1.8} aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {t("blog.error.loadFailedTitle")}
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {t("blog.error.loadFailedDescription")}
            </p>
          </div>
          <Button variant="outline" size="lg" onPress={() => void refetch()}>
            <HugeiconsIcon icon={RefreshIcon} size={15} strokeWidth={1.9} aria-hidden="true" />
            <span>{t("blog.actions.retry")}</span>
          </Button>
        </section>
      )}

      {/* Empty State */}
      {!isLoading && !isError && articles.length === 0 && (
        <section className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-white/10 bg-card/70 px-6 py-20 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-background/70 text-muted-foreground">
            <HugeiconsIcon icon={File02Icon} size={22} strokeWidth={1.7} aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-foreground">
              {hasFilters ? t("blog.empty.filteredTitle") : t("blog.empty.title")}
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {hasFilters ? t("blog.empty.filteredDescription") : t("blog.empty.description")}
            </p>
          </div>
          {hasFilters && (
            <Link
              to="/{-$locale}/blog"
              search={{}}
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/15 px-4 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              {t("blog.filters.clearAll")}
            </Link>
          )}
        </section>
      )}

      {/* Articles Content */}
      {!isLoading && !isError && articles.length > 0 && (
        <div className="space-y-8">
          {featuredArticle && <BlogFeaturedCard article={featuredArticle} />}

          {gridArticles.length > 0 && (
            <section
              aria-label={t("blog.sections.latestArticles")}
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {gridArticles.map((article) => (
                <BlogCard key={article._id} article={article} />
              ))}
            </section>
          )}

          {hasNextPage && (
            <div className="flex justify-center pt-4">
              <Button
                variant="outline"
                size="lg"
                isDisabled={isFetchingNextPage}
                onPress={() => void fetchNextPage()}
                className="h-10 px-6 text-sm"
              >
                {isFetchingNextPage ? (
                  <>
                    <HugeiconsIcon
                      icon={Loading03Icon}
                      size={16}
                      strokeWidth={2}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    <span>{t("blog.actions.loadingMore")}</span>
                  </>
                ) : (
                  <span>{t("blog.actions.loadMore")}</span>
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
