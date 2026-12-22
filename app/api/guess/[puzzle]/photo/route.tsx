import { ImageResponse } from "next/og";
import { answerId } from "@/lib/guess/round";
import { getPlayer } from "@/lib/players/getPlayer";

// Rendered this small, the photo turns into a blur when the page scales it
// up, and there is no sharp version to find in the browser's dev tools.
const PIXELS = 18;

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/guess/[puzzle]/photo">,
) {
  const { puzzle } = await ctx.params;
  const id = answerId(puzzle);
  const player = id ? await getPlayer(id) : null;
  if (!player?.photoUrl) return new Response("Not found", { status: 404 });

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#888" }}>
        <img
          src={player.photoUrl}
          alt=""
          width={PIXELS}
          height={PIXELS}
          style={{ width: PIXELS, height: PIXELS, objectFit: "cover" }}
        />
      </div>
    ),
    {
      width: PIXELS,
      height: PIXELS,
      headers: { "Cache-Control": "public, s-maxage=86400" },
    },
  );
}
