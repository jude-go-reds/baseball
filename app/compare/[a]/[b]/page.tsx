import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FlipCard } from "@/app/card/[id]/FlipCard";
import { ShareLinkButton } from "@/app/ShareLinkButton";
import { comparePlayers } from "@/lib/cards/compare";
import type { Player } from "@/lib/cards/types";
import { DEFAULT_STYLE } from "@/lib/cards/templates/registry";
import { getPlayer } from "@/lib/players/getPlayer";
import { getAll } from "@/lib/players/searchIndex";

type Props = { params: Promise<{ a: string; b: string }> };

const BETTER = "font-bold text-green-700 dark:text-green-400";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { a, b } = await params;
  const nameOf = (id: string) => getAll().find((p) => p.id === id)?.name;
  const [x, y] = [nameOf(a), nameOf(b)];
  return {
    title: x && y ? `${x} vs. ${y} — Stat Cards` : "Compare players — Stat Cards",
    // There are hundreds of millions of pairs; keep crawlers out of them.
    robots: { index: false, follow: false },
  };
}

export default async function ComparePage({ params }: Props) {
  const { a, b } = await params;
  if (a === b) redirect(`/compare?a=${encodeURIComponent(a)}`);

  const [left, right] = await Promise.all([getPlayer(a), getPlayer(b)]);
  if (!left || !right) notFound();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center gap-6 p-4 sm:p-8">
      <div className="flex items-center gap-3 text-sm">
        <Link href="/" className="text-blue-600 hover:underline dark:text-blue-400">
          &larr; Home
        </Link>
        <span className="text-gray-400">/</span>
        <Link href="/compare" className="text-blue-600 hover:underline dark:text-blue-400">
          Compare
        </Link>
      </div>

      <h1 className="text-center text-2xl font-bold sm:text-3xl">
        {left.name} vs. {right.name}
      </h1>

      <div className="grid w-full grid-cols-2 justify-items-center gap-3">
        <PlayerColumn player={left} other={right} />
        <PlayerColumn player={right} other={left} />
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Click a card to flip
      </p>

      {comparePlayers(left, right).map((section) => (
        <table key={section.title} className="w-full table-fixed text-center text-sm">
          <caption className="pb-2 text-base font-semibold">{section.title}</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">{left.name}</th>
              <th scope="col">Stat</th>
              <th scope="col">{right.name}</th>
            </tr>
          </thead>
          <tbody>
            {section.rows.map((row) => (
              <tr key={row.label} className="border-t border-gray-200 dark:border-gray-800">
                <td className={`py-2 tabular-nums ${row.better === "a" ? BETTER : ""}`}>
                  {row.a}
                  {row.better === "a" && <span className="sr-only"> (better)</span>}
                </td>
                <th scope="row" className="py-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                  {row.label}
                </th>
                <td className={`py-2 tabular-nums ${row.better === "b" ? BETTER : ""}`}>
                  {row.b}
                  {row.better === "b" && <span className="sr-only"> (better)</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}

      <ShareLinkButton
        path={`/compare/${left.id}/${right.id}`}
        title={`${left.name} vs. ${right.name} — Stat Cards`}
      />

      <p className="text-center text-xs text-gray-500 dark:text-gray-400">
        Stats: MLB Stats API and Baseball-Reference. Photos: MLB and Wikimedia
        Commons.
      </p>
    </main>
  );
}

function PlayerColumn({ player, other }: { player: Player; other: Player }) {
  return (
    <div className="flex flex-col items-center gap-3 text-sm">
      <FlipCard
        playerId={player.id}
        playerName={player.name}
        style={DEFAULT_STYLE}
        width="min(43vw, 320px)"
      />
      <Link
        href={`/compare?a=${other.id}`}
        aria-label={`Replace ${player.name}`}
        className="text-blue-600 hover:underline dark:text-blue-400"
      >
        Change player
      </Link>
    </div>
  );
}
