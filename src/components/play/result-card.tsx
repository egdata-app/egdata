import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  Share2Icon,
  SparklesIcon,
  TrophyIcon,
} from "lucide-react";
import { type CSSProperties, useState } from "react";
import { toast } from "sonner";
import { Link } from "@/components/app/localized-link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslation } from "@/lib/i18n";
import {
  buildShareAllText,
  buildSharePreviewRows,
  buildShareText,
  formatInstallSize,
  formatUsdCents,
} from "@/lib/play-storage";
import { cn } from "@/lib/utils";
import type { PlayMode, PlayModeProgress, PlayReveal } from "@/types/play";

interface ConfettiPiece {
  id: number;
  left: string;
  top: string;
  tx: string;
  ty: string;
  rot: string;
  delay: string;
  sizeClass: string;
  colorClass: string;
  sweepColorClass: string;
}

const CONFETTI_PIECES: readonly ConfettiPiece[] = [
  {
    id: 0,
    left: "50%",
    top: "18%",
    tx: "-190px",
    ty: "95px",
    rot: "-220deg",
    delay: "0ms",
    sizeClass: "h-2.5 w-1.5 rounded-[2px]",
    colorClass: "bg-emerald-400",
    sweepColorClass: "bg-yellow-300",
  },
  {
    id: 1,
    left: "48%",
    top: "20%",
    tx: "-150px",
    ty: "140px",
    rot: "185deg",
    delay: "40ms",
    sizeClass: "h-2 w-2 rounded-full",
    colorClass: "bg-sky-400",
    sweepColorClass: "bg-amber-300",
  },
  {
    id: 2,
    left: "52%",
    top: "16%",
    tx: "-115px",
    ty: "110px",
    rot: "-310deg",
    delay: "80ms",
    sizeClass: "h-3 w-1.5 rounded-[2px]",
    colorClass: "bg-violet-400",
    sweepColorClass: "bg-yellow-300",
  },
  {
    id: 3,
    left: "49%",
    top: "22%",
    tx: "-82px",
    ty: "165px",
    rot: "260deg",
    delay: "20ms",
    sizeClass: "h-2 w-2 rounded-[2px]",
    colorClass: "bg-amber-400",
    sweepColorClass: "bg-amber-400",
  },
  {
    id: 4,
    left: "51%",
    top: "19%",
    tx: "-48px",
    ty: "130px",
    rot: "-190deg",
    delay: "110ms",
    sizeClass: "h-2.5 w-1.5 rounded-[2px]",
    colorClass: "bg-emerald-400",
    sweepColorClass: "bg-emerald-400",
  },
  {
    id: 5,
    left: "47%",
    top: "17%",
    tx: "-20px",
    ty: "180px",
    rot: "340deg",
    delay: "60ms",
    sizeClass: "h-1.5 w-3 rounded-[2px]",
    colorClass: "bg-sky-400",
    sweepColorClass: "bg-yellow-300",
  },
  {
    id: 6,
    left: "53%",
    top: "21%",
    tx: "24px",
    ty: "170px",
    rot: "-270deg",
    delay: "30ms",
    sizeClass: "h-2 w-2 rounded-full",
    colorClass: "bg-amber-400",
    sweepColorClass: "bg-amber-300",
  },
  {
    id: 7,
    left: "50%",
    top: "15%",
    tx: "56px",
    ty: "125px",
    rot: "215deg",
    delay: "95ms",
    sizeClass: "h-3 w-1.5 rounded-[2px]",
    colorClass: "bg-violet-400",
    sweepColorClass: "bg-yellow-300",
  },
  {
    id: 8,
    left: "52%",
    top: "20%",
    tx: "92px",
    ty: "158px",
    rot: "-330deg",
    delay: "15ms",
    sizeClass: "h-2 w-2 rounded-[2px]",
    colorClass: "bg-emerald-400",
    sweepColorClass: "bg-amber-400",
  },
  {
    id: 9,
    left: "49%",
    top: "18%",
    tx: "128px",
    ty: "118px",
    rot: "290deg",
    delay: "70ms",
    sizeClass: "h-2.5 w-1.5 rounded-[2px]",
    colorClass: "bg-sky-400",
    sweepColorClass: "bg-amber-300",
  },
  {
    id: 10,
    left: "51%",
    top: "17%",
    tx: "164px",
    ty: "145px",
    rot: "-245deg",
    delay: "50ms",
    sizeClass: "h-2 w-2 rounded-full",
    colorClass: "bg-amber-400",
    sweepColorClass: "bg-yellow-300",
  },
  {
    id: 11,
    left: "48%",
    top: "22%",
    tx: "202px",
    ty: "102px",
    rot: "320deg",
    delay: "125ms",
    sizeClass: "h-1.5 w-3 rounded-[2px]",
    colorClass: "bg-violet-400",
    sweepColorClass: "bg-violet-400",
  },
  {
    id: 12,
    left: "46%",
    top: "16%",
    tx: "-225px",
    ty: "160px",
    rot: "175deg",
    delay: "140ms",
    sizeClass: "h-2 w-2 rounded-[2px]",
    colorClass: "bg-amber-400",
    sweepColorClass: "bg-amber-300",
  },
  {
    id: 13,
    left: "54%",
    top: "19%",
    tx: "-135px",
    ty: "190px",
    rot: "-165deg",
    delay: "155ms",
    sizeClass: "h-2.5 w-1.5 rounded-[2px]",
    colorClass: "bg-emerald-400",
    sweepColorClass: "bg-yellow-300",
  },
  {
    id: 14,
    left: "47%",
    top: "23%",
    tx: "-64px",
    ty: "92px",
    rot: "380deg",
    delay: "100ms",
    sizeClass: "h-1.5 w-2.5 rounded-[2px]",
    colorClass: "bg-violet-400",
    sweepColorClass: "bg-amber-400",
  },
  {
    id: 15,
    left: "53%",
    top: "18%",
    tx: "74px",
    ty: "88px",
    rot: "-360deg",
    delay: "130ms",
    sizeClass: "h-2 w-2 rounded-full",
    colorClass: "bg-sky-400",
    sweepColorClass: "bg-sky-400",
  },
  {
    id: 16,
    left: "50%",
    top: "21%",
    tx: "145px",
    ty: "196px",
    rot: "240deg",
    delay: "165ms",
    sizeClass: "h-2.5 w-1.5 rounded-[2px]",
    colorClass: "bg-emerald-400",
    sweepColorClass: "bg-amber-300",
  },
  {
    id: 17,
    left: "54%",
    top: "16%",
    tx: "228px",
    ty: "152px",
    rot: "-205deg",
    delay: "85ms",
    sizeClass: "h-2 w-2 rounded-[2px]",
    colorClass: "bg-amber-400",
    sweepColorClass: "bg-yellow-300",
  },
];

interface ResultCardProps {
  mode: PlayMode;
  puzzleNumber: number;
  date: string;
  progress: PlayModeProgress;
  reveal: PlayReveal;
  allRounds: Partial<Record<PlayMode, PlayModeProgress | null>>;
  nextUnfinishedMode: PlayMode | null;
  onSelectMode: (mode: PlayMode) => void;
  justSolved?: boolean;
  allThreeSolved?: boolean;
}

export function ResultCard({
  mode,
  puzzleNumber,
  date,
  progress,
  reveal,
  allRounds,
  nextUnfinishedMode,
  onSelectMode,
  justSolved = false,
  allThreeSolved = false,
}: ResultCardProps) {
  const { t } = useTranslation();
  const [copiedMode, setCopiedMode] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const won = progress.status === "won";
  const isSweep = won && allThreeSolved;
  const backdropUrl = reveal.keyImage ?? reveal.thumbnail;
  const previewRows = buildSharePreviewRows(mode, progress);

  const handleCopy = async (text: string, isAll: boolean) => {
    try {
      await navigator.clipboard.writeText(text);
      if (isAll) {
        setCopiedAll(true);
        window.setTimeout(() => setCopiedAll(false), 1800);
      } else {
        setCopiedMode(true);
        window.setTimeout(() => setCopiedMode(false), 1800);
      }
      toast.success(t("play.result.copied"));
    } catch {
      toast.error(t("play.result.copyFailed"));
    }
  };

  const shareUrl =
    typeof window !== "undefined" ? `${window.location.origin}/play` : "https://egdata.app/play";

  return (
    <Card
      className={cn(
        "relative mx-auto max-w-2xl overflow-hidden border shadow-2xl",
        isSweep
          ? "border-amber-400/55 shadow-amber-500/15"
          : won
            ? "border-emerald-500/45 shadow-emerald-500/10"
            : "border-rose-500/40 shadow-rose-500/10",
      )}
    >
      {/* Ambient blurred cover-art backdrop */}
      {backdropUrl ? (
        <img
          src={backdropUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-22 blur-2xl"
        />
      ) : null}

      {/* Rich dark gradient scrim for foreground legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-card/88 via-card/82 to-card/94"
      />

      {/* Top accent line */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-[2px]",
          isSweep
            ? "bg-gradient-to-r from-transparent via-amber-300 to-transparent"
            : won
              ? "bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
              : "bg-gradient-to-r from-transparent via-rose-400 to-transparent",
        )}
      />

      {/* Pure-CSS confetti burst on fresh solve */}
      {won && justSolved ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {CONFETTI_PIECES.map((piece) => (
            <span
              key={piece.id}
              className={cn(
                "play-confetti-piece opacity-0",
                piece.sizeClass,
                isSweep ? piece.sweepColorClass : piece.colorClass,
              )}
              style={
                {
                  left: piece.left,
                  top: piece.top,
                  "--tx": piece.tx,
                  "--ty": piece.ty,
                  "--rot": piece.rot,
                  "--delay": piece.delay,
                } as CSSProperties
              }
            />
          ))}
        </div>
      ) : null}

      <CardContent className="relative z-10 p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {reveal.thumbnail ? (
            <img
              src={reveal.thumbnail}
              alt={reveal.title}
              className="mx-auto h-44 w-32 shrink-0 rounded-xl object-cover shadow-xl ring-1 ring-white/15 sm:mx-0"
            />
          ) : (
            <div className="mx-auto h-44 w-32 shrink-0 rounded-xl bg-muted/80 ring-1 ring-white/10 sm:mx-0" />
          )}

          <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              {isSweep ? (
                <Badge
                  variant="outline"
                  className="border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-yellow-400/15 to-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-200 shadow-sm shadow-amber-500/10"
                >
                  <SparklesIcon className="me-1 h-3 w-3 text-yellow-300" />
                  {t("play.result.sweepBanner")}
                </Badge>
              ) : null}

              <Badge
                className={cn(
                  "text-xs",
                  won
                    ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-300"
                    : "border-rose-500/40 bg-rose-500/20 text-rose-300",
                )}
                variant="outline"
              >
                {won ? <TrophyIcon className="me-1 h-3 w-3" /> : null}
                {won
                  ? t("play.result.wonBadge", {
                      attempts: progress.attempts,
                      max: progress.maxGuesses,
                    })
                  : t("play.result.lostBadge")}
              </Badge>

              {reveal.emojis.length > 0 ? (
                <span className="text-lg tracking-wider" aria-label={t("play.modes.emoji")}>
                  {reveal.emojis.join("")}
                </span>
              ) : null}
            </div>

            <div>
              <h3 className="font-display text-2xl font-bold tracking-tight text-foreground">
                {reveal.title}
              </h3>
              <p className="text-xs text-muted-foreground">
                {reveal.releaseYear} · {reveal.publisher}
                {reveal.developer && reveal.developer !== reveal.publisher
                  ? ` · ${reveal.developer}`
                  : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
              <Badge variant="secondary" className="bg-secondary/80">
                {formatUsdCents(reveal.basePriceUsdCents)}
              </Badge>
              <Badge variant="secondary" className="bg-secondary/80">
                {formatInstallSize(reveal.sizeOrLauncher)}
              </Badge>
              {reveal.everFree ? (
                <Badge variant="outline" className="border-white/15">
                  {t("play.result.freebieTag")}
                </Badge>
              ) : null}
              {reveal.engine ? (
                <Badge variant="outline" className="border-white/15">
                  {reveal.engine}
                </Badge>
              ) : null}
              {reveal.genres.slice(0, 3).map((genre) => (
                <Badge
                  key={genre}
                  variant="outline"
                  className="border-white/10 text-muted-foreground"
                >
                  {genre}
                </Badge>
              ))}
            </div>

            {/* Spoiler-free visual share-grid preview */}
            <div className="mx-auto inline-flex flex-col items-center gap-1.5 rounded-lg border border-white/10 bg-black/35 px-3 py-2 backdrop-blur-sm sm:mx-0 sm:items-start">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {t("play.result.sharePreview")}
              </span>
              <div
                className="flex flex-col gap-0.5 text-[13px] leading-none tracking-[0.06em] select-none"
                aria-hidden="true"
              >
                {previewRows.map((row, idx) => (
                  <span key={`${idx}-${row}`} className="whitespace-nowrap">
                    {row}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 sm:justify-start">
              <Button
                size="lg"
                className={cn(
                  "font-semibold shadow-md",
                  won
                    ? "bg-emerald-500 text-emerald-950 shadow-emerald-500/20 hover:bg-emerald-400"
                    : "shadow-primary/20",
                )}
                onClick={() =>
                  void handleCopy(
                    buildShareText(mode, puzzleNumber, date, progress, shareUrl),
                    false,
                  )
                }
              >
                {copiedMode ? (
                  <CheckIcon className="me-1.5 h-3.5 w-3.5" />
                ) : (
                  <CopyIcon className="me-1.5 h-3.5 w-3.5" />
                )}
                {t("play.result.share")}
              </Button>

              <Link
                to="/{-$locale}/offers/$id"
                params={{ id: reveal.offerId }}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "border-white/15 bg-background/40 hover:bg-background/70",
                )}
              >
                <ExternalLinkIcon className="me-1.5 h-3.5 w-3.5" />
                {t("play.result.viewOffer")}
              </Link>

              {nextUnfinishedMode ? (
                <Button
                  variant="secondary"
                  size="lg"
                  className="border border-primary/35 bg-primary/15 font-medium text-foreground shadow-sm hover:bg-primary/25"
                  onClick={() => onSelectMode(nextUnfinishedMode)}
                >
                  {t("play.result.nextMode", {
                    mode: t(`play.modes.${nextUnfinishedMode}`),
                  })}
                  <ArrowRightIcon className="ms-1.5 h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="lg"
                  className={cn(
                    "font-medium shadow-sm",
                    isSweep
                      ? "border border-amber-400/45 bg-gradient-to-r from-amber-500/20 via-yellow-400/20 to-amber-500/20 text-amber-100 shadow-amber-500/15 hover:from-amber-500/30 hover:via-yellow-400/25 hover:to-amber-500/30"
                      : "border border-white/15 bg-white/10 text-foreground hover:bg-white/15",
                  )}
                  onClick={() =>
                    void handleCopy(
                      buildShareAllText(puzzleNumber, date, allRounds, shareUrl),
                      true,
                    )
                  }
                >
                  {copiedAll ? (
                    <CheckIcon className="me-1.5 h-3.5 w-3.5" />
                  ) : (
                    <Share2Icon className="me-1.5 h-3.5 w-3.5" />
                  )}
                  {t("play.result.shareAll")}
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
