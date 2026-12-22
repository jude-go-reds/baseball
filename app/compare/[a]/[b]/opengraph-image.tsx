import { ImageResponse } from "next/og";
import type { Player } from "@/lib/cards/types";
import { getPlayer } from "@/lib/players/getPlayer";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Two baseball players compared side by side";

const PAPER = "#fafaf7";
const NAVY = "#102a55";
const GOLD = "#d4af37";

export default async function OgImage({
  params,
}: {
  params: Promise<{ a: string; b: string }>;
}) {
  const { a, b } = await params;
  const [left, right] = await Promise.all([getPlayer(a), getPlayer(b)]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: NAVY,
          color: PAPER,
          fontFamily: "sans-serif",
        }}
      >
        {left && right ? (
          <div style={{ display: "flex", alignItems: "center" }}>
            <Side player={left} />
            <div style={{ display: "flex", fontSize: 72, fontWeight: 900, color: GOLD }}>
              VS
            </div>
            <Side player={right} />
          </div>
        ) : (
          <div style={{ display: "flex", fontSize: 48 }}>Players not found</div>
        )}
      </div>
    ),
    {
      ...size,
      headers: {
        "Cache-Control":
          "public, s-maxage=604800, stale-while-revalidate=2592000",
      },
    },
  );
}

function Side({ player }: { player: Player }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: 520,
        padding: "0 20px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 320,
          height: 320,
          borderRadius: 24,
          overflow: "hidden",
          border: `6px solid ${GOLD}`,
          background: "#2a2a2a",
          color: GOLD,
          fontSize: 28,
        }}
      >
        {player.photoUrl ? (
          <img
            src={player.photoUrl}
            alt=""
            width={320}
            height={320}
            style={{ width: 320, height: 320, objectFit: "cover" }}
          />
        ) : (
          "NO PHOTO"
        )}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          textAlign: "center",
          marginTop: 28,
          fontSize: 48,
          fontWeight: 800,
          lineHeight: 1.1,
        }}
      >
        {player.name}
      </div>
      <div style={{ display: "flex", marginTop: 12, fontSize: 28, opacity: 0.8 }}>
        {[player.position, player.years].filter(Boolean).join(", ")}
      </div>
    </div>
  );
}
