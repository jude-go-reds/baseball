import birthdayData from "@/data/birthdays.json";
import { dayNumber, easternDate, hash } from "@/lib/daily";
import { getPlayersWithCareer, type SearchEntry } from "./searchIndex";

const birthdays = birthdayData as unknown as Record<
  string,
  Array<[id: string, birthYear: number]>
>;

/** Everyone who played for this team is in the running. */
const TEAM = "CIN";

// In a fixed shuffled order.
const pool = getPlayersWithCareer()
  .filter((p) => p.teams.includes(TEAM))
  .sort((a, b) => hash(a.id) - hash(b.id));
const byId = new Map(pool.map((p) => [p.id, p]));

/** `birthYear` is null on the few dates when no Red was born. */
export type CardOfTheDay = { player: SearchEntry; birthYear: number | null };

/**
 * A random Reds player born on this date, the same for every visitor.
 * Players sharing a birthday are put in a fixed shuffled order and each year
 * takes the next one, so nobody repeats until everyone has had a turn.
 */
export function getCardOfTheDay(now: Date): CardOfTheDay | null {
  // Days roll over at midnight US Eastern.
  const today = easternDate(now);
  const [year, month, day] = today.split("-");
  const key = `${month}-${day}`;

  const candidates = (birthdays[key] ?? [])
    .flatMap(([id, birthYear]) => {
      const player = byId.get(id);
      return player ? [{ player, birthYear }] : [];
    })
    .sort((a, b) => hash(a.player.id) - hash(b.player.id));
  if (candidates.length === 0) {
    if (pool.length === 0) return null;
    return { player: pool[dayNumber(today) % pool.length], birthYear: null };
  }

  // Feb 29 comes every fourth year, so count leap years there.
  const turn = key === "02-29" ? Number(year) / 4 : Number(year);
  return candidates[turn % candidates.length];
}
