import Link from "next/link";
import { easternDate } from "@/lib/daily";
import { playRound } from "@/lib/guess/round";
import { Game } from "./Game";
import { Leaderboard } from "./Leaderboard";
import { ProgressPanel } from "./ProgressPanel";

export async function GuessPage({
  mode,
  puzzle,
}: {
  mode: "daily" | "practice";
  puzzle: string;
}) {
  const round = await playRound(puzzle, []);
  const daily = mode === "daily";

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center gap-6 p-4 text-center sm:p-8">
      <div className="flex items-center gap-3 text-sm">
        <Link href="/" className="text-blue-600 hover:underline dark:text-blue-400">
          &larr; Home
        </Link>
        <span className="text-gray-400">/</span>
        <Link
          href={daily ? "/guess/practice" : "/guess"}
          className="text-blue-600 hover:underline dark:text-blue-400"
        >
          {daily ? "Practice rounds" : "Today\u2019s puzzle"}
        </Link>
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold sm:text-4xl">Guess the player</h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {daily
            ? "One mystery player a day, the same for everyone."
            : "Practice rounds don\u2019t affect your streak."}{" "}
          Each wrong guess gives you a hint.
        </p>
      </div>
      {round ? (
        <Game key={puzzle} initialRound={round} mode={mode} />
      ) : (
        <p>The stats couldn&rsquo;t be loaded. Please try again in a minute.</p>
      )}
      <Leaderboard />
      <ProgressPanel today={easternDate(new Date())} />
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Stats: MLB Stats API and Baseball-Reference. Photos: MLB and Wikimedia
        Commons.
      </p>
    </main>
  );
}
