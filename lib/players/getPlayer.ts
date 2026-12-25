import {
  getAwards,
  getCareerHitting,
  getCareerPitching,
  getPerson,
  getYearByYearHitting,
  getYearByYearPitching,
} from "@/lib/mlb/client";
import { resolvePhoto } from "@/lib/photos";
import { getHistorical } from "@/lib/historical";
import { getRanks } from "./leaders";
import type { MlbAward, MlbStatsResponse } from "@/lib/mlb/types";
import type {
  HitterCareer,
  Honors,
  PitcherCareer,
  Player,
} from "@/lib/cards/types";

const HOF_AWARDS = new Set(["MLBHOF"]);
const WS_AWARDS = new Set(["WSCHAMP"]);
const MVP_AWARDS = new Set(["ALMVP", "NLMVP", "ALAWARD", "NLAWARD"]);
const CY_AWARDS = new Set(["ALCY", "NLCY"]);
const AS_AWARDS = new Set(["ALAS", "NLAS"]);
const GG_AWARDS = new Set(["ALGG", "NLGG"]);
const SS_AWARDS = new Set(["ALSS", "NLSS"]);

function summarizeHonors(awards: MlbAward[] | undefined): Honors {
  const h: Honors = {
    worldSeries: 0,
    mvp: 0,
    allStar: 0,
    goldGlove: 0,
    silverSlugger: 0,
    cyYoung: 0,
    hofYear: null,
    allStarYears: [],
    allStarLeague: null,
  };
  const allStar: MlbAward[] = [];
  for (const a of awards ?? []) {
    if (HOF_AWARDS.has(a.id)) {
      const year = parseInt(a.season, 10);
      if (Number.isFinite(year)) h.hofYear = year;
    } else if (WS_AWARDS.has(a.id)) h.worldSeries++;
    else if (MVP_AWARDS.has(a.id)) h.mvp++;
    else if (CY_AWARDS.has(a.id)) h.cyYoung++;
    else if (AS_AWARDS.has(a.id)) allStar.push(a);
    else if (GG_AWARDS.has(a.id)) h.goldGlove++;
    else if (SS_AWARDS.has(a.id)) h.silverSlugger++;
  }
  allStar.sort((a, b) => a.season.localeCompare(b.season));
  h.allStar = allStar.length;
  h.allStarYears = [...new Set(allStar.map((a) => a.season))];
  const latest = allStar.at(-1);
  if (latest) {
    const al = allStar.filter((a) => a.id === "ALAS").length;
    const nl = allStar.length - al;
    // An even split goes to the league of their latest selection.
    const american = al === nl ? latest.id === "ALAS" : al > nl;
    h.allStarLeague = american ? "AL" : "NL";
  }
  return h;
}

function firstSplit<T>(res: MlbStatsResponse<T>): T | null {
  return res.stats?.[0]?.splits?.[0]?.stat ?? null;
}

function buildHitting(
  stat: ReturnType<typeof firstSplit>,
  warBat: number | null,
  opsPlus: number | null,
): HitterCareer | null {
  if (!stat) return null;
  const s = stat as Record<string, unknown>;
  return {
    avg: String(s.avg ?? ".000"),
    obp: String(s.obp ?? ".000"),
    slg: String(s.slg ?? ".000"),
    ops: String(s.ops ?? ".000"),
    hr: Number(s.homeRuns ?? 0),
    rbi: Number(s.rbi ?? 0),
    h: Number(s.hits ?? 0),
    r: Number(s.runs ?? 0),
    sb: Number(s.stolenBases ?? 0),
    warBat,
    opsPlus,
  };
}

function buildPitching(
  stat: ReturnType<typeof firstSplit>,
  warPit: number | null,
  eraPlus: number | null,
): PitcherCareer | null {
  if (!stat) return null;
  const s = stat as Record<string, unknown>;
  const ip = s.inningsPitched;
  if (!ip || ip === "0.0") return null;
  return {
    w: Number(s.wins ?? 0),
    l: Number(s.losses ?? 0),
    era: String(s.era ?? "-.--"),
    whip: String(s.whip ?? "-.--"),
    k: Number(s.strikeOuts ?? 0),
    ip: String(ip),
    sv: Number(s.saves ?? 0),
    warPit,
    eraPlus,
  };
}

const TEAM_ABBR: Record<string, string> = {
  "Arizona Diamondbacks": "ARI",
  "Atlanta Braves": "ATL",
  "Baltimore Orioles": "BAL",
  "Boston Red Sox": "BOS",
  "Boston Braves": "BSN",
  "Brooklyn Dodgers": "BRO",
  "Brooklyn Robins": "BRO",
  "Chicago Cubs": "CHC",
  "Chicago White Sox": "CWS",
  "Cincinnati Reds": "CIN",
  "Cleveland Guardians": "CLE",
  "Cleveland Indians": "CLE",
  "Colorado Rockies": "COL",
  "Detroit Tigers": "DET",
  "Houston Astros": "HOU",
  "Kansas City Royals": "KC",
  "Los Angeles Angels": "LAA",
  "Los Angeles Dodgers": "LAD",
  "Miami Marlins": "MIA",
  "Florida Marlins": "FLA",
  "Milwaukee Brewers": "MIL",
  "Minnesota Twins": "MIN",
  "New York Mets": "NYM",
  "New York Yankees": "NYY",
  "New York Giants": "NYG",
  "Oakland Athletics": "OAK",
  "Athletics": "ATH",
  "Philadelphia Phillies": "PHI",
  "Pittsburgh Pirates": "PIT",
  "San Diego Padres": "SD",
  "Seattle Mariners": "SEA",
  "San Francisco Giants": "SF",
  "St. Louis Cardinals": "STL",
  "Tampa Bay Rays": "TB",
  "Texas Rangers": "TEX",
  "Toronto Blue Jays": "TOR",
  "Washington Nationals": "WSH",
};

function teamLabel(name: string | undefined): string {
  if (!name) return "";
  return TEAM_ABBR[name] ?? name;
}

function uniqueTeamsFromSplits(
  ...sources: Array<MlbStatsResponse<unknown> | null>
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const r of sources) {
    if (!r) continue;
    for (const split of r.stats?.[0]?.splits ?? []) {
      const name = split.team?.name;
      if (!name) continue;
      const label = teamLabel(name);
      if (!seen.has(label)) {
        seen.add(label);
        ordered.push(label);
      }
    }
  }
  return ordered;
}

/**
 * The team that best stands for a player: the latest one while they're still
 * playing, since that's what their photo shows, or the one they played the
 * most games for.
 */
function findMainTeam(
  active: boolean,
  ...sources: Array<MlbStatsResponse<unknown> | null>
): string {
  const games = new Map<string, Map<string, number>>();
  for (const r of sources) {
    for (const split of r?.stats?.[0]?.splits ?? []) {
      const name = split.team?.name;
      if (!name) continue;
      const played = Number((split.stat as { gamesPlayed?: number }).gamesPlayed ?? 0);
      const seasons = games.get(name) ?? new Map<string, number>();
      // Pitchers appear in both the hitting and pitching lists.
      const season = split.season ?? "";
      seasons.set(season, Math.max(seasons.get(season) ?? 0, played));
      games.set(name, seasons);
    }
  }
  let best = "";
  let most = -1;
  for (const [name, seasons] of games) {
    // Seasons list teams in order, so on a tie the later one is current.
    const total = active
      ? Math.max(...[...seasons.keys()].map(Number))
      : [...seasons.values()].reduce((a, b) => a + b, 0);
    if (active ? total >= most : total > most) [best, most] = [name, total];
  }
  return best;
}

function yearsLabel(
  debut: string | undefined,
  last: string | undefined,
  active: boolean,
): string {
  const start = debut ? debut.slice(0, 4) : "";
  const end = last ? last.slice(0, 4) : "";
  if (active && start) return `${start} - present`;
  if (start && end && start !== end) return `${start} - ${end}`;
  if (start) return start;
  return "";
}

export async function getPlayer(id: string): Promise<Player | null> {
  if (!/^\d+$/.test(id)) return null;

  let person, hitting, pitching, awards, ybyHitting, ybyPitching;
  try {
    [person, hitting, pitching, awards, ybyHitting, ybyPitching] = await Promise.all([
      getPerson(id),
      getCareerHitting(id),
      getCareerPitching(id),
      getAwards(id),
      getYearByYearHitting(id),
      getYearByYearPitching(id),
    ]);
  } catch {
    return null;
  }

  const p = person.people?.[0];
  if (!p) return null;

  const historical = getHistorical(String(p.id));
  const hittingCareer = buildHitting(
    firstSplit(hitting),
    historical?.warBat ?? null,
    historical?.opsPlus ?? null,
  );
  const pitchingCareer = buildPitching(
    firstSplit(pitching),
    historical?.warPit ?? null,
    historical?.eraPlus ?? null,
  );

  if (!hittingCareer && !pitchingCareer) return null;

  const teams = uniqueTeamsFromSplits(ybyHitting, ybyPitching).slice(0, 4);
  const birthYear = p.birthDate ? Number(p.birthDate.slice(0, 4)) : null;
  const photo = await resolvePhoto(String(p.id), p.fullName, birthYear);

  return {
    id: String(p.id),
    name: p.fullName,
    team: teams.join(" / "),
    mainTeam: findMainTeam(Boolean(p.active), ybyHitting, ybyPitching),
    position: p.primaryPosition?.abbreviation ?? "",
    years: yearsLabel(p.mlbDebutDate, p.lastPlayedDate, Boolean(p.active)),
    photoUrl: photo,
    honors: summarizeHonors(awards.awards),
    hitting: hittingCareer,
    pitching: pitchingCareer,
    ranks: getRanks(String(p.id)),
  };
}
