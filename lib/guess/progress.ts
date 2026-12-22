// Streaks, totals and achievements, kept in this browser's localStorage.

import { isDayBefore } from "@/lib/daily";
import { MAX_GUESSES, type Answer } from "./shared";

export type Guess = { id: string; name: string };

export type Progress = {
  /** The latest daily puzzle, so a reload picks up where you left off. */
  daily: { puzzle: string; guesses: Guess[] } | null;
  /** Last daily puzzle counted below, so reloads don't count it twice. */
  lastFinished: string | null;
  lastWon: string | null;
  streak: number;
  bestStreak: number;
  played: number;
  won: number;
  practiceWon: number;
  /** Achievement ids, in the order they were earned. */
  achievements: string[];
};

const EMPTY: Progress = {
  daily: null,
  lastFinished: null,
  lastWon: null,
  streak: 0,
  bestStreak: 0,
  played: 0,
  won: 0,
  practiceWon: 0,
  achievements: [],
};

type Result = {
  won: boolean;
  guessCount: number;
  answer: Answer;
  progress: Progress;
};

export type Achievement = {
  id: string;
  title: string;
  description: string;
  earned: (r: Result) => boolean;
};

export const ACHIEVEMENTS: Achievement[] = [
  { id: "called-up", title: "Called Up", description: "Win your first game", earned: (r) => r.won },
  { id: "first-pitch", title: "First-Pitch Homer", description: "Get it on your first guess", earned: (r) => r.won && r.guessCount === 1 },
  { id: "full-count", title: "Full Count", description: "Get it on your very last guess", earned: (r) => r.won && r.guessCount === MAX_GUESSES },
  { id: "cooperstown", title: "Cooperstown", description: "Guess a Hall of Famer", earned: (r) => r.won && r.answer.hofYear !== null },
  { id: "ace", title: "Ace", description: "Guess a pitcher", earned: (r) => r.won && r.answer.position === "P" },
  { id: "old-timer", title: "Old-Timer", description: "Guess someone who debuted before 1920", earned: (r) => r.won && Number(r.answer.years.slice(0, 4)) < 1920 },
  { id: "hat-trick", title: "Hat Trick", description: "Win 3 daily puzzles in a row", earned: (r) => r.progress.streak >= 3 },
  { id: "hot-streak", title: "Hot Streak", description: "Win 7 daily puzzles in a row", earned: (r) => r.progress.streak >= 7 },
  { id: "iron-man", title: "Iron Man", description: "Win 30 daily puzzles in a row", earned: (r) => r.progress.streak >= 30 },
  { id: "cage-work", title: "Cage Work", description: "Win 10 practice rounds", earned: (r) => r.progress.practiceWon >= 10 },
];

const KEY = "baseball-cards.guess";
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: Progress = EMPTY;

export function getProgress(): Progress {
  let raw: string | null = cachedRaw;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // Storage blocked: keep going with what's in memory.
    return cached;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<Progress>) : {};
    cached = { ...EMPTY, ...parsed };
    if (!Array.isArray(cached.achievements)) cached.achievements = [];
    if (!Array.isArray(cached.daily?.guesses)) cached.daily = null;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

export const getServerProgress = () => EMPTY;

export function subscribe(cb: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) cb();
  };
  listeners.add(cb);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function save(next: Progress) {
  cached = next;
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(KEY, raw);
    cachedRaw = raw;
  } catch {
    // Quota or private mode: progress lasts until the page closes.
  }
  for (const cb of listeners) cb();
}

export function saveDailyGuesses(puzzle: string, guesses: Guess[]) {
  save({ ...getProgress(), daily: { puzzle, guesses } });
}

/** Counts a finished game and returns any achievements it earned. */
export function recordResult(game: {
  puzzle: string;
  daily: boolean;
  won: boolean;
  guessCount: number;
  answer: Answer;
}): Achievement[] {
  const p = { ...getProgress() };
  if (game.daily) {
    if (p.lastFinished === game.puzzle) return [];
    p.lastFinished = game.puzzle;
    p.played++;
    if (game.won) {
      p.won++;
      p.streak = isDayBefore(p.lastWon, game.puzzle) ? p.streak + 1 : 1;
      p.bestStreak = Math.max(p.bestStreak, p.streak);
      p.lastWon = game.puzzle;
    } else {
      p.streak = 0;
    }
  } else if (game.won) {
    p.practiceWon++;
  }

  const earned = ACHIEVEMENTS.filter(
    (a) =>
      !p.achievements.includes(a.id) &&
      a.earned({ won: game.won, guessCount: game.guessCount, answer: game.answer, progress: p }),
  );
  p.achievements = [...p.achievements, ...earned.map((a) => a.id)];
  save(p);
  return earned;
}

/** A streak is over once a day has gone by without a win. */
export function currentStreak(
  p: Pick<Progress, "lastWon" | "streak">,
  today: string,
): number {
  return p.lastWon === today || isDayBefore(p.lastWon, today) ? p.streak : 0;
}
