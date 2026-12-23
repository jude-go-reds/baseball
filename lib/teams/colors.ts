export type TeamColors = { primary: string; secondary: string };

// Keyed by the full team name from the MLB Stats API, so teams that moved
// keep the colors they wore at the time.
const COLORS: Record<string, [primary: string, secondary: string]> = {
  "Arizona Diamondbacks": ["#a71930", "#e3d4ad"],
  "Atlanta Braves": ["#13274f", "#ce1141"],
  "Baltimore Orioles": ["#df4601", "#111111"],
  "Boston Red Sox": ["#bd3039", "#0c2340"],
  "Boston Americans": ["#bd3039", "#0c2340"],
  "Boston Braves": ["#13274f", "#ce1141"],
  "Brooklyn Dodgers": ["#005a9c", "#c8102e"],
  "Brooklyn Robins": ["#005a9c", "#c8102e"],
  "California Angels": ["#003263", "#ba0021"],
  "Chicago Cubs": ["#0e3386", "#cc3433"],
  "Chicago White Sox": ["#27251f", "#a7adb2"],
  "Cincinnati Reds": ["#c6011f", "#111111"],
  "Cincinnati Redlegs": ["#c6011f", "#111111"],
  "Cleveland Guardians": ["#00385d", "#e50022"],
  "Cleveland Indians": ["#00385d", "#e50022"],
  "Colorado Rockies": ["#333366", "#a2aaad"],
  "Detroit Tigers": ["#0c2340", "#fa4616"],
  "Florida Marlins": ["#00808a", "#111111"],
  "Homestead Grays": ["#23325c", "#9aa3b5"],
  "Houston Astros": ["#002d62", "#eb6e1f"],
  "Kansas City Athletics": ["#003831", "#efb21e"],
  "Kansas City Monarchs": ["#b3232c", "#14284b"],
  "Kansas City Royals": ["#004687", "#bd9b60"],
  "Los Angeles Angels": ["#ba0021", "#003263"],
  "Los Angeles Dodgers": ["#005a9c", "#c8102e"],
  "Miami Marlins": ["#00759c", "#ef3340"],
  "Milwaukee Braves": ["#13274f", "#ce1141"],
  "Milwaukee Brewers": ["#12284b", "#ffc52f"],
  "Minnesota Twins": ["#002b5c", "#d31145"],
  "Montreal Expos": ["#003087", "#e4002b"],
  "New York Giants": ["#27251f", "#fd5a1e"],
  "New York Mets": ["#002d72", "#ff5910"],
  "New York Yankees": ["#0c2340", "#c4ced3"],
  "Oakland Athletics": ["#003831", "#efb21e"],
  "Philadelphia Athletics": ["#003087", "#efb21e"],
  Athletics: ["#003831", "#efb21e"],
  "Philadelphia Phillies": ["#e81828", "#002d72"],
  "Pittsburgh Pirates": ["#27251f", "#fdb827"],
  "San Diego Padres": ["#2f241d", "#ffc425"],
  "San Francisco Giants": ["#27251f", "#fd5a1e"],
  "Seattle Mariners": ["#0c2c56", "#00827f"],
  "St. Louis Browns": ["#5a3217", "#e8651c"],
  "St. Louis Cardinals": ["#c41e3a", "#0c2340"],
  "Tampa Bay Rays": ["#092c5c", "#8fbce6"],
  "Texas Rangers": ["#003278", "#c0111f"],
  "Toronto Blue Jays": ["#134a8e", "#e8291c"],
  "Washington Nationals": ["#ab0003", "#14225a"],
  "Washington Senators": ["#14225a", "#c8102e"],
};

const DEFAULT: [string, string] = ["#1d3557", "#c8202f"];

export function teamColors(teamName: string): TeamColors {
  const [primary, secondary] = COLORS[teamName] ?? DEFAULT;
  return { primary, secondary };
}

const TWO_WORD_NICKNAMES = /(Red Sox|White Sox|Blue Jays|Black Yankees|Black Barons|Elite Giants|American Giants|Red Stockings|White Stockings|Red Caps)$/;

/** "Seattle Mariners" -> "Mariners". */
export function teamNickname(teamName: string): string {
  return (
    teamName.match(TWO_WORD_NICKNAMES)?.[1] ?? teamName.split(" ").pop() ?? teamName
  );
}
