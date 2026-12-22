import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

type ApiTeam = { id: number; name: string; abbreviation?: string };
type ApiPlayer = {
  id: number;
  fullName: string;
  active?: boolean;
  primaryPosition?: { abbreviation?: string };
  currentTeam?: { id?: number; name?: string };
  mlbDebutDate?: string;
  lastPlayedDate?: string;
};

export type SearchEntry = {
  id: string;
  name: string;
  /** Most recent team — primary display label. */
  team: string;
  /** Every team the player played for, in chronological order. */
  teams: string[];
  /** Most recent primary position. */
  position: string;
  /** Every primary position the player held across their seasons —
      lets the lineup picker accept e.g. Pujols at both 1B and DH. */
  positions: string[];
  years: string;
  /** Hall of Fame induction year, present iff the player is in the HoF. */
  hofYear?: number;
  /** Career stats merged from data/historical/players.json. */
  warBat?: number;
  warPit?: number;
  opsPlus?: number;
  eraPlus?: number;
};

type HistoricalEntry = {
  warBat: number | null;
  warPit: number | null;
  opsPlus: number | null;
  eraPlus: number | null;
};

// Fields merged into players.json by build-awards-counts.ts,
// build-batting.ts and build-pitching.ts. This script doesn't fetch them,
// so it carries them over from the existing file instead of erasing them.
const CARRIED_FIELDS = [
  "mvp", "cyYoung", "roy", "wsChamp", "wsMvp", "allStar", "goldGlove", "silverSlugger",
  "avg", "hits", "homeRuns", "rbi", "runs", "stolenBases", "atBats",
  "wins", "losses", "saves", "strikeOuts", "era", "whip", "inningsPitched", "gamesStarted",
] as const;

type ApiAward = { season?: string; player?: { id?: number } };

const FIRST_MLB_SEASON = 1876;
const CURRENT_SEASON = new Date().getUTCFullYear();
const CONCURRENCY = 6;
const BASE = "https://statsapi.mlb.com/api/v1";

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "User-Agent": "BaseballCardsApp/0.1 (build-index)" },
  });
  if (!res.ok) throw new Error(`MLB API ${res.status} for ${path}`);
  return (await res.json()) as T;
}

async function buildHofMap(): Promise<Map<number, number>> {
  const json = await fetchJson<{ awards: ApiAward[] }>(
    `/awards/MLBHOF/recipients`,
  );
  const map = new Map<number, number>();
  for (const a of json.awards ?? []) {
    const id = a.player?.id;
    const year = a.season ? Number(a.season) : NaN;
    if (id && Number.isFinite(year)) map.set(id, year);
  }
  return map;
}

function shortLabel(raw: string): string {
  if (raw.length <= 6) return raw;
  // Initialism for long historical / Negro League team names.
  return raw.split(" ").map((w) => w[0] ?? "").join("").slice(0, 4) || raw.slice(0, 4);
}

async function buildTeamMap(): Promise<Map<number, string>> {
  const json = await fetchJson<{ teams: ApiTeam[] }>(`/teams?sportId=1&activeStatus=Both`);
  const map = new Map<number, string>();
  for (const t of json.teams) {
    map.set(t.id, t.abbreviation ?? shortLabel(t.name));
  }
  return map;
}

function yearsLabel(p: ApiPlayer): string {
  const start = p.mlbDebutDate?.slice(0, 4) ?? "";
  const end = p.lastPlayedDate?.slice(0, 4) ?? "";
  if (p.active && start) return `${start} - present`;
  if (start && end && start !== end) return `${start} - ${end}`;
  return start;
}

function teamLabel(p: ApiPlayer, teams: Map<number, string>): string {
  const id = p.currentTeam?.id;
  if (id && teams.has(id)) return teams.get(id) as string;
  const name = p.currentTeam?.name ?? "";
  // Trim long Negro League / historical team names; abbreviation in the API
  // is sometimes missing, so fall back to a 6-char truncation.
  if (name.length > 6) return name.split(" ").map((w) => w[0]).join("").slice(0, 4);
  return name;
}

// Career fielding splits for every MLB player who ever recorded a
// fielding appearance. Returns a per-player set of position
// abbreviations (P, C, 1B, ..., DH). The per-season roster endpoint
// only echoes the same `primaryPosition` for every season, so it
// can't tell us that Pete Rose played 2B/OF/3B/1B at various points —
// this endpoint can.
async function fetchFieldingPositions(): Promise<Map<number, Set<string>>> {
  const PAGE = 1000;
  const out = new Map<number, Set<string>>();
  for (let offset = 0; ; offset += PAGE) {
    type Split = {
      player?: { id?: number };
      position?: { abbreviation?: string };
    };
    const json = await fetchJson<{
      stats?: Array<{ splits?: Split[] }>;
    }>(
      `/stats?stats=career&group=fielding&sportId=1&playerPool=All&limit=${PAGE}&offset=${offset}`,
    );
    const splits = json.stats?.[0]?.splits ?? [];
    if (splits.length === 0) break;
    for (const s of splits) {
      const pid = s.player?.id;
      const pos = s.position?.abbreviation;
      if (!pid || !pos) continue;
      let set = out.get(pid);
      if (!set) {
        set = new Set();
        out.set(pid, set);
      }
      set.add(pos);
    }
    if (splits.length < PAGE) break;
  }
  return out;
}

async function fetchSeason(season: number): Promise<ApiPlayer[]> {
  try {
    const json = await fetchJson<{ people?: ApiPlayer[] }>(
      `/sports/1/players?season=${season}`,
    );
    return json.people ?? [];
  } catch (err) {
    console.warn(`  ! ${season}: ${(err as Error).message}`);
    return [];
  }
}

async function pool<T, R>(
  items: T[],
  worker: (item: T) => Promise<R>,
  concurrency: number,
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      out[i] = await worker(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

async function readExisting(
  path: string,
): Promise<Map<string, Record<string, unknown>>> {
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch (err) {
    // First-ever build: nothing to carry over. Anything else is fatal, so a
    // bad read can't silently wipe the merged stats.
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return new Map();
    throw err;
  }
  const list = JSON.parse(raw) as Array<Record<string, unknown>>;
  return new Map(list.map((e) => [String(e.id), e]));
}

async function main() {
  const out = join(process.cwd(), "public", "players.json");
  const existing = await readExisting(out);

  const seasons: number[] = [];
  for (let y = FIRST_MLB_SEASON; y <= CURRENT_SEASON; y++) seasons.push(y);

  console.log(
    `Fetching MLB rosters for ${seasons.length} seasons (${FIRST_MLB_SEASON} - ${CURRENT_SEASON})...`,
  );
  console.log("Fetching Hall of Fame recipients...");
  const hof = await buildHofMap();
  console.log(`  ${hof.size} HoF inductees`);

  console.log("Fetching career fielding positions for every player...");
  const fieldingPositions = await fetchFieldingPositions();
  console.log(`  positions across ${fieldingPositions.size} players`);

  const teams = await buildTeamMap();

  let done = 0;
  const all = await pool(
    seasons,
    async (season) => {
      const result = await fetchSeason(season);
      done++;
      if (done % 25 === 0 || done === seasons.length) {
        console.log(`  ${done}/${seasons.length} seasons fetched`);
      }
      return result;
    },
    CONCURRENCY,
  );

  // Merge per player across seasons: keep the entry with the latest
  // lastPlayedDate as the canonical metadata, but accumulate every team
  // the player appeared for so the team filter can match prior teams
  // (e.g. Greg Maddux on the Cubs years before his Braves run).
  const byId = new Map<
    number,
    { player: ApiPlayer; teamIds: number[]; positions: Set<string> }
  >();
  for (const list of all) {
    for (const p of list) {
      let agg = byId.get(p.id);
      if (!agg) {
        agg = { player: p, teamIds: [], positions: new Set() };
        byId.set(p.id, agg);
      } else {
        const a = p.lastPlayedDate ?? "";
        const b = agg.player.lastPlayedDate ?? "";
        if (a > b) agg.player = p;
      }
      const tid = p.currentTeam?.id;
      if (tid && !agg.teamIds.includes(tid)) agg.teamIds.push(tid);
      const pos = p.primaryPosition?.abbreviation;
      if (pos) agg.positions.add(pos);
    }
  }

  // Merge in historical career stats (WAR / OPS+ / ERA+) so the client
  // search index can filter by them.
  let historical: Record<string, HistoricalEntry> = {};
  try {
    const path = join(process.cwd(), "data", "historical", "players.json");
    historical = JSON.parse(await readFile(path, "utf8")) as Record<
      string,
      HistoricalEntry
    >;
    console.log(`Loaded historical stats for ${Object.keys(historical).length} players`);
  } catch (err) {
    console.warn(
      `  ! historical stats not loaded: ${(err as Error).message} (continuing without)`,
    );
  }

  const entries: SearchEntry[] = Array.from(byId.values()).map(({ player: p, teamIds, positions: rosterPositions }) => {
    const teamList = teamIds
      .map((id) => teams.get(id) ?? "")
      .filter((t) => t.length > 0);
    const primary = teamList[teamList.length - 1] || teamLabel(p, teams);
    // Combine: career-fielding splits (real history of where the
    // player took the field, including DH) + the roster primary
    // (covers players who never recorded a fielding appearance, e.g.
    // recent debuts).
    const positions = new Set<string>(fieldingPositions.get(p.id) ?? []);
    for (const pos of rosterPositions) positions.add(pos);
    const entry: SearchEntry = {
      id: String(p.id),
      name: p.fullName,
      team: primary,
      teams: teamList,
      position: p.primaryPosition?.abbreviation ?? "",
      positions: Array.from(positions).sort(),
      years: yearsLabel(p),
    };
    const hofYear = hof.get(p.id);
    if (hofYear !== undefined) entry.hofYear = hofYear;
    const h = historical[String(p.id)];
    if (h) {
      if (h.warBat !== null) entry.warBat = h.warBat;
      if (h.warPit !== null) entry.warPit = h.warPit;
      if (h.opsPlus !== null) entry.opsPlus = h.opsPlus;
      if (h.eraPlus !== null) entry.eraPlus = h.eraPlus;
    }
    const prev = existing.get(entry.id);
    if (prev) {
      for (const f of CARRIED_FIELDS) {
        if (prev[f] !== undefined) Object.assign(entry, { [f]: prev[f] });
      }
    }
    return entry;
  });

  entries.sort((a, b) => a.name.localeCompare(b.name));

  await writeFile(out, JSON.stringify(entries));
  console.log(`Wrote ${entries.length} players to ${out}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
