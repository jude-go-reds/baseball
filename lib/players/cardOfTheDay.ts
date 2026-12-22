import birthdayData from "@/data/birthdays.json";
import { getPlayersWithCareer, type SearchEntry } from "./searchIndex";

const birthdays = birthdayData as unknown as Record<
  string,
  Array<[id: string, birthYear: number]>
>;

const byId = new Map(getPlayersWithCareer().map((p) => [p.id, p]));

// FNV-1a with a final mix: a stable pseudo-random number per string.
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  return (h ^ (h >>> 13)) >>> 0;
}

export type CardOfTheDay = { player: SearchEntry; birthYear: number };

/**
 * A random player born on this date, the same for every visitor. Players
 * sharing a birthday are put in a fixed shuffled order and each year takes
 * the next one, so nobody repeats until everyone has had a turn.
 */
export function getCardOfTheDay(now: Date): CardOfTheDay | null {
  // Days roll over at midnight US Eastern, whatever the server's time zone.
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(now)
    .split("-");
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
