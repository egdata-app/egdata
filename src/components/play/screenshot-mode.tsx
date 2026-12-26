import { useState } from "react";
import { CalendarIcon, CheckCircle2Icon, LockIcon, TagIcon, XCircleIcon } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PlayScreenshotClues, PlaySimpleGuessRow } from "@/types/play";

const ZOOM_STAGE_PERCENTS = [22, 32, 44, 58, 72, 85, 100] as const;

interface ScreenshotModeProps {
  guesses: PlaySimpleGuessRow[];
  clues: PlayScreenshotClues;
  maxGuesses: number;
}

export function ScreenshotMode({ guesses, clues, maxGuesses }: ScreenshotModeProps) {
  const { t } = useTranslation();
  const hasTokens = Array.isArray(clues.imageTokens) && clues.imageTokens.length > 0;
  const imageUrls = hasTokens
    ? clues.imageTokens!.map((tok) => `/api/play/image?t=${encodeURIComponent(tok)}`)
    : clues.screenshots;

  const unlockedCount = imageUrls.length;
  const totalStages = hasTokens
    ? (clues.totalStages ?? 6)
    : Math.max(maxGuesses, clues.totalScreenshots);
  const isFullReveal = Boolean(hasTokens && clues.isFullReveal);

  const [selection, setSelection] = useState<{ count: number; index: number } | null>(null);
  const selectedIndex =
    selection && selection.count === unlockedCount
      ? selection.index
      : Math.max(0, unlockedCount - 1);

  const clampedIndex = Math.min(selectedIndex, Math.max(0, unlockedCount - 1));
  const activeUrl = imageUrls[clampedIndex];
  const viewingFullReveal = isFullReveal && clampedIndex === unlockedCount - 1;
  const stageZoomPercent =
    hasTokens && viewingFullReveal
      ? 100
      : hasTokens
        ? (ZOOM_STAGE_PERCENTS[clampedIndex] ?? clues.zoomPercent ?? 85)
        : null;

  const wrongCount = guesses.filter((g) => !g.correct).length;
  const genreRemaining = Math.max(0, 4 - wrongCount);
  const yearRemaining = Math.max(0, 5 - wrongCount);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Main 16:9 Frame */}
      <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-muted/40 shadow-lg aspect-video select-none">
        {activeUrl ? (
          <img
            src={activeUrl}
            alt={t("play.screenshot.alt", { index: clampedIndex + 1 })}
            draggable={false}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
            {t("play.screenshot.loading")}
          </div>
        )}
        <div className="absolute top-3 start-3 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white backdrop-blur tabular-nums">
          {viewingFullReveal
            ? t("play.screenshot.fullBadge")
            : stageZoomPercent !== null
              ? t("play.screenshot.badge", {
                  current: clampedIndex + 1,
                  total: totalStages,
                  percent: stageZoomPercent,
                })
              : `${clampedIndex + 1} / ${clues.totalScreenshots}`}
        </div>
      </div>

      {/* Stage Switcher */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {Array.from({ length: totalStages }, (_, i) => {
          const unlocked = isFullReveal ? i < unlockedCount - 1 : i < unlockedCount;
          const active = i === clampedIndex;
          return (
            <button
              key={i}
              type="button"
              disabled={!unlocked}
              onClick={() => setSelection({ count: unlockedCount, index: i })}
              className={cn(
                "flex h-9 min-w-12 items-center justify-center gap-1 rounded-lg border px-3 text-xs font-semibold transition-all tabular-nums",
                unlocked
                  ? active
                    ? "border-primary bg-primary text-primary-foreground shadow-sm cursor-pointer"
                    : "border-border/80 bg-card hover:bg-accent text-foreground cursor-pointer"
                  : "border-dashed border-border/60 bg-muted/40 text-muted-foreground cursor-not-allowed",
              )}
            >
              {unlocked ? i + 1 : <LockIcon className="h-3 w-3" aria-hidden="true" />}
            </button>
          );
        })}

        {isFullReveal && (
          <button
            type="button"
            onClick={() => setSelection({ count: unlockedCount, index: unlockedCount - 1 })}
            className={cn(
              "flex h-9 min-w-14 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer",
              viewingFullReveal
                ? "border-emerald-500 bg-emerald-500/20 text-emerald-200 shadow-sm"
                : "border-border/80 bg-card hover:bg-accent text-foreground",
            )}
          >
            {t("play.screenshot.fullSlot")}
          </button>
        )}
      </div>

      {/* Progressive Hints */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div
          className={cn(
            "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs",
            clues.genreHint
              ? "border-primary/40 bg-primary/10 text-foreground"
              : "border-border/60 bg-card/50 text-muted-foreground",
          )}
        >
          {clues.genreHint ? (
            <TagIcon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          ) : (
            <LockIcon className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="font-medium">{t("play.columns.genres")}:</span>
          {clues.genreHint ? (
            <span className="font-semibold">{clues.genreHint.join(", ")}</span>
          ) : (
            <span>{t("play.hints.unlocksIn", { count: genreRemaining })}</span>
          )}
        </div>

        <div
          className={cn(
            "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs",
            clues.releaseYearHint
              ? "border-primary/40 bg-primary/10 text-foreground"
              : "border-border/60 bg-card/50 text-muted-foreground",
          )}
        >
          {clues.releaseYearHint ? (
            <CalendarIcon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          ) : (
            <LockIcon className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="font-medium">{t("play.columns.year")}:</span>
          {clues.releaseYearHint ? (
            <span className="font-semibold tabular-nums">{clues.releaseYearHint}</span>
          ) : (
            <span>{t("play.hints.unlocksIn", { count: yearRemaining })}</span>
          )}
        </div>
      </div>

      {/* Attempt History */}
      {guesses.length > 0 && (
        <div className="mx-auto max-w-xl space-y-2">
          {[...guesses].reverse().map((guess) => (
            <div
              key={guess.offerId}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3 py-2",
                guess.correct
                  ? "border-emerald-500/50 bg-emerald-500/15"
                  : "border-rose-500/35 bg-rose-500/10",
              )}
            >
              {guess.thumbnail ? (
                <img
                  src={guess.thumbnail}
                  alt=""
                  className="h-10 w-8 shrink-0 rounded object-cover bg-muted"
                />
              ) : (
                <div className="h-10 w-8 shrink-0 rounded bg-muted" />
              )}
              <span className="flex-1 truncate text-sm font-medium">{guess.title}</span>
              {guess.correct ? (
                <CheckCircle2Icon className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <XCircleIcon className="h-4 w-4 text-rose-400 shrink-0" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
