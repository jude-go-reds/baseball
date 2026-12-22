import type { Metadata } from "next";
import { connection } from "next/server";
import { easternDate } from "@/lib/daily";
import { GuessPage } from "./GuessPage";

export const metadata: Metadata = { title: "Guess the player — Stat Cards" };

export default async function DailyGuessPage() {
  await connection(); // Today's puzzle, not the build day's.
  return <GuessPage mode="daily" puzzle={easternDate(new Date())} />;
}
