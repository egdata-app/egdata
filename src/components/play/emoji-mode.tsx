import {
  CalendarIcon,
  CheckCircle2Icon,
  GiftIcon,
  LockIcon,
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
}

export function EmojiMode({ guesses, clues }: EmojiModeProps) {
  const { t } = useTranslation();
  const wrongCount = guesses.filter((g) => !g.correct).length;
  const genreRemaining = Math.max(0, 3 - wrongCount);
  const yearRemaining = Math.max(0, 5 - wrongCount);
  const slotCount = Math.max(clues.totalEmojis, 5);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Emoji Reveal Cards */}
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
        {Array.from({ length: slotCount }, (_, i) => {
          const emoji = clues.emojis[i];
          return (
            <div
              key={i}
              className={cn(
                "flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl border text-4xl sm:text-5xl shadow-sm transition-all",
                emoji
                  ? "border-border/80 bg-card shadow-md"
                  : "border-dashed border-primary/35 bg-gradient-to-br from-primary/10 via-card/60 to-muted/40 text-muted-foreground",
              )}
              aria-label={emoji ? emoji : t("play.emoji.lockedSlot", { index: i + 1 })}
            >
              {emoji ? (
                <span role="img" aria-hidden="true">
                  {emoji}
                </span>
              ) : (
                <GiftIcon className="h-7 w-7 opacity-45" aria-hidden="true" />
              )}
            </div>
          );
        })}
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
