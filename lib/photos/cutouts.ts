import { createHash } from "node:crypto";
import data from "@/data/cutouts.json";

// Outlines made by scripts/build-cutouts.ts, in a space this size.
export const CUTOUT_WIDTH = 500;
export const CUTOUT_HEIGHT = 750;

const CUTOUTS = data as unknown as Record<string, [hash: string, path: string]>;

export function photoHash(photo: Buffer): string {
  return createHash("sha1").update(photo).digest("hex").slice(0, 8);
}

/** The player's outline, if there's one made from exactly this photo. */
export function findCutout(id: string, photoDataUrl: string | null): string | null {
  const entry = CUTOUTS[id];
  if (!entry || !photoDataUrl) return null;
  const photo = Buffer.from(photoDataUrl.slice(photoDataUrl.indexOf(",") + 1), "base64");
  return photoHash(photo) === entry[0] ? entry[1] : null;
}
