import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

export interface ChapterNavItem {
  id: string;
  number: string;
  label: string;
  accentClass?: string;
}

export interface ChapterNavProps {
  chapters: ChapterNavItem[];
  activeChapter: string;
  onSelectChapter?: (id: string) => void;
}

export function ChapterNav({ chapters, activeChapter, onSelectChapter }: ChapterNavProps) {
  const { t } = useTranslation();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(0);
        return;
      }
      const next = Math.min(1, Math.max(0, window.scrollY / scrollable));
      setProgress(next);
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  const handleJump = (id: string) => {
    onSelectChapter?.(id);
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-16 z-40 h-0.5 bg-border/30"
      >
        <div
          className="h-full origin-left bg-gradient-to-r from-primary via-cyan-400 to-emerald-400 transition-transform duration-150 ease-out"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      {/* Compact sticky pill bar on mobile/tablet/laptop */}
      <nav
        aria-label={t("yearInReview.nav.ariaLabel")}
        className="sticky top-16 z-30 border-b border-border/50 bg-background/80 backdrop-blur-md xl:hidden"
      >
        <div className="mx-auto flex w-full max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2 no-scrollbar sm:px-6">
          {chapters.map((chapter) => {
            const isActive = activeChapter === chapter.id;
            return (
              <Button
                key={chapter.id}
                variant={isActive ? "default" : "ghost"}
                size="sm"
                onPress={() => handleJump(chapter.id)}
                className={cn(
                  "shrink-0 rounded-full px-3 text-xs font-medium",
                  !isActive && "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="font-mono text-[0.65rem] opacity-70">{chapter.number}</span>
                <span>{chapter.label}</span>
              </Button>
            );
          })}
        </div>
      </nav>

      {/* Sticky desktop chapter rail */}
      <nav
        aria-label={t("yearInReview.nav.ariaLabel")}
        className="fixed end-4 top-1/2 z-30 hidden -translate-y-1/2 xl:flex"
      >
        <div className="flex flex-col gap-1 rounded-2xl border border-border/60 bg-card/75 p-2 shadow-xl backdrop-blur-md">
          {chapters.map((chapter) => {
            const isActive = activeChapter === chapter.id;
            return (
              <Button
                key={chapter.id}
                variant="ghost"
                size="sm"
                onPress={() => handleJump(chapter.id)}
                className={cn(
                  "h-8 justify-start gap-2 rounded-xl px-2.5 text-xs transition-all",
                  isActive
                    ? "bg-primary/15 font-semibold text-foreground ring-1 ring-primary/40"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "font-mono text-[0.65rem] tabular-nums",
                    isActive ? "text-primary" : "text-muted-foreground/70",
                  )}
                >
                  {chapter.number}
                </span>
                <span className="max-w-[118px] truncate">{chapter.label}</span>
              </Button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
