import type {
  ClassicComparison,
  PlayAllStats,
  PlayClassicGuessRow,
  PlayMode,
  PlayModeClues,
  PlayModeProgress,
  PlayModeStats,
  PlayRoundStatus,
  PlaySyncEntry,
  SizeOrLauncher,
  TileStatus,
} from "../types/play.ts";

export const PLAY_STORAGE_KEY = "egdata_play_v1";

export interface StoredGuestRound {
  date: string;
  mode: PlayMode;
  status: PlayRoundStatus;
  attempts: number;
  maxGuesses: number;
  guesses:
    | PlayClassicGuessRow[]
    | Array<{ offerId: string; title: string; thumbnail: string | null; correct: boolean }>;
  clues: PlayModeClues;
  reveal: PlayModeProgress["reveal"];
  synced?: boolean;
}

export interface GuestPlayStore {
  version: 1;
  rounds: Record<string, StoredGuestRound>;
}

export function guestRoundKey(date: string, mode: PlayMode): string {
  return `${date}:${mode}`;
}

export function emptyModeStats(): PlayModeStats {
  return {
    played: 0,
    won: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastCompletedDate: null,
    lastWonDate: null,
    guessDistribution: {},
  };
}

export function emptyAllStats(): PlayAllStats {
  return {
    classic: emptyModeStats(),
    screenshot: emptyModeStats(),
    emoji: emptyModeStats(),
  };
}

export function loadGuestStore(): GuestPlayStore {
  if (typeof window === "undefined") {
    return { version: 1, rounds: {} };
  }
  try {
    const raw = window.localStorage.getItem(PLAY_STORAGE_KEY);
    if (!raw) return { version: 1, rounds: {} };
    const parsed = JSON.parse(raw) as Partial<GuestPlayStore>;
    if (parsed && parsed.version === 1 && parsed.rounds && typeof parsed.rounds === "object") {
      return { version: 1, rounds: parsed.rounds };
    }
  } catch {
    // Ignore malformed localStorage state.
  }
  return { version: 1, rounds: {} };
}

function writeGuestStore(store: GuestPlayStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PLAY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota/privacy errors.
  }
}

export function getGuestRound(date: string, mode: PlayMode): StoredGuestRound | null {
  const store = loadGuestStore();
  return store.rounds[guestRoundKey(date, mode)] ?? null;
}

export function saveGuestRound(round: StoredGuestRound): void {
  const store = loadGuestStore();
  store.rounds[guestRoundKey(round.date, round.mode)] = round;
  writeGuestStore(store);
}

export function markGuestRoundsSynced(keys: string[]): void {
  if (keys.length === 0) return;
  const store = loadGuestStore();
  let changed = false;
  for (const key of keys) {
    const round = store.rounds[key];
    if (round && !round.synced) {
      round.synced = true;
      changed = true;
    }
  }
  if (changed) {
    writeGuestStore(store);
  }
}

export function collectUnsyncedGuestEntries(maxEntries = 30): {
  keys: string[];
  entries: PlaySyncEntry[];
} {
  const store = loadGuestStore();
  const keys: string[] = [];
  const entries: PlaySyncEntry[] = [];

  const sorted = Object.entries(store.rounds)
    .filter(([, r]) => !r.synced && Array.isArray(r.guesses) && r.guesses.length > 0)
    .sort(([, a], [, b]) => a.date.localeCompare(b.date) || a.mode.localeCompare(b.mode));

  for (const [key, round] of sorted.slice(0, maxEntries)) {
    keys.push(key);
    entries.push({
      date: round.date,
      mode: round.mode,
      guesses: round.guesses.map((g) => g.offerId),
    });
  }

  return { keys, entries };
}

function isNextUtcDay(prevDate: string, nextDate: string): boolean {
  const prev = Date.parse(`${prevDate}T00:00:00Z`);
  const next = Date.parse(`${nextDate}T00:00:00Z`);
  if (!Number.isFinite(prev) || !Number.isFinite(next)) return false;
  return next - prev === 86_400_000;
}

export function computeGuestStats(store: GuestPlayStore): PlayAllStats {
  const result = emptyAllStats();
  const modes: PlayMode[] = ["classic", "screenshot", "emoji"];

  for (const mode of modes) {
    const completed = Object.values(store.rounds)
      .filter(
        (r) => r.mode === mode && (r.status === "won" || r.status === "lost") && r.attempts > 0,
      )
      .sort((a, b) => a.date.localeCompare(b.date));

    const stats = emptyModeStats();
    const seenDates = new Set<string>();

    for (const round of completed) {
      if (seenDates.has(round.date)) continue;
      seenDates.add(round.date);
      stats.played += 1;
      stats.lastCompletedDate = round.date;

      if (round.status === "won") {
        stats.won += 1;
        const continues = stats.lastWonDate !== null && isNextUtcDay(stats.lastWonDate, round.date);
        stats.currentStreak = continues ? stats.currentStreak + 1 : 1;
        if (stats.currentStreak > stats.maxStreak) {
          stats.maxStreak = stats.currentStreak;
        }
        stats.lastWonDate = round.date;
        const key = String(round.attempts);
        stats.guessDistribution[key] = (stats.guessDistribution[key] ?? 0) + 1;
      } else {
        stats.currentStreak = 0;
      }
    }

    result[mode] = stats;
  }

  return result;
}

export function formatInstallSize(sol: SizeOrLauncher): string {
  if (sol.kind === "launcher") {
    return sol.launcher;
  }
  const gib = sol.bytes / 1024 ** 3;
  if (gib >= 1) {
    return `${gib.toFixed(1)} GB`;
  }
  const mib = Math.max(1, Math.round(sol.bytes / 1024 ** 2));
  return `${mib} MB`;
}

export function formatUsdCents(cents: number): string {
  if (cents <= 0) {
    return "Free";
  }
  return `$${(cents / 100).toFixed(2)}`;
}

function tileEmoji(status: TileStatus): string {
  if (status === "exact") return "🟩";
  if (status === "partial" || status === "close") return "🟨";
  return "🟥";
}

function formatClassicShareRow(comparison: ClassicComparison): string {
  return [
    tileEmoji(comparison.genres),
    tileEmoji(comparison.publisher),
    tileEmoji(comparison.releaseYear.status),
    tileEmoji(comparison.basePriceUsdCents.status),
    tileEmoji(comparison.everFree),
    tileEmoji(comparison.sizeOrLauncher.status),
  ].join("");
}

function modeLabel(mode: PlayMode): string {
  if (mode === "classic") return "Classic";
  if (mode === "screenshot") return "Artwork";
  return "Emoji";
}

export function buildSharePreviewRows(
  mode: PlayMode,
  progress: Pick<PlayModeProgress, "status" | "attempts" | "maxGuesses" | "guesses">,
): string[] {
  if (mode === "classic") {
    return (progress.guesses as PlayClassicGuessRow[]).map((g) =>
      formatClassicShareRow(g.comparison),
    );
  }

  const cells: string[] = [];
  for (let i = 0; i < progress.maxGuesses; i++) {
    const guess = progress.guesses[i];
    if (!guess) {
      cells.push("⬛");
    } else {
      cells.push(guess.correct ? "🟩" : "🟥");
    }
  }
  return [cells.join("")];
}

export function buildShareText(
  mode: PlayMode,
  puzzleNumber: number,
  date: string,
  progress: Pick<PlayModeProgress, "status" | "attempts" | "maxGuesses" | "guesses">,
  shareUrl = "https://egdata.app/play",
): string {
  const score =
    progress.status === "won"
      ? `${progress.attempts}/${progress.maxGuesses}`
      : `X/${progress.maxGuesses}`;
  const header = `EGDATA Play #${puzzleNumber} (${date}) — ${modeLabel(mode)} ${score}`;
  const rows = buildSharePreviewRows(mode, progress);

  return [header, "", ...rows, "", shareUrl].join("\n");
}

export function buildShareAllText(
  puzzleNumber: number,
  date: string,
  rounds: Partial<
    Record<
      PlayMode,
      Pick<PlayModeProgress, "status" | "attempts" | "maxGuesses" | "guesses"> | null
    >
  >,
  shareUrl = "https://egdata.app/play",
): string {
  const lines = [`EGDATA Play #${puzzleNumber} (${date})`];
  const classicRound = rounds.classic;
  if (classicRound && classicRound.status !== "playing") {
    const score =
      classicRound.status === "won"
        ? `${classicRound.attempts}/${classicRound.maxGuesses}`
        : `X/${classicRound.maxGuesses}`;
    lines.push("", `${modeLabel("classic")} ${score}`);
    for (const g of classicRound.guesses as PlayClassicGuessRow[]) {
      lines.push(formatClassicShareRow(g.comparison));
    }
  }

  const compactLines: string[] = [];
  for (const mode of ["screenshot", "emoji"] as PlayMode[]) {
    const round = rounds[mode];
    if (!round || round.status === "playing") continue;
    const score =
      round.status === "won" ? `${round.attempts}/${round.maxGuesses}` : `X/${round.maxGuesses}`;
    const cells = Array.from({ length: round.maxGuesses }, (_, i) => {
      const g = round.guesses[i];
      return !g ? "⬛" : g.correct ? "🟩" : "🟥";
    });
    compactLines.push(`${modeLabel(mode)} ${score} — ${cells.join("")}`);
  }
  if (compactLines.length > 0) {
    lines.push("", ...compactLines);
  }

  lines.push("", shareUrl);
  return lines.join("\n");
}
