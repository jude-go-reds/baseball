import { ImageResponse } from "next/og";
import { CARD_HEIGHT, CARD_WIDTH, type CardSide } from "@/lib/cards/types";
import { parseStyle, renderCard } from "@/lib/cards/templates/registry";
import { embedPhoto } from "@/lib/photos/embed";
import { getPlayer } from "@/lib/players/getPlayer";

function parseSide(value: string | null): CardSide {
  return value === "back" ? "back" : "front";
}

export async function GET(
  request: Request,
  ctx: RouteContext<"/api/card/[id]">,
) {
  const { id } = await ctx.params;
  const player = await getPlayer(id);

  if (!player) {
    return new Response(`No player found for id "${id}"`, { status: 404 });
  }

  const url = new URL(request.url);
  const side = parseSide(url.searchParams.get("side"));
  const style = parseStyle(url.searchParams.get("style"));

  const photoUrl = side === "front" ? await embedPhoto(player.photoUrl) : null;
  // The photo may only be missing because its host was busy, so check again
  // soon. Backs don't show one.
  const maxAge = side === "front" && !photoUrl ? 3600 : 604800;

  return new ImageResponse(renderCard(style, side, { ...player, photoUrl }), {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    headers: {
      "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=2592000`,
      // Netlify's CDN keys by path only by default — without this header,
      // ?side=front and ?side=back collide on the same cache entry.
      "Netlify-Vary": "query=side|style",
    },
  });
}
