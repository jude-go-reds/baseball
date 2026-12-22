"use client";

import { SignInButton, useAuth } from "@clerk/nextjs";
import { useCallback, useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { easternDate } from "@/lib/daily";
import { NICKNAME_MAX } from "@/lib/guess/nickname";
import { getProgress, getServerProgress, subscribe } from "@/lib/guess/progress";

type Row = { nickname: string; rank: number; value: number; you: boolean };
type Data = { today: Row[]; streaks: Row[]; nickname: string | null };

const BUTTON =
  "rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-900";
const LINK = "text-blue-600 hover:underline dark:text-blue-400";

async function fetchBoard(): Promise<Data> {
  const res = await fetch("/api/guess/leaderboard", { cache: "no-store" });
  if (!res.ok) throw new Error(`Leaderboard ${res.status}`);
  return (await res.json()) as Data;
}

export function Leaderboard() {
  const { isLoaded, isSignedIn } = useAuth();
  const progress = useSyncExternalStore(subscribe, getProgress, getServerProgress);
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const next = await fetchBoard();
      setData(next);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  // Reload after signing in or out, and when today's game finishes.
  useEffect(() => {
    if (!isLoaded) return;
    let cancelled = false;
    fetchBoard()
      .then((next) => {
        if (cancelled) return;
        setData(next);
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, progress.lastFinished]);

  async function send(init: RequestInit) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/guess/leaderboard", init);
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Something went wrong. Please try again.");
        return;
      }
      setEditing(false);
      await refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const daily = getProgress().daily;
    void send({
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nickname: new FormData(e.currentTarget).get("nickname"),
        // The server only counts these toward today's puzzle.
        guesses: daily?.puzzle === easternDate(new Date()) ? daily.guesses.map((g) => g.id) : [],
      }),
    });
  }

  const joined = Boolean(data?.nickname);

  return (
    <section className="flex w-full flex-col gap-4 border-t border-gray-200 pt-6 dark:border-gray-800">
      <h2 className="text-lg font-semibold">Leaderboard</h2>
      {failed && !data ? (
        <p className="text-sm">The leaderboard couldn&rsquo;t be loaded.</p>
      ) : !data ? (
        <p className="text-sm text-gray-500">Loading&hellip;</p>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2">
            <List
              title="Today"
              rows={data.today}
              unit={(n) => (n === 1 ? "1 guess" : `${n} guesses`)}
              empty="Nobody has solved it yet."
            />
            <List
              title="Current streaks"
              rows={data.streaks}
              unit={(n) => (n === 1 ? "1 day" : `${n} days`)}
              empty="No streaks yet."
            />
          </div>

          {!isSignedIn ? (
            <div className="flex flex-col items-center gap-2 text-sm">
              <p>Sign in to join the leaderboard.</p>
              <SignInButton mode="modal">
                <button type="button" className={BUTTON}>
                  Sign in
                </button>
              </SignInButton>
            </div>
          ) : joined && !editing ? (
            <p className="flex flex-wrap items-center justify-center gap-3 text-sm">
              <span>
                Playing as <strong>{data.nickname}</strong>
              </span>
              <button type="button" className={LINK} onClick={() => setEditing(true)}>
                Change nickname
              </button>
              <button
                type="button"
                className={LINK}
                disabled={busy}
                onClick={() => void send({ method: "DELETE" })}
              >
                Leave leaderboard
              </button>
            </p>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col items-center gap-2 text-sm">
              <label htmlFor="nickname">Nickname</label>
              <div className="flex flex-wrap justify-center gap-2">
                <input
                  id="nickname"
                  name="nickname"
                  required
                  minLength={2}
                  maxLength={NICKNAME_MAX}
                  autoComplete="off"
                  defaultValue={data.nickname ?? ""}
                  className="rounded-md border border-gray-300 bg-white px-3 py-2 text-base dark:border-gray-700 dark:bg-gray-900"
                />
                <button type="submit" disabled={busy} className={BUTTON}>
                  {joined ? "Save" : "Join the leaderboard"}
                </button>
                {joined && (
                  <button type="button" className={BUTTON} onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Your nickname, daily score and streak will be public. Your
                leaderboard streak starts when you join.
              </p>
            </form>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-400">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}

function List({
  title,
  rows,
  unit,
  empty,
}: {
  title: string;
  rows: Row[];
  unit: (n: number) => string;
  empty: string;
}) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">{empty}</p>
      ) : (
        <ol className="text-sm">
          {rows.map((r) => (
            <li
              key={r.nickname}
              className={`flex justify-between gap-3 border-t border-gray-200 py-1.5 dark:border-gray-800 ${
                r.you ? "font-bold" : ""
              }`}
            >
              <span className="truncate">
                {r.rank}. {r.nickname}
                {r.you && " (you)"}
              </span>
              <span className="shrink-0 tabular-nums">{unit(r.value)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
