import * as React from "react";
import { Pie, PieChart, Sector } from "recharts";
import type { PieSectorDataItem } from "recharts/types/polar/Pie";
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
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import type { ChangelogStats } from "@/types/changelog";

export function ChangelogTypesChart({
  chartData,
}: {
  chartData?: ChangelogStats["changeTypes"] | null;
}) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const resolvedLocale = locale || "en-US";

  const chartConfig = React.useMemo(
    () =>
      ({
        types: {
          label: t("changelog.charts.typesTitle"),
        },
        update: {
          label: t("changelog.actions.update"),
          color: "hsl(var(--chart-1))",
        },
        delete: {
          label: t("changelog.actions.delete"),
          color: "hsl(var(--chart-2))",
        },
        insert: {
          label: t("changelog.actions.insert"),
          color: "var(--chart-3)",
        },
      }) satisfies ChartConfig,
    [t],
  );

  const data = React.useMemo(
    () =>
      (["insert", "update", "delete"] as const)
        .map((key) => ({
          action: key,
          label:
            key === "insert"
              ? t("changelog.actions.insert")
              : key === "update"
                ? t("changelog.actions.update")
                : t("changelog.actions.delete"),
          types: chartData?.[key] ?? 0,
          fill: `var(--color-${key})`,
        }))
        .filter((item) => item.types > 0),
    [chartData, t],
  );

  return (
    <Card className="flex flex-col rounded-xl border border-white/10 bg-card/80">
      <CardHeader className="items-center pb-0">
        <CardTitle>{t("changelog.charts.typesTitle")}</CardTitle>
        <CardDescription>{t("changelog.charts.typesDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        {data.length === 0 ? (
          <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
            {t("changelog.charts.noData")}
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[300px]">
            <PieChart>
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
              <Pie
                data={data}
                dataKey="types"
                nameKey="action"
                innerRadius={56}
                strokeWidth={5}
                activeShape={({ outerRadius = 0, ...props }: PieSectorDataItem) => (
                  <Sector {...props} outerRadius={outerRadius + 10} />
                )}
              />
              <ChartLegend
                content={<ChartLegendContent nameKey="action" />}
                className="-translate-y-2 flex-wrap gap-2 [&>*]:basis-1/4 [&>*]:justify-center"
              />
            </PieChart>
          </ChartContainer>
        )}
      </CardContent>
      {data.length > 0 && (
        <CardFooter className="justify-center gap-4 pt-2 text-xs text-muted-foreground tabular-nums">
          {data.map((item) => (
            <span key={item.action} className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ backgroundColor: item.fill }} />
              <span>{item.label}:</span>
              <span className="font-mono font-medium text-foreground">
                {item.types.toLocaleString(resolvedLocale)}
              </span>
            </span>
          ))}
        </CardFooter>
      )}
    </Card>
  );
}
