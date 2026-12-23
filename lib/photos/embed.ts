import { UA } from "./wikimedia";

const TIMEOUT_MS = 6000;

/**
 * Downloads a photo for use inside `ImageResponse`. Given a plain URL, the
 * renderer leaves a blank hole when the download fails; doing it here lets
 * cards fall back to "no photo" instead.
 */
export async function embedPhoto(
  url: string | null,
  /** ETags of images that only mean "no photo". */
  placeholders?: ReadonlySet<string>,
): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 86400 },
    });
    const type = res.headers.get("content-type")?.split(";")[0] ?? "";
    if (!res.ok || !/^image\/(png|jpeg)$/.test(type)) return null;
    if (placeholders?.has(res.headers.get("etag") ?? "")) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}
