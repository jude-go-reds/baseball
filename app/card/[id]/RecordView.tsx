"use client";

import { useEffect } from "react";
import { addRecentPlayer } from "@/lib/recentPlayers";

/** Remembers that this card was opened, so searches can favor the player. */
export function RecordView({ playerId }: { playerId: string }) {
  useEffect(() => addRecentPlayer(playerId), [playerId]);
  return null;
}
