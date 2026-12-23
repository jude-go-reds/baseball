// MLB's midfield endpoint serves a 240×240 PNG. For players with no real
// headshot it serves a generic placeholder of a fixed size — we use
// Content-Length to skip those and let Wikimedia try next.

const PLACEHOLDER_BYTES: ReadonlySet<number> = new Set([
  7423, // silhouette
  7176, // home plate, shown for active players since December 2, 2026
]);

export function mlbPhotoUrl(id: string): string {
  return `https://midfield.mlbstatic.com/v1/people/${id}/spots/240`;
}

export async function getMlbPhotoUrl(id: string): Promise<string | null> {
  const url = mlbPhotoUrl(id);
  try {
    const res = await fetch(url, {
      method: "HEAD",
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const len = Number(res.headers.get("content-length") ?? "0");
    if (PLACEHOLDER_BYTES.has(len)) return null;
    return url;
  } catch {
    return null;
  }
}
