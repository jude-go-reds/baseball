// Players whose cards were opened lately, newest first. Kept in this
// browser's localStorage and never sent to the server.

const KEY = "baseball-cards.recentPlayers";
const MAX = 50;
const EMPTY: string[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: string[] = EMPTY;

export function getRecentPlayers(): string[] {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // Storage blocked: use what's in memory.
    return cached;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : EMPTY;
    cached = Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string").slice(0, MAX)
      : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

export const getRecentPlayersServerSnapshot = (): string[] => EMPTY;

export function subscribeRecentPlayers(cb: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) cb();
  };
  listeners.add(cb);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function save(ids: string[]) {
  cached = ids;
  try {
    const raw = JSON.stringify(ids);
    window.localStorage.setItem(KEY, raw);
    cachedRaw = raw;
  } catch {
    // Quota or private mode: remembered until the page closes.
  }
  for (const cb of listeners) cb();
}

export function addRecentPlayer(id: string) {
  const current = getRecentPlayers();
  if (current[0] === id) return;
  save([id, ...current.filter((x) => x !== id)].slice(0, MAX));
}

export function clearRecentPlayers() {
  save([]);
}
