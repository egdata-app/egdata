import * as React from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import type { ChangelogStats } from "@/types/changelog";

function parseUtcDay(dayKey: string): Date | null {
  const parsed = new Date(`${dayKey}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function ChangelogDailyChart({
  chartData,
}: {
  chartData?: ChangelogStats["dailyChanges"] | null;
}) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const resolvedLocale = locale || "en-US";

  const chartConfig = React.useMemo(
    () =>
      ({
        views: {
          label: t("changelog.charts.dailySeriesLabel"),
        },
        changes: {
          label: t("changelog.charts.dailySeriesLabel"),
          color: "hsl(var(--chart-1))",
        },
      }) satisfies ChartConfig,
    [t],
  );

  // Fill the missing days from the beginning to the end in UTC so date keys never shift by timezone
  const seriesData = React.useMemo(() => {
    if (!chartData) return [];

    const sortedKeys = Object.keys(chartData)
      .filter((key) => parseUtcDay(key) !== null)
      .sort((a, b) => a.localeCompare(b));

    if (sortedKeys.length === 0) return [];

    const startDate = parseUtcDay(sortedKeys[0]);
    const endDate = parseUtcDay(sortedKeys[sortedKeys.length - 1]);
    if (!startDate || !endDate) return [];

    const result: Array<{ date: string; changes: number }> = [];

    for (
      const currentDate = new Date(startDate.getTime());
      currentDate <= endDate;
      currentDate.setUTCDate(currentDate.getUTCDate() + 1)
    ) {
      const year = currentDate.getUTCFullYear();
      const month = String(currentDate.getUTCMonth() + 1).padStart(2, "0");
      const day = String(currentDate.getUTCDate()).padStart(2, "0");
      const formattedDate = `${year}-${month}-${day}`;

      result.push({
        date: formattedDate,
        changes: (chartData as Record<string, number>)[formattedDate] ?? 0,
      });
    }

    return result;
  }, [chartData]);

  return (
    <Card className="rounded-xl border border-white/10 bg-card/80">
      <CardHeader className="flex flex-col items-stretch space-y-0 border-b border-white/10 p-0 sm:flex-row">
        <div className="flex flex-1 flex-col justify-center gap-1 px-6 py-5 sm:py-6">
          <CardTitle>{t("changelog.charts.dailyTitle")}</CardTitle>
          <CardDescription>{t("changelog.charts.dailyDescription")}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="px-2 sm:p-6">
        {seriesData.length === 0 ? (
          <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
            {t("changelog.charts.noData")}
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
            <LineChart
              accessibilityLayer
              data={seriesData}
              margin={{
                left: 12,
                right: 12,
              }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={true}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
                tickFormatter={(value) => {
                  const date = parseUtcDay(String(value));
                  if (!date) return String(value);
                  return date.toLocaleDateString(resolvedLocale, {
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC",
                  });
                }}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(value) => Number(value).toLocaleString(resolvedLocale)}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    className="w-[170px]"
                    nameKey="views"
                    labelFormatter={(value) => {
                      const date = parseUtcDay(String(value));
                      if (!date) return String(value ?? "");
                      return date.toLocaleDateString(resolvedLocale, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        timeZone: "UTC",
                      });
                    }}
                  />
                }
              />
              <Line
                type="monotone"
                dataKey="changes"
                stroke="var(--color-changes)"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
