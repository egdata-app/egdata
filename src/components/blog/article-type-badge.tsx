import { Megaphone01Icon, Tag01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ComponentType } from "react";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { BlogArticlePromotion, BlogArticleType } from "@/types/blog";
import {
  BackendSpotlightGlyph,
  DealsGlyph,
  FreeGamesGlyph,
  MonthlyStatsGlyph,
  NewsGlyph,
  RankingsGlyph,
  RoundupGlyph,
} from "./blog-icons";

export interface ArticleTypeMeta {
  icon: ComponentType<{ className?: string }>;
  badgeClass: string;
  imageBadgeClass: string;
  activePillClass: string;
  accentGradient: string;
  labelKey: `blog.categories.${BlogArticleType}`;
}

export const BLOG_ARTICLE_TYPE_META: Record<BlogArticleType, ArticleTypeMeta> = {
  "free-games": {
    icon: FreeGamesGlyph,
    badgeClass: "border-emerald-400/25 bg-emerald-500/15 text-emerald-300",
    imageBadgeClass:
      "border-emerald-400/45 bg-zinc-950/80 text-emerald-200 shadow-sm shadow-black/40",
    activePillClass: "border-emerald-400/45 bg-emerald-500/20 text-emerald-200",
    accentGradient: "from-emerald-500/20 via-emerald-500/5 to-transparent",
    labelKey: "blog.categories.free-games",
  },
  deals: {
    icon: DealsGlyph,
    badgeClass: "border-sky-400/25 bg-sky-500/15 text-sky-300",
    imageBadgeClass: "border-sky-400/45 bg-zinc-950/80 text-sky-200 shadow-sm shadow-black/40",
    activePillClass: "border-sky-400/45 bg-sky-500/20 text-sky-200",
    accentGradient: "from-sky-500/20 via-sky-500/5 to-transparent",
    labelKey: "blog.categories.deals",
  },
  news: {
    icon: NewsGlyph,
    badgeClass: "border-amber-400/25 bg-amber-500/15 text-amber-300",
    imageBadgeClass: "border-amber-400/45 bg-zinc-950/80 text-amber-200 shadow-sm shadow-black/40",
    activePillClass: "border-amber-400/45 bg-amber-500/20 text-amber-200",
    accentGradient: "from-amber-500/20 via-amber-500/5 to-transparent",
    labelKey: "blog.categories.news",
  },
  rankings: {
    icon: RankingsGlyph,
    badgeClass: "border-violet-400/25 bg-violet-500/15 text-violet-300",
    imageBadgeClass:
      "border-violet-400/45 bg-zinc-950/80 text-violet-200 shadow-sm shadow-black/40",
    activePillClass: "border-violet-400/45 bg-violet-500/20 text-violet-200",
    accentGradient: "from-violet-500/20 via-violet-500/5 to-transparent",
    labelKey: "blog.categories.rankings",
  },
  "backend-spotlight": {
    icon: BackendSpotlightGlyph,
    badgeClass: "border-cyan-400/25 bg-cyan-500/15 text-cyan-300",
    imageBadgeClass: "border-cyan-400/45 bg-zinc-950/80 text-cyan-200 shadow-sm shadow-black/40",
    activePillClass: "border-cyan-400/45 bg-cyan-500/20 text-cyan-200",
    accentGradient: "from-cyan-500/20 via-cyan-500/5 to-transparent",
    labelKey: "blog.categories.backend-spotlight",
  },
  roundup: {
    icon: RoundupGlyph,
    badgeClass: "border-rose-400/25 bg-rose-500/15 text-rose-300",
    imageBadgeClass: "border-rose-400/45 bg-zinc-950/80 text-rose-200 shadow-sm shadow-black/40",
    activePillClass: "border-rose-400/45 bg-rose-500/20 text-rose-200",
    accentGradient: "from-rose-500/20 via-rose-500/5 to-transparent",
    labelKey: "blog.categories.roundup",
  },
  "monthly-stats": {
    icon: MonthlyStatsGlyph,
    badgeClass: "border-indigo-400/25 bg-indigo-500/15 text-indigo-300",
    imageBadgeClass:
      "border-indigo-400/45 bg-zinc-950/80 text-indigo-200 shadow-sm shadow-black/40",
    activePillClass: "border-indigo-400/45 bg-indigo-500/20 text-indigo-200",
    accentGradient: "from-indigo-500/20 via-indigo-500/5 to-transparent",
    labelKey: "blog.categories.monthly-stats",
  },
};

export function ArticleTypeBadge({
  articleType,
  size = "sm",
  surface = "default",
  className,
}: {
  articleType: BlogArticleType;
  size?: "sm" | "md";
  surface?: "default" | "image";
  className?: string;
}) {
  const { t } = useTranslation();
  const meta = BLOG_ARTICLE_TYPE_META[articleType];
  const Icon = meta.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-tight backdrop-blur-md",
        size === "sm" ? "px-2.5 py-0.5 text-[0.7rem]" : "px-3 py-1 text-xs",
        surface === "image" ? meta.imageBadgeClass : meta.badgeClass,
        className,
      )}
    >
      <Icon
        className={size === "sm" ? "h-3.5 w-3.5 shrink-0" : "h-4 w-4 shrink-0"}
        aria-hidden="true"
      />
      <span>{t(meta.labelKey)}</span>
    </span>
  );
}

export function PromotedArticleBadge({
  promotion,
  size = "sm",
  surface = "default",
  className,
}: {
  promotion?: BlogArticlePromotion | null;
  size?: "sm" | "md";
  surface?: "default" | "image";
  className?: string;
}) {
  const { t } = useTranslation();
  const kind = promotion?.kind;
  const isAffiliate = kind === "affiliate";
  const label =
    kind === "sponsored"
      ? t("blog.promoted.sponsoredBadge")
      : isAffiliate
        ? t("blog.promoted.affiliateBadge")
        : t("blog.promoted.badge");

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-tight backdrop-blur-md",
        size === "sm" ? "px-2.5 py-0.5 text-[0.7rem]" : "px-3 py-1 text-xs",
        surface === "image"
          ? isAffiliate
            ? "border-violet-400/50 bg-zinc-950/80 text-violet-200 shadow-sm shadow-black/40"
            : "border-amber-400/50 bg-zinc-950/80 text-amber-200 shadow-sm shadow-black/40"
          : isAffiliate
            ? "border-violet-400/35 bg-violet-500/20 text-violet-200"
            : "border-amber-400/35 bg-amber-500/20 text-amber-200",
        className,
      )}
    >
      <HugeiconsIcon
        icon={isAffiliate ? Tag01Icon : Megaphone01Icon}
        size={size === "sm" ? 13 : 15}
        strokeWidth={1.9}
        className="shrink-0"
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
