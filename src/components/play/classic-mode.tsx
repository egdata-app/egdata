import type { CSSProperties } from "react";
import { ArrowDownIcon, ArrowUpIcon, CpuIcon, LockIcon, SmileIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/lib/i18n";
import { formatInstallSize, formatUsdCents } from "@/lib/play-storage";
import { cn } from "@/lib/utils";
import type {
  CompareDirection,
  PlayClassicClues,
  PlayClassicGuessRow,
  TileStatus,
} from "@/types/play";

interface ClassicModeProps {
  guesses: PlayClassicGuessRow[];
  clues: PlayClassicClues;
  maxGuesses: number;
  latestOfferId?: string | null;
}

const GRID_COLUMNS = "grid-cols-[1.45fr_1.15fr_1.05fr_0.75fr_0.75fr_0.7fr_0.95fr]";

function tileClasses(status: TileStatus): string {
  switch (status) {
    case "exact":
      return "border-emerald-400/55 bg-gradient-to-b from-emerald-500/30 to-emerald-600/18 text-emerald-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]";
    case "partial":
    case "close":
      return "border-amber-400/55 bg-gradient-to-b from-amber-500/30 to-amber-600/18 text-amber-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]";
    default:
      return "border-rose-400/45 bg-gradient-to-b from-rose-500/24 to-rose-600/14 text-rose-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]";
  }
}

function tileRevealStyle(isLatest: boolean, idx: number): CSSProperties | undefined {
  if (!isLatest) return undefined;
  return { "--stagger-ms": `${idx * 85}ms` } as CSSProperties;
}

function DirectionArrow({ direction }: { direction: CompareDirection }) {
  if (direction === "higher") {
    return (
      <ArrowUpIcon className="h-3.5 w-3.5 shrink-0 stroke-[2.5] opacity-95" aria-hidden="true" />
    );
  }
  if (direction === "lower") {
    return (
      <ArrowDownIcon className="h-3.5 w-3.5 shrink-0 stroke-[2.5] opacity-95" aria-hidden="true" />
    );
  }
  return null;
}

function UnlockProgressDots({ filled, total }: { filled: number; total: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {Array.from({ length: total }, (_, idx) => (
        <span
          key={idx}
          className={cn(
            "h-1.5 w-1.5 rounded-full transition-colors",
            idx < filled ? "bg-primary/75" : "bg-muted-foreground/25",
          )}
        />
      ))}
    </span>
  );
}

export function ClassicMode({ guesses, clues, latestOfferId = null }: ClassicModeProps) {
  const { t } = useTranslation();
  const wrongCount = guesses.filter((g) => !g.correct).length;
  const techRemaining = Math.max(0, 3 - wrongCount);
  const emojiRemaining = Math.max(0, 5 - wrongCount);
  const hasTechHint = Boolean(clues.techHint);
  const hasEmojiHint = Boolean(clues.emojiHint && clues.emojiHint.length > 0);

  return (
    <div className="space-y-5">
      {/* Progressive Hints Bar */}
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-3">
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-all",
            hasTechHint
              ? "border-primary/45 bg-primary/12 text-foreground shadow-[0_0_20px_-8px_hsl(204_100%_52%/0.55)]"
              : "border-border/60 bg-card/50 text-muted-foreground",
          )}
        >
          {hasTechHint ? (
            <CpuIcon className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          ) : (
            <LockIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="font-medium">{t("play.hints.tech")}:</span>
          {clues.techHint ? (
            <span className="flex flex-wrap items-center gap-1">
              <span className="rounded-full border border-primary/35 bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                {t("play.hints.unlocked")}
              </span>
              <Badge variant="secondary" className="px-1.5 py-0 text-[11px]">
                {clues.techHint.engine ?? t("play.hints.engineUnknown")}
              </Badge>
              {clues.techHint.techHighlights.slice(0, 3).map((tech) => (
                <Badge key={tech} variant="outline" className="px-1.5 py-0 text-[11px]">
                  {tech}
                </Badge>
              ))}
            </span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <UnlockProgressDots filled={Math.min(wrongCount, 3)} total={3} />
              <span>{t("play.hints.unlocksIn", { count: techRemaining })}</span>
            </span>
          )}
        </div>

        <div
          className={cn(
            "flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-all",
            hasEmojiHint
              ? "border-primary/45 bg-primary/12 text-foreground shadow-[0_0_20px_-8px_hsl(204_100%_52%/0.55)]"
              : "border-border/60 bg-card/50 text-muted-foreground",
          )}
        >
          {hasEmojiHint ? (
            <SmileIcon className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          ) : (
            <LockIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="font-medium">{t("play.hints.emojiClue")}:</span>
          {clues.emojiHint && clues.emojiHint.length > 0 ? (
            <span className="inline-flex items-center gap-2">
              <span className="rounded-full border border-primary/35 bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                {t("play.hints.unlocked")}
              </span>
              <span className="text-base leading-none tracking-wider" role="img">
                {clues.emojiHint.join(" ")}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <UnlockProgressDots filled={Math.min(wrongCount, 5)} total={5} />
              <span>{t("play.hints.unlocksIn", { count: emojiRemaining })}</span>
            </span>
          )}
        </div>
      </div>

      {/* Comparison Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[760px] space-y-2">
          <div
            className={cn(
              "grid gap-2 px-1 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground",
              GRID_COLUMNS,
            )}
          >
            <div className="pl-1 text-left">{t("play.columns.game")}</div>
            <div>{t("play.columns.genres")}</div>
            <div>{t("play.columns.publisher")}</div>
            <div>{t("play.columns.year")}</div>
            <div>{t("play.columns.price")}</div>
            <div>{t("play.columns.everFree")}</div>
            <div>{t("play.columns.sizeOrLauncher")}</div>
          </div>

          {guesses.length === 0 ? (
            <div className={cn("grid gap-2", GRID_COLUMNS)} aria-hidden="true">
              <div className="flex items-center gap-2.5 rounded-lg border border-dashed border-border/70 bg-card/35 px-2.5 py-2">
                <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded-md border border-dashed border-border/70 bg-muted/40 font-display text-base font-bold text-muted-foreground/60">
                  ?
                </div>
                <span className="text-xs font-semibold text-muted-foreground/75">
                  {t("play.classic.mysteryTarget")}
                </span>
              </div>
              {Array.from({ length: 6 }, (_, idx) => (
                <div
                  key={idx}
                  className="flex min-h-[66px] items-center justify-center rounded-lg border border-dashed border-border/70 bg-card/35 font-display text-lg font-semibold text-muted-foreground/60"
                >
                  ?
                </div>
              ))}
            </div>
          ) : (
            [...guesses].reverse().map((row) => {
              const isLatest = latestOfferId !== null && row.offerId === latestOfferId;
              return (
                <div
                  key={row.offerId}
                  className={cn(
                    "grid gap-2 rounded-xl transition-shadow",
                    GRID_COLUMNS,
                    row.correct &&
                      "bg-emerald-500/5 p-1 ring-1 ring-emerald-400/50 shadow-[0_0_24px_-8px_rgba(16,185,129,0.45)]",
                  )}
                >
                  {/* Game cell */}
                  <div className="flex items-center gap-2.5 rounded-lg border border-border/70 bg-card/85 px-2.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    {row.thumbnail ? (
                      <img
                        src={row.thumbnail}
                        alt=""
                        className="h-12 w-9 shrink-0 rounded-md bg-muted object-cover ring-1 ring-white/10"
                      />
                    ) : (
                      <div className="h-12 w-9 shrink-0 rounded-md bg-muted ring-1 ring-white/10" />
                    )}
                    <span className="line-clamp-2 text-xs font-semibold leading-tight text-foreground">
                      {row.title}
                    </span>
                  </div>

                  {/* Genres */}
                  <div
                    style={tileRevealStyle(isLatest, 0)}
                    className={cn(
                      "flex items-center justify-center rounded-lg border px-2 py-2 text-center text-[11px] font-medium leading-tight",
                      tileClasses(row.comparison.genres),
                      isLatest && "play-tile-reveal",
                    )}
                  >
                    <span className="line-clamp-3">{row.attributes.genres.join(", ")}</span>
                  </div>

                  {/* Publisher */}
                  <div
                    style={tileRevealStyle(isLatest, 1)}
                    className={cn(
                      "flex items-center justify-center rounded-lg border px-2 py-2 text-center text-[11px] font-medium leading-tight",
                      tileClasses(row.comparison.publisher),
                      isLatest && "play-tile-reveal",
                    )}
                  >
                    <span className="line-clamp-3">{row.attributes.publisher}</span>
                  </div>

                  {/* Year */}
                  <div
                    style={tileRevealStyle(isLatest, 2)}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-xs font-semibold tabular-nums",
                      tileClasses(row.comparison.releaseYear.status),
                      isLatest && "play-tile-reveal",
                    )}
                  >
                    <span>{row.attributes.releaseYear}</span>
                    <DirectionArrow direction={row.comparison.releaseYear.direction} />
                  </div>

                  {/* Price */}
                  <div
                    style={tileRevealStyle(isLatest, 3)}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-xs font-semibold tabular-nums",
                      tileClasses(row.comparison.basePriceUsdCents.status),
                      isLatest && "play-tile-reveal",
                    )}
                  >
                    <span>{formatUsdCents(row.attributes.basePriceUsdCents)}</span>
                    <DirectionArrow direction={row.comparison.basePriceUsdCents.direction} />
                  </div>

                  {/* Ever Free */}
                  <div
                    style={tileRevealStyle(isLatest, 4)}
                    className={cn(
                      "flex items-center justify-center rounded-lg border px-2 py-2 text-center text-xs font-semibold",
                      tileClasses(row.comparison.everFree),
                      isLatest && "play-tile-reveal",
                    )}
                  >
                    {row.attributes.everFree ? t("play.common.yes") : t("play.common.no")}
                  </div>

                  {/* Size / Launcher */}
                  <div
                    style={tileRevealStyle(isLatest, 5)}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-[11px] font-semibold leading-tight",
                      tileClasses(row.comparison.sizeOrLauncher.status),
                      isLatest && "play-tile-reveal",
                    )}
                  >
                    <span>{formatInstallSize(row.attributes.sizeOrLauncher)}</span>
                    <DirectionArrow direction={row.comparison.sizeOrLauncher.direction} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {guesses.length === 0 && (
        <p className="text-center text-xs text-muted-foreground">{t("play.classic.startPrompt")}</p>
      )}

      {/* Legend */}
      <div className="mx-auto flex w-fit flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-full border border-border/50 bg-card/45 px-4 py-1.5 text-[11px] text-muted-foreground backdrop-blur-sm">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-emerald-400/55 bg-gradient-to-b from-emerald-500/35 to-emerald-600/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]" />
          {t("play.legend.exact")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-amber-400/55 bg-gradient-to-b from-amber-500/35 to-amber-600/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]" />
          {t("play.legend.partial")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-rose-400/45 bg-gradient-to-b from-rose-500/30 to-rose-600/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]" />
          {t("play.legend.miss")}
        </span>
        <span className="flex items-center gap-1">
          <ArrowUpIcon className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
          {t("play.legend.higher")}
        </span>
        <span className="flex items-center gap-1">
          <ArrowDownIcon className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
          {t("play.legend.lower")}
        </span>
      </div>
    </div>
  );
}
