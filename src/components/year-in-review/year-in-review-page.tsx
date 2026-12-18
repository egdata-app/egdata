import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useTranslation } from "@/lib/i18n";
import { isYearInReviewPublic } from "@/lib/year-in-review";
import type { YearInReviewSnapshot } from "@/types/year-in-review";
import { ChapterNav, type ChapterNavItem } from "./chapter-nav";
import { ChartsChapter } from "./charts-chapter";
import { ClosingShareChapter } from "./closing-share-chapter";
import { DiscountsChapter } from "./discounts-chapter";
import { FreeGamesChapter } from "./free-games-chapter";
import { HeroSection } from "./hero-section";
import { ReleasesChapter } from "./releases-chapter";
import { TechChapter } from "./tech-chapter";
import { usePrefersReducedMotion } from "./use-in-view";

const CHAPTER_AMBIENT_THEME: Record<string, { primary: string; secondary: string }> = {
  "chapter-hero": {
    primary: "rgba(38, 187, 255, 0.16)",
    secondary: "rgba(16, 185, 129, 0.10)",
  },
  "chapter-free-games": {
    primary: "rgba(16, 185, 129, 0.16)",
    secondary: "rgba(6, 182, 212, 0.10)",
  },
  "chapter-releases": {
    primary: "rgba(6, 182, 212, 0.16)",
    secondary: "rgba(59, 130, 246, 0.10)",
  },
  "chapter-discounts": {
    primary: "rgba(245, 158, 11, 0.15)",
    secondary: "rgba(244, 63, 94, 0.10)",
  },
  "chapter-charts": {
    primary: "rgba(234, 179, 8, 0.15)",
    secondary: "rgba(99, 102, 241, 0.10)",
  },
  "chapter-tech": {
    primary: "rgba(139, 92, 246, 0.17)",
    secondary: "rgba(217, 70, 239, 0.10)",
  },
  "chapter-closing": {
    primary: "rgba(38, 187, 255, 0.16)",
    secondary: "rgba(139, 92, 246, 0.10)",
  },
};

const CHAPTER_IDS = [
  "chapter-hero",
  "chapter-free-games",
  "chapter-releases",
  "chapter-discounts",
  "chapter-charts",
  "chapter-tech",
  "chapter-closing",
] as const;

export interface YearInReviewPageProps {
  snapshot: YearInReviewSnapshot;
  isPublic?: boolean;
}

export function YearInReviewPage({
  snapshot,
  isPublic = isYearInReviewPublic(snapshot.year),
}: YearInReviewPageProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [activeChapter, setActiveChapter] = useState<string>("chapter-hero");
  const manualScrollLockUntilRef = useRef<number>(0);

  const chapters = useMemo<ChapterNavItem[]>(
    () => [
      {
        id: "chapter-hero",
        number: "00",
        label: t("yearInReview.nav.overview"),
      },
      {
        id: "chapter-free-games",
        number: "01",
        label: t("yearInReview.nav.freeGames"),
      },
      {
        id: "chapter-releases",
        number: "02",
        label: t("yearInReview.nav.releases"),
      },
      {
        id: "chapter-discounts",
        number: "03",
        label: t("yearInReview.nav.discounts"),
      },
      {
        id: "chapter-charts",
        number: "04",
        label: t("yearInReview.nav.charts"),
      },
      {
        id: "chapter-tech",
        number: "05",
        label: t("yearInReview.nav.tech"),
      },
      {
        id: "chapter-closing",
        number: "06",
        label: t("yearInReview.nav.summary"),
      },
    ],
    [t],
  );

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    let rafId = 0;

    const computeActiveChapter = () => {
      if (Date.now() < manualScrollLockUntilRef.current) {
        return;
      }

      if (window.scrollY < 80) {
        setActiveChapter("chapter-hero");
        return;
      }

      const doc = document.documentElement;
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 40) {
        setActiveChapter("chapter-closing");
        return;
      }

      let current: string = "chapter-hero";
      for (const id of CHAPTER_IDS) {
        const element = document.getElementById(id);
        if (!element) continue;
        if (element.getBoundingClientRect().top <= 160) {
          current = id;
        }
      }
      setActiveChapter(current);
    };

    const handleScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        computeActiveChapter();
      });
    };

    computeActiveChapter();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  const scrollToChapter = useCallback(
    (id: string) => {
      setActiveChapter(id);

      if (typeof window === "undefined") {
        return;
      }

      manualScrollLockUntilRef.current = Date.now() + 650;
      const behavior: ScrollBehavior = prefersReducedMotion ? "auto" : "smooth";

      if (id === "chapter-hero") {
        window.scrollTo({ top: 0, behavior });
        return;
      }

      const target = document.getElementById(id);
      if (!target) {
        return;
      }

      const headerOffset = window.innerWidth >= 1280 ? 64 : 112;
      const targetTop = Math.max(
        0,
        target.getBoundingClientRect().top + window.scrollY - headerOffset,
      );
      window.scrollTo({ top: targetTop, behavior });
    },
    [prefersReducedMotion],
  );

  const ambient = CHAPTER_AMBIENT_THEME[activeChapter] ?? CHAPTER_AMBIENT_THEME["chapter-hero"];

  const ambientStyle: CSSProperties = {
    "--ambient-primary": ambient.primary,
    "--ambient-secondary": ambient.secondary,
    background:
      "radial-gradient(ellipse 65% 50% at 25% 15%, var(--ambient-primary), transparent 70%), radial-gradient(ellipse 60% 45% at 75% 75%, var(--ambient-secondary), transparent 70%)",
    transition: "--ambient-primary 700ms ease, --ambient-secondary 700ms ease",
  } as CSSProperties;

  return (
    <div className="relative min-h-screen">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={ambientStyle}
      />

      <ChapterNav
        chapters={chapters}
        activeChapter={activeChapter}
        onSelectChapter={scrollToChapter}
      />

      <div className="relative z-10 pb-20">
        <HeroSection
          snapshot={snapshot}
          chapters={chapters}
          isPublic={isPublic}
          onJumpToChapter={scrollToChapter}
        />

        <FreeGamesChapter year={snapshot.year} data={snapshot.freeGames} />

        <ReleasesChapter year={snapshot.year} data={snapshot.releases} />

        <DiscountsChapter year={snapshot.year} data={snapshot.discounts} />

        <ChartsChapter year={snapshot.year} data={snapshot.charts} />

        <TechChapter year={snapshot.year} data={snapshot.tech} />

        <ClosingShareChapter snapshot={snapshot} />
      </div>
    </div>
  );
}
