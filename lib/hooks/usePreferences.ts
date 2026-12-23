"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  getFavorites,
  getFavoritesServerSnapshot,
  getFavoriteTeams,
  getFavoriteTeamsServerSnapshot,
  subscribeFavorites,
  subscribeFavoriteTeams,
} from "@/lib/favorites";
import {
  getRecentPlayers,
  getRecentPlayersServerSnapshot,
  subscribeRecentPlayers,
} from "@/lib/recentPlayers";
import type { Preferences } from "@/lib/search/rank";

/** What this visitor likes, for ordering search results. */
export function usePreferences(): Preferences {
  const players = useSyncExternalStore(
    subscribeFavorites,
    getFavorites,
    getFavoritesServerSnapshot,
  );
  const teams = useSyncExternalStore(
    subscribeFavoriteTeams,
    getFavoriteTeams,
    getFavoriteTeamsServerSnapshot,
  );
  const recent = useSyncExternalStore(
    subscribeRecentPlayers,
    getRecentPlayers,
    getRecentPlayersServerSnapshot,
  );
  return useMemo(
    () => ({
      players: new Set(players),
      teams: new Set(teams),
      recent: new Set(recent),
    }),
    [players, teams, recent],
  );
}
