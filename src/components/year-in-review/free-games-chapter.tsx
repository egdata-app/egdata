import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Gift, Package, Repeat, Smartphone, Trophy } from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { formatCurrencyFromMinorUnits } from "@/lib/year-in-review";
import type { GiveawayHighlightCategory, YearInReviewSnapshot } from "@/types/year-in-review";
import { AnimatedStat } from "./animated-stat";
import { ChapterShell } from "./chapter-shell";
import { formatReviewDate, formatReviewDateRange, formatReviewMonth } from "./formatters";
import { ReviewOfferCard } from "./review-offer-card";

type GiveawayFilter = "all" | "pc" | "mobile" | "repeats";

export interface FreeGamesChapterProps {
  year: number;
  data: YearInReviewSnapshot["freeGames"];
  onEnterChapter?: (id: string) => void;
}

const HIGHLIGHT_ICONS: Record<GiveawayHighlightCategory, typeof Trophy> = {
  "highest-value": Trophy,
  "most-repeated": Repeat,
  mobile: Smartphone,
  "holiday-mystery": Package,
};

export function FreeGamesChapter({ year, data, onEnterChapter }: FreeGamesChapterProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const [filter, setFilter] = useState<GiveawayFilter>("all");

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      pc: {
        label: t("yearInReview.freeGames.chart.pcLabel"),
        color: "hsl(160 84% 45%)",
      },
      mobile: {
        label: t("yearInReview.freeGames.chart.mobileLabel"),
        color: "hsl(195 92% 55%)",
      },
    }),
    [t],
  );

  const monthlyData = useMemo(
    () =>
      data.byMonth.map((entry) => ({
        ...entry,
        monthLabel: formatReviewMonth(entry.month, locale, "short"),
      })),
    [data.byMonth, locale],
  );

  const filteredGiveaways = useMemo(() => {
    switch (filter) {
      case "pc":
        return data.allGiveaways.filter((item) => item.platform === "pc");
      case "mobile":
        return data.allGiveaways.filter(
          (item) =>
            item.platform === "mobile" || item.platform === "android" || item.platform === "ios",
        );
      case "repeats":
        return data.allGiveaways.filter((item) => item.isRepeat);
      default:
        return data.allGiveaways;
    }
  }, [data.allGiveaways, filter]);

  const maxSellerCount = useMemo(
    () => Math.max(1, ...data.topSellers.map((seller) => seller.count)),
    [data.topSellers],
  );

  const filterOptions: Array<{ key: GiveawayFilter; label: string }> = [
    { key: "all", label: t("yearInReview.freeGames.filters.all") },
    { key: "pc", label: t("yearInReview.freeGames.filters.pc") },
    { key: "mobile", label: t("yearInReview.freeGames.filters.mobile") },
    { key: "repeats", label: t("yearInReview.freeGames.filters.repeats") },
  ];

  const highlightLabel = (category: GiveawayHighlightCategory) => {
    switch (category) {
      case "highest-value":
        return t("yearInReview.freeGames.highlights.highestValue");
      case "most-repeated":
        return t("yearInReview.freeGames.highlights.mostRepeated");
      case "mobile":
        return t("yearInReview.freeGames.highlights.mobileSpotlight");
      case "holiday-mystery":
        return t("yearInReview.freeGames.highlights.holidayMystery");
    }
  };

  return (
    <ChapterShell
      id="chapter-free-games"
      chapterNumber="01"
      eyebrow={t("yearInReview.freeGames.eyebrow")}
      title={t("yearInReview.freeGames.title", { year })}
      lead={t("yearInReview.freeGames.lead")}
      accent="emerald"
      onEnterChapter={onEnterChapter}
    >
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-border/70 bg-card/70 p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("yearInReview.freeGames.kpis.totalSlots")}</span>
            <Gift className="size-4 text-emerald-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            <AnimatedStat value={data.totalSlots} locales={locale} />
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card/70 p-4">
          <div className="text-xs text-muted-foreground">
            {t("yearInReview.freeGames.kpis.uniqueTitles")}
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            <AnimatedStat value={data.uniqueOffers} locales={locale} />
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card/70 p-4">
          <div className="text-xs text-muted-foreground">
            {t("yearInReview.freeGames.kpis.repeatedSlots")}
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            <AnimatedStat value={data.repeatedSlots} locales={locale} />
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card/70 p-4">
          <div className="text-xs text-muted-foreground">
            {t("yearInReview.freeGames.kpis.platformSplit")}
          </div>
          <div className="mt-2 font-display text-xl font-bold text-foreground tabular-nums sm:text-2xl">
            {t("yearInReview.freeGames.kpis.platformSplitValue", {
              pc: data.pcSlots.toLocaleString(locale),
              mobile: data.mobileSlots.toLocaleString(locale),
            })}
          </div>
          <p className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">
            {t("yearInReview.freeGames.kpis.mobileBreakdown", {
              android: data.androidSlots.toLocaleString(locale),
              ios: data.iosSlots.toLocaleString(locale),
            })}
          </p>
        </div>
      </div>

      {/* Monthly PC vs Mobile Stacked Bar Chart + Top Giveaway Sellers */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-card/70 p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-foreground">
                {t("yearInReview.freeGames.chart.title")}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t("yearInReview.freeGames.chart.subtitle")}
              </p>
            </div>
          </div>

          <ChartContainer config={chartConfig} className="aspect-auto h-[280px] w-full">
            <BarChart accessibilityLayer data={monthlyData} margin={{ left: -12, right: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="monthLabel" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={36} />
              <ChartTooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0].payload as (typeof monthlyData)[number];
                  return (
                    <div className="grid min-w-40 gap-1.5 rounded-lg border border-border/70 bg-background/95 p-2.5 text-xs shadow-xl backdrop-blur-md">
                      <div className="font-semibold text-foreground">{point.monthLabel}</div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-muted-foreground">
                          {t("yearInReview.freeGames.chart.pcLabel")}
                        </span>
                        <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                          {point.pc}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-muted-foreground">
                          {t("yearInReview.freeGames.chart.mobileLabel")}
                        </span>
                        <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                          {point.mobile}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4 border-t border-border/50 pt-1">
                        <span className="text-muted-foreground">
                          {t("yearInReview.freeGames.chart.valueLabel")}
                        </span>
                        <span className="font-mono font-semibold text-foreground tabular-nums">
                          {formatCurrencyFromMinorUnits(point.valueUsd, "USD", locale)}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="pc" stackId="platform" fill="var(--color-pc)" radius={[0, 0, 4, 4]} />
              <Bar
                dataKey="mobile"
                stackId="platform"
                fill="var(--color-mobile)"
                radius={[4, 4, 0, 0]}
              />
              <ChartLegend content={<ChartLegendContent />} />
            </BarChart>
          </ChartContainer>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
          <h3 className="font-display text-base font-semibold text-foreground">
            {t("yearInReview.freeGames.topSellers.title")}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("yearInReview.freeGames.topSellers.subtitle")}
          </p>

          <div className="mt-4 space-y-3">
            {data.topSellers.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {t("yearInReview.freeGames.topSellers.empty")}
              </p>
            ) : (
              data.topSellers.slice(0, 7).map((seller, index) => {
                const widthPct = Math.max(8, Math.round((seller.count / maxSellerCount) * 100));
                const content = (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                        <span className="w-5 font-mono text-[0.7rem] text-muted-foreground tabular-nums">
                          {`#${index + 1}`}
                        </span>
                        <span className="truncate">{seller.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-xs font-semibold text-emerald-300 tabular-nums">
                        {t("yearInReview.freeGames.topSellers.slotsCount", { count: seller.count })}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/60">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );

                return seller.sellerId ? (
                  <Link
                    key={`${seller.sellerId}-${seller.name}`}
                    to="/{-$locale}/sellers/$id"
                    params={{ id: seller.sellerId }}
                    className="block rounded-lg p-1.5 transition-colors hover:bg-muted/40"
                  >
                    {content}
                  </Link>
                ) : (
                  <div key={seller.name} className="p-1.5">
                    {content}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Highlight Callout Cards */}
      {data.highlights.length > 0 ? (
        <div className="space-y-4">
          <h3 className="font-display text-lg font-semibold text-foreground">
            {t("yearInReview.freeGames.highlights.title")}
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.highlights.map((item) => {
              const Icon = HIGHLIGHT_ICONS[item.category];
              const badgeText = highlightLabel(item.category);
              const metricValue =
                item.valueUsd !== undefined
                  ? formatCurrencyFromMinorUnits(item.valueUsd, "USD", locale)
                  : item.repeatCount !== undefined
                    ? t("yearInReview.freeGames.highlights.repeatValue", {
                        count: item.repeatCount,
                      })
                    : item.startDate
                      ? formatReviewDate(item.startDate, locale)
                      : undefined;

              const metricLabel =
                item.valueUsd !== undefined
                  ? t("yearInReview.freeGames.highlights.valueLabel")
                  : item.repeatCount !== undefined
                    ? t("yearInReview.freeGames.highlights.repeatsLabel")
                    : item.startDate
                      ? t("yearInReview.freeGames.highlights.dateLabel")
                      : undefined;

              return (
                <div key={`${item.category}-${item.offerId}`} className="flex flex-col gap-2">
                  <div className="inline-flex items-center gap-1.5 px-1 text-xs font-medium text-emerald-300">
                    <Icon className="size-3.5" aria-hidden="true" />
                    <span>{badgeText}</span>
                  </div>
                  <ReviewOfferCard
                    offer={item}
                    badge={badgeText}
                    metricLabel={metricLabel}
                    metricValue={metricValue}
                    snapshotPriceMinor={item.valueUsd}
                    highlightAccent="emerald"
                  />
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Filterable Carousel of 2026 Freebies */}
      <div className="rounded-2xl border border-border/70 bg-card/55 p-5">
        <Carousel opts={{ align: "start", dragFree: true }}>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h3 className="font-display text-lg font-semibold text-foreground">
                {t("yearInReview.freeGames.carousel.title")}
              </h3>
              <p className="text-xs text-muted-foreground tabular-nums">
                {t("yearInReview.freeGames.carousel.count", {
                  count: filteredGiveaways.length,
                })}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {filterOptions.map((opt) => {
                  const active = filter === opt.key;
                  return (
                    <Button
                      key={opt.key}
                      variant={active ? "default" : "outline"}
                      size="sm"
                      onPress={() => setFilter(opt.key)}
                      className={cn(
                        "h-7 rounded-full px-3 text-xs",
                        !active && "border-border/70 bg-card/70 text-muted-foreground",
                      )}
                    >
                      {opt.label}
                    </Button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <CarouselPrevious className="static inset-auto my-0 translate-y-0" />
                <CarouselNext className="static inset-auto my-0 translate-y-0" />
              </div>
            </div>
          </div>

          {filteredGiveaways.length === 0 ? (
            <div className="rounded-xl border border-border/50 bg-background/40 p-8 text-center text-sm text-muted-foreground">
              {t("yearInReview.freeGames.carousel.empty")}
            </div>
          ) : (
            <CarouselContent>
              {filteredGiveaways.map((giveaway) => (
                <CarouselItem
                  key={`${giveaway.offerId}-${giveaway.startDate}-${giveaway.platform}`}
                  className="basis-[78%] sm:basis-1/2 md:basis-1/3 lg:basis-1/4"
                >
                  <ReviewOfferCard
                    offer={giveaway}
                    badge={
                      giveaway.isRepeat
                        ? `${giveaway.platform.toUpperCase()} · ${t("yearInReview.freeGames.carousel.repeatTag")}`
                        : giveaway.platform.toUpperCase()
                    }
                    metricLabel={t("yearInReview.freeGames.carousel.windowLabel")}
                    metricValue={formatReviewDateRange(
                      giveaway.startDate,
                      giveaway.endDate,
                      locale,
                    )}
                    snapshotPriceMinor={giveaway.originalPriceUsd}
                    highlightAccent="emerald"
                  />
                </CarouselItem>
              ))}
            </CarouselContent>
          )}
        </Carousel>
      </div>
    </ChapterShell>
  );
}
