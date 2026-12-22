// Leaderboard storage. Each member's entry lives in their own Clerk
// privateMetadata under `guess`, like favorites do, so there's no database.
// Only people who joined have an entry.

import { clerkClient } from "@clerk/nextjs/server";
import { revalidateTag, unstable_cache } from "next/cache";
import { easternDate, isDayBefore } from "@/lib/daily";
import { currentStreak } from "./progress";
import { answerId } from "./round";
import { MAX_GUESSES } from "./shared";

export type Entry = {
  nickname: string;
  /** Latest daily puzzle played, with every guess made on it. */
  day: string | null;
  guesses: string[];
  result: "won" | "lost" | null;
  lastWon: string | null;
  streak: number;
};

export type Row = { userId: string; nickname: string; rank: number; value: number };
export type Board = { today: Row[]; streaks: Row[] };

const TAG = "guess-leaderboard";
const ROWS = 20;
const PAGE = 500;
const MAX_PAGES = 4;
const THREE_DAYS = 3 * 86_400_000;

function readEntry(metadata: Record<string, unknown> | undefined): Entry | null {
  const e = metadata?.guess as Partial<Entry> | null | undefined;
  if (!e || typeof e.nickname !== "string") return null;
  return {
    nickname: e.nickname,
    day: e.day ?? null,
    guesses: Array.isArray(e.guesses) ? e.guesses : [],
    result: e.result ?? null,
    lastWon: e.lastWon ?? null,
    streak: e.streak ?? 0,
  };
}

/**
 * Adds guesses to an entry. Guesses already on record always count, so
 * starting over in another browser can't improve a score.
 */
export function applyGuesses(
  entry: Entry,
  puzzle: string,
  sent: string[],
  answer: string,
): Entry {
  const sameDay = entry.day === puzzle;
  if (sameDay && entry.result) return entry;
  const saved = sameDay ? entry.guesses : [];
  let guesses = [...new Set([...saved, ...sent])].slice(0, MAX_GUESSES);
  const hit = guesses.indexOf(answer);
  if (hit >= 0) guesses = guesses.slice(0, hit + 1);
  if (sameDay && guesses.length === saved.length) return entry;

  const next: Entry = { ...entry, day: puzzle, guesses, result: null };
  if (hit >= 0) {
    next.result = "won";
    next.streak = isDayBefore(entry.lastWon, puzzle) ? entry.streak + 1 : 1;
    next.lastWon = puzzle;
  } else if (guesses.length >= MAX_GUESSES) {
    next.result = "lost";
    next.streak = 0;
  }
  return next;
}

async function save(userId: string, entry: Entry | null) {
  const client = await clerkClient();
  await client.users.updateUserMetadata(userId, { privateMetadata: { guess: entry } });
}

const refreshBoard = () => revalidateTag(TAG, { expire: 0 });

export async function getEntry(userId: string): Promise<Entry | null> {
  const client = await clerkClient();
  return readEntry((await client.users.getUser(userId)).privateMetadata);
}

export async function recordGuesses(userId: string, puzzle: string, sent: string[]) {
  const entry = await getEntry(userId);
  if (!entry) return;
  // Only today's puzzle counts, or one started before midnight.
  if (puzzle !== easternDate(new Date()) && puzzle !== entry.day) return;
  const answer = answerId(puzzle);
  if (!answer) return;
  const next = applyGuesses(entry, puzzle, sent, answer);
  if (next === entry) return;
  await save(userId, next);
  if (next.result) refreshBoard();
}

/** Joins, or renames an existing member. False if the nickname is taken. */
export async function join(userId: string, nickname: string): Promise<boolean> {
  const same = (a: string) => a.toLowerCase() === nickname.toLowerCase();
  const members = await listMembers(await clerkClient());
  if (members.some((m) => m.userId !== userId && same(m.entry.nickname))) return false;
  const current = await getEntry(userId);
  await save(userId, {
    ...(current ?? { day: null, guesses: [], result: null, lastWon: null, streak: 0 }),
    nickname,
  });
  refreshBoard();
  return true;
}

export async function leave(userId: string) {
  await save(userId, null);
  refreshBoard();
}

type Member = { userId: string; entry: Entry };

// Being on either list takes a win today or yesterday, and saving a result
// bumps the account's updated_at, so stop at accounts untouched for days.
// (last_active_at looks like the obvious choice but can be null.)
async function listMembers(
  client: Awaited<ReturnType<typeof clerkClient>>,
): Promise<Member[]> {
  const out: Member[] = [];
  const cutoff = Date.now() - THREE_DAYS;
  for (let page = 0; page < MAX_PAGES; page++) {
    const { data } = await client.users.getUserList({
      limit: PAGE,
      offset: page * PAGE,
      orderBy: "-updated_at",
    });
    for (const u of data) {
      if (u.updatedAt < cutoff) return out;
      const entry = readEntry(u.privateMetadata);
      if (entry) out.push({ userId: u.id, entry });
    }
    if (data.length < PAGE) break;
  }
  return out;
}

/** Best first; equal scores share a rank and sort by name. */
function rank(rows: Omit<Row, "rank">[], best: "low" | "high"): Row[] {
  const sign = best === "low" ? 1 : -1;
  const sorted = [...rows].sort(
    (a, b) => sign * (a.value - b.value) || a.nickname.localeCompare(b.nickname),
  );
  return sorted
    .map((r) => ({ ...r, rank: sorted.findIndex((s) => s.value === r.value) + 1 }))
    .slice(0, ROWS);
}

export function buildBoard(members: Member[], today: string): Board {
  const row = (m: Member, value: number) => ({
    userId: m.userId,
    nickname: m.entry.nickname,
    value,
  });
  return {
    today: rank(
      members
        .filter((m) => m.entry.day === today && m.entry.result === "won")
        .map((m) => row(m, m.entry.guesses.length)),
      "low",
    ),
    streaks: rank(
      members.map((m) => row(m, currentStreak(m.entry, today))).filter((r) => r.value > 0),
      "high",
    ),
  };
}

export async function getBoard(): Promise<Board> {
  const today = easternDate(new Date());
  // Created out here because it reads request headers, which cached
  // functions can't do.
  const client = await clerkClient();
  return unstable_cache(
    async () => buildBoard(await listMembers(client), today),
    [TAG, today],
    { tags: [TAG], revalidate: 60 },
  )();
}
