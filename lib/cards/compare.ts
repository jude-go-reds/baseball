import {
  buildAwardTiles,
  buildHittingTiles,
  buildPitchingTiles,
  type Player,
  type StatTile,
} from "./types";

export type CompareRow = {
  label: string;
  a: string;
  b: string;
  /** Which side has the better number; null for ties and non-contests. */
  better: "a" | "b" | null;
};
export type CompareSection = { title: string; rows: CompareRow[] };

const MISSING = "\u2013";
const LOWER_IS_BETTER = new Set(["ERA", "WHIP"]);
// Losses mostly track how long someone pitched, and an induction year
// isn't a score, so neither gets a winner.
const NOT_A_CONTEST = new Set(["L", "Hall of Fame"]);

function betterSide(label: string, a: string, b: string): "a" | "b" | null {
  if (NOT_A_CONTEST.has(label)) return null;
  const x = Number(a);
  const y = Number(b);
  // Covers "–" and MLB's "-.--" placeholders: no number, no winner.
  if (!Number.isFinite(x) || !Number.isFinite(y) || x === y) return null;
  return x > y !== LOWER_IS_BETTER.has(label) ? "a" : "b";
}

function buildRows(
  a: StatTile[],
  b: StatTile[],
  missing: (label: string) => string,
): CompareRow[] {
  const left = new Map(a.map((t) => [t.label, t.value]));
  const right = new Map(b.map((t) => [t.label, t.value]));
  return [...new Set([...left.keys(), ...right.keys()])].map((label) => {
    const x = left.get(label) ?? missing(label);
    const y = right.get(label) ?? missing(label);
    return { label, a: x, b: y, better: betterSide(label, x, y) };
  });
}

export function comparePlayers(a: Player, b: Player): CompareSection[] {
  const noStat = () => MISSING;
  return [
    {
      title: "Career batting",
      rows: buildRows(
        a.hitting ? buildHittingTiles(a.hitting) : [],
        b.hitting ? buildHittingTiles(b.hitting) : [],
        noStat,
      ),
    },
    {
      title: "Career pitching",
      rows: buildRows(
        a.pitching ? buildPitchingTiles(a.pitching) : [],
        b.pitching ? buildPitchingTiles(b.pitching) : [],
        noStat,
      ),
    },
    {
      title: "Awards",
      rows: buildRows(
        buildAwardTiles(a.honors),
        buildAwardTiles(b.honors),
        // Award tiles leave out zeros, so a missing one means none won.
        (label) => (label === "Hall of Fame" ? MISSING : "0"),
      ),
    },
  ].filter((s) => s.rows.length > 0);
}
