import Link from "next/link";
import { notFound } from "next/navigation";
import { canUseStyle, isStyle, parseSignature } from "@/lib/cards/templates/styles";
import { getPlayer } from "@/lib/players/getPlayer";
import { CardViewer } from "./CardViewer";
import { RecordView } from "./RecordView";

export default async function CardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ style?: string; signature?: string; surprise?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;

  const player = await getPlayer(id);
  if (!player) notFound();

  const isAllStar = player.honors.allStar > 0;
  const linkStyle =
    isStyle(sp.style) && canUseStyle(sp.style, isAllStar) ? sp.style : null;

  return (
    <main className="flex flex-1 flex-col items-center gap-6 p-4 sm:p-8">
      {/* "Surprise me" visits don't say anything about what someone likes. */}
      {!sp.surprise && <RecordView playerId={player.id} />}
      <div className="flex items-center gap-3 text-sm">
        <Link href="/" className="text-blue-600 hover:underline dark:text-blue-400">
          &larr; Home
        </Link>
        <span className="text-gray-400">/</span>
        <span className="font-medium">{player.name}</span>
      </div>

      <CardViewer
        key={player.id}
        playerId={player.id}
        playerName={player.name}
        isAllStar={isAllStar}
        linkStyle={linkStyle}
        linkSignature={parseSignature(sp.signature)}
      />
    </main>
  );
}
