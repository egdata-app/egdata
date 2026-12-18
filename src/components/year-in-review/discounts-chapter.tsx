import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ArrowUpRight, Flame, Percent, Tag } from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { formatCurrencyFromMinorUnits } from "@/lib/year-in-review";
import type { DiscountBucket, YearInReviewSnapshot } from "@/types/year-in-review";
import { AnimatedStat } from "./animated-stat";
import { ChapterShell } from "./chapter-shell";
import { formatReviewDate, formatReviewDateRange } from "./formatters";
import { ReviewOfferCard } from "./review-offer-card";

export interface DiscountsChapterProps {
  year: number;
  data: YearInReviewSnapshot["discounts"];
  onEnterChapter?: (id: string) => void;
}

const BUCKET_LABELS: Record<DiscountBucket, string> = {
  "1-25": "1–25%",
  "26-50": "26–50%",
  "51-75": "51–75%",
  "76-95+": "76–95%+",
};

export function DiscountsChapter({ year, data, onEnterChapter }: DiscountsChapterProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const [selectedSaleId, setSelectedSaleId] = useState<string>(data.majorSales[0]?.id ?? "");

  const selectedSale = useMemo(
    () => data.majorSales.find((sale) => sale.id === selectedSaleId) ?? data.majorSales[0] ?? null,
    [data.majorSales, selectedSaleId],
  );

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      count: {
        label: t("yearInReview.discounts.distribution.offersLabel"),
        color: "hsl(36 96% 56%)",
      },
    }),
    [t],
  );

  const distributionData = useMemo(
    () =>
      data.distribution.map((entry) => ({
        ...entry,
        label: BUCKET_LABELS[entry.bucket] ?? entry.bucket,
      })),
    [data.distribution],
  );

  return (
    <ChapterShell
      id="chapter-discounts"
      chapterNumber="03"
      eyebrow={t("yearInReview.discounts.eyebrow")}
      title={t("yearInReview.discounts.title", { year })}
      lead={t("yearInReview.discounts.lead")}
      accent="amber"
      onEnterChapter={onEnterChapter}
    >
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-amber-500/30 bg-gradient-to-br from-card/85 to-amber-500/10 p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("yearInReview.discounts.kpis.historicalLows")}</span>
            <Flame className="size-4 text-amber-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-amber-300 sm:text-3xl">
            <AnimatedStat value={data.newHistoricalLowsCount} locales={locale} />
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card/70 p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("yearInReview.discounts.kpis.discountedOffers")}</span>
            <Tag className="size-4 text-rose-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            <AnimatedStat value={data.uniqueDiscountedOffers} locales={locale} />
          </div>
          <p className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">
            {t("yearInReview.discounts.kpis.snapshotsSub", {
              count: data.totalDiscountSnapshots.toLocaleString(locale),
            })}
          </p>
        </div>

        <div className="rounded-xl border border-border/70 bg-card/70 p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("yearInReview.discounts.kpis.averageDiscount")}</span>
            <Percent className="size-4 text-amber-300" aria-hidden="true" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            <AnimatedStat
              value={data.averageDiscountPct}
              locales={locale}
              suffix="%"
              format={{ maximumFractionDigits: 1 }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card/70 p-4">
          <div className="text-xs text-muted-foreground">
            {t("yearInReview.discounts.kpis.medianDiscount")}
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            <AnimatedStat
              value={data.medianDiscountPct}
              locales={locale}
              suffix="%"
              format={{ maximumFractionDigits: 0 }}
            />
          </div>
        </div>
      </div>

      {/* Major Sales Selector + Discount Distribution */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-border/70 bg-card/70 p-5">
          <div className="space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold text-foreground">
                {t("yearInReview.discounts.majorSales.title")}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("yearInReview.discounts.majorSales.subtitle")}
              </p>
            </div>

            {data.majorSales.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {t("yearInReview.discounts.majorSales.empty")}
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {data.majorSales.map((sale) => {
                    const isSelected = selectedSale?.id === sale.id;
                    return (
                      <Button
                        key={sale.id}
                        variant={isSelected ? "default" : "outline"}
                        size="sm"
                        onPress={() => setSelectedSaleId(sale.id)}
                        aria-pressed={isSelected}
                        className={cn(
                          "h-8 rounded-full px-3.5 text-xs",
                          !isSelected && "border-border/70 bg-background/60 text-muted-foreground",
                        )}
                      >
                        {sale.name}
                      </Button>
                    );
                  })}
                </div>

                {selectedSale ? (
                  <div className="rounded-xl border border-amber-400/25 bg-background/60 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h4 className="font-display text-lg font-bold text-foreground">
                          {selectedSale.name}
                        </h4>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                          {formatReviewDateRange(
                            selectedSale.startDate,
                            selectedSale.endDate,
                            locale,
                          )}
                        </p>
                      </div>

                      <Link
                        to="/{-$locale}/sales/history"
                        search={{ name: selectedSale.name }}
                        className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-card px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-amber-400/60 hover:text-amber-300"
                      >
                        <span>{t("yearInReview.discounts.majorSales.viewSale")}</span>
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border/50 pt-3">
                      <div>
                        <div className="text-[0.7rem] text-muted-foreground">
                          {t("yearInReview.discounts.majorSales.offersLabel")}
                        </div>
                        <div className="mt-0.5 font-display text-xl font-bold text-foreground tabular-nums">
                          {selectedSale.offerCount.toLocaleString(locale)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[0.7rem] text-muted-foreground">
                          {t("yearInReview.discounts.majorSales.avgDiscountLabel")}
                        </div>
                        <div className="mt-0.5 font-display text-xl font-bold text-amber-300 tabular-nums">
                          {`${selectedSale.avgDiscountPct.toFixed(1)}%`}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-semibold text-foreground">
              {t("yearInReview.discounts.distribution.title")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("yearInReview.discounts.distribution.subtitle")}
            </p>
          </div>

          <ChartContainer config={chartConfig} className="aspect-auto h-[260px] w-full">
            <BarChart accessibilityLayer data={distributionData} margin={{ left: -8, right: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={44} />
              <ChartTooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0].payload as (typeof distributionData)[number];
                  return (
                    <div className="grid min-w-36 gap-1 rounded-lg border border-border/70 bg-background/95 p-2.5 text-xs shadow-xl backdrop-blur-md">
                      <div className="font-semibold text-foreground">{point.label}</div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-muted-foreground">
                          {t("yearInReview.discounts.distribution.offersLabel")}
                        </span>
                        <span className="font-mono font-semibold text-amber-300 tabular-nums">
                          {point.count.toLocaleString(locale)}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="count" fill="var(--color-count)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </div>
      </div>

      {/* Notable Historical Lows Grid */}
      {data.notableLows.length > 0 ? (
        <div className="space-y-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-foreground">
              {t("yearInReview.discounts.notableLows.title")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("yearInReview.discounts.notableLows.subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.notableLows.map((item) => (
              <ReviewOfferCard
                key={`${item.offerId}-${item.recordedAt}`}
                offer={item}
                badge={t("yearInReview.discounts.notableLows.lowBadge", {
                  pct: Math.round(item.discountPct),
                })}
                metricLabel={t("yearInReview.discounts.notableLows.recordedLowLabel", {
                  date: formatReviewDate(item.recordedAt, locale, {
                    month: "short",
                    day: "numeric",
                  }),
                })}
                metricValue={formatCurrencyFromMinorUnits(item.lowestPriceUsd, "USD", locale)}
                snapshotPriceMinor={item.lowestPriceUsd}
                snapshotOriginalPriceMinor={item.originalPriceUsd}
                snapshotDiscountPct={item.discountPct}
                highlightAccent="amber"
              />
            ))}
          </div>
        </div>
      ) : null}
    </ChapterShell>
  );
}
