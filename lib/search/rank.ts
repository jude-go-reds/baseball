// Orders search matches: best match first, then what the visitor likes,
// then the better career.

export type Preferences = {
  players: ReadonlySet<string>;
  recent: ReadonlySet<string>;
  teams: ReadonlySet<string>;
};

export type Rankable = {
  id: string;
  name: string;
  teams: string[];
  hofYear?: number;
  warBat?: number;
  warPit?: number;
};

// A few Hall of Famers, mostly Negro Leagues stars such as Josh Gibson, have
// no WAR on file. Treat them as typical Hall of Famers, not as unknowns.
const HOF_DEFAULT_WAR = 50;

/** Lower case, no accents, and punctuation turned into single spaces. */
function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// Names never change, and broad searches rank thousands of them per keystroke.
const normalizedNames = new Map<string, string>();
function normalizedName(name: string): string {
  let n = normalizedNames.get(name);
  if (n === undefined) {
    n = normalize(name);
    normalizedNames.set(name, n);
  }
  return n;
}

function matchTier(p: Rankable, query: string, words: string[]): number {
  if (!query) return 0;
  const name = normalizedName(p.name);
  // One word is never treated as a full name: some old records are just
  // "Smith", and they'd beat every other Smith.
  if (words.length > 1 && name === query) return 0;
  const padded = ` ${name}`;
  if (words.every((w) => padded.includes(` ${w}`))) return 1;
  if (p.teams.some((t) => t.toLowerCase() === query)) return 1;
  return name.includes(query) ? 2 : 3;
}

function preferenceTier(p: Rankable, prefs: Preferences): number {
  if (prefs.players.has(p.id)) return 0;
  if (prefs.recent.has(p.id)) return 1;
  if (prefs.teams.size > 0 && p.teams.some((t) => prefs.teams.has(t))) return 2;
  return 3;
}

function careerValue(p: Rankable): number {
  if (p.warBat === undefined && p.warPit === undefined) {
    return p.hofYear !== undefined ? HOF_DEFAULT_WAR : 0;
  }
  return (p.warBat ?? 0) + (p.warPit ?? 0);
}

/** `matches` should arrive in the search library's order, which breaks ties. */
export function rankPlayers<T extends Rankable>(
  matches: T[],
  rawQuery: string,
  prefs: Preferences,
): T[] {
  const query = normalize(rawQuery);
  const words = query.split(" ");
  return matches
    .map((p) => ({
      p,
      match: matchTier(p, query, words),
      liked: preferenceTier(p, prefs),
      value: careerValue(p),
    }))
    .sort((a, b) => a.match - b.match || a.liked - b.liked || b.value - a.value)
    .map((r) => r.p);
}
