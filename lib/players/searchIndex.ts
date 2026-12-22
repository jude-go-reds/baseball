// Server-side accessor for the search index. Same JSON the client fetches
// from /players.json — bundled into the server function via the import so
// browse pages don't need an extra HTTP hop.

import indexData from "@/public/players.json";
import { playedDecades } from "./era";

export type SearchEntry = {
  id: string;
  name: string;
  team: string;
  teams: string[];
  position: string;
  years: string;
  hofYear?: number;
  /** Career batting WAR (Baseball-Reference). */
  warBat?: number;
  /** Career pitching WAR (Baseball-Reference). */
  warPit?: number;
  /** Career OPS+ (career-weighted). */
  opsPlus?: number;
  /** Career ERA+ (career-weighted). */
  eraPlus?: number;
  /** Career counts for major MLB awards (sum of AL + NL where applicable). */
  mvp?: number;
  cyYoung?: number;
  roy?: number;
  wsChamp?: number;
  wsMvp?: number;
  allStar?: number;
  goldGlove?: number;
  silverSlugger?: number;
  /** Career hitting totals from MLB Stats API. AVG is a string (".293"). */
  avg?: string;
  hits?: number;
  homeRuns?: number;
  rbi?: number;
  runs?: number;
  stolenBases?: number;
  atBats?: number;
  /** Career pitching totals from MLB Stats API. ERA / WHIP / IP are strings. */
  wins?: number;
  losses?: number;
  saves?: number;
  strikeOuts?: number;
  era?: string;
  whip?: string;
  inningsPitched?: string;
  gamesStarted?: number;
};

const all = indexData as SearchEntry[];

export function getAll(): SearchEntry[] {
  return all;
}

// Players with a known career and recorded stats. getPlayer() returns null
// for anyone without stats, so linking to them would 404.
const withCareer = all.filter(
  (e) => e.years && (e.avg !== undefined || e.era !== undefined),
);

export function getPlayersWithCareer(): SearchEntry[] {
  return withCareer;
}

export function getRandomPlayer(): SearchEntry {
  return withCareer[Math.floor(Math.random() * withCareer.length)];
}

export function getHallOfFamers(): SearchEntry[] {
  return all
    .filter((e) => e.hofYear !== undefined)
    .sort((a, b) => (b.hofYear ?? 0) - (a.hofYear ?? 0));
}

export function getByTeam(team: string): SearchEntry[] {
  const t = team.toUpperCase();
  return all
    .filter((e) => e.teams.some((x) => x.toUpperCase() === t))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getTeams(): Array<{ team: string; count: number }> {
  const counts = new Map<string, number>();
  for (const e of all) {
    for (const t of e.teams) {
      if (!t) continue;
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([team, count]) => ({ team, count })).sort(
    (a, b) => b.count - a.count,
  );
}

export function getByEra(decade: number): SearchEntry[] {
  return all
    .filter((e) => playedDecades(e.years).includes(decade))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getEras(): Array<{ decade: number; count: number }> {
  const counts = new Map<number, number>();
  for (const e of all) {
    for (const d of playedDecades(e.years)) {
      counts.set(d, (counts.get(d) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([decade, count]) => ({ decade, count })).sort(
    (a, b) => b.decade - a.decade,
  );
}
