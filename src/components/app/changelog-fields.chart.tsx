import * as React from "react";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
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

const MAX_FIELDS = 10;

export function ChangelogFieldsChart({
  chartData,
}: {
  chartData?: ChangelogStats["changeFields"] | null;
}) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const resolvedLocale = locale || "en-US";

  const chartConfig = React.useMemo(
    () =>
      ({
        changes: {
          label: t("changelog.charts.fieldsSeriesLabel"),
          color: "hsl(var(--chart-1))",
        },
        label: {
          color: "hsl(var(--background))",
        },
      }) satisfies ChartConfig,
    [t],
  );

  const data = React.useMemo(
    () =>
      Object.entries(chartData || {})
        .filter(([, value]) => typeof value === "number" && value > 0)
        .sort(([, a], [, b]) => b - a)
        .slice(0, MAX_FIELDS)
        .map(([key, value]) => ({
          field: key,
          changes: value,
        })),
    [chartData],
  );

  return (
    <Card className="flex flex-col rounded-xl border border-white/10 bg-card/80">
      <CardHeader>
        <CardTitle>{t("changelog.charts.fieldsTitle")}</CardTitle>
        <CardDescription>{t("changelog.charts.fieldsDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {data.length === 0 ? (
          <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
            {t("changelog.charts.noData")}
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="aspect-auto h-[260px] w-full">
            <BarChart
              accessibilityLayer
              data={data}
              layout="vertical"
              margin={{
                right: 40,
              }}
            >
              <CartesianGrid horizontal={false} />
              <YAxis
                dataKey="field"
                type="category"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
                hide
              />
              <XAxis
                dataKey="changes"
                type="number"
                hide
                tickFormatter={(value) => Number(value).toLocaleString(resolvedLocale)}
              />
              <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="line" />} />
              <Bar dataKey="changes" fill="var(--color-changes)" radius={4}>
                <LabelList
                  dataKey="field"
                  position="insideLeft"
                  offset={8}
                  className="fill-white font-mono"
                  fontSize={12}
                />
                <LabelList
                  dataKey="changes"
                  position="right"
                  offset={8}
                  className="fill-muted-foreground font-mono tabular-nums"
                  fontSize={11}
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
    </Card>
  );
}
