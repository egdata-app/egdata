import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ArrowUpRight, Cpu, HardDrive, PackageCheck, ShieldAlert } from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/lib/year-in-review";
import type { YearInReviewSnapshot } from "@/types/year-in-review";
import { AnimatedStat } from "./animated-stat";
import { ChapterShell } from "./chapter-shell";
import { formatReviewDate, formatReviewMonth } from "./formatters";

type TechStackTab = "engines" | "anti-cheat" | "drm" | "sdks";

export interface TechChapterProps {
  year: number;
  data: YearInReviewSnapshot["tech"];
  onEnterChapter?: (id: string) => void;
}

export function TechChapter({ year, data, onEnterChapter }: TechChapterProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();

  const stackCategories = useMemo(
    () =>
      [
        {
          id: "engines" as const,
          label: t("yearInReview.tech.stack.tabs.engines"),
          items: data.engines,
        },
        {
          id: "anti-cheat" as const,
          label: t("yearInReview.tech.stack.tabs.antiCheat"),
          items: data.antiCheat,
        },
        {
          id: "drm" as const,
          label: t("yearInReview.tech.stack.tabs.drm"),
          items: data.drm,
        },
        {
          id: "sdks" as const,
          label: t("yearInReview.tech.stack.tabs.sdks"),
          items: data.upscalingAndSdks,
        },
      ].filter((category) => category.items.length > 0),
    [data.antiCheat, data.drm, data.engines, data.upscalingAndSdks, t],
  );

  const [stackTab, setStackTab] = useState<TechStackTab>(stackCategories[0]?.id ?? "engines");
  const resolvedStackTab = stackCategories.some((category) => category.id === stackTab)
    ? stackTab
    : (stackCategories[0]?.id ?? "engines");

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      builds: {
        label: t("yearInReview.tech.chart.buildsLabel"),
        color: "hsl(265 88% 66%)",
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

  const maxBuildCount = useMemo(
    () => Math.max(1, ...data.mostUpdatedOffers.map((item) => item.buildCount)),
    [data.mostUpdatedOffers],
  );

  const renderTechChips = (
    items: Array<{ name: string; section: string; appCount: number; sharePct?: number }>,
    emptyKey: string,
  ) => {
    if (items.length === 0) {
      return <p className="text-xs text-muted-foreground">{t(emptyKey)}</p>;
    }

    return (
      <div className="flex flex-wrap gap-2.5">
        {items.map((tech) => (
          <Link
            key={`${tech.section}-${tech.name}`}
            to="/{-$locale}/technologies/$id"
            params={{ id: tech.name }}
            className="group inline-flex items-center gap-2 rounded-xl border border-border/70 bg-background/55 px-3 py-2 text-xs transition-colors hover:border-violet-400/50 hover:bg-violet-500/10"
          >
            <span className="font-mono font-semibold text-foreground group-hover:text-violet-200">
              {tech.name}
            </span>
            <span className="rounded-md bg-muted/80 px-1.5 py-0.5 font-mono text-[0.65rem] text-muted-foreground">
              {tech.section}
            </span>
            <span className="font-mono text-[0.72rem] text-violet-300 tabular-nums">
              {tech.sharePct !== undefined
                ? `${tech.appCount.toLocaleString(locale)} (${tech.sharePct.toFixed(1)}%)`
                : tech.appCount.toLocaleString(locale)}
            </span>
            <ArrowUpRight
              className="size-3 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-violet-300"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>
    );
  };

  return (
    <ChapterShell
      id="chapter-tech"
      chapterNumber="05"
      eyebrow={t("yearInReview.tech.eyebrow")}
      title={t("yearInReview.tech.title", { year })}
      lead={t("yearInReview.tech.lead")}
      accent="violet"
      onEnterChapter={onEnterChapter}
    >
      {/* KPIs + Monthly Builds Chart */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-br from-card/85 to-violet-500/10 p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{t("yearInReview.tech.kpis.verifiedBuilds")}</span>
              <PackageCheck className="size-4 text-violet-400" aria-hidden="true" />
            </div>
            <div className="mt-3 font-display text-3xl font-bold text-violet-200 sm:text-4xl">
              <AnimatedStat value={data.totalVerifiedBuilds} locales={locale} />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {t("yearInReview.tech.kpis.verifiedBuildsSub")}
            </p>
          </div>

          <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{t("yearInReview.tech.kpis.distinctApps")}</span>
              <Cpu className="size-4 text-violet-300" aria-hidden="true" />
            </div>
            <div className="mt-3 font-display text-3xl font-bold text-foreground sm:text-4xl">
              <AnimatedStat value={data.distinctAppsUpdated} locales={locale} />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {t("yearInReview.tech.kpis.distinctAppsSub")}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card/70 p-5 lg:col-span-2">
          <div className="mb-4">
            <h3 className="font-display text-base font-semibold text-foreground">
              {t("yearInReview.tech.chart.title")}
            </h3>
            <p className="text-xs text-muted-foreground">{t("yearInReview.tech.chart.subtitle")}</p>
          </div>

          <ChartContainer config={chartConfig} className="aspect-auto h-[260px] w-full">
            <BarChart accessibilityLayer data={monthlyData} margin={{ left: -8, right: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="monthLabel" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={44} />
              <ChartTooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0].payload as (typeof monthlyData)[number];
                  return (
                    <div className="grid min-w-36 gap-1 rounded-lg border border-border/70 bg-background/95 p-2.5 text-xs shadow-xl backdrop-blur-md">
                      <div className="font-semibold text-foreground">{point.monthLabel}</div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-muted-foreground">
                          {t("yearInReview.tech.chart.buildsLabel")}
                        </span>
                        <span className="font-mono font-semibold text-violet-300 tabular-nums">
                          {point.builds.toLocaleString(locale)}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="builds" fill="var(--color-builds)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </div>
      </div>

      {/* Tech Stack Breakdown Tabs */}
      <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
        <div className="mb-4">
          <h3 className="font-display text-base font-semibold text-foreground">
            {t("yearInReview.tech.stack.title")}
          </h3>
          <p className="text-xs text-muted-foreground">{t("yearInReview.tech.stack.subtitle")}</p>
        </div>

        <Tabs
          selectedKey={resolvedStackTab}
          onSelectionChange={(key) => setStackTab(String(key) as TechStackTab)}
          className="space-y-4"
        >
          <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-background/60 p-1 sm:w-fit">
            {stackCategories.map((category) => (
              <TabsTrigger
                key={category.id}
                id={category.id}
                className="rounded-lg px-3 py-1.5 text-xs data-selected:bg-violet-500/20 data-selected:text-violet-200"
              >
                {category.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {stackCategories.map((category) => (
            <TabsContent key={category.id} id={category.id}>
              {renderTechChips(category.items, "yearInReview.tech.stack.empty")}
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* Most Patched Games + Largest Installs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
          <h3 className="font-display text-base font-semibold text-foreground">
            {t("yearInReview.tech.mostPatched.title")}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("yearInReview.tech.mostPatched.subtitle")}
          </p>

          <div className="mt-4 space-y-3">
            {data.mostUpdatedOffers.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {t("yearInReview.tech.mostPatched.empty")}
              </p>
            ) : (
              data.mostUpdatedOffers.map((item, idx) => {
                const widthPct = Math.max(8, Math.round((item.buildCount / maxBuildCount) * 100));
                return (
                  <Link
                    key={`${item.offerId}-${item.appName}`}
                    to="/{-$locale}/offers/$id/builds"
                    params={{ id: item.offerId }}
                    className="group block rounded-lg p-1.5 transition-colors hover:bg-muted/40"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                        <span className="w-5 font-mono text-[0.7rem] text-muted-foreground tabular-nums">
                          {`#${idx + 1}`}
                        </span>
                        <span className="truncate group-hover:text-violet-300">
                          {item.fallbackTitle || item.appName}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono font-semibold text-violet-300 tabular-nums">
                        {t("yearInReview.tech.mostPatched.buildsCount", {
                          count: item.buildCount,
                        })}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted/60">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
          <div className="flex items-center gap-2">
            <HardDrive className="size-4 text-violet-400" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-foreground">
              {t("yearInReview.tech.largestInstalls.title")}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("yearInReview.tech.largestInstalls.subtitle")}
          </p>

          <div className="mt-4 space-y-2.5">
            {data.largestBuilds.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {t("yearInReview.tech.largestInstalls.empty")}
              </p>
            ) : (
              data.largestBuilds.map((item, idx) => (
                <Link
                  key={`${item.offerId}-${item.appName}`}
                  to="/{-$locale}/offers/$id/builds"
                  params={{ id: item.offerId }}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-background/45 px-3.5 py-2.5 transition-colors hover:border-violet-400/45"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {`#${idx + 1}`}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-foreground group-hover:text-violet-300">
                        {item.fallbackTitle || item.appName}
                      </div>
                      <div className="text-[0.68rem] text-muted-foreground tabular-nums">
                        {t("yearInReview.tech.largestInstalls.downloadSize", {
                          size: formatBytes(item.downloadSizeBytes),
                        })}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-violet-200 tabular-nums">
                    {formatBytes(item.installedSizeBytes)}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Notable Tech Transitions Feed */}
      {data.notableTransitions.length > 0 ? (
        <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
          <div className="mb-4 flex items-center gap-2">
            <ShieldAlert className="size-4 text-violet-400" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-semibold text-foreground">
                {t("yearInReview.tech.transitions.title")}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t("yearInReview.tech.transitions.subtitle")}
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {data.notableTransitions.map((transition) => {
              const isAdded = transition.action === "added";
              return (
                <div
                  key={`${transition.offerId}-${transition.technology}-${transition.date}-${transition.action}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border/60 bg-background/50 p-3.5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 font-mono text-[0.65rem] font-semibold uppercase",
                          isAdded
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-rose-500/15 text-rose-300",
                        )}
                      >
                        {isAdded
                          ? t("yearInReview.tech.transitions.added")
                          : t("yearInReview.tech.transitions.removed")}
                      </span>
                      <Link
                        to="/{-$locale}/technologies/$id"
                        params={{ id: transition.technology }}
                        className="font-mono text-xs font-semibold text-violet-300 hover:underline"
                      >
                        {transition.technology}
                      </Link>
                      <span className="text-[0.68rem] text-muted-foreground">
                        {transition.section}
                      </span>
                    </div>

                    <Link
                      to="/{-$locale}/offers/$id/builds"
                      params={{ id: transition.offerId }}
                      className="block truncate text-xs font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {transition.fallbackTitle || transition.appName}
                    </Link>
                  </div>

                  <span className="shrink-0 font-mono text-[0.7rem] text-muted-foreground tabular-nums">
                    {formatReviewDate(transition.date, locale)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </ChapterShell>
  );
}
