import type { Player } from "../types";
import { Signature } from "./shared";
import type { Style } from "./styles";

// Where a signature goes on designs that don't come with one, in card pixels.
// Each spot is low on the photo, clear of the logo and lettering.
type Spot = { left: number; bottom: number; width: number; size?: number; onPaper?: boolean };

const SPOTS: Partial<Record<Style, Spot>> = {
  modern: { left: 70, bottom: 190, width: 620 },
  vintage: { left: 80, bottom: 190, width: 610 },
  minimalist: { left: 150, bottom: 258, width: 500, size: 110, onPaper: true },
  topps58: { left: 70, bottom: 160, width: 460 },
  topps61: { left: 80, bottom: 200, width: 610 },
  topps87: { left: 90, bottom: 195, width: 590 },
  topps89: { left: 70, bottom: 170, width: 470 },
  topps00: { left: 230, bottom: 262, width: 480 },
  topps25: { left: 160, bottom: 200, width: 560 },
  ginter: { left: 150, bottom: 320, width: 500, onPaper: true },
  starstripes: { left: 185, bottom: 385, width: 420, size: 110 },
  stargold: { left: 125, bottom: 378, width: 440, size: 104 },
  starclassic: { left: 180, bottom: 268, width: 450, size: 116 },
  starleague: { left: 130, bottom: 330, width: 440 },
};

/** Adds a signature over a design that doesn't draw its own. */
export function AddedSignature({ style, player }: { style: Style; player: Player }) {
  const spot = SPOTS[style];
  if (!spot) return null;
  const { left, bottom, width, size = 132, onPaper = false } = spot;
  return (
    <Signature
      name={player.name}
      width={width}
      size={size}
      left={left}
      bottom={bottom}
      // White pen with a dark edge stays readable on light and dark photos.
      {...(onPaper
        ? { color: "#0f1f4d" }
        : {
            color: "#fff",
            textShadow:
              "0 0 3px rgba(0,0,0,0.9), 0 2px 5px rgba(0,0,0,0.8), 0 0 16px rgba(0,0,0,0.5)",
          })}
    />
  );
}
