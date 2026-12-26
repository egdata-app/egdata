import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  CheckCircle2Icon,
  ClockIcon,
  Gamepad2Icon,
  HelpCircleIcon,
  ImageIcon,
  RefreshCwIcon,
  SmileIcon,
  Table2Icon,
  TrophyIcon,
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

export const Route = createFileRoute("/{-$locale}/play")({
  component: PlayPage,
  head() {
    return {
      meta: [
        { title: i18n.t("play.meta.title") },
        { name: "description", content: i18n.t("play.meta.description") },
      ],
    };
  },
});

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
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [guestRounds, setGuestRounds] = useState<Partial<Record<PlayMode, StoredGuestRound>>>({});
  const [guestStats, setGuestStats] = useState<PlayAllStats>(() => emptyAllStats());
  const syncAttemptedRef = useRef(false);

  const poolQuery = useQuery(playPoolQueryOptions());
  const dailyQuery = useQuery(playDailyQueryOptions());
  const daily = dailyQuery.data;

  // Live UTC midnight countdown
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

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
        toast.success(
          t("play.result.wonBadge", { attempts: response.attempts, max: response.maxGuesses }),
        );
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

  const countdown = formatCountdown(daily?.nextResetAt, nowMs);
  const effectiveStats: PlayAllStats = daily?.authenticated
    ? (daily.stats ?? emptyAllStats())
    : guestStats;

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
    <div className="container mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10 space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Gamepad2Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="font-display text-3xl font-bold tracking-tight">{t("play.title")}</h1>
            {daily && (
              <Badge variant="secondary" className="tabular-nums">
                #{daily.puzzleNumber}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground flex flex-wrap items-center gap-2">
            <span>{t("play.subtitle")}</span>
            {daily && (
              <span className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-card/50 px-2 py-0.5 text-xs tabular-nums">
                <ClockIcon className="h-3 w-3" aria-hidden="true" />
                {t("play.nextReset", { countdown })}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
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
      ) : dailyQuery.isError || !daily || !modeStates ? (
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
            <TabsList className="h-auto group-data-horizontal/tabs:h-auto w-full max-w-xl grid grid-cols-3 gap-1.5 rounded-xl border border-border/60 bg-card/80 p-1.5">
              {PLAY_MODES.map((mode) => {
                const st = modeStates[mode].progress;
                return (
                  <TabsTrigger
                    key={mode}
                    id={mode}
                    className="h-10 gap-2 rounded-lg text-xs sm:text-sm font-medium data-selected:bg-background data-selected:text-foreground data-selected:border-border/80 data-selected:shadow-sm dark:data-selected:bg-background dark:data-selected:border-border/80"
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

            return (
              <TabsContent key={mode} id={mode} className="space-y-6">
                {/* Community counter */}
                <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground">
                  <span className="tabular-nums">
                    {t("play.community.attempts", {
                      attempts: state.progress.attempts,
                      max: state.progress.maxGuesses,
                    })}
                  </span>
                  {communityTotal > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {t("play.community.solvedToday", {
                          solves: state.community.solves,
                          avg: state.community.avgGuesses ?? "—",
                        })}
                      </span>
                    </>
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
                  />
                )}

                {/* Search Combobox while playing */}
                {!finished && (
                  <PlayCombobox
                    items={poolQuery.data ?? []}
                    excludedIds={excludedIds}
                    disabled={poolQuery.isLoading || (poolQuery.data?.length ?? 0) === 0}
                    isSubmitting={guessMutation.isPending && guessMutation.variables?.mode === mode}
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
                    />
                  )}
                  {mode === "screenshot" && (
                    <ScreenshotMode
                      guesses={state.progress.guesses as PlaySimpleGuessRow[]}
                      clues={state.clues as PlayScreenshotClues}
                      maxGuesses={state.progress.maxGuesses}
                    />
                  )}
                  {mode === "emoji" && (
                    <EmojiMode
                      guesses={state.progress.guesses as PlaySimpleGuessRow[]}
                      clues={state.clues as PlayEmojiClues}
                      maxGuesses={state.progress.maxGuesses}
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
  );
}
