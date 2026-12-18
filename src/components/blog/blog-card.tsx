import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { DateTime } from "luxon";
import { Image } from "@/components/app/image";
import { Link } from "@/components/app/localized-link";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocale } from "@/hooks/use-locale";
import { getBlogDisplayDate } from "@/lib/blog-content";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { isPromotedBlogArticle, type BlogArticleSummary } from "@/types/blog";
import {
  ArticleTypeBadge,
  BLOG_ARTICLE_TYPE_META,
  PromotedArticleBadge,
} from "./article-type-badge";

export function formatBlogDate(
  isoDate: string | null,
  locale?: string,
  timezone?: string,
): string | null {
  if (!isoDate) return null;
  const parsed = DateTime.fromISO(isoDate, { zone: "utc" });
  if (!parsed.isValid) return null;

  return parsed
    .setZone(timezone || "UTC")
    .setLocale(locale || "en-US")
    .toLocaleString(DateTime.DATE_MED);
}

function CoverFallback({ articleType }: { articleType: BlogArticleSummary["articleType"] }) {
  const meta = BLOG_ARTICLE_TYPE_META[articleType];
  const Icon = meta.icon;

  return (
    <div
      className={cn(
        "relative flex h-full w-full items-center justify-center bg-card bg-gradient-to-br",
        meta.accentGradient,
      )}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-background/70 text-foreground/75 shadow-lg shadow-black/25 backdrop-blur-sm">
        <Icon className="h-8 w-8" />
      </div>
    </div>
  );
}

export function BlogFeaturedCard({ article }: { article: BlogArticleSummary }) {
  const { t } = useTranslation();
  const { locale, timezone } = useLocale();
  const displayDate = formatBlogDate(getBlogDisplayDate(article), locale, timezone);

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-white/10 bg-card/85 shadow-sm transition-[border-color,box-shadow,background-color] duration-200 hover:border-primary/50 hover:bg-card hover:shadow-xl hover:shadow-black/35">
      <Link
        to="/{-$locale}/blog/$slug"
        params={{ slug: article.slug }}
        className="grid grid-cols-1 lg:grid-cols-12 focus-visible:outline-none"
      >
        <div className="relative aspect-video w-full overflow-hidden lg:col-span-7 lg:aspect-auto lg:min-h-[340px]">
          {article.coverImage ? (
            <Image
              src={article.coverImage}
              alt={article.title}
              width={1200}
              height={675}
              quality="high"
              priority="high"
              sizes="(min-width: 1024px) 60vw, 100vw"
              style={{ height: "100%", aspectRatio: "auto" }}
              className="h-full w-full object-cover transition-transform duration-300 ease-out will-change-transform group-hover:scale-[1.03]"
            />
          ) : (
            <CoverFallback articleType={article.articleType} />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/80 via-background/15 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-card/70" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 via-black/15 to-transparent" />
          <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
            <ArticleTypeBadge articleType={article.articleType} size="md" surface="image" />
            {isPromotedBlogArticle(article) ? (
              <PromotedArticleBadge promotion={article.promotion} size="md" surface="image" />
            ) : (
              <span className="rounded-full border border-white/20 bg-zinc-950/80 px-2.5 py-1 text-[0.7rem] font-medium text-white/95 shadow-sm shadow-black/40 backdrop-blur-md">
                {t("blog.labels.featured")}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-5 p-6 sm:p-8 lg:col-span-5">
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground tabular-nums">
              {displayDate && (
                <time dateTime={getBlogDisplayDate(article) ?? undefined}>{displayDate}</time>
              )}
              {displayDate && <span aria-hidden="true">·</span>}
              <span>
                {t("blog.readingTime", { minutes: Math.max(1, article.readingTimeMinutes || 1) })}
              </span>
              {article.games.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{t("blog.gamesCount", { count: article.games.length })}</span>
                </>
              )}
            </div>

            <h2 className="font-display text-2xl font-bold leading-tight tracking-tight text-foreground transition-colors duration-200 group-hover:text-primary sm:text-3xl">
              {article.title}
            </h2>

            <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {article.summary}
            </p>
          </div>

          <div className="space-y-4">
            {article.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {article.tags.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-border/70 bg-background/60 px-2 py-0.5 text-[0.7rem] font-medium text-muted-foreground"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
              <span>{t("blog.actions.readArticle")}</span>
              <HugeiconsIcon
                icon={ArrowUpRight01Icon}
                size={16}
                strokeWidth={2}
                className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function BlogCard({ article }: { article: BlogArticleSummary }) {
  const { t } = useTranslation();
  const { locale, timezone } = useLocale();
  const displayDate = formatBlogDate(getBlogDisplayDate(article), locale, timezone);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-card/80 shadow-sm transition-[border-color,box-shadow,background-color] duration-200 hover:border-primary/50 hover:bg-card hover:shadow-lg hover:shadow-black/35">
      <Link
        to="/{-$locale}/blog/$slug"
        params={{ slug: article.slug }}
        className="flex h-full flex-col focus-visible:outline-none"
      >
        <div className="relative aspect-video w-full overflow-hidden border-b border-white/5">
          {article.coverImage ? (
            <Image
              src={article.coverImage}
              alt={article.title}
              width={640}
              height={360}
              quality="medium"
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="h-full w-full object-cover transition-transform duration-300 ease-out will-change-transform group-hover:scale-[1.035]"
            />
          ) : (
            <CoverFallback articleType={article.articleType} />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 via-black/15 to-transparent" />
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
            <ArticleTypeBadge articleType={article.articleType} size="sm" surface="image" />
            {isPromotedBlogArticle(article) && (
              <PromotedArticleBadge promotion={article.promotion} size="sm" surface="image" />
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-4 p-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums">
              {displayDate && (
                <time dateTime={getBlogDisplayDate(article) ?? undefined}>{displayDate}</time>
              )}
              {displayDate && <span aria-hidden="true">·</span>}
              <span>
                {t("blog.readingTime", { minutes: Math.max(1, article.readingTimeMinutes || 1) })}
              </span>
            </div>

            <h3 className="font-display text-lg font-semibold leading-snug tracking-tight text-foreground line-clamp-2 transition-colors duration-200 group-hover:text-primary">
              {article.title}
            </h3>

            <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
              {article.summary}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2.5">
            <div className="flex flex-wrap gap-1.5 overflow-hidden">
              {article.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="max-w-[140px] truncate rounded-md border border-border/70 bg-background/60 px-2 py-0.5 text-[0.7rem] font-medium text-muted-foreground"
                >
                  #{tag}
                </span>
              ))}
              {article.tags.length === 0 && article.games.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  {t("blog.gamesCount", { count: article.games.length })}
                </span>
              )}
            </div>
            <HugeiconsIcon
              icon={ArrowUpRight01Icon}
              size={16}
              strokeWidth={1.8}
              className="shrink-0 text-muted-foreground transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </div>
        </div>
      </Link>
    </article>
  );
}

export function BlogFeaturedCardSkeleton() {
  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-white/10 bg-card/80 lg:grid-cols-12">
      <Skeleton className="aspect-video w-full rounded-none lg:col-span-7 lg:min-h-[340px]" />
      <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-5">
        <div className="space-y-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-6 w-20" />
        </div>
      </div>
    </div>
  );
}

export function BlogCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-card/80">
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
  );
}
