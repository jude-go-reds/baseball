import { auth } from "@clerk/nextjs/server";
import { recordGuesses } from "@/lib/guess/leaderboard";
import { answerId, playRound } from "@/lib/guess/round";
import { MAX_GUESSES } from "@/lib/guess/shared";

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/guess/[puzzle]">,
) {
  const { puzzle } = await ctx.params;
  if (!answerId(puzzle)) {
    return Response.json({ error: "Unknown puzzle" }, { status: 404 });
  }

  let guesses: unknown;
  try {
    guesses = ((await request.json()) as { guesses?: unknown } | null)?.guesses;
  } catch {
    guesses = null;
  }
  if (
    !Array.isArray(guesses) ||
    guesses.length > MAX_GUESSES ||
    !guesses.every((g): g is string => typeof g === "string" && /^\d{1,10}$/.test(g))
  ) {
    return Response.json({ error: "Invalid guesses" }, { status: 400 });
  }

  const round = await playRound(puzzle, guesses);
  if (!round) {
    return Response.json({ error: "Stats unavailable" }, { status: 503 });
  }

  if (guesses.length > 0 && !puzzle.startsWith("p-")) {
    try {
      const { userId } = await auth();
      if (userId) await recordGuesses(userId, puzzle, guesses);
    } catch (err) {
      // The leaderboard is a bonus; never fail someone's game over it.
      console.error("Leaderboard update failed", err);
    }
  }
  return Response.json(round, { headers: { "Cache-Control": "no-store" } });
}
