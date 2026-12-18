import { useState } from "react";
import { Crown, Trophy } from "lucide-react";
import { Image } from "@/components/app/image";
import { Link } from "@/components/app/localized-link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  YEAR_IN_REVIEW_COLLECTION_SLUGS,
  type YearInReviewCollectionSlug,
  type YearInReviewSnapshot,
} from "@/types/year-in-review";
import { ChapterShell } from "./chapter-shell";
import { formatReviewDateRange } from "./formatters";
import { ReviewOfferCard } from "./review-offer-card";

export interface ChartsChapterProps {
  year: number;
  data: YearInReviewSnapshot["charts"];
  onEnterChapter?: (id: string) => void;
}

export function ChartsChapter({ year, data, onEnterChapter }: ChartsChapterProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const [activeCollection, setActiveCollection] =
    useState<YearInReviewCollectionSlug>("top-sellers");

  const collectionLabel = (slug: YearInReviewCollectionSlug): string => {
    switch (slug) {
      case "top-sellers":
        return t("yearInReview.charts.tabs.topSellers");
      case "most-played":
        return t("yearInReview.charts.tabs.mostPlayed");
      case "top-wishlisted":
        return t("yearInReview.charts.tabs.topWishlisted");
      case "top-new-releases":
        return t("yearInReview.charts.tabs.topNewReleases");
    }
  };

  const modeLabel = (mode: "year-snapshots" | "lifetime-and-2026"): string =>
    mode === "year-snapshots"
      ? t("yearInReview.charts.modes.yearSnapshots")
      : t("yearInReview.charts.modes.lifetimeAndYear", { year });

  const coverageRange =
    data.snapshotCoverage.startDate && data.snapshotCoverage.endDate
      ? formatReviewDateRange(
          data.snapshotCoverage.startDate,
          data.snapshotCoverage.endDate,
          locale,
        )
      : null;

  const coverageLabel = coverageRange
    ? t("yearInReview.charts.coverageWithDates", {
        count: data.snapshotCoverage.snapshotCount.toLocaleString(locale),
        range: coverageRange,
      })
    : t("yearInReview.charts.coverageSnapshotsOnly", {
        count: data.snapshotCoverage.snapshotCount.toLocaleString(locale),
      });

  return (
    <ChapterShell
      id="chapter-charts"
      chapterNumber="04"
      eyebrow={t("yearInReview.charts.eyebrow")}
      title={t("yearInReview.charts.title", { year })}
      lead={t("yearInReview.charts.lead")}
      accent="gold"
      onEnterChapter={onEnterChapter}
      headerRight={
        <div className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Trophy className="size-3.5 text-yellow-400/80" aria-hidden="true" />
          <span>{coverageLabel}</span>
        </div>
      }
    >
      <Tabs
        selectedKey={activeCollection}
        onSelectionChange={(key) => setActiveCollection(String(key) as YearInReviewCollectionSlug)}
        className="w-full space-y-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-card/80 p-1 sm:w-fit">
            {YEAR_IN_REVIEW_COLLECTION_SLUGS.map((slug) => (
              <TabsTrigger
                key={slug}
                id={slug}
                className="rounded-lg px-3 py-1.5 text-xs font-medium data-selected:bg-yellow-500/15 data-selected:text-yellow-200"
              >
                {collectionLabel(slug)}
              </TabsTrigger>
            ))}
          </TabsList>

          {data.collections[activeCollection] ? (
            <span className="inline-flex w-fit items-center rounded-md bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              {modeLabel(data.collections[activeCollection].mode)}
            </span>
          ) : null}
        </div>

        {YEAR_IN_REVIEW_COLLECTION_SLUGS.map((slug) => {
          const collection = data.collections[slug];
          const items = collection?.items ?? [];
          const leader = items[0];
          const maxWeeks = Math.max(1, ...items.map((item) => item.weeksInTop10));

          return (
            <TabsContent key={slug} id={slug}>
              {items.length === 0 || !leader ? (
                <div className="rounded-2xl border border-border/70 bg-card/60 p-8 text-center text-sm text-muted-foreground">
                  {t("yearInReview.charts.empty")}
                </div>
              ) : (
                <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                  {/* Single #1 Leader Spotlight */}
                  <div className="space-y-2.5 lg:col-span-4">
                    <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                      <span>{t("yearInReview.charts.leaderTitle")}</span>
                      {leader.weeksAtNumber1 > 0 ? (
                        <span className="inline-flex items-center gap-1 font-mono text-yellow-300 tabular-nums">
                          <Crown className="size-3.5" aria-hidden="true" />
                          {t("yearInReview.charts.weeksAtNumber1", {
                            count: leader.weeksAtNumber1,
                          })}
                        </span>
                      ) : null}
                    </div>

                    <ReviewOfferCard
                      offer={leader}
                      badge={`#1 · ${t("yearInReview.charts.bestRankBadge", {
                        rank: leader.bestRank,
                      })}`}
                      metricLabel={t("yearInReview.charts.weeksInTop10Label")}
                      metricValue={t("yearInReview.charts.weeksCount", {
                        count: leader.weeksInTop10,
                      })}
                      highlightAccent="gold"
                    />
                  </div>

                  {/* Compact Ranked Leaderboard */}
                  <div className="rounded-2xl border border-border/70 bg-card/70 p-4 sm:p-5 lg:col-span-8">
                    <div className="mb-3.5 flex items-center justify-between gap-3">
                      <h3 className="font-display text-base font-semibold text-foreground">
                        {t("yearInReview.charts.leaderboardTitle", {
                          collection: collectionLabel(slug),
                        })}
                      </h3>

                      <div className="hidden items-center gap-3 text-[0.68rem] text-muted-foreground sm:flex">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-2 rounded-sm bg-yellow-400" aria-hidden="true" />
                          {t("yearInReview.charts.legendNumber1")}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-2 rounded-sm bg-slate-500/70" aria-hidden="true" />
                          {t("yearInReview.charts.legendTop10")}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {items.map((item, index) => {
                        const number1Pct = Math.round(
                          (Math.min(item.weeksAtNumber1, item.weeksInTop10) / maxWeeks) * 100,
                        );
                        const restWeeks = Math.max(0, item.weeksInTop10 - item.weeksAtNumber1);
                        const restPct = Math.round((restWeeks / maxWeeks) * 100);

                        return (
                          <div
                            key={`${slug}-row-${item.offerId}`}
                            className="rounded-xl border border-border/50 bg-background/45 px-3 py-2.5 transition-colors hover:border-yellow-400/35"
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className={cn(
                                    "flex size-6 shrink-0 items-center justify-center rounded-md font-mono text-[0.7rem] font-bold tabular-nums",
                                    index === 0
                                      ? "bg-yellow-500/20 text-yellow-300"
                                      : index < 3
                                        ? "bg-primary/15 text-primary"
                                        : "bg-muted/70 text-muted-foreground",
                                  )}
                                >
                                  {`#${index + 1}`}
                                </span>

                                <Link
                                  to="/{-$locale}/offers/$id"
                                  params={{ id: item.offerId }}
                                  className="h-11 w-8 shrink-0 overflow-hidden rounded border border-white/10 bg-muted"
                                  aria-label={item.fallbackTitle}
                                >
                                  <Image
                                    src={item.fallbackImage ?? undefined}
                                    alt={item.fallbackTitle}
                                    width={64}
                                    height={88}
                                    quality="low"
                                    className="size-full object-cover"
                                  />
                                </Link>

                                <div className="min-w-0">
                                  <Link
                                    to="/{-$locale}/offers/$id"
                                    params={{ id: item.offerId }}
                                    className="block truncate font-display text-sm font-semibold text-foreground hover:text-yellow-300 hover:underline"
                                  >
                                    {item.fallbackTitle}
                                  </Link>
                                  {item.sellerName ? (
                                    <p className="truncate text-xs text-muted-foreground">
                                      {item.sellerName}
                                    </p>
                                  ) : null}
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs tabular-nums">
                                {item.weeksAtNumber1 > 0 ? (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-yellow-500/12 px-2 py-0.5 font-mono text-[0.7rem] font-semibold text-yellow-300">
                                    <Crown className="size-3" aria-hidden="true" />
                                    {t("yearInReview.charts.weeksAtNumber1", {
                                      count: item.weeksAtNumber1,
                                    })}
                                  </span>
                                ) : null}

                                <span className="rounded-md bg-muted/60 px-2 py-0.5 font-mono text-[0.7rem] text-muted-foreground">
                                  {t("yearInReview.charts.bestRankBadge", {
                                    rank: item.bestRank,
                                  })}
                                </span>

                                <span className="min-w-[3.25rem] text-end font-mono font-semibold text-foreground">
                                  {t("yearInReview.charts.weeksCount", {
                                    count: item.weeksInTop10,
                                  })}
                                </span>
                              </div>
                            </div>

                            <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-muted/50">
                              {number1Pct > 0 ? (
                                <div
                                  className="h-full bg-gradient-to-r from-yellow-400 to-amber-400 transition-all duration-700"
                                  style={{ width: `${number1Pct}%` }}
                                />
                              ) : null}
                              {restPct > 0 ? (
                                <div
                                  className="h-full bg-slate-500/65 transition-all duration-700"
                                  style={{ width: `${restPct}%` }}
                                />
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>
          );
        })}
      </Tabs>
    </ChapterShell>
  );
}
