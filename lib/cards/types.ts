export type HitterCareer = {
  avg: string;
  obp: string;
  slg: string;
  ops: string;
  hr: number;
  rbi: number;
  h: number;
  r: number;
  sb: number;
  warBat: number | null;
  opsPlus: number | null;
};

export type PitcherCareer = {
  w: number;
  l: number;
  era: string;
  whip: string;
  k: number;
  ip: string;
  sv: number;
  warPit: number | null;
  eraPlus: number | null;
};

export type Honors = {
  worldSeries: number;
  mvp: number;
  allStar: number;
  goldGlove: number;
  silverSlugger: number;
  cyYoung: number;
  hofYear: number | null;
  /** Oldest first, each season once. Some seasons had two All-Star Games. */
  allStarYears: string[];
  /** The league they were an All-Star in most often. */
  allStarLeague: "AL" | "NL" | null;
};

/** All-time top-ten ranks, by the stat's label on the card. */
export type Ranks = {
  hitting?: Record<string, number>;
  pitching?: Record<string, number>;
};

export type Player = {
  id: string;
  name: string;
  team: string;
  /** Full name of their current team, or the one they played most for. */
  mainTeam: string;
  position: string;
  years: string;
  photoUrl: string | null;
  /** A wide game photo. Only loaded for card designs that show one. */
  actionUrl?: string | null;
  /** The outline of the player in `photoUrl`, as an SVG path. */
  cutout?: string | null;
  ranks?: Ranks;
  honors: Honors;
  hitting: HitterCareer | null;
  pitching: PitcherCareer | null;
};

export const CARD_WIDTH = 800;
export const CARD_HEIGHT = 1120;

export type CardSide = "front" | "back";

export type AwardTile = { value: string; label: string };

export function buildAwardTiles(h: Honors): AwardTile[] {
  const tiles: AwardTile[] = [];
  if (h.hofYear) tiles.push({ value: String(h.hofYear), label: "Hall of Fame" });
  if (h.worldSeries) tiles.push({ value: String(h.worldSeries), label: "World Series" });
  if (h.mvp) tiles.push({ value: String(h.mvp), label: "MVP" });
  if (h.cyYoung) tiles.push({ value: String(h.cyYoung), label: "Cy Young" });
  if (h.allStar) tiles.push({ value: String(h.allStar), label: "All-Star" });
  if (h.goldGlove) tiles.push({ value: String(h.goldGlove), label: "Gold Glove" });
  if (h.silverSlugger) tiles.push({ value: String(h.silverSlugger), label: "Silver Slugger" });
  return tiles;
}

export type StatTile = {
  label: string;
  value: string;
  /** Their all-time rank in this stat, when it's in the top ten. */
  rank?: number;
};

function withRanks(tiles: StatTile[], ranks: Record<string, number> | undefined): StatTile[] {
  if (!ranks) return tiles;
  return tiles.map((t) => (ranks[t.label] ? { ...t, rank: ranks[t.label] } : t));
}

export function buildHittingTiles(h: HitterCareer, ranks?: Record<string, number>): StatTile[] {
  const tiles: StatTile[] = [
    { label: "AVG", value: h.avg },
    { label: "OBP", value: h.obp },
    { label: "SLG", value: h.slg },
    { label: "OPS", value: h.ops },
    { label: "HR", value: String(h.hr) },
    { label: "RBI", value: String(h.rbi) },
    { label: "H", value: String(h.h) },
    { label: "R", value: String(h.r) },
    { label: "SB", value: String(h.sb) },
  ];
  if (h.opsPlus !== null) tiles.push({ label: "OPS+", value: String(h.opsPlus) });
  if (h.warBat !== null) tiles.push({ label: "WAR", value: h.warBat.toFixed(1) });
  return withRanks(tiles, ranks);
}

export function buildPitchingTiles(p: PitcherCareer, ranks?: Record<string, number>): StatTile[] {
  const tiles: StatTile[] = [
    { label: "W", value: String(p.w) },
    { label: "L", value: String(p.l) },
    { label: "ERA", value: p.era },
    { label: "WHIP", value: p.whip },
    { label: "K", value: String(p.k) },
    { label: "IP", value: p.ip },
    { label: "SV", value: String(p.sv) },
  ];
  if (p.eraPlus !== null) tiles.push({ label: "ERA+", value: String(p.eraPlus) });
  if (p.warPit !== null) tiles.push({ label: "WAR", value: p.warPit.toFixed(1) });
  return withRanks(tiles, ranks);
}
