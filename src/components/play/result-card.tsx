import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  Share2Icon,
  TrophyIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Link } from "@/components/app/localized-link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslation } from "@/lib/i18n";
import {
  buildShareAllText,
  buildShareText,
  formatInstallSize,
  formatUsdCents,
} from "@/lib/play-storage";
import { cn } from "@/lib/utils";
import type { PlayMode, PlayModeProgress, PlayReveal } from "@/types/play";

interface ResultCardProps {
  mode: PlayMode;
  puzzleNumber: number;
  date: string;
  progress: PlayModeProgress;
  reveal: PlayReveal;
  allRounds: Partial<Record<PlayMode, PlayModeProgress | null>>;
  nextUnfinishedMode: PlayMode | null;
  onSelectMode: (mode: PlayMode) => void;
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
}: ResultCardProps) {
  const { t } = useTranslation();
  const [copiedMode, setCopiedMode] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const won = progress.status === "won";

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
        "mx-auto max-w-2xl overflow-hidden border-2 shadow-xl",
        won ? "border-emerald-500/45 bg-emerald-500/5" : "border-rose-500/40 bg-rose-500/5",
      )}
    >
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {reveal.thumbnail ? (
            <img
              src={reveal.thumbnail}
              alt={reveal.title}
              className="mx-auto h-40 w-32 shrink-0 rounded-xl object-cover shadow-md sm:mx-0"
            />
          ) : (
            <div className="mx-auto h-40 w-32 shrink-0 rounded-xl bg-muted sm:mx-0" />
          )}

          <div className="flex-1 space-y-3 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <Badge
                className={cn(
                  "text-xs",
                  won
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                    : "bg-rose-500/20 text-rose-300 border-rose-500/40",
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
              {reveal.emojis.length > 0 && (
                <span className="text-lg tracking-wider" aria-label={t("play.modes.emoji")}>
                  {reveal.emojis.join("")}
                </span>
              )}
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
              <Badge variant="secondary">{formatUsdCents(reveal.basePriceUsdCents)}</Badge>
              <Badge variant="secondary">{formatInstallSize(reveal.sizeOrLauncher)}</Badge>
              {reveal.everFree && <Badge variant="outline">{t("play.result.freebieTag")}</Badge>}
              {reveal.engine && <Badge variant="outline">{reveal.engine}</Badge>}
              {reveal.genres.slice(0, 3).map((genre) => (
                <Badge key={genre} variant="outline" className="text-muted-foreground">
                  {genre}
                </Badge>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2 sm:justify-start">
              <Button
                size="lg"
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
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <ExternalLinkIcon className="me-1.5 h-3.5 w-3.5" />
                {t("play.result.viewOffer")}
              </Link>

              {nextUnfinishedMode ? (
                <Button
                  variant="secondary"
                  size="lg"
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
