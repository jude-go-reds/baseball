import birthdayData from "@/data/birthdays.json";
import { easternDate, hash } from "@/lib/daily";
import { getPlayersWithCareer, type SearchEntry } from "./searchIndex";

const birthdays = birthdayData as unknown as Record<
  string,
  Array<[id: string, birthYear: number]>
>;

const byId = new Map(getPlayersWithCareer().map((p) => [p.id, p]));

export type CardOfTheDay = { player: SearchEntry; birthYear: number };

/**
 * A random player born on this date, the same for every visitor. Players
 * sharing a birthday are put in a fixed shuffled order and each year takes
 * the next one, so nobody repeats until everyone has had a turn.
 */
export function getCardOfTheDay(now: Date): CardOfTheDay | null {
  // Days roll over at midnight US Eastern.
  const [year, month, day] = easternDate(now).split("-");
  const key = `${month}-${day}`;

  const candidates = (birthdays[key] ?? [])
    .flatMap(([id, birthYear]) => {
      const player = byId.get(id);
      return player ? [{ player, birthYear }] : [];
    })
    .sort((a, b) => hash(a.player.id) - hash(b.player.id));
  if (candidates.length === 0) return null;

  // Feb 29 comes every fourth year, so count leap years there.
  const turn = key === "02-29" ? Number(year) / 4 : Number(year);
  return candidates[turn % candidates.length];
}
