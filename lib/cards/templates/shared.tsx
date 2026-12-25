import type { CSSProperties, ReactElement, ReactNode } from "react";
import { teamLogoUrlByName } from "@/lib/teams/logos";
import { teamNickname } from "@/lib/teams/colors";
import {
  type Player,
  type StatTile,
  buildAwardTiles,
  buildHittingTiles,
  buildPitchingTiles,
} from "../types";

// Building blocks for the card designs. Satori needs `display: flex` on every
// element with more than one child, so `Box` sets it.

export function Box({
  children,
  ...style
}: CSSProperties & { children?: ReactNode }): ReactElement {
  // Satori crashes on properties that are present but undefined.
  const set = Object.fromEntries(
    Object.entries(style).filter(([, value]) => value !== undefined),
  );
  return <div style={{ display: "flex", ...set }}>{children}</div>;
}

/** An absolutely positioned `Box`. */
export function Layer(props: CSSProperties & { children?: ReactNode }) {
  return <Box position="absolute" {...props} />;
}

// Text ---------------------------------------------------------------------

const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/i;
const PARTICLE = /^(de|del|dela|di|van|von|la|st\.)$/i;

/** Keeps "Griffey Jr." and "De La Cruz" together as last names. */
export function splitName(name: string): { first: string; last: string } {
  const words = name.trim().split(/\s+/);
  let start = words.length - 1;
  if (start > 1 && SUFFIX.test(words[start])) start--;
  while (start > 1 && PARTICLE.test(words[start - 1])) start--;
  if (start <= 0) return { first: "", last: name.trim() };
  return { first: words.slice(0, start).join(" "), last: words.slice(start).join(" ") };
}

/**
 * The largest font size, up to `max`, that keeps `text` on one line.
 * `ratio` is the font's average letter width relative to its size.
 */
export function fitText(text: string, width: number, max: number, ratio: number): number {
  return Math.floor(Math.min(max, width / (Math.max(1, text.length) * ratio)));
}

/** Average letter widths for `fitText`, slightly generous. */
export const WIDTH = {
  anton: 0.48,
  archivoCaps: 0.76,
  archivo: 0.66,
  barlowCaps: 0.5,
  barlow: 0.44,
  oldStandard: 0.55,
  oldStandardCaps: 0.72,
  script: 0.52,
  signature: 0.4,
} as const;

const POSITIONS: Record<string, string> = {
  P: "Pitcher",
  C: "Catcher",
  "1B": "1st Base",
  "2B": "2nd Base",
  "3B": "3rd Base",
  SS: "Shortstop",
  LF: "Outfield",
  CF: "Outfield",
  RF: "Outfield",
  OF: "Outfield",
  IF: "Infield",
  DH: "Des. Hitter",
  TWP: "Two-Way",
  UT: "Utility",
};

export function positionName(position: string): string {
  return POSITIONS[position] ?? "Baseball";
}

export function Signature({
  name,
  width,
  size = 92,
  color = "#111",
  ...style
}: CSSProperties & { name: string; width: number; size?: number; color?: string }) {
  return (
    <Layer
      fontFamily="Signature"
      fontSize={fitText(name, width, size, WIDTH.signature)}
      color={color}
      lineHeight={1}
      whiteSpace="nowrap"
      transform="rotate(-5deg)"
      {...style}
    >
      {name}
    </Layer>
  );
}

// Pictures -----------------------------------------------------------------

export function svgUrl(width: number, height: number, body: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export function Svg({ width, height, body, ...style }: Omit<CSSProperties, "width" | "height"> & {
  width: number;
  height: number;
  body: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt="" src={svgUrl(width, height, body)} width={width} height={height} style={style} />
  );
}

export function starPoints(cx: number, cy: number, r: number, inner = 0.4): string {
  return Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const d = i % 2 ? r * inner : r;
    return `${(cx + d * Math.cos(angle)).toFixed(1)},${(cy + d * Math.sin(angle)).toFixed(1)}`;
  }).join(" ");
}

export function Star({ size, color, stroke, ...style }: Omit<CSSProperties, "width" | "height"> & {
  size: number;
  color: string;
  stroke?: string;
}) {
  const line = stroke ? ` stroke="${stroke}" stroke-width="3"` : "";
  return (
    <Svg
      width={size}
      height={size}
      body={`<polygon points="${starPoints(size / 2, size * 0.53, size * 0.48)}" fill="${color}"${line}/>`}
      {...style}
    />
  );
}

export function Photo({
  src,
  width,
  height,
  empty = "#c9c4b8",
  ink = "#4a463d",
  ...style
}: Omit<CSSProperties, "width" | "height"> & {
  src: string | null | undefined;
  width: number;
  height: number;
  empty?: string;
  ink?: string;
}) {
  if (!src) {
    return (
      <Box
        width={width}
        height={height}
        alignItems="center"
        justifyContent="center"
        background={empty}
        color={ink}
        fontFamily="Barlow"
        fontWeight={600}
        fontSize={34}
        letterSpacing={6}
        {...style}
      >
        NO PHOTO
      </Box>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      src={src}
      width={width}
      height={height}
      style={{ width, height, objectFit: "cover", objectPosition: "center top", ...style }}
    />
  );
}

/** The team's logo, or its name in a badge for teams without one. */
export function TeamLogo({ team, size, color, ...style }: CSSProperties & {
  team: string;
  size: number;
  color: string;
}) {
  const url = teamLogoUrlByName(team);
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        alt=""
        src={url}
        width={size}
        height={size}
        style={{ width: size, height: size, objectFit: "contain", ...style }}
      />
    );
  }
  const name = team ? teamNickname(team) : "Baseball";
  return (
    <Box
      width={size}
      height={size}
      alignItems="center"
      justifyContent="center"
      color={color}
      fontFamily="Script"
      fontSize={fitText(name, size * 0.94, size * 0.36, WIDTH.script)}
      {...style}
    >
      {name}
    </Box>
  );
}

// Backs --------------------------------------------------------------------

/** Marks a career stat that ranks in the all-time top ten. */
export function RankBadge({ rank, size, short, background, color, ...style }: CSSProperties & {
  rank: number;
  size: number;
  /** Just the number, for tight spots. */
  short?: boolean;
  background: string;
  color: string;
}) {
  return (
    <Box
      alignItems="center"
      background={background}
      color={color}
      fontSize={size}
      fontWeight={800}
      lineHeight={1}
      letterSpacing={short ? 0 : 1}
      whiteSpace="nowrap"
      padding={`${Math.round(size * 0.22)}px ${Math.round(size * 0.45)}px`}
      borderRadius={size}
      {...style}
    >
      {short ? `#${rank}` : `#${rank} ALL-TIME`}
    </Box>
  );
}

export type BackTheme = {
  /** Card edge, panel, text, and two accents with the text color on the first. */
  edge: string;
  paper: string;
  ink: string;
  accent: string;
  onAccent: string;
  accent2: string;
  heading: { fontFamily: string; fontWeight?: number; ratio: number; upper?: boolean };
  /** Printed in the header, such as a series name. */
  tag?: string;
  sideways?: boolean;
  /** List every All-Star season. */
  allStarYears?: boolean;
};

/** Makes a card back in a design's colors. */
export function makeBack(theme: BackTheme) {
  return function CardBack({ player }: { player: Player }) {
    const sections: Array<{ title: string; tiles: StatTile[] }> = [];
    if (player.hitting)
      sections.push({ title: "Career batting", tiles: buildHittingTiles(player.hitting, player.ranks?.hitting) });
    if (player.pitching)
      sections.push({ title: "Career pitching", tiles: buildPitchingTiles(player.pitching, player.ranks?.pitching) });
    const awards = buildAwardTiles(player.honors);
    const years = theme.allStarYears ? player.honors.allStarYears : [];
    const { heading } = theme;
    const name = heading.upper ? player.name.toUpperCase() : player.name;
    const width = theme.sideways ? 1120 : 800;
    const perRow = theme.sideways ? 6 : sections.length > 1 ? 4 : 3;
    const big = sections.length === 1 && !theme.sideways && years.length <= 6;

    return (
      <Box width="100%" height="100%" background={theme.edge} padding={24} fontFamily="Barlow" color={theme.ink}>
        <Box flex={1} flexDirection="column" background={theme.paper} border={`3px solid ${theme.accent}`}>
          <Box alignItems="center" justifyContent="space-between" background={theme.accent} color={theme.onAccent} padding="18px 26px">
            <Box flexDirection="column">
              <Box
                fontFamily={heading.fontFamily}
                fontWeight={heading.fontWeight}
                fontSize={fitText(name, width - 260, 62, heading.ratio)}
                lineHeight={1.1}
              >
                {name}
              </Box>
              <Box fontSize={27} fontWeight={600} marginTop={4}>
                {[positionName(player.position), player.mainTeam, player.years].filter(Boolean).join("  •  ")}
              </Box>
            </Box>
            <Box width={104} height={104} borderRadius={52} background="#fff" alignItems="center" justifyContent="center">
              <TeamLogo team={player.mainTeam} size={80} color={theme.accent2} />
            </Box>
          </Box>

          {theme.tag && (
            <Box justifyContent="center" background={theme.accent2} color="#fff" fontSize={24} fontWeight={800} letterSpacing={5} padding="6px 0">
              {theme.tag}
            </Box>
          )}

          <Box flex={1} flexDirection="column" justifyContent="space-around" padding="14px 26px">
            {sections.map((s) => (
              <Box key={s.title} flexDirection="column">
                <Heading color={theme.accent2} rule={theme.accent}>{s.title}</Heading>
                <Box flexWrap="wrap">
                  {s.tiles.map((t) => (
                    <Box
                      key={t.label}
                      width={`${100 / perRow}%`}
                      flexDirection="column"
                      alignItems="center"
                      padding={big ? "12px 0" : "5px 0"}
                    >
                      <Box fontSize={big ? 62 : 46} fontWeight={800} lineHeight={1}>{t.value}</Box>
                      <Box alignItems="center">
                        <Box fontSize={24} fontWeight={600} color={theme.accent2} letterSpacing={2}>{t.label}</Box>
                        {t.rank && (
                          <RankBadge rank={t.rank} background={theme.accent} color={theme.onAccent} size={17} short={perRow > 4} marginLeft={8} />
                        )}
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            ))}

            {awards.length > 0 && (
              <Box flexDirection="column">
                <Heading color={theme.accent2} rule={theme.accent}>Career honors</Heading>
                <Box flexWrap="wrap" justifyContent="center">
                  {awards.map((a) => (
                    <Box key={a.label} alignItems="baseline" margin="4px 16px">
                      <Box fontSize={40} fontWeight={800} marginRight={8} lineHeight={1.05}>{a.value}</Box>
                      <Box fontSize={27} fontWeight={600}>{a.label}</Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            )}

            {years.length > 0 && (
              <Box flexDirection="column">
                <Heading color={theme.accent2} rule={theme.accent}>All-Star seasons</Heading>
                <Box flexWrap="wrap" justifyContent="center">
                  {years.map((y) => (
                    <Box key={y} alignItems="center" margin="3px 10px" fontSize={years.length > 14 ? 28 : 34} fontWeight={800}>
                      <Star size={24} color={theme.accent2} marginRight={5} />
                      {y}
                    </Box>
                  ))}
                </Box>
              </Box>
            )}
          </Box>

          <Box justifyContent="center" background={theme.accent} color={theme.onAccent} fontSize={19} fontWeight={600} padding="7px 0">
            {CREDITS}
          </Box>
        </Box>
      </Box>
    );
  };
}

const CREDITS =
  "Data: MLB Stats API + Baseball-Reference  •  Photos: MLB / Wikimedia  •  Fan-made tribute";

function Heading({ children, color, rule }: { children: string; color: string; rule: string }) {
  return (
    <Box
      fontSize={28}
      fontWeight={800}
      letterSpacing={3}
      color={color}
      textTransform="uppercase"
      borderBottom={`3px solid ${rule}`}
      marginBottom={8}
    >
      {children}
    </Box>
  );
}
