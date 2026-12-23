import { readFile } from "node:fs/promises";
import { join } from "node:path";

// `ImageResponse` drops its built-in font once any are passed, so every
// design that uses these must set a `fontFamily` from this list.
const FILES = {
  /** The renderer's built-in font, for adding others next to it. */
  Geist: [["Geist.ttf", 400]],
  Anton: [["Anton.ttf", 400]],
  Archivo: [["ArchivoBlack.ttf", 400]],
  Barlow: [
    ["BarlowCondensed-SemiBold.ttf", 600],
    ["BarlowCondensed-ExtraBold.ttf", 800],
  ],
  Signature: [["Allura.ttf", 400]],
  Script: [["KaushanScript.ttf", 400]],
  OldStandard: [
    ["OldStandard.ttf", 400],
    ["OldStandard-Bold.ttf", 700],
  ],
} as const;

export type FontFamily = keyof typeof FILES;

const cache = new Map<string, Promise<Buffer>>();

function load(file: string): Promise<Buffer> {
  let data = cache.get(file);
  if (!data) {
    data = readFile(join(process.cwd(), "assets/fonts", file));
    data.catch(() => cache.delete(file));
    cache.set(file, data);
  }
  return data;
}

export function loadFonts(families: readonly FontFamily[]) {
  return Promise.all(
    families.flatMap((name) =>
      FILES[name].map(async ([file, weight]) => ({
        name,
        weight,
        style: "normal" as const,
        data: await load(file),
      })),
    ),
  );
}
