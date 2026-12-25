// Works out who ranks in the all-time top ten for each career stat shown on
// a card back, and writes data/leaders.json for the card backs to badge.
// Reads public/players.json, so run it after the other player builds. OBP,
// SLG and OPS aren't in that file and come from the MLB Stats API.
//
// Run with: `npm run build:leaders`

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fetchAll } from "./build-batting";

const TOP = 10;
// Rate stats need a real career. 1,800 at-bats is the bar MLB uses for
// Negro Leagues careers, its lowest, so Josh Gibson's .372 counts.
const MIN_AT_BATS = 1800;
const MIN_INNINGS = 1000;

type Entry = Record<string, unknown> & { id: string };
type Group = "hitting" | "pitching";
type Stat = {
  group: Group;
  /** The tile label in lib/cards/types.ts. */
  label: string;
  value: (e: Entry) => unknown;
  qualifies?: (e: Entry) => boolean;
  lowest?: boolean;
};

const num = (v: unknown): number =>
  typeof v === "number" ? v : typeof v === "string" && v !== "" ? Number(v) : NaN;
const batted = (e: Entry) => num(e.atBats) >= MIN_AT_BATS;
const pitched = (e: Entry) => num(e.inningsPitched) >= MIN_INNINGS;

function stats(rates: Awaited<ReturnType<typeof fetchAll>>): Stat[] {
  const field = (name: string) => (e: Entry) => e[name];
  return [
    { group: "hitting", label: "AVG", value: field("avg"), qualifies: batted },
    { group: "hitting", label: "OBP", value: (e) => rates.get(e.id)?.obp, qualifies: batted },
    { group: "hitting", label: "SLG", value: (e) => rates.get(e.id)?.slg, qualifies: batted },
    { group: "hitting", label: "OPS", value: (e) => rates.get(e.id)?.ops, qualifies: batted },
    { group: "hitting", label: "HR", value: field("homeRuns") },
    { group: "hitting", label: "RBI", value: field("rbi") },
    { group: "hitting", label: "H", value: field("hits") },
    { group: "hitting", label: "R", value: field("runs") },
    { group: "hitting", label: "SB", value: field("stolenBases") },
    { group: "hitting", label: "OPS+", value: field("opsPlus"), qualifies: batted },
    { group: "hitting", label: "WAR", value: field("warBat") },
    // No losses: they mostly track how long someone pitched.
    { group: "pitching", label: "W", value: field("wins") },
    { group: "pitching", label: "ERA", value: field("era"), qualifies: pitched, lowest: true },
    { group: "pitching", label: "WHIP", value: field("whip"), qualifies: pitched, lowest: true },
    { group: "pitching", label: "K", value: field("strikeOuts") },
    { group: "pitching", label: "IP", value: field("inningsPitched") },
    { group: "pitching", label: "SV", value: field("saves") },
    { group: "pitching", label: "ERA+", value: field("eraPlus"), qualifies: pitched },
    { group: "pitching", label: "WAR", value: field("warPit") },
  ];
}

type Ranks = Partial<Record<Group, Record<string, number>>>;

async function main() {
  console.log("Fetching career OBP, SLG and OPS from MLB Stats API…");
  const rates = await fetchAll();

  const raw = await readFile(join(process.cwd(), "public", "players.json"), "utf8");
  const entries = JSON.parse(raw) as Entry[];

  const leaders: Record<string, Ranks> = {};
  for (const stat of stats(rates)) {
    const ranked = entries
      .filter((e) => !stat.qualifies || stat.qualifies(e))
      .map((e) => ({ id: e.id, value: num(stat.value(e)) }))
      .filter((r) => Number.isFinite(r.value))
      .sort((a, b) => (stat.lowest ? a.value - b.value : b.value - a.value));
    let rank = 0;
    for (const [i, r] of ranked.entries()) {
      // Ties share a rank, and the next one skips ahead: 1, 2, 2, 4.
      if (i === 0 || r.value !== ranked[i - 1].value) rank = i + 1;
      if (rank > TOP) break;
      ((leaders[r.id] ??= {})[stat.group] ??= {})[stat.label] = rank;
    }
  }

  await writeFile(join(process.cwd(), "data", "leaders.json"), JSON.stringify(leaders));
  console.log(`Wrote all-time ranks for ${Object.keys(leaders).length} players`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
