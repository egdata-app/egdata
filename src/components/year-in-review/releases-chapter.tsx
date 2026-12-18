import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { CalendarClock, TrendingDown, TrendingUp } from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import { offersDictionary } from "@/lib/offers-dictionary";
import { cn } from "@/lib/utils";
import type { YearInReviewSnapshot } from "@/types/year-in-review";
import { AnimatedStat } from "./animated-stat";
import { ChapterShell } from "./chapter-shell";
import { formatReviewDate, formatReviewMonth } from "./formatters";

export interface ReleasesChapterProps {
  year: number;
  data: YearInReviewSnapshot["releases"];
  onEnterChapter?: (id: string) => void;
}

export function ReleasesChapter({ year, data, onEnterChapter }: ReleasesChapterProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const [showComparison2025, setShowComparison2025] = useState(true);

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      releases2026: {
        label: t("yearInReview.releases.chart.year2026Label"),
        color: "hsl(195 96% 56%)",
      },
      releases2025: {
        label: t("yearInReview.releases.chart.year2025Label"),
        color: "hsl(220 14% 62%)",
      },
    }),
    [t],
  );

  const milestoneByMonth = useMemo(() => {
    const map = new Map<number, typeof data.milestones>();
    for (const milestone of data.milestones) {
      const parsed = new Date(milestone.date);
      if (!Number.isNaN(parsed.getTime())) {
        const month = parsed.getUTCMonth() + 1;
        const list = map.get(month) ?? [];
        list.push(milestone);
        map.set(month, list);
      }
    }
    return map;
  }, [data.milestones]);

  const monthlyData = useMemo(
    () =>
      data.byMonth.map((entry) => ({
        ...entry,
        monthLabel: formatReviewMonth(entry.month, locale, "short"),
      })),
    [data.byMonth, locale],
  );

  const totalOfferTypes = useMemo(
    () =>
      Math.max(
        1,
        data.byOfferType.reduce((sum, item) => sum + item.count, 0),
      ),
    [data.byOfferType],
  );

  const maxGenreCount = useMemo(
    () => Math.max(1, ...data.topGenres.map((genre) => genre.count)),
    [data.topGenres],
  );

  const yoyPositive = data.yoyChangePct >= 0;

  return (
    <ChapterShell
      id="chapter-releases"
      chapterNumber="02"
      eyebrow={t("yearInReview.releases.eyebrow")}
      title={t("yearInReview.releases.title", { year })}
      lead={t("yearInReview.releases.lead")}
      accent="cyan"
      onEnterChapter={onEnterChapter}
    >
      {/* YoY Comparison KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-border/70 bg-card/70 p-4">
          <div className="text-xs text-muted-foreground">
            {t("yearInReview.releases.kpis.total2026")}
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            <AnimatedStat value={data.total2026} locales={locale} />
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card/70 p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("yearInReview.releases.kpis.yoyChange")}</span>
            {yoyPositive ? (
              <TrendingUp className="size-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <TrendingDown className="size-4 text-rose-400" aria-hidden="true" />
            )}
          </div>
          <div
            className={cn(
              "mt-2 font-display text-2xl font-bold sm:text-3xl",
              yoyPositive ? "text-emerald-300" : "text-rose-300",
            )}
          >
            <AnimatedStat
              value={data.yoyChangePct}
              locales={locale}
              prefix={yoyPositive ? "+" : ""}
              suffix="%"
              format={{ maximumFractionDigits: 1 }}
            />
          </div>
          <p className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">
            {t("yearInReview.releases.kpis.total2025Sub", {
              count: data.total2025.toLocaleString(locale),
            })}
          </p>
        </div>

        <div className="rounded-xl border border-border/70 bg-card/70 p-4">
          <div className="text-xs text-muted-foreground">
            {t("yearInReview.releases.kpis.allCatalogOffers")}
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            <AnimatedStat value={totalOfferTypes} locales={locale} />
          </div>
          <p className="mt-1 text-[0.7rem] text-muted-foreground">
            {t("yearInReview.releases.kpis.allCatalogOffersSub")}
          </p>
        </div>

        <div className="rounded-xl border border-border/70 bg-card/70 p-4">
          <div className="text-xs text-muted-foreground">
            {t("yearInReview.releases.kpis.peakMonth")}
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-cyan-300 sm:text-3xl">
            {formatReviewMonth(data.peakMonth.month, locale, "long")}
          </div>
          <p className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">
            {t("yearInReview.releases.kpis.peakMonthCount", {
              count: data.peakMonth.count.toLocaleString(locale),
            })}
          </p>
        </div>
      </div>

      {/* Monthly Area Chart with 2025 Overlay Toggle */}
      <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-foreground">
              {t("yearInReview.releases.chart.title")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("yearInReview.releases.chart.subtitle")}
            </p>
          </div>

          <Button
            variant={showComparison2025 ? "default" : "outline"}
            size="sm"
            onPress={() => setShowComparison2025((prev) => !prev)}
            aria-pressed={showComparison2025}
            className="h-8 rounded-full px-3.5 text-xs"
          >
            {showComparison2025
              ? t("yearInReview.releases.chart.toggle2025On")
              : t("yearInReview.releases.chart.toggle2025Off")}
          </Button>
        </div>

        <ChartContainer config={chartConfig} className="aspect-auto h-[290px] w-full">
          <AreaChart accessibilityLayer data={monthlyData} margin={{ left: -8, right: 12 }}>
            <defs>
              <linearGradient id="yirReleases2026Fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-releases2026)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--color-releases2026)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="monthLabel" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={42} />

            {monthlyData.map((point) =>
              milestoneByMonth.has(point.month) ? (
                <ReferenceLine
                  key={`milestone-${point.month}`}
                  x={point.monthLabel}
                  stroke="hsl(45 93% 60%)"
                  strokeDasharray="4 4"
                />
              ) : null,
            )}

            <ChartTooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0].payload as (typeof monthlyData)[number];
                const monthMilestones = milestoneByMonth.get(point.month) ?? [];

                return (
                  <div className="grid min-w-44 gap-1.5 rounded-lg border border-border/70 bg-background/95 p-2.5 text-xs shadow-xl backdrop-blur-md">
                    <div className="font-semibold text-foreground">{point.monthLabel}</div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-muted-foreground">
                        {t("yearInReview.releases.chart.year2026Label")}
                      </span>
                      <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                        {point.releases2026.toLocaleString(locale)}
                      </span>
                    </div>
                    {showComparison2025 ? (
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-muted-foreground">
                          {t("yearInReview.releases.chart.year2025Label")}
                        </span>
                        <span className="font-mono font-semibold text-muted-foreground tabular-nums">
                          {point.releases2025.toLocaleString(locale)}
                        </span>
                      </div>
                    ) : null}
                    {monthMilestones.map((milestone) => (
                      <div
                        key={milestone.titleKey}
                        className="border-t border-amber-400/20 pt-1 text-[0.7rem] text-amber-300"
                      >
                        {t(milestone.titleKey)}
                      </div>
                    ))}
                  </div>
                );
              }}
            />

            {showComparison2025 ? (
              <Area
                type="monotone"
                dataKey="releases2025"
                stroke="var(--color-releases2025)"
                strokeWidth={2}
                strokeDasharray="5 5"
                fill="transparent"
                dot={false}
              />
            ) : null}

            <Area
              type="monotone"
              dataKey="releases2026"
              stroke="var(--color-releases2026)"
              strokeWidth={2.5}
              fill="url(#yirReleases2026Fill)"
              dot={{ r: 3, fill: "var(--color-releases2026)", strokeWidth: 0 }}
            />
            <ChartLegend content={<ChartLegendContent />} />
          </AreaChart>
        </ChartContainer>
      </div>

      {/* Offer Types + Top Genres */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
          <h3 className="font-display text-base font-semibold text-foreground">
            {t("yearInReview.releases.offerTypes.title")}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("yearInReview.releases.offerTypes.subtitle")}
          </p>

          <div className="mt-4 space-y-3">
            {data.byOfferType.slice(0, 8).map((item) => {
              const pct = Math.round((item.count / totalOfferTypes) * 100);
              const fallbackLabel =
                offersDictionary[item.offerType as keyof typeof offersDictionary] ?? item.offerType;
              const label = t(`yearInReview.releases.offerTypeNames.${item.offerType}`, {
                defaultValue: fallbackLabel,
              });

              return (
                <div key={item.offerType} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{label}</span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {`${item.count.toLocaleString(locale)} (${pct}%)`}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-primary"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
          <h3 className="font-display text-base font-semibold text-foreground">
            {t("yearInReview.releases.topGenres.title")}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("yearInReview.releases.topGenres.subtitle")}
          </p>

          <div className="mt-4 space-y-2.5">
            {data.topGenres.slice(0, 8).map((genre) => {
              const widthPct = Math.max(6, Math.round((genre.count / maxGenreCount) * 100));
              return (
                <Link
                  key={genre.id}
                  to="/{-$locale}/tags/$id"
                  params={{ id: genre.id }}
                  className="group block rounded-lg p-1.5 transition-colors hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground transition-colors group-hover:text-cyan-300">
                      {genre.name}
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {genre.count.toLocaleString(locale)}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted/60">
                    <div
                      className="h-full rounded-full bg-cyan-400/80 transition-all group-hover:bg-cyan-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2026 Store Milestones Timeline */}
      {data.milestones.length > 0 ? (
        <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
          <div className="mb-4 flex items-center gap-2">
            <CalendarClock className="size-4 text-cyan-400" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-foreground">
              {t("yearInReview.releases.milestonesSection.title")}
            </h3>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.milestones.map((milestone) => (
              <div
                key={`${milestone.date}-${milestone.titleKey}`}
                className="relative rounded-xl border border-border/60 bg-background/50 p-4"
              >
                <span className="inline-block font-mono text-xs font-medium text-cyan-400 tabular-nums">
                  {formatReviewDate(milestone.date, locale)}
                </span>
                <h4 className="mt-2.5 font-display text-sm font-semibold text-foreground">
                  {t(milestone.titleKey)}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {t(milestone.descriptionKey)}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </ChapterShell>
  );
}
