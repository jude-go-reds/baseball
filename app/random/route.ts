import { getRandomPlayer } from "@/lib/players/searchIndex";

export const dynamic = "force-dynamic";

export async function GET() {
  // Built by hand rather than with redirect() so we can set no-store:
  // a cached redirect would send everyone to the same player.
  return new Response(null, {
    status: 307,
    headers: {
      // Marked so the visit isn't counted as interest in the player.
      Location: `/card/${getRandomPlayer().id}?surprise=1`,
      "Cache-Control": "no-store",
    },
  });
}
