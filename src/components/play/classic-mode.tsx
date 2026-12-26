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
}

function tileClasses(status: TileStatus): string {
  switch (status) {
    case "exact":
      return "border-emerald-500/50 bg-emerald-500/20 text-emerald-100";
    case "partial":
    case "close":
      return "border-amber-500/50 bg-amber-500/20 text-amber-100";
    default:
      return "border-rose-500/40 bg-rose-500/15 text-rose-100";
  }
}

function DirectionArrow({ direction }: { direction: CompareDirection }) {
  if (direction === "higher") {
    return <ArrowUpIcon className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />;
  }
  if (direction === "lower") {
    return <ArrowDownIcon className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />;
  }
  return null;
}

export function ClassicMode({ guesses, clues }: ClassicModeProps) {
  const { t } = useTranslation();
  const wrongCount = guesses.filter((g) => !g.correct).length;
  const techRemaining = Math.max(0, 3 - wrongCount);
  const emojiRemaining = Math.max(0, 5 - wrongCount);

  return (
    <div className="space-y-5">
      {/* Progressive Hints Bar */}
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-3">
        <div
          className={cn(
            "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs",
            clues.techHint
              ? "border-primary/40 bg-primary/10 text-foreground"
              : "border-border/60 bg-card/50 text-muted-foreground",
          )}
        >
          {clues.techHint ? (
            <CpuIcon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          ) : (
            <LockIcon className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="font-medium">{t("play.hints.tech")}:</span>
          {clues.techHint ? (
            <span className="flex flex-wrap items-center gap-1">
              <Badge variant="secondary" className="text-[11px] px-1.5 py-0">
                {clues.techHint.engine ?? t("play.hints.engineUnknown")}
              </Badge>
              {clues.techHint.techHighlights.slice(0, 3).map((tech) => (
                <Badge key={tech} variant="outline" className="text-[11px] px-1.5 py-0">
                  {tech}
                </Badge>
              ))}
            </span>
          ) : (
            <span>{t("play.hints.unlocksIn", { count: techRemaining })}</span>
          )}
        </div>

        <div
          className={cn(
            "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs",
            clues.emojiHint && clues.emojiHint.length > 0
              ? "border-primary/40 bg-primary/10 text-foreground"
              : "border-border/60 bg-card/50 text-muted-foreground",
          )}
        >
          {clues.emojiHint && clues.emojiHint.length > 0 ? (
            <SmileIcon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          ) : (
            <LockIcon className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="font-medium">{t("play.hints.emojiClue")}:</span>
          {clues.emojiHint && clues.emojiHint.length > 0 ? (
            <span className="text-base leading-none tracking-wider" role="img">
              {clues.emojiHint.join(" ")}
            </span>
          ) : (
            <span>{t("play.hints.unlocksIn", { count: emojiRemaining })}</span>
          )}
        </div>
      </div>

      {/* Comparison Grid */}
      {guesses.length > 0 && (
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[760px] space-y-2">
            <div className="grid grid-cols-[1.45fr_1.15fr_1.05fr_0.75fr_0.75fr_0.7fr_0.95fr] gap-2 px-1 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <div className="text-left pl-1">{t("play.columns.game")}</div>
              <div>{t("play.columns.genres")}</div>
              <div>{t("play.columns.publisher")}</div>
              <div>{t("play.columns.year")}</div>
              <div>{t("play.columns.price")}</div>
              <div>{t("play.columns.everFree")}</div>
              <div>{t("play.columns.sizeOrLauncher")}</div>
            </div>

            {[...guesses].reverse().map((row) => (
              <div
                key={row.offerId}
                className="grid grid-cols-[1.45fr_1.15fr_1.05fr_0.75fr_0.75fr_0.7fr_0.95fr] gap-2"
              >
                {/* Game cell */}
                <div className="flex items-center gap-2.5 rounded-lg border border-border/70 bg-card/80 px-2.5 py-2">
                  {row.thumbnail ? (
                    <img
                      src={row.thumbnail}
                      alt=""
                      className="h-12 w-9 shrink-0 rounded object-cover bg-muted"
                    />
                  ) : (
                    <div className="h-12 w-9 shrink-0 rounded bg-muted" />
                  )}
                  <span className="line-clamp-2 text-xs font-semibold leading-tight text-foreground">
                    {row.title}
                  </span>
                </div>

                {/* Genres */}
                <div
                  className={cn(
                    "flex items-center justify-center rounded-lg border px-2 py-2 text-center text-[11px] font-medium leading-tight",
                    tileClasses(row.comparison.genres),
                  )}
                >
                  <span className="line-clamp-3">{row.attributes.genres.join(", ")}</span>
                </div>

                {/* Publisher */}
                <div
                  className={cn(
                    "flex items-center justify-center rounded-lg border px-2 py-2 text-center text-[11px] font-medium leading-tight",
                    tileClasses(row.comparison.publisher),
                  )}
                >
                  <span className="line-clamp-3">{row.attributes.publisher}</span>
                </div>

                {/* Year */}
                <div
                  className={cn(
                    "flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-xs font-semibold tabular-nums",
                    tileClasses(row.comparison.releaseYear.status),
                  )}
                >
                  <span>{row.attributes.releaseYear}</span>
                  <DirectionArrow direction={row.comparison.releaseYear.direction} />
                </div>

                {/* Price */}
                <div
                  className={cn(
                    "flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-xs font-semibold tabular-nums",
                    tileClasses(row.comparison.basePriceUsdCents.status),
                  )}
                >
                  <span>{formatUsdCents(row.attributes.basePriceUsdCents)}</span>
                  <DirectionArrow direction={row.comparison.basePriceUsdCents.direction} />
                </div>

                {/* Ever Free */}
                <div
                  className={cn(
                    "flex items-center justify-center rounded-lg border px-2 py-2 text-center text-xs font-semibold",
                    tileClasses(row.comparison.everFree),
                  )}
                >
                  {row.attributes.everFree ? t("play.common.yes") : t("play.common.no")}
                </div>

                {/* Size / Launcher */}
                <div
                  className={cn(
                    "flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-[11px] font-semibold leading-tight",
                    tileClasses(row.comparison.sizeOrLauncher.status),
                  )}
                >
                  <span>{formatInstallSize(row.attributes.sizeOrLauncher)}</span>
                  <DirectionArrow direction={row.comparison.sizeOrLauncher.direction} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-emerald-500/50 bg-emerald-500/25" />
          {t("play.legend.exact")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-amber-500/50 bg-amber-500/25" />
          {t("play.legend.partial")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-rose-500/40 bg-rose-500/20" />
          {t("play.legend.miss")}
        </span>
        <span className="flex items-center gap-1">
          <ArrowUpIcon className="h-3 w-3" /> {t("play.legend.higher")}
        </span>
        <span className="flex items-center gap-1">
          <ArrowDownIcon className="h-3 w-3" /> {t("play.legend.lower")}
        </span>
      </div>
    </div>
  );
}
