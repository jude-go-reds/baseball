// The list of card designs, kept apart from the templates so browser code can
// use it without downloading them.

export const STYLES = [
  "modern",
  "vintage",
  "minimalist",
  "topps54",
  "topps56",
  "topps58",
  "topps61",
  "topps75",
  "topps87",
  "topps89",
  "topps00",
  "topps25",
  "ginter",
  "starstripes",
  "stargold",
  "starclassic",
  "starleague",
] as const;
export type Style = (typeof STYLES)[number];

export const STYLE_LABELS: Record<Style, string> = {
  modern: "Modern",
  vintage: "Vintage",
  minimalist: "Minimalist",
  topps54: "1954 Topps",
  topps56: "1956 Topps",
  topps58: "1958 Topps",
  topps61: "1961 Topps",
  topps75: "1975 Topps",
  topps87: "1987 Topps",
  topps89: "1989 Upper Deck",
  topps00: "2000 Topps",
  topps25: "2025 Topps",
  ginter: "Allen & Ginter",
  starstripes: "Stars & Stripes",
  stargold: "Gold Foil",
  starclassic: "Classic All-Star",
  starleague: "League Colors",
};

const ALL_STAR: readonly Style[] = ["starstripes", "stargold", "starclassic", "starleague"];
const ORIGINAL: readonly Style[] = ["modern", "vintage", "minimalist"];
const SIDEWAYS: ReadonlySet<Style> = new Set<Style>(["topps56"]);

export const DEFAULT_STYLE: Style = "modern";

export function isStyle(value: unknown): value is Style {
  return (STYLES as readonly unknown[]).includes(value);
}

export function isSideways(style: Style): boolean {
  return SIDEWAYS.has(style);
}

/** Designs whose real cards came with a printed signature. */
const SIGNED: ReadonlySet<Style> = new Set<Style>(["topps54", "topps56", "topps75"]);

export function isSignedByDefault(style: Style): boolean {
  return SIGNED.has(style);
}

/** Reads the `signature` part of a link. Null means it doesn't say. */
export function parseSignature(raw: string | null | undefined): boolean | null {
  return raw === "on" ? true : raw === "off" ? false : null;
}

/** All-Star designs are only for players who have been All-Stars. */
export function canUseStyle(style: Style, isAllStar: boolean): boolean {
  return isAllStar || !ALL_STAR.includes(style);
}

/** The design to show, or the default when `raw` isn't one they can use. */
export function parseStyle(raw: string | null | undefined, isAllStar: boolean): Style {
  return isStyle(raw) && canUseStyle(raw, isAllStar) ? raw : DEFAULT_STYLE;
}

export type StyleGroup = { label: string; styles: readonly Style[]; allStar?: boolean };

/** The designs a player can use, grouped for the picker. */
export function styleGroups(isAllStar: boolean): StyleGroup[] {
  const real = STYLES.filter((s) => !ALL_STAR.includes(s) && !ORIGINAL.includes(s));
  return [
    ...(isAllStar ? [{ label: "All-Star", styles: ALL_STAR, allStar: true }] : []),
    { label: "Real cards", styles: real },
    { label: "Originals", styles: ORIGINAL },
  ];
}
