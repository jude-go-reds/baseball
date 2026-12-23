// The card design and signature choice last picked for each player. Kept in
// this browser's localStorage; designs for favorited players also sync
// through `lib/favorites.ts`.

import { type Style, isStyle } from "@/lib/cards/templates/styles";

const MAX = 2000;

/** Remembers one value per player id, oldest first so old ones drop off. */
function createPlayerMemory<T extends string | boolean>(
  key: string,
  isValid: (value: unknown) => value is T,
) {
  // A Map keeps the order things were picked in, even for numeric ids.
  type Memory = ReadonlyMap<string, T>;
  const empty: Memory = new Map();
  const listeners = new Set<() => void>();
  let cachedRaw: string | null = null;
  let cached = empty;

  function read(): Memory {
    let raw: string | null;
    try {
      raw = window.localStorage.getItem(key);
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
              (e): e is [string, T] =>
                Array.isArray(e) && typeof e[0] === "string" && isValid(e[1]),
            ),
          )
        : empty;
    } catch {
      cached = empty;
    }
    return cached;
  }

  function save(next: Memory) {
    cached = next;
    try {
      const raw = JSON.stringify([...next]);
      window.localStorage.setItem(key, raw);
      cachedRaw = raw;
    } catch {
      // Quota or private mode: remembered until the page closes.
    }
    for (const cb of listeners) cb();
  }

  return {
    subscribe(cb: () => void): () => void {
      const onStorage = (e: StorageEvent) => {
        if (e.key === key) cb();
      };
      listeners.add(cb);
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener("storage", onStorage);
      };
    },
    get: (playerId: string): T | undefined => read().get(playerId),
    set(playerId: string, value: T) {
      const next = new Map(read());
      next.delete(playerId);
      next.set(playerId, value);
      for (const id of next.keys()) {
        if (next.size <= MAX) break;
        next.delete(id);
      }
      save(next);
    },
    clear: () => save(empty),
  };
}

export const cardStyles = createPlayerMemory<Style>("baseball-cards.cardStyles", isStyle);

export const cardSignatures = createPlayerMemory<boolean>(
  "baseball-cards.cardSignatures",
  (value): value is boolean => typeof value === "boolean",
);

export function clearCardChoices() {
  cardStyles.clear();
  cardSignatures.clear();
}
