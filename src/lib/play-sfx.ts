const PLAY_SFX_KEY = "egdata_play_sfx";

let audioCtx: AudioContext | null = null;

export function isPlaySfxEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(PLAY_SFX_KEY) !== "0";
  } catch {
    return true;
  }
}

export function setPlaySfxEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PLAY_SFX_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage errors (private browsing, quota, etc.)
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!audioCtx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      audioCtx = new AudioCtor();
    }
    if (audioCtx.state === "suspended") {
      void audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

interface ToneOptions {
  freq: number;
  endFreq?: number;
  duration: number;
  delay?: number;
  gain?: number;
  type?: OscillatorType;
}

function playTone({
  freq,
  endFreq,
  duration,
  delay = 0,
  gain = 0.05,
  type = "triangle",
}: ToneOptions): void {
  if (!isPlaySfxEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const start = ctx.currentTime + delay;
    const end = start + duration;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), end);
    }

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + Math.min(0.014, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  } catch {
    // Ignore Web Audio errors gracefully.
  }
}

export function playGuessSubmit(): void {
  playTone({ freq: 520, endFreq: 660, duration: 0.065, gain: 0.04, type: "sine" });
}

export function playWrongGuess(): void {
  playTone({ freq: 185, endFreq: 120, duration: 0.14, gain: 0.055, type: "triangle" });
}

export function playHintUnlock(): void {
  playTone({ freq: 587.33, duration: 0.13, gain: 0.05, type: "sine" });
  playTone({ freq: 880, duration: 0.2, delay: 0.075, gain: 0.055, type: "sine" });
}

export function playWinFanfare(isSweep = false): void {
  const notes = isSweep
    ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
    : [523.25, 659.25, 783.99, 1046.5];

  notes.forEach((freq, idx) => {
    playTone({
      freq,
      duration: idx === notes.length - 1 ? 0.34 : 0.16,
      delay: idx * 0.07,
      gain: idx === notes.length - 1 ? 0.065 : 0.05,
      type: "triangle",
    });
  });
}

export function playLossTone(): void {
  playTone({ freq: 293.66, endFreq: 261.63, duration: 0.18, gain: 0.05, type: "triangle" });
  playTone({
    freq: 220,
    endFreq: 174.61,
    duration: 0.28,
    delay: 0.14,
    gain: 0.05,
    type: "triangle",
  });
}
