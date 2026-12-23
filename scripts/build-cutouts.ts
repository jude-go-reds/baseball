// Finds the outline of the player in each MLB portrait and writes
// data/cutouts.json, so the 1956 card can lift the player off the background.
// Entries are [photo hash, SVG path]; the hash makes sure an outline is never
// used on a different photo.
//
// The tools are only needed here, so they aren't project dependencies:
//   ONNXRUNTIME_NODE_INSTALL=skip npm i --no-save onnxruntime-node sharp
//   curl -LO https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2net_human_seg.onnx
//   npx tsx scripts/build-cutouts.ts u2net_human_seg.onnx [player ids...]
//
// Players already in the file are skipped, so it can be stopped and resumed.

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import * as ort from "onnxruntime-node";
import sharp from "sharp";
import { CUTOUT_HEIGHT as H, CUTOUT_WIDTH as W, photoHash } from "../lib/photos/cutouts";
import { PLACEHOLDER_ETAGS, portraitUrl } from "../lib/photos/cardPhotos";

const OUT = join(process.cwd(), "data", "cutouts.json");
const SIZE = 320; // the model's input size
const DOWNLOADS = 6;

// Checked by eye and turned down: chewed edges, or background left in. These
// players keep their whole photo. Name one on the command line to try it again.
const REJECTED = new Set(
  `
  110071 110229 110278 110284 110385 110503 110524 110540 110550 110559
  110719 110763 111086 111378 111524 111730 112183 112297 112345 112369
  112487 112506 112557 113106 113112 113275 113352 113660 113686 113965
  114241 114367 114628 114935 114987 115137 115176 115255 115289 115390
  115394 115474 115697 115765 115778 115861 115988 116115 116151 116176
  116241 116350 116533 116593 116615 116723 116734 116888 116913 116972
  117132 117340 117617 117630 117857 117955 118120 118367 118422 118474
  118497 118554 118713 118724 119261 119374 119820 119843 119872 120054
  120069 120191 120225 120242 120404 120414 120616 120866 121089 121253
  121283 121569 121941 122329 122342 122666 122791 123072 123183 123203
  123213 123697 123784 123810 123825 123905 123921 124123 124692 124695
  136267 453568 460069 469686 492555 492560 571473 650067 672279 816489
  816563 816717 817006 817017 817055 817207 818471 818520 819145 819434
  819731 819764 819889 820313 820392 820607
  `.trim().split(/\s+/),
);

type Cutouts = Record<string, [hash: string, path: string]>;

/** How much each pixel looks like part of a person, 0-255, at W x H. */
async function findPerson(session: ort.InferenceSession, photo: Buffer) {
  const rgb = await sharp(photo)
    .toColourspace("srgb")
    .removeAlpha()
    .resize(SIZE, SIZE, { fit: "fill" })
    .raw()
    .toBuffer();
  const n = SIZE * SIZE;
  const channels = rgb.length / n;
  const input = new Float32Array(3 * n);
  const max = rgb.reduce((a, b) => Math.max(a, b), 1);
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) {
      const v = rgb[i * channels + Math.min(c, channels - 1)];
      input[c * n + i] = (v / max - mean[c]) / std[c];
    }
  }
  const result = await session.run({
    [session.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, SIZE, SIZE]),
  });
  const out = result[session.outputNames[0]].data as Float32Array;
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of out) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const mask = Buffer.from(out.map((v) => ((v - lo) / (hi - lo)) * 255));
  return sharp(mask, { raw: { width: SIZE, height: SIZE, channels: 1 } })
    .resize(W, H, { fit: "fill" })
    .blur(1.5)
    .extractChannel(0)
    .raw()
    .toBuffer();
}

const THRESHOLD = 110;

/** Keeps the biggest shape, without holes, on a grid with an empty edge. */
function solidShape(mask: Buffer) {
  const w = W + 2;
  const h = H + 2;
  const inside = new Uint8Array(w * h);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      inside[(y + 1) * w + x + 1] = mask[y * W + x] >= THRESHOLD ? 1 : 0;
    }
  }
  const seen = new Int32Array(w * h);
  const flood = (start: number, value: number, id: number) => {
    const stack = [start];
    seen[start] = id;
    let size = 0;
    while (stack.length) {
      const at = stack.pop()!;
      size++;
      const x = at % w;
      for (const next of [at - w, at + w, x > 0 ? at - 1 : -1, x < w - 1 ? at + 1 : -1]) {
        if (next < 0 || next >= w * h || seen[next] || inside[next] !== value) continue;
        seen[next] = id;
        stack.push(next);
      }
    }
    return size;
  };
  flood(0, 0, 1); // everything outside
  let best = 0;
  let bestSize = 0;
  for (let i = 0, id = 2; i < seen.length; i++) {
    if (!inside[i] || seen[i]) continue;
    const size = flood(i, 1, id);
    if (size > bestSize) [best, bestSize] = [id, size];
    id++;
  }
  // Re-flood from outside around the biggest shape only; what's left is it
  // plus its holes.
  for (let i = 0; i < seen.length; i++) inside[i] = seen[i] === best ? 1 : 0;
  seen.fill(0);
  flood(0, 0, 1);
  return { w, h, area: bestSize / (W * H), solid: (i: number) => seen[i] !== 1 };
}

type Point = [number, number];

/** Walks around the shape's edge, keeping the shape on the right. */
function trace({ w, h, solid }: ReturnType<typeof solidShape>): Point[] {
  const at = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && solid(y * w + x);
  let start = 0;
  while (!solid(start)) start++;
  const x0 = start % w;
  const y0 = Math.floor(start / w);
  let [x, y, dx, dy] = [x0, y0, 1, 0];
  const points: Point[] = [];
  do {
    points.push([x, y]);
    x += dx;
    y += dy;
    // The two pixels ahead, to the left and right of the way we're facing.
    const left = at(x + (dx + dy - 1) / 2, y + (dy - dx - 1) / 2);
    const right = at(x + (dx - dy - 1) / 2, y + (dy + dx - 1) / 2);
    if (left) [dx, dy] = [dy, -dx];
    else if (!right) [dx, dy] = [-dy, dx];
  } while (x !== x0 || y !== y0);
  return points;
}

/** Averages neighbors to remove pixel steps, leaving the photo's edges be. */
function smooth(points: Point[]): Point[] {
  const n = points.length;
  const R = 4;
  return points.map(([x, y], i) => {
    if (x <= 1 || y <= 1 || x >= W + 1 || y >= H + 1) return [x, y];
    let [sx, sy] = [0, 0];
    for (let k = -R; k <= R; k++) {
      const p = points[(i + k + n) % n];
      sx += p[0];
      sy += p[1];
    }
    return [sx / (2 * R + 1), sy / (2 * R + 1)];
  });
}

/** Drops points that sit within `tolerance` of a straight line. */
function simplify(points: Point[], tolerance: number): Point[] {
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack: Point[] = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = points[a];
    const [dx, dy] = [points[b][0] - ax, points[b][1] - ay];
    const len = Math.hypot(dx, dy);
    let far = 0;
    let index = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = [points[i][0] - ax, points[i][1] - ay];
      const d = len ? Math.abs(px * dy - py * dx) / len : Math.hypot(px, py);
      if (d > far) [far, index] = [d, i];
    }
    if (far > tolerance) {
      keep[index] = 1;
      stack.push([a, index], [index, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** An SVG path in W x H units, or null when no clear person was found. */
function outline(mask: Buffer): string | null {
  const shape = solidShape(mask);
  if (shape.area < 0.15 || shape.area > 0.92) return null;
  const points = simplify(smooth(trace(shape)), 0.7);
  return `M${points.map(([x, y]) => `${Math.round(x - 1)} ${Math.round(y - 1)}`).join("L")}Z`;
}

async function download(id: string): Promise<Buffer | null> {
  const res = await fetch(portraitUrl(id), {
    headers: { "User-Agent": "BaseballCardsApp/0.1 (build-cutouts)" },
    signal: AbortSignal.timeout(20_000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`photo ${res.status}`);
  if (PLACEHOLDER_ETAGS.has(res.headers.get("etag") ?? "")) return null;
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const [model, ...only] = process.argv.slice(2);
  if (!model) throw new Error("Usage: build-cutouts.ts <model.onnx> [player ids...]");
  const cutouts = JSON.parse(await readFile(OUT, "utf8").catch(() => "{}")) as Cutouts;
  const players = JSON.parse(
    await readFile(join(process.cwd(), "public", "players.json"), "utf8"),
  ) as { id: string; allStar?: number }[];
  // All-Stars first, so a run that's stopped early covers the best known.
  const ids = (
    only.length
      ? only
      : players.sort((a, b) => (b.allStar ?? 0) - (a.allStar ?? 0)).map((p) => p.id)
  ).filter((id) => only.length || (!cutouts[id] && !REJECTED.has(id)));

  const save = () => writeFile(OUT, `${JSON.stringify(cutouts).replaceAll('],"', '],\n"')}\n`);
  const session = await ort.InferenceSession.create(model, { intraOpNumThreads: 3 });
  const counts = { done: 0, noPhoto: 0, unclear: 0, failed: 0 };
  for (let i = 0; i < ids.length; i += DOWNLOADS) {
    const batch = ids.slice(i, i + DOWNLOADS);
    const photos = await Promise.allSettled(batch.map(download));
    for (const [j, result] of photos.entries()) {
      if (result.status === "rejected") counts.failed++;
      else if (!result.value) counts.noPhoto++;
      else {
        const path = outline(await findPerson(session, result.value));
        if (path) {
          cutouts[batch[j]] = [photoHash(result.value), path];
          counts.done++;
        } else counts.unclear++;
      }
    }
    if (i % (DOWNLOADS * 50) === 0) {
      await save();
      console.log(`${i + batch.length}/${ids.length}`, counts);
    }
  }
  await save();
  console.log("Finished", counts);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
