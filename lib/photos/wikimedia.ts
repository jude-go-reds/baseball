// Wikipedia/Wikimedia fallback for players whose MLB headshot is a
// generic placeholder. Hits the page-summary REST endpoint, which returns a
// `thumbnail.source` URL when the article has a lead image.

export const UA = "BaseballCardsApp/0.1 (https://baseball-beta-sepia.vercel.app)";

type WikiSummary = {
  thumbnail?: { source?: string; width?: number; height?: number };
  originalimage?: { source?: string };
  type?: string;
  description?: string;
  extract?: string;
};

function pageTitle(name: string): string {
  return encodeURIComponent(name.trim().replace(/\s+/g, "_"));
}

// Returned URLs flow into <img src> inside next/og where they're fetched
// server-side. The Wikipedia REST API's thumbnail.source is "almost always"
// a wikimedia.org image host, but a malicious or vandalized page summary could
// return any URL. Allowlist hosts to neutralize that as an SSRF vector.
const ALLOWED_HOSTS = new Set([
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "commons.wikimedia.org",
]);

function isAllowedPhotoUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && ALLOWED_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

async function fetchSummary(title: string): Promise<WikiSummary | null> {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${pageTitle(title)}`;
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    next: { revalidate: 86400 },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Wikipedia summary ${res.status}`);
  return (await res.json()) as WikiSummary;
}

type SearchPage = WikiSummary & { title: string; index: number };

async function searchArticles(query: string): Promise<SearchPage[]> {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: query,
    gsrlimit: "5",
    prop: "pageimages|description",
    piprop: "thumbnail",
    pithumbsize: "330",
    format: "json",
    formatversion: "2",
  });
  const res = await fetch(`https://en.wikipedia.org/w/api.php?${params}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    next: { revalidate: 86400 },
  });
  if (!res.ok) throw new Error(`Wikipedia search ${res.status}`);
  const data = (await res.json()) as { query?: { pages?: SearchPage[] } };
  return (data.query?.pages ?? []).sort((a, b) => a.index - b.index);
}

// Many players share a name with someone else, often another player, so check
// that the article is about a baseball person born in the right year.
// Descriptions look like "American baseball player (born 1991)" or
// "American baseball player (1895-1948)". Old birth years can be off by one.
function isSamePlayer(data: WikiSummary, birthYear: number | null): boolean {
  if (data.type === "disambiguation") return false;
  if (!/baseball/i.test(`${data.description ?? ""} ${data.extract ?? ""}`)) return false;
  const year = data.description?.match(/\b(1[89]\d\d|20\d\d)\b/)?.[1];
  return !year || !birthYear || Math.abs(Number(year) - birthYear) <= 1;
}

/** Compares names without accents, case or a trailing "(pitcher)". */
function plainName(s: string): string {
  return s
    .replace(/\s*\(.*\)$/, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function photoOf(data: WikiSummary): string | null {
  const url = data.thumbnail?.source ?? data.originalimage?.source ?? null;
  return url && isAllowedPhotoUrl(url) ? url : null;
}

/** Throws when Wikipedia can't answer, so callers don't cache "no photo". */
export async function getWikimediaPhotoUrl(
  playerName: string,
  birthYear: number | null,
): Promise<string | null> {
  const direct = await fetchSummary(playerName);
  if (direct && isSamePlayer(direct, birthYear)) return photoOf(direct);

  // Titles vary: "(baseball)", "(third baseman)", "(pitcher, born 1895)".
  const found = (
    await searchArticles(`${playerName} baseball ${birthYear ?? "player"}`)
  ).find(
    (page) =>
      plainName(page.title) === plainName(playerName) &&
      isSamePlayer(page, birthYear),
  );
  return found ? photoOf(found) : null;
}
