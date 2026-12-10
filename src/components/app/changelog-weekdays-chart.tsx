import * as React from "react";
import { TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import type { ChangelogStats } from "@/types/changelog";

function formatWeekday(dayIndex: number, locale: string, width: "long" | "short"): string {
  const safeIndex = Number.isFinite(dayIndex) ? ((Math.trunc(dayIndex) % 7) + 7) % 7 : 0;
  // 2024-01-01 is a Monday, preserving the API's 0 = Monday .. 6 = Sunday mapping
  const referenceDate = new Date(Date.UTC(2024, 0, 1 + safeIndex));
  return new Intl.DateTimeFormat(locale || "en-US", {
    weekday: width,
    timeZone: "UTC",
  }).format(referenceDate);
}

export function ChangelogWeekdaysChart({
  chartData,
}: {
  chartData?: ChangelogStats["weekdayChanges"] | null;
}) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const resolvedLocale = locale || "en-US";

  const chartConfig = React.useMemo(
    () =>
      ({
        changes: {
          label: t("changelog.charts.weekdaysSeriesLabel"),
          color: "hsl(var(--chart-1))",
        },
      }) satisfies ChartConfig,
    [t],
  );

  const { data, shortByLongName, peakSummary } = React.useMemo(() => {
    const entries = Object.entries(chartData || {})
      .filter(([key, value]) => Number.isFinite(Number(key)) && typeof value === "number")
      .sort(([a], [b]) => Number(a) - Number(b));

    const shortMap = new Map<string, string>();
    const mapped = entries.map(([key, value]) => {
      const idx = Number(key);
      const longLabel = formatWeekday(idx, resolvedLocale, "long");
      const shortLabel = formatWeekday(idx, resolvedLocale, "short");
      shortMap.set(longLabel, shortLabel);
      return {
        dayKey: key,
        weekday: longLabel,
        shortWeekday: shortLabel,
        changes: value,
      };
    });

    if (entries.length === 0) {
      return { data: mapped, shortByLongName: shortMap, peakSummary: null };
    }

    const sortedByCount = [...entries].sort(([, a], [, b]) => b - a);
    const [maxDay, maxChanges] = sortedByCount[0];

    if (maxChanges <= 0) {
      return { data: mapped, shortByLongName: shortMap, peakSummary: null };
    }

    const secondMaxChanges = sortedByCount[1]?.[1] ?? 0;
    const percentageChange =
      secondMaxChanges > 0
        ? (((maxChanges - secondMaxChanges) / secondMaxChanges) * 100).toFixed(1)
        : null;

    return {
      data: mapped,
      shortByLongName: shortMap,
      peakSummary: {
        weekday: formatWeekday(Number(maxDay), resolvedLocale, "long"),
        percent: percentageChange,
        hasSecondDay: secondMaxChanges > 0,
      },
    };
  }, [chartData, resolvedLocale]);

  return (
    <Card className="flex flex-col rounded-xl border border-white/10 bg-card/80">
      <CardHeader>
        <CardTitle>{t("changelog.charts.weekdaysTitle")}</CardTitle>
        <CardDescription>{t("changelog.charts.weekdaysDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {data.length === 0 ? (
          <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
            {t("changelog.charts.noData")}
          </div>
        ) : (
          <ChartContainer config={chartConfig}>
            <BarChart
              accessibilityLayer
              data={data}
              margin={{
                top: 20,
              }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="weekday"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
                tickFormatter={(value) =>
                  shortByLongName.get(String(value)) ?? String(value).slice(0, 3)
                }
              />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Bar dataKey="changes" fill="var(--color-changes)" radius={8}>
                <LabelList
                  position="top"
                  offset={12}
                  className="fill-foreground tabular-nums"
                  fontSize={12}
                  formatter={(value: unknown) =>
                    typeof value === "number"
                      ? value.toLocaleString(resolvedLocale)
                      : String(value ?? "")
                  }
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
      <CardFooter className="flex-col items-start gap-1.5 text-sm">
        {peakSummary ? (
          <>
            <div className="flex items-center gap-2 font-medium leading-none">
              {t("changelog.charts.weekdaysPeak", { weekday: peakSummary.weekday })}
              <TrendingUp className="size-4 shrink-0 text-primary" aria-hidden="true" />
            </div>
            {peakSummary.hasSecondDay && peakSummary.percent !== null && (
              <span className="text-xs leading-snug text-muted-foreground">
                {t("changelog.charts.weekdaysPeakDiff", { percent: peakSummary.percent })}
              </span>
            )}
          </>
        ) : (
          <div className="text-xs text-muted-foreground">{t("changelog.charts.noData")}</div>
        )}
      </CardFooter>
    </Card>
  );
}
