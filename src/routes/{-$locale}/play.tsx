import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  CheckCircle2Icon,
  ClockIcon,
  FlameIcon,
  Gamepad2Icon,
  HelpCircleIcon,
  ImageIcon,
  RefreshCwIcon,
  SmileIcon,
  SparklesIcon,
  Table2Icon,
  TrophyIcon,
  Volume2Icon,
  VolumeXIcon,
  XCircleIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ClassicMode } from "@/components/play/classic-mode";
import { EmojiMode } from "@/components/play/emoji-mode";
import { HowToPlayDialog } from "@/components/play/how-to-play-dialog";
import { PlayCombobox } from "@/components/play/play-combobox";
import { ResultCard } from "@/components/play/result-card";
import { ScreenshotMode } from "@/components/play/screenshot-mode";
import { StatsDialog } from "@/components/play/stats-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import i18n, { useTranslation } from "@/lib/i18n";
import { buildOgImageMetaTags } from "@/lib/og";
import {
  isPlaySfxEnabled,
  playGuessSubmit,
  playHintUnlock,
  playLossTone,
  playWinFanfare,
  playWrongGuess,
  setPlaySfxEnabled,
} from "@/lib/play-sfx";
import {
  collectUnsyncedGuestEntries,
  computeGuestStats,
  emptyAllStats,
  getGuestRound,
  loadGuestStore,
  markGuestRoundsSynced,
  saveGuestRound,
  type StoredGuestRound,
} from "@/lib/play-storage";
import { cn } from "@/lib/utils";
import {
  PlayApiError,
  playDailyQueryOptions,
  playPoolQueryOptions,
  submitPlayGuessApi,
  syncPlayProgressApi,
} from "@/queries/play";
import {
  PLAY_MODES,
  type PlayAllStats,
  type PlayClassicClues,
  type PlayClassicGuessRow,
  type PlayEmojiClues,
  type PlayMode,
  type PlayModeClues,
  type PlayModeProgress,
  type PlayPoolItem,
  type PlayScreenshotClues,
  type PlaySimpleGuessRow,
} from "@/types/play";

const PLAY_OG_IMAGE = {
  url: "https://egdata.app/og-play.png",
  contentType: "image/png",
  width: 1200,
  height: 630,
} as const;

export const Route = createFileRoute("/{-$locale}/play")({
  component: PlayPage,
  head() {
    const title = i18n.t("play.meta.title");
    const description = i18n.t("play.meta.description");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: "https://egdata.app/play" },
        ...buildOgImageMetaTags(PLAY_OG_IMAGE, PLAY_OG_IMAGE.url, title),
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
    };
  },
});

const MODE_SPOTLIGHT_CLASSES: Record<PlayMode, string> = {
  classic: "bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,hsl(204_100%_52%/0.06),transparent_72%)]",
  screenshot:
    "bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(139,92,246,0.07),transparent_72%)]",
  emoji: "bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(245,158,11,0.06),transparent_72%)]",
};

const MODE_EMBLEM_CLASSES: Record<PlayMode, string> = {
  classic: "border-primary/40 bg-primary/15 text-primary",
  screenshot: "border-violet-400/40 bg-violet-500/15 text-violet-300",
  emoji: "border-amber-400/40 bg-amber-500/15 text-amber-300",
};

const MODE_ACTIVE_TAB_CLASSES: Record<PlayMode, string> = {
  classic:
    "data-selected:border-primary/45 data-selected:bg-primary/12 data-selected:text-sky-100 data-selected:shadow-sm dark:data-selected:border-primary/45 dark:data-selected:bg-primary/12",
  screenshot:
    "data-selected:border-violet-400/45 data-selected:bg-violet-500/15 data-selected:text-violet-100 data-selected:shadow-sm dark:data-selected:border-violet-400/45 dark:data-selected:bg-violet-500/15",
  emoji:
    "data-selected:border-amber-400/45 data-selected:bg-amber-500/15 data-selected:text-amber-100 data-selected:shadow-sm dark:data-selected:border-amber-400/45 dark:data-selected:bg-amber-500/15",
};

const MODE_DOT_ACTIVE_CLASSES: Record<PlayMode, string> = {
  classic: "bg-primary",
  screenshot: "bg-violet-400",
  emoji: "bg-amber-400",
};

function didUnlockHint(mode: PlayMode, wrongCount: number): boolean {
  if (mode === "classic") return wrongCount === 3 || wrongCount === 5;
  if (mode === "screenshot") return wrongCount === 4 || wrongCount === 5;
  return wrongCount === 3 || wrongCount === 5;
}

function formatCountdown(targetIso: string | undefined, nowMs: number): string {
  if (!targetIso) return "--:--:--";
  const targetMs = Date.parse(targetIso);
  if (!Number.isFinite(targetMs)) return "--:--:--";
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

function ModeIcon({ mode, className }: { mode: PlayMode; className?: string }) {
  if (mode === "classic") return <Table2Icon className={className} aria-hidden="true" />;
  if (mode === "screenshot") return <ImageIcon className={className} aria-hidden="true" />;
  return <SmileIcon className={className} aria-hidden="true" />;
}

function PlayPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [activeMode, setActiveMode] = useState<PlayMode>("classic");
  const [helpOpen, setHelpOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [latestGuess, setLatestGuess] = useState<{ mode: PlayMode; offerId: string } | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [justSolvedModes, setJustSolvedModes] = useState<Partial<Record<PlayMode, boolean>>>({});
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [guestRounds, setGuestRounds] = useState<Partial<Record<PlayMode, StoredGuestRound>>>({});
  const [guestStats, setGuestStats] = useState<PlayAllStats>(() => emptyAllStats());
  const syncAttemptedRef = useRef(false);
  const rolledOverDateRef = useRef<string | null>(null);

  const poolQuery = useQuery(playPoolQueryOptions());
  const dailyQuery = useQuery(playDailyQueryOptions());
  const daily = dailyQuery.data;

  // Hydrate SFX preference after mount (SSR-safe).
  useEffect(() => {
    setSfxEnabled(isPlaySfxEnabled());
  }, []);

  // Live UTC midnight countdown
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Automatic UTC midnight rollover when countdown hits 00:00:00.
  useEffect(() => {
    if (!daily?.nextResetAt) return;
    const targetMs = Date.parse(daily.nextResetAt);
    if (!Number.isFinite(targetMs)) return;
    if (nowMs >= targetMs && rolledOverDateRef.current !== daily.date) {
      rolledOverDateRef.current = daily.date;
      void queryClient.invalidateQueries({ queryKey: ["play", "daily"] });
    }
  }, [daily?.date, daily?.nextResetAt, nowMs, queryClient]);

  // Hydrate guest progress from localStorage after mount (SSR-safe).
  useEffect(() => {
    if (!daily) return;
    if (daily.authenticated) return;
    const loaded: Partial<Record<PlayMode, StoredGuestRound>> = {};
    for (const mode of PLAY_MODES) {
      const round = getGuestRound(daily.date, mode);
      if (round) loaded[mode] = round;
    }
    setGuestRounds(loaded);
    setGuestStats(computeGuestStats(loadGuestStore()));
  }, [daily]);

  // Automatically sync unsynced guest history once signed in.
  useEffect(() => {
    if (!daily?.authenticated || syncAttemptedRef.current) return;
    const { keys, entries } = collectUnsyncedGuestEntries(30);
    if (entries.length === 0) return;
    syncAttemptedRef.current = true;
    void syncPlayProgressApi(entries)
      .then((result) => {
        markGuestRoundsSynced(keys);
        if (result.synced > 0) {
          toast.success(t("play.sync.success", { count: result.synced }));
        }
        void queryClient.invalidateQueries({ queryKey: ["play", "daily"] });
      })
      .catch(() => {
        syncAttemptedRef.current = false;
      });
  }, [daily?.authenticated, queryClient, t]);

  const getModeState = (mode: PlayMode) => {
    if (!daily) return null;
    const serverMode = daily.modes[mode];
    if (daily.authenticated) {
      const progress: PlayModeProgress = serverMode.progress ?? {
        status: "playing",
        attempts: 0,
        maxGuesses: serverMode.maxGuesses,
        guesses: [],
        reveal: null,
      };
      return {
        clues: serverMode.clues as PlayModeClues,
        progress,
        community: serverMode.community,
      };
    }

    const guest = guestRounds[mode];
    if (guest) {
      const serverShotClues =
        mode === "screenshot" ? (serverMode.clues as PlayScreenshotClues) : null;
      const guestShotClues = mode === "screenshot" ? (guest.clues as PlayScreenshotClues) : null;
      const shouldUpgradeGuestClues =
        mode === "screenshot" &&
        guest.attempts === 0 &&
        !guestShotClues?.imageTokens?.length &&
        Boolean(serverShotClues?.imageTokens?.length);
      return {
        clues: shouldUpgradeGuestClues ? (serverMode.clues as PlayModeClues) : guest.clues,
        progress: {
          status: guest.status,
          attempts: guest.attempts,
          maxGuesses: guest.maxGuesses,
          guesses: guest.guesses,
          reveal: guest.reveal,
        } satisfies PlayModeProgress,
        community: serverMode.community,
      };
    }

    return {
      clues: serverMode.clues as PlayModeClues,
      progress: {
        status: "playing" as const,
        attempts: 0,
        maxGuesses: serverMode.maxGuesses,
        guesses: [],
        reveal: null,
      } satisfies PlayModeProgress,
      community: serverMode.community,
    };
  };

  const modeStates = useMemo(() => {
    if (!daily) return null;
    return {
      classic: getModeState("classic")!,
      screenshot: getModeState("screenshot")!,
      emoji: getModeState("emoji")!,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daily, guestRounds]);

  const guessMutation = useMutation({
    mutationFn: async ({ mode, item }: { mode: PlayMode; item: PlayPoolItem }) => {
      if (!daily) throw new Error("Daily puzzle not loaded");
      if (sfxEnabled) playGuessSubmit();
      const current = getModeState(mode);
      const previousGuesses = daily.authenticated
        ? undefined
        : (current?.progress.guesses.map((g) => g.offerId) ?? []);
      return submitPlayGuessApi({
        mode,
        offerId: item.offerId,
        date: daily.date,
        previousGuesses,
      });
    },
    onSuccess: (response) => {
      if (!daily) return;
      const otherWonCount = PLAY_MODES.filter(
        (m) => m !== response.mode && modeStates?.[m]?.progress.status === "won",
      ).length;
      const allThreeWon = response.status === "won" && otherWonCount === PLAY_MODES.length - 1;

      setLatestGuess({ mode: response.mode, offerId: response.guess.offerId });

      if (daily.authenticated) {
        void queryClient.invalidateQueries({ queryKey: ["play", "daily"] });
      } else {
        const stored: StoredGuestRound = {
          date: response.date,
          mode: response.mode,
          status: response.status,
          attempts: response.attempts,
          maxGuesses: response.maxGuesses,
          guesses: response.guesses as StoredGuestRound["guesses"],
          clues: response.clues,
          reveal: response.reveal,
        };
        saveGuestRound(stored);
        setGuestRounds((prev) => ({ ...prev, [response.mode]: stored }));
        setGuestStats(computeGuestStats(loadGuestStore()));
      }

      if (response.status === "won") {
        setJustSolvedModes((prev) => ({ ...prev, [response.mode]: true }));
        if (sfxEnabled) playWinFanfare(allThreeWon);
        toast.success(
          t("play.result.wonBadge", { attempts: response.attempts, max: response.maxGuesses }),
        );
      } else if (response.status === "lost") {
        setShakeKey((k) => k + 1);
        if (sfxEnabled) playLossTone();
      } else {
        setShakeKey((k) => k + 1);
        if (sfxEnabled) {
          const wrongCount = response.guesses.filter((g) => !g.correct).length;
          if (didUnlockHint(response.mode, wrongCount)) {
            playHintUnlock();
          } else {
            playWrongGuess();
          }
        }
      }
    },
    onError: (err) => {
      const msg = err instanceof PlayApiError ? err.message : t("play.errors.guessFailed");
      toast.error(msg);
      if (err instanceof PlayApiError && err.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ["play", "daily"] });
      }
    },
  });

  const handleToggleSfx = () => {
    setSfxEnabled((prev) => {
      const next = !prev;
      setPlaySfxEnabled(next);
      return next;
    });
  };

  const countdown = formatCountdown(daily?.nextResetAt, nowMs);
  const effectiveStats: PlayAllStats = daily?.authenticated
    ? (daily.stats ?? emptyAllStats())
    : guestStats;

  const solvedCount = modeStates
    ? PLAY_MODES.filter((mode) => modeStates[mode].progress.status === "won").length
    : 0;
  const allThreeSolved = solvedCount === PLAY_MODES.length;
  const bestActiveStreak = Math.max(
    effectiveStats.classic.currentStreak,
    effectiveStats.screenshot.currentStreak,
    effectiveStats.emoji.currentStreak,
  );

  const allRoundsProgress = modeStates
    ? {
        classic: modeStates.classic.progress,
        screenshot: modeStates.screenshot.progress,
        emoji: modeStates.emoji.progress,
      }
    : {};

  const getNextUnfinishedMode = (current: PlayMode): PlayMode | null => {
    if (!modeStates) return null;
    for (const mode of PLAY_MODES) {
      if (mode !== current && modeStates[mode].progress.status === "playing") {
        return mode;
      }
    }
    return null;
  };

  return (
    <div className="relative overflow-x-clip">
      {/* Mode-tinted ambient spotlight & subtle stage grid */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] transition-all duration-700 ease-out",
          MODE_SPOTLIGHT_CLASSES[activeMode],
        )}
      />
      <div
        aria-hidden="true"
        className="play-stage-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px]"
      />

      <div className="container mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10 space-y-6">
        {/* Arcade Hero Header */}
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={cn(
                  "inline-flex h-10 w-10 items-center justify-center rounded-2xl border transition-all duration-500",
                  MODE_EMBLEM_CLASSES[activeMode],
                )}
              >
                <Gamepad2Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                {t("play.title")}
              </h1>
              {daily && (
                <Badge
                  variant="secondary"
                  className="border border-border/70 bg-card/75 px-2.5 py-0.5 text-xs font-semibold tabular-nums backdrop-blur-sm"
                >
                  #{daily.puzzleNumber}
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-sm text-muted-foreground me-1">{t("play.subtitle")}</span>

              {daily && modeStates && (
                <span
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 font-medium tabular-nums backdrop-blur-sm transition-colors",
                    allThreeSolved
                      ? "border-amber-400/55 bg-gradient-to-r from-amber-500/20 via-yellow-400/15 to-amber-500/20 text-amber-200"
                      : "border-border/70 bg-card/65 text-foreground/90",
                  )}
                >
                  {allThreeSolved ? (
                    <SparklesIcon className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  ) : (
                    <span className="flex items-center gap-1" aria-hidden="true">
                      {PLAY_MODES.map((m) => {
                        const st = modeStates[m].progress.status;
                        return (
                          <span
                            key={m}
                            className={cn(
                              "h-2 w-2 rounded-full transition-all",
                              st === "won"
                                ? MODE_DOT_ACTIVE_CLASSES[m]
                                : st === "lost"
                                  ? "bg-rose-500/80"
                                  : "bg-muted-foreground/30",
                            )}
                          />
                        );
                      })}
                    </span>
                  )}
                  <span>
                    {allThreeSolved
                      ? t("play.sweep.complete")
                      : t("play.sweep.progress", { solved: solvedCount })}
                  </span>
                </span>
              )}

              {bestActiveStreak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 font-semibold text-amber-200 tabular-nums backdrop-blur-sm">
                  <FlameIcon className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  {t("play.streak.badge", { count: bestActiveStreak })}
                </span>
              )}

              {daily && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/55 px-2.5 py-1 text-muted-foreground tabular-nums backdrop-blur-sm">
                  <ClockIcon className="h-3 w-3" aria-hidden="true" />
                  {t("play.nextReset", { countdown })}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="lg"
              onClick={handleToggleSfx}
              aria-label={sfxEnabled ? t("play.actions.soundOn") : t("play.actions.soundOff")}
              className="px-3"
            >
              {sfxEnabled ? (
                <Volume2Icon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeXIcon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              )}
            </Button>
            <Button variant="outline" size="lg" onClick={() => setHelpOpen(true)}>
              <HelpCircleIcon className="me-1.5 h-4 w-4" />
              {t("play.actions.howToPlay")}
            </Button>
            <Button variant="outline" size="lg" onClick={() => setStatsOpen(true)}>
              <TrophyIcon className="me-1.5 h-4 w-4" />
              {t("play.actions.stats")}
            </Button>
          </div>
        </header>

        {/* Loading / Error states */}
        {dailyQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-12 w-full max-w-xl mx-auto rounded-xl" />
            <Skeleton className="h-12 w-full max-w-xl mx-auto rounded-xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        ) : !daily || !modeStates ? (
          <Card className="mx-auto max-w-lg border-border/70">
            <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
              <Gamepad2Icon className="h-8 w-8 text-muted-foreground" />
              <h2 className="font-display text-lg font-semibold">
                {t("play.errors.unavailableTitle")}
              </h2>
              <p className="text-sm text-muted-foreground">{t("play.errors.unavailableDesc")}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  void dailyQuery.refetch();
                  void poolQuery.refetch();
                }}
              >
                <RefreshCwIcon className="me-1.5 h-3.5 w-3.5" />
                {t("play.actions.retry")}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Tabs
            selectedKey={activeMode}
            onSelectionChange={(key) => setActiveMode(key as PlayMode)}
            className="gap-6"
          >
            {/* Mode Tabs */}
            <div className="flex justify-center">
              <TabsList className="h-auto group-data-horizontal/tabs:h-auto w-full max-w-xl grid grid-cols-3 gap-1.5 rounded-2xl border border-border/65 bg-card/75 p-1.5 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                {PLAY_MODES.map((mode) => {
                  const st = modeStates[mode].progress;
                  return (
                    <TabsTrigger
                      key={mode}
                      id={mode}
                      className={cn(
                        "h-10 gap-2 rounded-xl border border-transparent text-xs sm:text-sm font-medium transition-all",
                        MODE_ACTIVE_TAB_CLASSES[mode],
                      )}
                    >
                      <ModeIcon mode={mode} className="h-4 w-4 shrink-0" />
                      <span>{t(`play.modes.${mode}`)}</span>
                      {st.status === "won" ? (
                        <CheckCircle2Icon className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      ) : st.status === "lost" ? (
                        <XCircleIcon className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                      ) : st.attempts > 0 ? (
                        <span className="rounded-md bg-secondary/90 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-secondary-foreground">
                          {st.attempts}/{st.maxGuesses}
                        </span>
                      ) : null}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>

            {PLAY_MODES.map((mode) => {
              const state = modeStates[mode];
              const finished = state.progress.status !== "playing";
              const excludedIds = new Set(state.progress.guesses.map((g) => g.offerId));
              const communityTotal = state.community.solves + state.community.failures;
              const remaining = Math.max(0, state.progress.maxGuesses - state.progress.attempts);
              const isLastTry = !finished && remaining === 1;

              return (
                <TabsContent key={mode} id={mode} className="space-y-6">
                  {/* Tactile Attempt Pip Bar & Community Counter */}
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <div
                        className="flex items-center gap-1.5"
                        role="status"
                        aria-label={t("play.community.attempts", {
                          attempts: state.progress.attempts,
                          max: state.progress.maxGuesses,
                        })}
                      >
                        {Array.from({ length: state.progress.maxGuesses }, (_, i) => {
                          const guess = state.progress.guesses[i];
                          const isCurrentLast = isLastTry && i === state.progress.attempts;
                          return (
                            <span
                              key={i}
                              className={cn(
                                "h-2 w-7 sm:w-8 rounded-full border transition-all duration-300",
                                guess
                                  ? guess.correct
                                    ? "border-emerald-400/70 bg-emerald-500"
                                    : "border-rose-400/60 bg-rose-500/80"
                                  : isCurrentLast
                                    ? "play-last-try-pip border-amber-400/80 bg-amber-400/25"
                                    : "border-border/70 bg-muted/50",
                              )}
                            />
                          );
                        })}
                      </div>

                      {isLastTry ? (
                        <Badge
                          variant="outline"
                          className="border-amber-400/50 bg-amber-500/15 px-2 py-0 text-[10px] font-semibold uppercase tracking-wide text-amber-200"
                        >
                          {t("play.attempts.lastTry")}
                        </Badge>
                      ) : !finished ? (
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">
                          {t("play.attempts.remaining", { count: remaining })}
                        </span>
                      ) : null}
                    </div>

                    {communityTotal > 0 && (
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {t("play.community.solvedToday", {
                          solves: state.community.solves,
                          avg: state.community.avgGuesses ?? "—",
                        })}
                      </span>
                    )}
                  </div>

                  {/* Result Card when finished */}
                  {finished && state.progress.reveal && (
                    <ResultCard
                      mode={mode}
                      puzzleNumber={daily.puzzleNumber}
                      date={daily.date}
                      progress={state.progress}
                      reveal={state.progress.reveal}
                      allRounds={allRoundsProgress}
                      nextUnfinishedMode={getNextUnfinishedMode(mode)}
                      onSelectMode={setActiveMode}
                      justSolved={Boolean(justSolvedModes[mode])}
                      allThreeSolved={allThreeSolved}
                    />
                  )}

                  {/* Search Combobox while playing */}
                  {!finished && (
                    <PlayCombobox
                      items={poolQuery.data ?? []}
                      excludedIds={excludedIds}
                      disabled={poolQuery.isLoading || (poolQuery.data?.length ?? 0) === 0}
                      isSubmitting={
                        guessMutation.isPending && guessMutation.variables?.mode === mode
                      }
                      shakeKey={activeMode === mode ? shakeKey : 0}
                      accent={mode}
                      onSelect={(item) => guessMutation.mutate({ mode, item })}
                    />
                  )}

                  {/* Mode Board */}
                  <div
                    className={cn(
                      "transition-opacity",
                      guessMutation.isPending &&
                        guessMutation.variables?.mode === mode &&
                        "opacity-85",
                    )}
                  >
                    {mode === "classic" && (
                      <ClassicMode
                        guesses={state.progress.guesses as PlayClassicGuessRow[]}
                        clues={state.clues as PlayClassicClues}
                        maxGuesses={state.progress.maxGuesses}
                        latestOfferId={latestGuess?.mode === mode ? latestGuess.offerId : null}
                      />
                    )}
                    {mode === "screenshot" && (
                      <ScreenshotMode
                        guesses={state.progress.guesses as PlaySimpleGuessRow[]}
                        clues={state.clues as PlayScreenshotClues}
                        maxGuesses={state.progress.maxGuesses}
                        latestOfferId={latestGuess?.mode === mode ? latestGuess.offerId : null}
                      />
                    )}
                    {mode === "emoji" && (
                      <EmojiMode
                        guesses={state.progress.guesses as PlaySimpleGuessRow[]}
                        clues={state.clues as PlayEmojiClues}
                        maxGuesses={state.progress.maxGuesses}
                        latestOfferId={latestGuess?.mode === mode ? latestGuess.offerId : null}
                      />
                    )}
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        )}

        <HowToPlayDialog isOpen={helpOpen} onOpenChange={setHelpOpen} />
        <StatsDialog
          isOpen={statsOpen}
          onOpenChange={setStatsOpen}
          stats={effectiveStats}
          authenticated={Boolean(daily?.authenticated)}
          initialMode={activeMode}
          countdown={countdown}
        />
      </div>
    </div>
  );
}
