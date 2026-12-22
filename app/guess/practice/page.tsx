import type { Metadata } from "next";
import { connection } from "next/server";
import { GuessPage } from "../GuessPage";

export const metadata: Metadata = {
  title: "Guess the player: practice — Stat Cards",
};

export default async function PracticeGuessPage() {
  await connection(); // A new mystery player on every visit.
  return <GuessPage mode="practice" puzzle={`p-${crypto.randomUUID()}`} />;
}
