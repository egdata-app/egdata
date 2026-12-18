import { ArrowDownRight, Calendar, Gift, Layers, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCountry } from "@/hooks/use-country";
import { useLocale } from "@/hooks/use-locale";
import { calculatePrice } from "@/lib/calculate-price";
import { useTranslation } from "@/lib/i18n";
import { isYearInReviewPublic } from "@/lib/year-in-review";
import type { YearInReviewSnapshot } from "@/types/year-in-review";
import { AnimatedStat } from "./animated-stat";
import type { ChapterNavItem } from "./chapter-nav";
import { formatReviewDate, mapCountryToReviewRegion } from "./formatters";

export interface HeroSectionProps {
  snapshot: YearInReviewSnapshot;
  chapters: ChapterNavItem[];
  isPublic?: boolean;
  onJumpToChapter?: (id: string) => void;
}

export function HeroSection({
  snapshot,
  chapters,
  isPublic = isYearInReviewPublic(snapshot.year),
  onJumpToChapter,
}: HeroSectionProps) {
  const { t } = useTranslation();
  const { country } = useCountry();
  const { locale } = useLocale();

  const mappedRegion = mapCountryToReviewRegion(country);
  const regionEntry = snapshot.hero.giveawayValueByRegion[mappedRegion] ??
    snapshot.hero.giveawayValueByRegion.US ??
    Object.values(snapshot.hero.giveawayValueByRegion)[0] ?? {
      amount: 0,
      currencyCode: "USD",
    };

  const resolvedRegionCode = snapshot.hero.giveawayValueByRegion[mappedRegion]
    ? mappedRegion
    : snapshot.hero.giveawayValueByRegion.US
      ? "US"
      : regionEntry.currencyCode;

  const giveawayMajorValue = calculatePrice(regionEntry.amount, regionEntry.currencyCode);

  const handleJump = (id: string) => {
    onJumpToChapter?.(id);
  };

  const yoyFormatted = `${snapshot.releases.yoyChangePct >= 0 ? "+" : ""}${snapshot.releases.yoyChangePct.toFixed(1)}%`;

  return (
    <section
      id="chapter-hero"
      aria-labelledby="year-in-review-hero-title"
      className="relative overflow-hidden pb-14 pt-10 md:pb-20 md:pt-14"
    >
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              <span>{t("yearInReview.hero.eyebrow", { year: snapshot.year })}</span>
            </span>

            <span aria-hidden="true" className="hidden h-3.5 w-px bg-border sm:inline-block" />

            {!isPublic ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/12 px-2 py-0.5 text-xs font-medium text-amber-300/90">
                <Calendar className="size-3.5" aria-hidden="true" />
                <span>
                  {t("yearInReview.hero.earlyPreviewBadge", {
                    start: formatReviewDate(snapshot.coverageStartDate, locale),
                    end: formatReviewDate(snapshot.coverageEndDate, locale),
                  })}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                <Calendar className="size-3.5" aria-hidden="true" />
                <span>
                  {t("yearInReview.hero.coverageRange", {
                    start: formatReviewDate(snapshot.coverageStartDate, locale),
                    end: formatReviewDate(snapshot.coverageEndDate, locale),
                  })}
                </span>
              </span>
            )}
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
                <span
                  aria-hidden="true"
                  className="inline-block bg-gradient-to-br from-foreground via-primary to-cyan-300 bg-clip-text pe-2 pb-1 font-display text-6xl leading-none font-black tracking-tighter text-transparent tabular-nums sm:text-7xl md:text-8xl"
                >
                  {snapshot.year}
                </span>
                <h1
                  id="year-in-review-hero-title"
                  className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl"
                >
                  {t("yearInReview.hero.title", { year: snapshot.year })}
                </h1>
              </div>

              <p className="max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {t("yearInReview.hero.subtitle", { year: snapshot.year })}
              </p>
            </div>
          </div>

          {/* 4 Headline AnimatedStat KPIs */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-border/70 bg-card/75 p-5 shadow-sm backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>{t("yearInReview.hero.kpis.newReleasesLabel")}</span>
                <Layers className="size-4 text-cyan-400" aria-hidden="true" />
              </div>
              <div className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                <AnimatedStat value={snapshot.hero.newReleases} locales={locale} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                {t("yearInReview.hero.kpis.newReleasesYoYSub", {
                  yoy: yoyFormatted,
                  count: snapshot.releases.total2025.toLocaleString(locale),
                })}
              </p>
            </div>

            <div className="rounded-2xl border border-border/70 bg-card/75 p-5 shadow-sm backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>{t("yearInReview.hero.kpis.freeGamesLabel")}</span>
                <Gift className="size-4 text-emerald-400" aria-hidden="true" />
              </div>
              <div className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                <AnimatedStat value={snapshot.hero.totalGiveaways} locales={locale} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                {t("yearInReview.hero.kpis.freeGamesSub", {
                  pc: snapshot.hero.pcGiveaways.toLocaleString(locale),
                  mobile: snapshot.hero.mobileGiveaways.toLocaleString(locale),
                })}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-card/85 to-emerald-500/10 p-5 shadow-sm backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>{t("yearInReview.hero.kpis.giveawayValueLabel")}</span>
                <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-emerald-400">
                  {resolvedRegionCode}
                </span>
              </div>
              <div className="mt-3 font-display text-3xl font-bold tracking-tight text-emerald-300 sm:text-4xl">
                <AnimatedStat
                  value={giveawayMajorValue}
                  locales={locale}
                  format={{
                    style: "currency",
                    currency: regionEntry.currencyCode,
                    maximumFractionDigits: giveawayMajorValue % 1 === 0 ? 0 : 2,
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {t("yearInReview.hero.kpis.giveawayValueSub", {
                  region: resolvedRegionCode,
                })}
              </p>
            </div>

            <div className="rounded-2xl border border-border/70 bg-card/75 p-5 shadow-sm backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>{t("yearInReview.hero.kpis.priceChangesLabel")}</span>
                <Tag className="size-4 text-amber-400" aria-hidden="true" />
              </div>
              <div className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                <AnimatedStat value={snapshot.hero.priceChangesTracked} locales={locale} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                {t("yearInReview.hero.kpis.priceChangesSub", {
                  builds: snapshot.hero.verifiedBuildsIndexed.toLocaleString(locale),
                })}
              </p>
            </div>
          </div>

          {/* Chapter Quick-Jump Pills */}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="me-1 text-xs font-medium text-muted-foreground">
              {t("yearInReview.hero.jumpTo")}
            </span>
            {chapters
              .filter((chapter) => chapter.id !== "chapter-hero")
              .map((chapter) => (
                <Button
                  key={chapter.id}
                  variant="outline"
                  size="sm"
                  onPress={() => handleJump(chapter.id)}
                  className="h-8 gap-1.5 rounded-md border-border/60 bg-card/50 px-2.5 text-xs text-foreground hover:border-primary/50 hover:bg-card"
                >
                  <span className="font-mono text-[0.65rem] text-primary">{chapter.number}</span>
                  <span>{chapter.label}</span>
                  <ArrowDownRight className="size-3 text-muted-foreground" aria-hidden="true" />
                </Button>
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}
