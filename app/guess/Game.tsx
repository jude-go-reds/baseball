"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { FlipCard } from "@/app/card/[id]/FlipCard";
import { PlayerSearch, type SearchEntry } from "@/app/PlayerSearch";
import { ShareLinkButton } from "@/app/ShareLinkButton";
import {
  getProgress,
  recordResult,
  saveDailyGuesses,
  type Achievement,
  type Guess,
} from "@/lib/guess/progress";
import { isWellKnown, MAX_GUESSES, type Round } from "@/lib/guess/shared";

type Props = { initialRound: Round; mode: "daily" | "practice" };

const BUTTON =
  "rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-900";

async function fetchRound(puzzle: string, guesses: Guess[]): Promise<Round> {
  const res = await fetch(`/api/guess/${puzzle}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ guesses: guesses.map((g) => g.id) }),
  });
  if (!res.ok) throw new Error(`Guess API ${res.status}`);
  return (await res.json()) as Round;
}

export function Game({ initialRound, mode }: Props) {
  const [round, setRound] = useState(initialRound);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [unlocked, setUnlocked] = useState<Achievement[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const daily = mode === "daily";

  const show = useCallback(
    (next: Round, made: Guess[]) => {
      setRound(next);
      setGuesses(made);
      if (next.status !== "playing" && next.answer) {
        setUnlocked(
          recordResult({
            puzzle: next.puzzle,
            daily,
            won: next.status === "won",
            guessCount: made.length,
            answer: next.answer,
          }),
        );
      }
    },
    [daily],
  );

  // Pick up today's game where this browser left it.
  useEffect(() => {
    const saved = getProgress().daily;
    if (!daily || saved?.puzzle !== initialRound.puzzle || !saved.guesses.length) {
      return;
    }
    let cancelled = false;
    fetchRound(saved.puzzle, saved.guesses)
      .then((next) => {
        if (!cancelled) show(next, saved.guesses);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [daily, initialRound.puzzle, show]);

  async function load(puzzle: string, made: Guess[]) {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const next = await fetchRound(puzzle, made);
      if (daily) saveDailyGuesses(puzzle, made);
      setUnlocked([]);
      show(next, made);
    } catch {
      // The guess isn't used up; the player can simply try again.
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  function guess(entry: SearchEntry) {
    // Another tab may have moved today's game on; build on its guesses.
    const saved = daily ? getProgress().daily : null;
    const base = saved?.puzzle === round.puzzle ? saved.guesses : guesses;
    if (base.length >= MAX_GUESSES || base.some((g) => g.id === entry.id)) {
      void load(round.puzzle, base);
      return;
    }
    void load(round.puzzle, [...base, { id: entry.id, name: entry.name }]);
  }

  const canGuess = useCallback(
    (p: SearchEntry) => isWellKnown(p) && !guesses.some((g) => g.id === p.id),
    [guesses],
  );

  const won = round.status === "won";
  const score = won ? `Got it in ${guesses.length} of ${MAX_GUESSES}` : "Stumped";
  const squares =
    "\u{1F7E5}".repeat(won ? guesses.length - 1 : guesses.length) +
    (won ? "\u{1F7E9}" : "");

  return (
    <div className="flex w-full flex-col items-center gap-6">
      {round.stats.map((s) => (
        <section key={s.title} className="w-full">
          <h2 className="mb-2 text-base font-semibold">{s.title}</h2>
          <dl className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {s.tiles.map((t) => (
              <div
                key={t.label}
                className="flex flex-col-reverse rounded-md border border-gray-200 p-2 dark:border-gray-800"
              >
                <dt className="text-xs text-gray-500 dark:text-gray-400">{t.label}</dt>
                <dd className="font-semibold tabular-nums">{t.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      {round.hints.length > 0 && (
        <section className="w-full text-left">
          <h2 className="mb-2 text-center text-base font-semibold">Hints</h2>
          <dl className="flex flex-col gap-2 text-sm">
            {round.hints.map((h) => (
              <div key={h.label} className="flex gap-3">
                <dt className="w-20 shrink-0 text-gray-500 dark:text-gray-400">{h.label}</dt>
                <dd className="font-medium">
                  {"photo" in h ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={h.photo}
                      alt="Very blurry photo of the mystery player"
                      width={160}
                      height={160}
                      className="rounded-md"
                    />
                  ) : (
                    h.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {guesses.length > 0 && (
        <ol aria-label="Your guesses" className="flex flex-wrap justify-center gap-2 text-sm">
          {guesses.map((g) => {
            const right = g.id === round.answer?.id;
            return (
              <li
                key={g.id}
                className={`rounded-md border px-3 py-1 ${
                  right
                    ? "border-green-600 text-green-700 dark:text-green-400"
                    : "border-gray-300 text-gray-500 line-through dark:border-gray-700 dark:text-gray-400"
                }`}
              >
                {g.name}
                <span className="sr-only">{right ? " (correct)" : " (wrong)"}</span>
              </li>
            );
          })}
        </ol>
      )}

      <p role="status" className="text-sm text-gray-600 dark:text-gray-300">
        {failed
          ? "Something went wrong. That didn't use up a guess, so please try again."
          : round.status === "playing"
            ? `Guess ${guesses.length + 1} of ${MAX_GUESSES}`
            : won
              ? `${score}!`
              : `Out of guesses. It was ${round.answer?.name}.`}
      </p>

      {round.status === "playing" ? (
        // Not personalized: the order shouldn't look like a hint.
        <PlayerSearch onSelect={guess} filter={canGuess} personalized={false} />
      ) : (
        round.answer && (
          <div className="flex flex-col items-center gap-4">
            <h2 className="text-2xl font-bold">{round.answer.name}</h2>
            {unlocked.length > 0 && (
              <p className="rounded-md border border-amber-400 bg-amber-50 px-4 py-2 text-sm dark:border-amber-700 dark:bg-amber-950">
                Achievement earned:{" "}
                <strong>{unlocked.map((a) => a.title).join(", ")}</strong>
              </p>
            )}
            <FlipCard
              playerId={round.answer.id}
              playerName={round.answer.name}
              style="modern"
              width="min(70vw, 280px)"
            />
            <div className="flex flex-wrap justify-center gap-3">
              {daily && (
                <ShareLinkButton
                  path="/guess"
                  title="Guess the player — Stat Cards"
                  text={`Guess the player ${round.puzzle}\n${squares}\n${score}`}
                  label="Share result"
                />
              )}
              <Link href={`/card/${round.answer.id}`} className={BUTTON}>
                View player
              </Link>
              {daily ? (
                <Link href="/guess/practice" className={BUTTON}>
                  Practice
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void load(`p-${Math.random().toString(36).slice(2).padEnd(10, "0")}`, [])}
                  className={BUTTON}
                >
                  New player
                </button>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
