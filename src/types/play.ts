export type PlayMode = "classic" | "screenshot" | "emoji";

export const PLAY_MODES: readonly PlayMode[] = ["classic", "screenshot", "emoji"];

export type PlayRoundStatus = "playing" | "won" | "lost";

export type SizeOrLauncher =
  | { kind: "size"; bytes: number; launcher: null }
  | { kind: "launcher"; bytes: null; launcher: string };

export type TileStatus = "exact" | "partial" | "close" | "miss";

export type CompareDirection = "higher" | "lower" | "match" | "none";

export interface DirectionalCell {
  status: TileStatus;
  direction: CompareDirection;
}

export interface ClassicComparison {
  genres: TileStatus;
  publisher: TileStatus;
  releaseYear: DirectionalCell;
  basePriceUsdCents: DirectionalCell;
  everFree: TileStatus;
  sizeOrLauncher: DirectionalCell;
}

export interface PlayPoolItem {
  offerId: string;
  title: string;
  thumbnail: string | null;
}

export interface PlayClassicAttributes {
  genres: string[];
  publisher: string;
  releaseYear: number;
  basePriceUsdCents: number;
  everFree: boolean;
  sizeOrLauncher: SizeOrLauncher;
}

export interface PlayClassicGuessRow {
  offerId: string;
  title: string;
  thumbnail: string | null;
  correct: boolean;
  attributes: PlayClassicAttributes;
  comparison: ClassicComparison;
}

export interface PlaySimpleGuessRow {
  offerId: string;
  title: string;
  thumbnail: string | null;
  correct: boolean;
}

export type PlayGuessRow = PlayClassicGuessRow | PlaySimpleGuessRow;

export interface PlayClassicClues {
  techHint: {
    engine: string | null;
    techHighlights: string[];
  } | null;
  emojiHint?: string[] | null;
}

export interface PlayScreenshotClues {
  imageTokens?: string[];
  currentStage?: number;
  totalStages?: number;
  zoomPercent?: number;
  isFullReveal?: boolean;
  screenshots: string[];
  totalScreenshots: number;
  genreHint: string[] | null;
  releaseYearHint: number | null;
}

export interface PlayEmojiClues {
  emojis: string[];
  totalEmojis: number;
  genreHint: string[] | null;
  releaseYearHint: number | null;
}

export type PlayModeClues = PlayClassicClues | PlayScreenshotClues | PlayEmojiClues;

export interface PlayCommunityStats {
  solves: number;
  failures: number;
  totalGuesses: number;
  avgGuesses: number | null;
}

export interface PlayReveal {
  offerId: string;
  namespace: string;
  title: string;
  slug: string | null;
  thumbnail: string | null;
  keyImage?: string | null;
  genres: string[];
  publisher: string;
  developer: string | null;
  releaseYear: number;
  basePriceUsdCents: number;
  everFree: boolean;
  sizeOrLauncher: SizeOrLauncher;
  engine: string | null;
  techHighlights: string[];
  screenshots: string[];
  emojis: string[];
}

export interface PlayModeProgress<TGuess = PlayGuessRow> {
  status: PlayRoundStatus;
  attempts: number;
  maxGuesses: number;
  guesses: TGuess[];
  reveal: PlayReveal | null;
}

export interface PlayModeDailyState<TClues = PlayModeClues, TGuess = PlayGuessRow> {
  maxGuesses: number;
  clues: TClues;
  community: PlayCommunityStats;
  progress: PlayModeProgress<TGuess> | null;
}

export interface PlayModeStats {
  played: number;
  won: number;
  currentStreak: number;
  maxStreak: number;
  lastCompletedDate: string | null;
  lastWonDate: string | null;
  guessDistribution: Record<string, number>;
}

export type PlayAllStats = Record<PlayMode, PlayModeStats>;

export interface PlayDailyData {
  date: string;
  puzzleNumber: number;
  epochDate: string;
  nextResetAt: string;
  authenticated: boolean;
  modes: {
    classic: PlayModeDailyState<PlayClassicClues, PlayClassicGuessRow>;
    screenshot: PlayModeDailyState<PlayScreenshotClues, PlaySimpleGuessRow>;
    emoji: PlayModeDailyState<PlayEmojiClues, PlaySimpleGuessRow>;
  };
  stats: PlayAllStats | null;
}

export interface PlayGuessResponse {
  mode: PlayMode;
  date: string;
  puzzleNumber: number;
  status: PlayRoundStatus;
  attempts: number;
  maxGuesses: number;
  guess: PlayGuessRow;
  guesses: PlayGuessRow[];
  clues: PlayModeClues;
  reveal: PlayReveal | null;
  stats: PlayAllStats | null;
}

export interface PlayRecentEntry {
  date: string | null;
  mode: string | null;
  status: string | null;
  attempts: number;
}

export interface PlayStatsResponse {
  userId: string;
  stats: PlayAllStats;
  recent: PlayRecentEntry[];
}

export interface PlaySyncEntry {
  date: string;
  mode: PlayMode;
  guesses: string[];
}

export interface PlaySyncResponse {
  synced: number;
  skipped: number;
  rejected: number;
  stats: PlayAllStats;
}
