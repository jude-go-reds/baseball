// Server-side rules for Guess the player. Rounds are stateless: the puzzle
// id decides the player, and the browser sends every guess made so far.

import {
  buildAwardTiles,
  buildHittingTiles,
  buildPitchingTiles,
  type Player,
} from "@/lib/cards/types";
import { dayNumber, easternDate, hash } from "@/lib/daily";
import { getPlayer } from "@/lib/players/getPlayer";
import { getAll } from "@/lib/players/searchIndex";
import { isWellKnown, MAX_GUESSES, type Hint, type Round } from "./shared";

// Shuffled once, so walking it day by day repeats nobody until everyone
// has had a turn.
const pool = getAll()
  .filter(isWellKnown)
  .map((p) => p.id)
  .sort((a, b) => hash(a) - hash(b));

const FIRST_DAY = "2026-01-01";

/** The mystery player's id, or null for a malformed or future puzzle. */
export function answerId(puzzle: string): string | null {
  if (/^p-[a-z0-9-]{8,40}$/.test(puzzle)) {
    return pool[hash(puzzle) % pool.length];
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(puzzle)) return null;
  // Future dates are refused so nobody can look ahead.
  if (puzzle < FIRST_DAY || puzzle > easternDate(new Date())) return null;
  const day = dayNumber(puzzle);
  return Number.isFinite(day) ? pool[day % pool.length] : null;
}

function buildStats(p: Player): Round["stats"] {
  const isPitcher = p.position === "P";
  const batting = p.hitting && {
    title: "Career batting",
    tiles: buildHittingTiles(p.hitting),
  };
  const pitching = p.pitching && {
    title: "Career pitching",
    tiles: buildPitchingTiles(p.pitching),
  };
  // Skip the noise: pitchers' batting, and hitters' odd inning on the mound.
  const shown = [
    !isPitcher ? batting : null,
    isPitcher || Number(p.pitching?.ip) >= 100 ? pitching : null,
  ].filter((s) => s !== null);
  return shown.length > 0 ? shown : [batting, pitching].filter((s) => s !== null);
}

function buildHints(p: Player, puzzle: string): Hint[] {
  const awards = buildAwardTiles(p.honors)
    .map((t) =>
      t.label === "Hall of Fame"
        ? `Hall of Fame (${t.value})`
        : `${t.label} \u00d7${t.value}`,
    )
    .join(", ");
  return [
    { label: "Years", value: p.years || "Unknown" },
    { label: "Position", value: p.position || "Unknown" },
    { label: "Teams", value: p.team || "Unknown" },
    { label: "Awards", value: awards || "No major awards" },
    p.photoUrl
      ? { label: "Photo", photo: `/api/guess/${puzzle}/photo` }
      : { label: "Photo", value: "No photo of this player" },
  ];
}

/** Null when the puzzle is invalid or the player's stats can't be loaded. */
export async function playRound(
  puzzle: string,
  guesses: string[],
): Promise<Round | null> {
  const id = answerId(puzzle);
  const player = id ? await getPlayer(id) : null;
  if (!player) return null;

  const won = guesses.includes(player.id);
  const lost = !won && guesses.length >= MAX_GUESSES;
  const over = won || lost;
  return {
    puzzle,
    status: won ? "won" : lost ? "lost" : "playing",
    stats: buildStats(player),
    hints: buildHints(player, puzzle).slice(
      0,
      won ? guesses.indexOf(player.id) : guesses.length,
    ),
    answer: over
      ? {
          id: player.id,
          name: player.name,
          position: player.position,
          years: player.years,
          hofYear: player.honors.hofYear,
        }
      : null,
  };
}
