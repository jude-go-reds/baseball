"use client";

import { useSyncExternalStore } from "react";
import {
  ACHIEVEMENTS,
  currentStreak,
  getProgress,
  getServerProgress,
  subscribe,
} from "@/lib/guess/progress";

export function ProgressPanel({ today }: { today: string }) {
  const p = useSyncExternalStore(subscribe, getProgress, getServerProgress);
  const totals = [
    { label: "Played", value: p.played },
    { label: "Won", value: p.won },
    { label: "Streak", value: currentStreak(p, today) },
    { label: "Best streak", value: p.bestStreak },
  ];

  return (
    <section className="flex w-full flex-col gap-4 border-t border-gray-200 pt-6 dark:border-gray-800">
      <h2 className="text-lg font-semibold">Your daily record</h2>
      <dl className="grid grid-cols-4 gap-2 text-center">
        {totals.map((t) => (
          <div key={t.label} className="flex flex-col-reverse">
            <dt className="text-xs text-gray-500 dark:text-gray-400">{t.label}</dt>
            <dd className="text-2xl font-bold tabular-nums">{t.value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="text-lg font-semibold">
        Achievements ({p.achievements.length} of {ACHIEVEMENTS.length})
      </h2>
      <ul className="grid gap-2 text-left text-sm sm:grid-cols-2">
        {ACHIEVEMENTS.map((a) => {
          const earned = p.achievements.includes(a.id);
          return (
            <li
              key={a.id}
              className={`rounded-md border p-3 ${
                earned
                  ? "border-amber-400 bg-amber-50 dark:border-amber-700 dark:bg-amber-950"
                  : "border-gray-200 text-gray-500 dark:border-gray-800 dark:text-gray-400"
              }`}
            >
              <span className="font-semibold">
                {a.title}
                {earned && <span className="font-normal"> (earned)</span>}
              </span>
              <br />
              {a.description}
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Saved on this device only.
      </p>
    </section>
  );
}
