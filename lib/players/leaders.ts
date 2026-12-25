// All-time top-ten ranks for career stats, keyed by player id and then by
// the stat's label on the card. Refreshed by `npm run build:leaders`.

import data from "@/data/leaders.json";
import type { Ranks } from "@/lib/cards/types";

const map = data as Record<string, Ranks>;

export function getRanks(id: string): Ranks | undefined {
  return map[id];
}
