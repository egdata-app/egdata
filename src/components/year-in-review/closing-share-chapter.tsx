import { ArrowRight, BarChart3, Gift, Search, Tag } from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { useCountry } from "@/hooks/use-country";
import { useLocale } from "@/hooks/use-locale";
import { useTranslation } from "@/lib/i18n";
import { formatCurrencyFromMinorUnits } from "@/lib/year-in-review";
import type { YearInReviewSnapshot } from "@/types/year-in-review";
import { ChapterShell } from "./chapter-shell";
import { mapCountryToReviewRegion } from "./formatters";
import { YearInReviewShareBar } from "./share-bar";

export interface ClosingShareChapterProps {
  snapshot: YearInReviewSnapshot;
  onEnterChapter?: (id: string) => void;
}

export function ClosingShareChapter({ snapshot, onEnterChapter }: ClosingShareChapterProps) {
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

  const summaryStats = [
    {
      label: t("yearInReview.closing.bento.newReleases"),
      value: snapshot.hero.newReleases.toLocaleString(locale),
    },
    {
      label: t("yearInReview.closing.bento.freeGames"),
      value: snapshot.hero.totalGiveaways.toLocaleString(locale),
    },
    {
      label: t("yearInReview.closing.bento.giveawayValue"),
      value: formatCurrencyFromMinorUnits(regionEntry.amount, regionEntry.currencyCode, locale),
    },
    {
      label: t("yearInReview.closing.bento.historicalLows"),
      value: snapshot.discounts.newHistoricalLowsCount.toLocaleString(locale),
    },
    {
      label: t("yearInReview.closing.bento.verifiedBuilds"),
      value: snapshot.tech.totalVerifiedBuilds.toLocaleString(locale),
    },
    {
      label: t("yearInReview.closing.bento.discountedOffers"),
      value: snapshot.discounts.uniqueDiscountedOffers.toLocaleString(locale),
    },
  ];

  const deepLinks = [
    {
      to: "/{-$locale}/freebies" as const,
      icon: Gift,
      title: t("yearInReview.closing.links.freebiesTitle"),
      description: t("yearInReview.closing.links.freebiesDesc"),
    },
    {
      to: "/{-$locale}/stats/releases" as const,
      icon: BarChart3,
      title: t("yearInReview.closing.links.releasesTitle"),
      description: t("yearInReview.closing.links.releasesDesc"),
    },
    {
      to: "/{-$locale}/sales" as const,
      icon: Tag,
      title: t("yearInReview.closing.links.salesTitle"),
      description: t("yearInReview.closing.links.salesDesc"),
    },
    {
      to: "/{-$locale}/search" as const,
      icon: Search,
      title: t("yearInReview.closing.links.searchTitle"),
      description: t("yearInReview.closing.links.searchDesc"),
    },
  ];

  return (
    <ChapterShell
      id="chapter-closing"
      chapterNumber="06"
      eyebrow={t("yearInReview.closing.eyebrow")}
      title={t("yearInReview.closing.title", { year: snapshot.year })}
      lead={t("yearInReview.closing.lead", { year: snapshot.year })}
      accent="primary"
      onEnterChapter={onEnterChapter}
    >
      {/* Year in 6 Numbers Summary Bento */}
      <div className="rounded-3xl border border-primary/25 bg-gradient-to-br from-card/90 via-card/80 to-primary/10 p-6 shadow-xl sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <h3 className="font-display text-xl font-bold text-foreground sm:text-2xl">
              {t("yearInReview.closing.bento.title", { year: snapshot.year })}
            </h3>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {t("yearInReview.closing.bento.subtitle", { year: snapshot.year })}
            </p>
          </div>

          <YearInReviewShareBar
            year={snapshot.year}
            title={t("yearInReview.closing.shareTitle", { year: snapshot.year })}
          />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {summaryStats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-border/60 bg-background/55 p-4 backdrop-blur-sm"
            >
              <div className="text-[0.7rem] font-medium text-muted-foreground">{stat.label}</div>
              <div className="mt-2 font-display text-xl font-bold text-foreground tabular-nums sm:text-2xl">
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Deep-Link Explore Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {deepLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card/70 p-5 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-card"
            >
              <div>
                <div className="flex size-9 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <h4 className="mt-4 font-display text-base font-semibold text-foreground group-hover:text-primary">
                  {item.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                <span>{t("yearInReview.closing.links.explore")}</span>
                <ArrowRight
                  className="size-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </Link>
          );
        })}
      </div>
    </ChapterShell>
  );
}
