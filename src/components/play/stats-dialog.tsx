import { useState } from "react";
import { FlameIcon, LogInIcon, TrophyIcon } from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { PLAY_MODES, type PlayAllStats, type PlayMode } from "@/types/play";

interface StatsDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  stats: PlayAllStats;
  authenticated: boolean;
  initialMode: PlayMode;
  countdown: string;
}

export function StatsDialog({
  isOpen,
  onOpenChange,
  stats,
  authenticated,
  initialMode,
  countdown,
}: StatsDialogProps) {
  const { t } = useTranslation();
  const [overrideTab, setOverrideTab] = useState<PlayMode | null>(null);
  const tab = overrideTab ?? initialMode;
  const handleOpenChange = (open: boolean) => {
    if (!open) setOverrideTab(null);
    onOpenChange(open);
  };

  return (
    <Dialog isOpen={isOpen} onOpenChange={handleOpenChange} className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-base">
          <TrophyIcon className="h-4 w-4 text-primary" />
          {t("play.stats.title")}
        </DialogTitle>
        <DialogDescription>{t("play.stats.subtitle", { countdown })}</DialogDescription>
      </DialogHeader>

      <Tabs selectedKey={tab} onSelectionChange={(key) => setOverrideTab(key as PlayMode)}>
        <TabsList className="h-auto group-data-horizontal/tabs:h-auto grid w-full grid-cols-3 gap-1 rounded-lg bg-muted/60 p-1">
          {PLAY_MODES.map((mode) => (
            <TabsTrigger
              key={mode}
              id={mode}
              className="h-8 rounded-md data-selected:bg-background data-selected:text-foreground dark:data-selected:bg-background dark:data-selected:border-border/80"
            >
              {t(`play.modes.${mode}`)}
            </TabsTrigger>
          ))}
        </TabsList>

        {PLAY_MODES.map((mode) => {
          const s = stats[mode];
          const winPct = s.played > 0 ? Math.round((s.won / s.played) * 100) : 0;
          const maxGuesses = mode === "classic" ? 8 : 6;
          const maxCount = Math.max(
            1,
            ...Object.values(s.guessDistribution).map((n) => Number(n) || 0),
          );

          return (
            <TabsContent key={mode} id={mode} className="space-y-4 pt-3">
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-lg border border-border/60 bg-card/60 p-2.5">
                  <div className="text-xl font-bold tabular-nums">{s.played}</div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {t("play.stats.played")}
                  </div>
                </div>
                <div className="rounded-lg border border-border/60 bg-card/60 p-2.5">
                  <div className="text-xl font-bold tabular-nums">{winPct}%</div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {t("play.stats.winRate")}
                  </div>
                </div>
                <div className="rounded-lg border border-border/60 bg-card/60 p-2.5">
                  <div className="flex items-center justify-center gap-1 text-xl font-bold tabular-nums">
                    <FlameIcon className="h-4 w-4 text-amber-400" />
                    {s.currentStreak}
                  </div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {t("play.stats.streak")}
                  </div>
                </div>
                <div className="rounded-lg border border-border/60 bg-card/60 p-2.5">
                  <div className="text-xl font-bold tabular-nums">{s.maxStreak}</div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {t("play.stats.maxStreak")}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("play.stats.distribution")}
                </div>
                {Array.from({ length: maxGuesses }, (_, i) => {
                  const key = String(i + 1);
                  const count = s.guessDistribution[key] ?? 0;
                  const pct = count > 0 ? Math.max(10, Math.round((count / maxCount) * 100)) : 0;
                  return (
                    <div key={key} className="flex items-center gap-2 text-xs">
                      <span className="w-4 text-right font-semibold tabular-nums text-muted-foreground">
                        {key}
                      </span>
                      <div className="flex-1 rounded bg-muted/40">
                        <div
                          className={cn(
                            "flex h-5 min-w-6 items-center justify-end rounded px-1.5 text-[11px] font-semibold tabular-nums transition-all",
                            count > 0
                              ? "bg-emerald-500/80 text-white"
                              : "bg-muted-foreground/20 text-muted-foreground",
                          )}
                          style={count > 0 ? { width: `${pct}%` } : { width: "1.5rem" }}
                        >
                          {count}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>

      {!authenticated && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 p-3 text-xs">
          <span className="text-muted-foreground">{t("play.stats.guestNote")}</span>
          <Link
            to="/auth/login"
            className={buttonVariants({ variant: "outline", size: "default" })}
          >
            <LogInIcon className="me-1.5 h-3.5 w-3.5" />
            {t("play.stats.signIn")}
          </Link>
        </div>
      )}
    </Dialog>
  );
}
