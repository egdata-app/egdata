import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildShareAllText,
  buildSharePreviewRows,
  buildShareText,
  computeGuestStats,
  formatInstallSize,
  formatUsdCents,
  type GuestPlayStore,
} from "../../src/lib/play-storage.ts";
import type { PlayClassicGuessRow } from "../../src/types/play.ts";

describe("play-storage helpers", () => {
  it("formats install sizes and USD prices cleanly", () => {
    assert.equal(
      formatInstallSize({ kind: "size", bytes: 94_935_530_986, launcher: null }),
      "88.4 GB",
    );
    assert.equal(formatInstallSize({ kind: "size", bytes: 380_000_000, launcher: null }), "362 MB");
    assert.equal(
      formatInstallSize({ kind: "launcher", bytes: null, launcher: "EA App" }),
      "EA App",
    );
    assert.equal(formatUsdCents(0), "Free");
    assert.equal(formatUsdCents(5999), "$59.99");
  });

  it("computes consecutive UTC streaks, broken streaks, and distributions", () => {
    const store: GuestPlayStore = {
      version: 1,
      rounds: {
        "2026-12-26:classic": {
          date: "2026-12-26",
          mode: "classic",
          status: "won",
          attempts: 3,
          maxGuesses: 8,
          guesses: [],
          clues: { techHint: null, emojiHint: null },
          reveal: null,
        },
        "2026-12-27:classic": {
          date: "2026-12-27",
          mode: "classic",
          status: "won",
          attempts: 2,
          maxGuesses: 8,
          guesses: [],
          clues: { techHint: null, emojiHint: null },
          reveal: null,
        },
        "2026-12-28:classic": {
          date: "2026-12-28",
          mode: "classic",
          status: "lost",
          attempts: 8,
          maxGuesses: 8,
          guesses: [],
          clues: { techHint: null, emojiHint: null },
          reveal: null,
        },
        "2026-12-30:classic": {
          date: "2026-12-30",
          mode: "classic",
          status: "won",
          attempts: 4,
          maxGuesses: 8,
          guesses: [],
          clues: { techHint: null, emojiHint: null },
          reveal: null,
        },
      },
    };

    const stats = computeGuestStats(store);
    assert.equal(stats.classic.played, 4);
    assert.equal(stats.classic.won, 3);
    assert.equal(stats.classic.currentStreak, 1);
    assert.equal(stats.classic.maxStreak, 2);
    assert.deepEqual(stats.classic.guessDistribution, { "2": 1, "3": 1, "4": 1 });
    assert.equal(stats.emoji.played, 0);
  });

  it("builds spoiler-free share grids for all modes", () => {
    const classicGuess: PlayClassicGuessRow = {
      offerId: "g1",
      title: "Guess 1",
      thumbnail: null,
      correct: false,
      attributes: {
        genres: ["Action"],
        publisher: "Pub",
        releaseYear: 2021,
        basePriceUsdCents: 4999,
        everFree: false,
        sizeOrLauncher: { kind: "size", bytes: 50_000_000_000, launcher: null },
      },
      comparison: {
        genres: "partial",
        publisher: "miss",
        releaseYear: { status: "close", direction: "higher" },
        basePriceUsdCents: { status: "exact", direction: "match" },
        everFree: "miss",
        sizeOrLauncher: { status: "miss", direction: "lower" },
      },
    };

    const classicText = buildShareText("classic", 2, "2026-12-27", {
      status: "lost",
      attempts: 1,
      maxGuesses: 8,
      guesses: [classicGuess],
    });
    assert.equal(
      classicText,
      [
        "EGDATA Play #2 (2026-12-27) — Classic X/8",
        "",
        "🟨🟥🟨🟩🟥🟥",
        "",
        "https://egdata.app/play",
      ].join("\n"),
    );

    const emojiText = buildShareText("emoji", 2, "2026-12-27", {
      status: "won",
      attempts: 3,
      maxGuesses: 6,
      guesses: [
        { offerId: "a", title: "A", thumbnail: null, correct: false },
        { offerId: "b", title: "B", thumbnail: null, correct: false },
        { offerId: "c", title: "C", thumbnail: null, correct: true },
      ],
    });
    assert.equal(
      emojiText,
      [
        "EGDATA Play #2 (2026-12-27) — Emoji 3/6",
        "",
        "🟥🟥🟩⬛⬛⬛",
        "",
        "https://egdata.app/play",
      ].join("\n"),
    );

    const allText = buildShareAllText(2, "2026-12-27", {
      classic: { status: "lost", attempts: 1, maxGuesses: 8, guesses: [classicGuess] },
      screenshot: {
        status: "won",
        attempts: 2,
        maxGuesses: 6,
        guesses: [
          { offerId: "a", title: "A", thumbnail: null, correct: false },
          { offerId: "b", title: "B", thumbnail: null, correct: true },
        ],
      },
      emoji: {
        status: "won",
        attempts: 1,
        maxGuesses: 6,
        guesses: [{ offerId: "c", title: "C", thumbnail: null, correct: true }],
      },
    });
    assert.equal(
      allText,
      [
        "EGDATA Play #2 (2026-12-27)",
        "",
        "Classic X/8",
        "🟨🟥🟨🟩🟥🟥",
        "",
        "Artwork 2/6 — 🟥🟩⬛⬛⬛⬛",
        "Emoji 1/6 — 🟩⬛⬛⬛⬛⬛",
        "",
        "https://egdata.app/play",
      ].join("\n"),
    );

    assert.deepEqual(
      buildSharePreviewRows("classic", {
        status: "lost",
        attempts: 1,
        maxGuesses: 8,
        guesses: [classicGuess],
      }),
      ["🟨🟥🟨🟩🟥🟥"],
    );
    assert.deepEqual(
      buildSharePreviewRows("emoji", {
        status: "won",
        attempts: 3,
        maxGuesses: 6,
        guesses: [
          { offerId: "a", title: "A", thumbnail: null, correct: false },
          { offerId: "b", title: "B", thumbnail: null, correct: false },
          { offerId: "c", title: "C", thumbnail: null, correct: true },
        ],
      }),
      ["🟥🟥🟩⬛⬛⬛"],
    );
  });
});
