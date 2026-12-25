import Link from "next/link";
import { connection } from "next/server";
import { getCardOfTheDay } from "@/lib/players/cardOfTheDay";

export async function CardOfTheDay() {
  // Depends on today's date, so never prerender it at build time.
  await connection();
  const pick = getCardOfTheDay(new Date());
  if (!pick) return null;
  const { player, birthYear } = pick;

  return (
    <section className="flex flex-col items-center gap-3">
      <h2 className="text-xl font-semibold">Reds card of the day</h2>
      <Link href={`/card/${player.id}`} className="flex flex-col items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/card/${player.id}?style=modern&side=front`}
          alt={`${player.name} baseball card`}
          width={240}
          height={336}
          className="rounded-xl shadow-lg"
        />
        <span className="text-sm text-gray-600 dark:text-gray-300">
          {player.name}
          {birthYear !== null && `, born on this day in ${birthYear}`}
        </span>
      </Link>
    </section>
  );
}
