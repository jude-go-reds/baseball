import type { ReactElement } from "react";
import type { FontFamily } from "../fonts";
import { CARD_HEIGHT, CARD_WIDTH, type Player } from "../types";
import { ModernFront } from "./modern/front";
import { ModernBack } from "./modern/back";
import { VintageFront } from "./vintage/front";
import { VintageBack } from "./vintage/back";
import { MinimalistFront } from "./minimalist/front";
import { MinimalistBack } from "./minimalist/back";
import { Topps54Front } from "./topps54/front";
import { Topps54Back } from "./topps54/back";
import { Topps56Front } from "./topps56/front";
import { Topps56Back } from "./topps56/back";
import { Topps58Front } from "./topps58/front";
import { Topps58Back } from "./topps58/back";
import { Topps61Front } from "./topps61/front";
import { Topps61Back } from "./topps61/back";
import { Topps75Front } from "./topps75/front";
import { Topps75Back } from "./topps75/back";
import { Topps87Front } from "./topps87/front";
import { Topps87Back } from "./topps87/back";
import { Topps89Front } from "./topps89/front";
import { Topps89Back } from "./topps89/back";
import { Topps00Front } from "./topps00/front";
import { Topps00Back } from "./topps00/back";
import { Topps25Front } from "./topps25/front";
import { Topps25Back } from "./topps25/back";
import { GinterFront } from "./ginter/front";
import { GinterBack } from "./ginter/back";
import { StarStripesFront } from "./starstripes/front";
import { StarStripesBack } from "./starstripes/back";
import { StarGoldFront } from "./stargold/front";
import { StarGoldBack } from "./stargold/back";
import { StarClassicFront } from "./starclassic/front";
import { StarClassicBack } from "./starclassic/back";
import { StarLeagueFront } from "./starleague/front";
import { StarLeagueBack } from "./starleague/back";
import { AddedSignature } from "./signed";
import { type Style, isSignedByDefault } from "./styles";

export * from "./styles";

// `signature` only matters to fronts that draw their own.
type Renderer = (props: { player: Player; signature: boolean }) => ReactElement;

type Template = {
  front: Renderer;
  back: Renderer;
  /** Fonts to load. The first is used where a design doesn't name one. */
  fonts: readonly FontFamily[];
  /** The front shows a game photo. */
  action?: boolean;
};

const TEMPLATES: Record<Style, Template> = {
  modern: { front: ModernFront, back: ModernBack, fonts: ["Geist"] },
  vintage: { front: VintageFront, back: VintageBack, fonts: ["Geist"] },
  minimalist: { front: MinimalistFront, back: MinimalistBack, fonts: ["Geist"] },
  topps54: { front: Topps54Front, back: Topps54Back, fonts: ["Barlow", "Signature", "Script"], action: true },
  topps56: { front: Topps56Front, back: Topps56Back, fonts: ["Barlow", "Archivo", "Signature", "Script"], action: true },
  topps58: { front: Topps58Front, back: Topps58Back, fonts: ["Barlow", "OldStandard", "Script"] },
  topps61: { front: Topps61Front, back: Topps61Back, fonts: ["Barlow", "Archivo", "Script"] },
  topps75: { front: Topps75Front, back: Topps75Back, fonts: ["Barlow", "Archivo", "Signature", "Script"] },
  topps87: { front: Topps87Front, back: Topps87Back, fonts: ["Barlow", "Archivo", "Script"] },
  topps89: { front: Topps89Front, back: Topps89Back, fonts: ["Barlow", "Script"] },
  topps00: { front: Topps00Front, back: Topps00Back, fonts: ["Barlow", "Archivo", "Script"] },
  topps25: { front: Topps25Front, back: Topps25Back, fonts: ["Barlow", "Archivo", "Script"] },
  ginter: { front: GinterFront, back: GinterBack, fonts: ["Barlow", "OldStandard", "Script"] },
  starstripes: { front: StarStripesFront, back: StarStripesBack, fonts: ["Barlow", "Archivo", "Anton", "Script"] },
  stargold: { front: StarGoldFront, back: StarGoldBack, fonts: ["Barlow", "Anton", "Script"] },
  starclassic: { front: StarClassicFront, back: StarClassicBack, fonts: ["Barlow", "Archivo", "Script"] },
  starleague: { front: StarLeagueFront, back: StarLeagueBack, fonts: ["Barlow", "Archivo", "Anton", "Script"] },
};

export function getTemplate(style: Style): Template {
  return TEMPLATES[style];
}

export function cardFonts(style: Style, signature: boolean): FontFamily[] {
  const { fonts } = TEMPLATES[style];
  return [...new Set<FontFamily>([...fonts, ...(signature ? (["Signature"] as const) : [])])];
}

export function renderCard(
  style: Style,
  side: "front" | "back",
  player: Player,
  signature: boolean,
): ReactElement {
  const { front: Front, back: Back } = TEMPLATES[style];
  if (side === "back") return <Back player={player} signature={false} />;
  if (!signature || isSignedByDefault(style)) {
    return <Front player={player} signature={signature} />;
  }
  return (
    <div style={{ display: "flex", position: "relative", width: "100%", height: "100%" }}>
      <Front player={player} signature />
      <AddedSignature style={style} player={player} />
    </div>
  );
}

export function cardSize(sideways: boolean): { width: number; height: number } {
  return sideways
    ? { width: CARD_HEIGHT, height: CARD_WIDTH }
    : { width: CARD_WIDTH, height: CARD_HEIGHT };
}
