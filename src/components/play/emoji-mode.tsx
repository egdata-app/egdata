import type { CSSProperties } from "react";
import {
  CalendarIcon,
  CheckCircle2Icon,
  GiftIcon,
  LockIcon,
  SparklesIcon,
  TagIcon,
  XCircleIcon,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PlayEmojiClues, PlaySimpleGuessRow } from "@/types/play";

interface EmojiModeProps {
  guesses: PlaySimpleGuessRow[];
  clues: PlayEmojiClues;
  maxGuesses: number;
  latestOfferId?: string | null;
}

export function EmojiMode({ guesses, clues, latestOfferId = null }: EmojiModeProps) {
  const { t } = useTranslation();
  const wrongCount = guesses.filter((g) => !g.correct).length;
  const genreThreshold = 3;
  const yearThreshold = 5;
  const genreRemaining = Math.max(0, genreThreshold - wrongCount);
  const yearRemaining = Math.max(0, yearThreshold - wrongCount);
  const slotCount = Math.max(clues.totalEmojis, 5);
  const reversedGuesses = [...guesses].reverse();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Clue Progress Pill */}
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/10 px-3.5 py-1 text-xs font-medium text-amber-200 shadow-[0_0_20px_-8px_rgba(245,158,11,0.5)] tabular-nums">
          <SparklesIcon className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>
            {t("play.emoji.clueCount", {
              unlocked: clues.emojis.length,
              total: slotCount,
            })}
          </span>
        </div>
      </div>

      {/* Emoji Vault Cards */}
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
        {Array.from({ length: slotCount }, (_, i) => {
          const emoji = clues.emojis[i];
          const indexLabel = String(i + 1).padStart(2, "0");
          const staggerMs = guesses.length === 0 ? `${i * 60}ms` : "0ms";

          if (emoji) {
            return (
              <div
                key={`${i}-${emoji}`}
                style={{ "--stagger-ms": staggerMs } as CSSProperties}
                className="play-card-pop relative flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center overflow-hidden rounded-2xl border border-amber-400/45 bg-gradient-to-b from-amber-500/12 via-card to-card/90 text-4xl sm:text-5xl shadow-[0_10px_28px_-12px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.1)]"
                aria-label={emoji}
              >
                {/* Warm radial spotlight behind emoji */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgba(251,191,36,0.2)_0%,transparent_70%)]"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 start-2 text-[10px] font-semibold tracking-wider text-amber-200/55 tabular-nums"
                >
                  {indexLabel}
                </span>
                <span role="img" aria-hidden="true" className="relative z-10 select-none">
                  {emoji}
                </span>
              </div>
            );
          }

          return (
            <div
              key={`locked-${i}`}
              className="play-vault-shimmer relative flex h-20 w-20 sm:h-24 sm:w-24 flex-col items-center justify-center gap-0.5 rounded-2xl border border-dashed border-amber-400/25 bg-card/55 text-muted-foreground"
              aria-label={t("play.emoji.lockedSlot", { index: i + 1 })}
            >
              <span
                aria-hidden="true"
                className="absolute top-1.5 start-2 text-[10px] font-semibold text-amber-200/35 tabular-nums"
              >
                #{i + 1}
              </span>
              <GiftIcon className="h-6 w-6 text-amber-200/35" aria-hidden="true" />
              <span
                aria-hidden="true"
                className="text-[11px] font-semibold tracking-widest text-amber-200/25"
              >
                ?
              </span>
            </div>
          );
        })}
      </div>

      {/* Progressive Hints */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition-all",
            clues.genreHint
              ? "border-amber-400/45 bg-amber-500/12 text-foreground shadow-[0_0_20px_-8px_rgba(245,158,11,0.5)]"
              : "border-border/60 bg-card/50 text-muted-foreground",
          )}
        >
          {clues.genreHint ? (
            <TagIcon className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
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
                      dotIdx < wrongCount ? "bg-amber-400/80" : "bg-white/15",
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
              ? "border-amber-400/45 bg-amber-500/12 text-foreground shadow-[0_0_20px_-8px_rgba(245,158,11,0.5)]"
              : "border-border/60 bg-card/50 text-muted-foreground",
          )}
        >
          {clues.releaseYearHint ? (
            <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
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
                      dotIdx < wrongCount ? "bg-amber-400/80" : "bg-white/15",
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
