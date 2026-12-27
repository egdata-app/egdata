import { useState, type ComponentType } from "react";
import { FlameIcon, ImageIcon, LogInIcon, SmileIcon, Table2Icon, TrophyIcon } from "lucide-react";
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

const STREAK_TILE_GLOW =
  "border-amber-500/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_18px_-8px_rgba(251,191,36,0.45)]";

const MODE_ACCENTS: Record<
  PlayMode,
  {
    icon: ComponentType<{ className?: string }>;
    iconActive: string;
    activeTab: string;
    bar: string;
  }
> = {
  classic: {
    icon: Table2Icon,
    iconActive: "text-primary",
    activeTab:
      "data-selected:border-primary/40 data-selected:bg-primary/15 data-selected:text-sky-100 data-selected:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] dark:data-selected:border-primary/40 dark:data-selected:bg-primary/15 dark:data-selected:text-sky-100",
    bar: "border border-sky-400/45 bg-gradient-to-r from-primary/80 to-sky-400/85 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]",
  },
  screenshot: {
    icon: ImageIcon,
    iconActive: "text-violet-300",
    activeTab:
      "data-selected:border-violet-500/40 data-selected:bg-violet-500/15 data-selected:text-violet-100 data-selected:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] dark:data-selected:border-violet-500/40 dark:data-selected:bg-violet-500/15 dark:data-selected:text-violet-100",
    bar: "border border-violet-400/45 bg-gradient-to-r from-violet-600/80 to-violet-400/85 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]",
  },
  emoji: {
    icon: SmileIcon,
    iconActive: "text-amber-300",
    activeTab:
      "data-selected:border-amber-500/40 data-selected:bg-amber-500/15 data-selected:text-amber-100 data-selected:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] dark:data-selected:border-amber-500/40 dark:data-selected:bg-amber-500/15 dark:data-selected:text-amber-100",
    bar: "border border-amber-400/45 bg-gradient-to-r from-amber-600/85 to-amber-400/90 text-amber-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]",
  },
};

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
        <DialogTitle className="font-display flex items-center gap-2 text-base">
          <TrophyIcon className="h-4 w-4 text-primary" aria-hidden="true" />
          {t("play.stats.title")}
        </DialogTitle>
        <DialogDescription>{t("play.stats.subtitle", { countdown })}</DialogDescription>
      </DialogHeader>

      <Tabs selectedKey={tab} onSelectionChange={(key) => setOverrideTab(key as PlayMode)}>
        <TabsList className="h-auto group-data-horizontal/tabs:h-auto grid w-full grid-cols-3 gap-1 rounded-xl border border-border/60 bg-muted/50 p-1">
          {PLAY_MODES.map((mode) => {
            const accent = MODE_ACCENTS[mode];
            const Icon = accent.icon;
            const isActive = tab === mode;
            return (
              <TabsTrigger
                key={mode}
                id={mode}
                className={cn(
                  "h-8.5 rounded-lg border border-transparent text-xs font-medium transition-all",
                  accent.activeTab,
                )}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5 transition-colors",
                    isActive ? accent.iconActive : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                {t(`play.modes.${mode}`)}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {PLAY_MODES.map((mode) => {
          const accent = MODE_ACCENTS[mode];
          const s = stats[mode];
          const winPct = s.played > 0 ? Math.round((s.won / s.played) * 100) : 0;
          const maxGuesses = mode === "classic" ? 8 : 6;
          const maxCount = Math.max(
            1,
            ...Object.values(s.guessDistribution).map((n) => Number(n) || 0),
          );
          const hasStreak = s.currentStreak > 0;

          return (
            <TabsContent key={mode} id={mode} className="space-y-4 pt-3">
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl border border-border/70 bg-gradient-to-b from-card to-card/60 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                  <div className="font-display text-xl font-bold tabular-nums">{s.played}</div>
                  <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {t("play.stats.played")}
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-gradient-to-b from-card to-card/60 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                  <div className="font-display text-xl font-bold tabular-nums">{winPct}%</div>
                  <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {t("play.stats.winRate")}
                  </div>
                </div>
                <div
                  className={cn(
                    "rounded-xl border border-border/70 bg-gradient-to-b from-card to-card/60 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-shadow",
                    hasStreak && STREAK_TILE_GLOW,
                  )}
                >
                  <div className="font-display flex items-center justify-center gap-1 text-xl font-bold tabular-nums">
                    <FlameIcon
                      className={cn(
                        "h-4 w-4 transition-colors",
                        hasStreak
                          ? "text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.65)]"
                          : "text-muted-foreground/50",
                      )}
                      aria-hidden="true"
                    />
                    {s.currentStreak}
                  </div>
                  <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {t("play.stats.streak")}
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-gradient-to-b from-card to-card/60 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                  <div className="font-display text-xl font-bold tabular-nums">{s.maxStreak}</div>
                  <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {t("play.stats.maxStreak")}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl border border-border/60 bg-gradient-to-b from-card/70 to-card/30 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <div className="pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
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
                      <div className="flex-1 rounded-md bg-muted/40">
                        <div
                          className={cn(
                            "flex h-5.5 min-w-6 items-center justify-end rounded-md px-1.5 text-[11px] font-semibold tabular-nums transition-all duration-300",
                            count > 0
                              ? accent.bar
                              : "border border-border/40 bg-muted-foreground/15 text-muted-foreground",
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
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-gradient-to-b from-muted/40 to-muted/20 p-3 text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <span className="text-muted-foreground">{t("play.stats.guestNote")}</span>
          <Link
            to="/auth/login"
            className={buttonVariants({ variant: "outline", size: "default" })}
          >
            <LogInIcon className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {t("play.stats.signIn")}
          </Link>
        </div>
      )}
    </Dialog>
  );
}
