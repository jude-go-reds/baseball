import Image from "next/image";
import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { PlayerSearch } from "./PlayerSearch";
import { InstallButton } from "./InstallButton";
import { HolidayToast } from "./HolidayToast";
import { CardOfTheDay } from "./CardOfTheDay";

const NAV_BUTTON =
  "rounded-md border border-gray-300 px-5 py-2.5 text-base font-medium hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4 text-center sm:p-8">
      <HolidayToast />
      <h1 className="text-4xl font-bold sm:text-5xl">Stat Cards</h1>
      <p className="max-w-md text-base text-gray-600 dark:text-gray-300">
        Type a player name to generate a shareable card. Every MLB player from
        1876 to today.
      </p>

      <PlayerSearch />

      <div className="flex flex-wrap items-center justify-center gap-3">
        {/* Plain <a>: a <Link> could prefetch /random and reuse its redirect. */}
        <a href="/random" className={NAV_BUTTON}>
          Surprise me
        </a>
        <Link href="/compare" className={NAV_BUTTON}>
          Compare
        </Link>
        <Link href="/guess" className={NAV_BUTTON}>
          Guess the player
        </Link>
        <Link href="/browse" className={NAV_BUTTON}>
          Browse galleries
        </Link>
        <Link href="/library" className={NAV_BUTTON}>
          Library
        </Link>
        <Link href="/collections" className={NAV_BUTTON}>
          Collections
        </Link>
        <Show when="signed-in">
          <Link href="/lineups" className={NAV_BUTTON}>
            Lineups
          </Link>
        </Show>
      </div>

      <CardOfTheDay />

      <InstallButton />

      <div className="mt-4 flex flex-col items-center gap-2">
        <Image
          src="/qr.png"
          alt="QR code linking to statcards.huff.fyi"
          width={160}
          height={160}
          className="rounded-md border border-gray-200 bg-white p-2 dark:border-gray-700"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Show this to youre friends so they can have the app too
        </p>
      </div>
    </main>
  );
}
