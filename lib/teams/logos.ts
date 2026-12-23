// Team abbreviation -> MLB Stats API team ID. The MLB static CDN serves
// official SVG logos at https://www.mlbstatic.com/team-logos/<id>.svg with
// no auth and aggressive caching. Only current 30 franchises are mapped;
// historical / Negro League / 19th-c. teams have no logo and fall back to
// the abbreviation text in the UI.
const TEAM_ID: Record<string, number> = {
  ARI: 109,
  AZ: 109,
  ATL: 144,
  BAL: 110,
  BOS: 111,
  CHC: 112,
  CIN: 113,
  CLE: 114,
  COL: 115,
  DET: 116,
  HOU: 117,
  KC: 118,
  LAA: 108,
  LAD: 119,
  MIA: 146,
  MIL: 158,
  MIN: 142,
  NYM: 121,
  NYY: 147,
  ATH: 133,
  OAK: 133,
  PHI: 143,
  PIT: 134,
  SD: 135,
  SEA: 136,
  SF: 137,
  STL: 138,
  TB: 139,
  TEX: 140,
  TOR: 141,
  WSH: 120,
  CWS: 145,
  CHW: 145,
};

export function teamLogoUrl(abbr: string): string | null {
  const id = TEAM_ID[abbr.toUpperCase()];
  return id ? `https://www.mlbstatic.com/team-logos/${id}.svg` : null;
}

// `Player.team` is a slash-joined list of every franchise a player suited
// up for, in chronological debut order. The card uses the first one as the
// "primary" — same convention as the search index.
export function primaryTeamLogoUrl(team: string): string | null {
  const first = team.split(" / ")[0]?.trim();
  if (!first) return null;
  return teamLogoUrl(first);
}

const CURRENT_TEAM_ID: Record<string, number> = {
  "Arizona Diamondbacks": 109, "Atlanta Braves": 144, "Baltimore Orioles": 110,
  "Boston Red Sox": 111, "Chicago Cubs": 112, "Chicago White Sox": 145,
  "Cincinnati Reds": 113, "Cleveland Guardians": 114, "Colorado Rockies": 115,
  "Detroit Tigers": 116, "Houston Astros": 117, "Kansas City Royals": 118,
  "Los Angeles Angels": 108, "Los Angeles Dodgers": 119, "Miami Marlins": 146,
  "Milwaukee Brewers": 158, "Minnesota Twins": 142, "New York Mets": 121,
  "New York Yankees": 147, Athletics: 133, "Oakland Athletics": 133,
  "Philadelphia Phillies": 143, "Pittsburgh Pirates": 134, "San Diego Padres": 135,
  "San Francisco Giants": 137, "Seattle Mariners": 136, "St. Louis Cardinals": 138,
  "Tampa Bay Rays": 139, "Texas Rangers": 140, "Toronto Blue Jays": 141,
  "Washington Nationals": 120,
};

/** Logo for a full team name, or null for teams that no longer exist. */
export function teamLogoUrlByName(name: string): string | null {
  const id = CURRENT_TEAM_ID[name];
  return id ? `https://www.mlbstatic.com/team-logos/${id}.svg` : null;
}
