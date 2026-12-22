import { auth } from "@clerk/nextjs/server";
import { easternDate } from "@/lib/daily";
import { getBoard, getEntry, join, leave, recordGuesses, type Row } from "@/lib/guess/leaderboard";
import { checkNickname } from "@/lib/guess/nickname";
import { MAX_GUESSES } from "@/lib/guess/shared";

const NO_STORE = { headers: { "Cache-Control": "no-store" } };

export async function GET() {
  const { userId } = await auth();
  const [board, entry] = await Promise.all([
    getBoard(),
    userId ? getEntry(userId) : null,
  ]);
  // Account ids stay on the server; the page only learns which row is yours.
  const strip = (rows: Row[]) =>
    rows.map((r) => ({
      nickname: r.nickname,
      rank: r.rank,
      value: r.value,
      you: r.userId === userId,
    }));
  return Response.json(
    {
      today: strip(board.today),
      streaks: strip(board.streaks),
      nickname: entry?.nickname ?? null,
    },
    NO_STORE,
  );
}

/** Join the leaderboard, or change nickname. */
export async function PUT(request: Request) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });

  let body: { nickname?: unknown; guesses?: unknown } | null = null;
  try {
    body = await request.json();
  } catch {
    // Falls through to the nickname error below.
  }
  const check = checkNickname(body?.nickname);
  if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
  if (!(await join(userId, check.nickname))) {
    return Response.json({ error: "That nickname is taken." }, { status: 409 });
  }

  // Count today's game if it was played before joining.
  const guesses = Array.isArray(body?.guesses)
    ? body.guesses
        .filter((g): g is string => typeof g === "string" && /^\d{1,10}$/.test(g))
        .slice(0, MAX_GUESSES)
    : [];
  if (guesses.length > 0) {
    await recordGuesses(userId, easternDate(new Date()), guesses);
  }
  return Response.json({ ok: true }, NO_STORE);
}

/** Leave the leaderboard and delete the stored entry. */
export async function DELETE() {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  await leave(userId);
  return Response.json({ ok: true }, NO_STORE);
}
