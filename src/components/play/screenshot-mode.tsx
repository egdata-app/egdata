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
  latestOfferId?: string | null;
}

export function ScreenshotMode({
  guesses,
  clues,
  maxGuesses,
  latestOfferId = null,
}: ScreenshotModeProps) {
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
  const genreThreshold = 4;
  const yearThreshold = 5;
  const genreRemaining = Math.max(0, genreThreshold - wrongCount);
  const yearRemaining = Math.max(0, yearThreshold - wrongCount);
  const reversedGuesses = [...guesses].reverse();
  const bracketColor = viewingFullReveal ? "border-emerald-300/60" : "border-white/45";
  const zoomFillPercent = stageZoomPercent ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Main 16:9 Cinema Viewfinder */}
      <div className="space-y-2">
        <div
          className={cn(
            "relative overflow-hidden rounded-2xl border bg-muted/40 aspect-video select-none transition-[border-color,box-shadow] duration-300",
            viewingFullReveal
              ? "border-emerald-400/50 shadow-[0_20px_60px_-24px_rgba(16,185,129,0.4)]"
              : "border-violet-500/35 shadow-[0_20px_60px_-24px_rgba(139,92,246,0.38)]",
          )}
        >
          {activeUrl ? (
            <img
              key={activeUrl}
              src={activeUrl}
              alt={t("play.screenshot.alt", { index: clampedIndex + 1 })}
              draggable={false}
              className="play-stage-fade h-full w-full object-cover select-none"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
              {t("play.screenshot.loading")}
            </div>
          )}

          {/* Subtle edge vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_62%,rgba(0,0,0,0.45)_100%)]"
          />

          {/* 4 corner viewfinder L-brackets */}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-2.5 start-2.5 h-5 w-5 border-t-2 border-s-2 rounded-ss-sm transition-colors duration-300",
              bracketColor,
            )}
          />
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-2.5 end-2.5 h-5 w-5 border-t-2 border-e-2 rounded-se-sm transition-colors duration-300",
              bracketColor,
            )}
          />
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute bottom-2.5 start-2.5 h-5 w-5 border-b-2 border-s-2 rounded-es-sm transition-colors duration-300",
              bracketColor,
            )}
          />
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute bottom-2.5 end-2.5 h-5 w-5 border-b-2 border-e-2 rounded-ee-sm transition-colors duration-300",
              bracketColor,
            )}
          />

          {/* Top-left HUD badge */}
          <div
            className={cn(
              "absolute top-4 start-4 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-md tabular-nums transition-colors duration-300",
              viewingFullReveal
                ? "border-emerald-300/40 bg-emerald-950/65 text-emerald-100"
                : "border-white/15 bg-black/60 text-white",
            )}
          >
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

          {/* Top-right HUD zoom progress bar */}
          {stageZoomPercent !== null && (
            <div className="absolute top-4 end-4 flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-3 py-1.5 backdrop-blur-md">
              <span className="text-[11px] font-medium uppercase tracking-wider text-white/75">
                {t("play.screenshot.zoomLabel")}
              </span>
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/15 sm:w-20">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width,background-color] duration-500 ease-out",
                    viewingFullReveal
                      ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]"
                      : "bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.75)]",
                  )}
                  style={{ width: `${Math.min(100, Math.max(0, zoomFillPercent))}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {!isFullReveal && (
          <p className="text-center text-xs text-muted-foreground/80">
            {t("play.screenshot.viewfinderHint")}
          </p>
        )}
      </div>

      {/* Stage Switcher */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {Array.from({ length: totalStages }, (_, i) => {
          const unlocked = isFullReveal ? i < unlockedCount - 1 : i < unlockedCount;
          const active = i === clampedIndex;
          const pillPercent = hasTokens ? ZOOM_STAGE_PERCENTS[i] : undefined;
          return (
            <button
              key={i}
              type="button"
              disabled={!unlocked}
              onClick={() => setSelection({ count: unlockedCount, index: i })}
              className={cn(
                "flex h-9 min-w-12 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all tabular-nums",
                unlocked
                  ? active
                    ? "border-violet-400/80 bg-violet-500/20 text-violet-100 shadow-[0_0_16px_-4px_rgba(139,92,246,0.6)] cursor-pointer"
                    : "border-border/80 bg-card text-foreground hover:border-violet-400/45 hover:bg-violet-500/10 cursor-pointer"
                  : "border-dashed border-border/60 bg-muted/35 text-muted-foreground/65 cursor-not-allowed",
              )}
            >
              {unlocked ? (
                <span>
                  {i + 1}
                  {pillPercent !== undefined ? ` · ${pillPercent}%` : ""}
                </span>
              ) : (
                <>
                  <LockIcon className="h-3 w-3 opacity-70" aria-hidden="true" />
                  <span>{i + 1}</span>
                </>
              )}
            </button>
          );
        })}

        {isFullReveal && (
          <button
            type="button"
            onClick={() => setSelection({ count: unlockedCount, index: unlockedCount - 1 })}
            className={cn(
              "flex h-9 min-w-14 items-center justify-center rounded-lg border px-3.5 text-xs font-semibold transition-all cursor-pointer",
              viewingFullReveal
                ? "border-emerald-400/80 bg-emerald-500/20 text-emerald-100 shadow-[0_0_16px_-4px_rgba(16,185,129,0.55)]"
                : "border-emerald-500/35 bg-card text-emerald-200/90 hover:border-emerald-400/60 hover:bg-emerald-500/10",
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
            "flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition-all",
            clues.genreHint
              ? "border-violet-400/45 bg-violet-500/12 text-foreground shadow-[0_0_20px_-8px_rgba(139,92,246,0.55)]"
              : "border-border/60 bg-card/50 text-muted-foreground",
          )}
        >
          {clues.genreHint ? (
            <TagIcon className="h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden="true" />
          ) : (
            <LockIcon className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
          )}
          <span className="font-medium">{t("play.columns.genres")}:</span>
          {clues.genreHint ? (
            <span className="font-semibold">{clues.genreHint.join(", ")}</span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                {Array.from({ length: genreThreshold }, (_, dotIdx) => (
                  <span
                    key={dotIdx}
                    className={cn(
                      "h-1.5 w-1.5 rounded-full transition-colors",
                      dotIdx < wrongCount ? "bg-violet-400/80" : "bg-white/15",
                    )}
                  />
                ))}
              </span>
              <span className="tabular-nums">
                {t("play.hints.unlocksIn", { count: genreRemaining })}
              </span>
            </>
          )}
        </div>

        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition-all",
            clues.releaseYearHint
              ? "border-violet-400/45 bg-violet-500/12 text-foreground shadow-[0_0_20px_-8px_rgba(139,92,246,0.55)]"
              : "border-border/60 bg-card/50 text-muted-foreground",
          )}
        >
          {clues.releaseYearHint ? (
            <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden="true" />
          ) : (
            <LockIcon className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
          )}
          <span className="font-medium">{t("play.columns.year")}:</span>
          {clues.releaseYearHint ? (
            <span className="font-semibold tabular-nums">{clues.releaseYearHint}</span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                {Array.from({ length: yearThreshold }, (_, dotIdx) => (
                  <span
                    key={dotIdx}
                    className={cn(
                      "h-1.5 w-1.5 rounded-full transition-colors",
                      dotIdx < wrongCount ? "bg-violet-400/80" : "bg-white/15",
                    )}
                  />
                ))}
              </span>
              <span className="tabular-nums">
                {t("play.hints.unlocksIn", { count: yearRemaining })}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Attempt History */}
      {reversedGuesses.length > 0 && (
        <div className="mx-auto max-w-xl space-y-2">
          {reversedGuesses.map((guess, revIdx) => {
            const attemptNum = guesses.length - revIdx;
            const isLatest = latestOfferId !== null && guess.offerId === latestOfferId;
            return (
              <div
                key={guess.offerId}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3 py-2 backdrop-blur-sm",
                  isLatest && "play-row-enter",
                  guess.correct
                    ? "border-emerald-400/50 bg-gradient-to-r from-emerald-500/20 via-emerald-500/10 to-card/70 shadow-[0_8px_24px_-12px_rgba(16,185,129,0.45)]"
                    : "border-rose-400/35 bg-gradient-to-r from-rose-500/14 via-rose-500/6 to-card/70",
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-6 min-w-7 shrink-0 items-center justify-center rounded-md border px-1.5 text-[11px] font-semibold tabular-nums",
                    guess.correct
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                      : "border-rose-400/30 bg-rose-500/10 text-rose-200/85",
                  )}
                >
                  #{attemptNum}
                </span>
                {guess.thumbnail ? (
                  <img
                    src={guess.thumbnail}
                    alt=""
                    className="h-11 w-9 shrink-0 rounded-md bg-muted object-cover ring-1 ring-white/10"
                  />
                ) : (
                  <div className="h-11 w-9 shrink-0 rounded-md bg-muted ring-1 ring-white/10" />
                )}
                <span className="flex-1 truncate text-sm font-medium">{guess.title}</span>
                {guess.correct ? (
                  <CheckCircle2Icon
                    className="h-4 w-4 shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                ) : (
                  <XCircleIcon className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
