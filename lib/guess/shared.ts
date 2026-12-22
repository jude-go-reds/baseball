// Types and rules shared by the server and the browser. Nothing here
// reveals which player a puzzle is about.

export const MAX_GUESSES = 6;

export type Hint = { label: string; value: string } | { label: string; photo: string };

export type Answer = {
  id: string;
  name: string;
  position: string;
  years: string;
  hofYear: number | null;
};

export type Round = {
  puzzle: string;
  status: "playing" | "won" | "lost";
  stats: Array<{ title: string; tiles: Array<{ label: string; value: string }> }>;
  hints: Hint[];
  /** Only present once the game is over. */
  answer: Answer | null;
};

/** Players fans could plausibly guess: Hall of Famers and strong careers. */
export function isWellKnown(p: {
  years: string;
  avg?: string;
  era?: string;
  hofYear?: number;
  warBat?: number;
  warPit?: number;
}): boolean {
  const hasCareer = Boolean(p.years) && (p.avg !== undefined || p.era !== undefined);
  return (
    hasCareer &&
    (p.hofYear !== undefined || (p.warBat ?? 0) + (p.warPit ?? 0) >= 20)
  );
}
