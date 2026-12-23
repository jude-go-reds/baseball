import { ImageResponse } from "next/og";
import type { CardSide } from "@/lib/cards/types";
import {
  cardSize,
  getTemplate,
  isSideways,
  parseStyle,
  renderCard,
} from "@/lib/cards/templates/registry";
import { loadFonts } from "@/lib/cards/fonts";
import { loadCardPhotos } from "@/lib/photos/cardPhotos";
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
  const style = parseStyle(url.searchParams.get("style"), player.honors.allStar > 0);
  const { fonts, action = false } = getTemplate(style);

  const [photos, fontData] = await Promise.all([
    side === "front"
      ? loadCardPhotos(player.id, player.photoUrl, action)
      : { photoUrl: null, actionUrl: null },
    fonts ? loadFonts(fonts) : undefined,
  ]);
  // Backs don't show a photo. On fronts, a missing one may turn up later, and
  // one that failed to download should be tried again right away.
  let cache = "s-maxage=604800, stale-while-revalidate=2592000";
  if (side === "front" && !photos.photoUrl) {
    cache = player.photoUrl
      ? "s-maxage=60"
      : "s-maxage=3600, stale-while-revalidate=2592000";
  }

  return new ImageResponse(renderCard(style, side, { ...player, ...photos }), {
    ...cardSize(isSideways(style)),
    ...(fontData && { fonts: fontData }),
    headers: {
      "Cache-Control": `public, ${cache}`,
      // Netlify's CDN keys by path only by default — without this header,
      // ?side=front and ?side=back collide on the same cache entry.
      "Netlify-Vary": "query=side|style",
    },
  });
}
