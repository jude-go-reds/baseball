// The card design last picked for each player. Kept in this browser's
// localStorage; designs for favorited players also sync through
// `lib/favorites.ts`.

import { type Style, isStyle } from "@/lib/cards/templates/styles";

const KEY = "baseball-cards.cardStyles";
const MAX = 2000;

// Oldest pick first. A Map keeps that order even for numeric ids.
type StyleMap = ReadonlyMap<string, Style>;
const EMPTY: StyleMap = new Map();

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: StyleMap = EMPTY;

function read(): StyleMap {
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
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cached = Array.isArray(parsed)
      ? new Map(
          parsed.filter(
            (e): e is [string, Style] =>
              Array.isArray(e) && typeof e[0] === "string" && isStyle(e[1]),
          ),
        )
      : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function save(next: StyleMap) {
  cached = next;
  try {
    const raw = JSON.stringify([...next]);
    window.localStorage.setItem(KEY, raw);
    cachedRaw = raw;
  } catch {
    // Quota or private mode: remembered until the page closes.
  }
  for (const cb of listeners) cb();
}

export function subscribeCardStyles(cb: () => void): () => void {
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

export function getCardStyle(playerId: string): Style | undefined {
  return read().get(playerId);
}

export function setCardStyle(playerId: string, style: Style) {
  const next = new Map(read());
  next.delete(playerId);
  next.set(playerId, style);
  for (const id of next.keys()) {
    if (next.size <= MAX) break;
    next.delete(id);
  }
  save(next);
}

export function clearCardStyles() {
  save(EMPTY);
}
