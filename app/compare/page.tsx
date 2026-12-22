import type { Metadata } from "next";
import Link from "next/link";
import { PlayerSearch } from "@/app/PlayerSearch";
import { getAll } from "@/lib/players/searchIndex";

export const metadata: Metadata = { title: "Compare players — Stat Cards" };

export default async function ComparePickerPage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string | string[] }>;
}) {
  const { a } = await searchParams;
  const first =
    typeof a === "string" ? getAll().find((p) => p.id === a) : undefined;

  return (
    <main className="flex flex-1 flex-col items-center gap-6 p-4 pt-12 text-center sm:p-8 sm:pt-16">
      <Link href="/" className="text-sm text-blue-600 hover:underline dark:text-blue-400">
        &larr; Home
      </Link>
      <h1 className="text-3xl font-bold sm:text-4xl">Compare players</h1>
      <p className="text-base text-gray-600 dark:text-gray-300">
        {first ? (
          <>
            Compare <strong>{first.name}</strong> with&hellip;
          </>
        ) : (
          "Pick the first player."
        )}
      </p>
      {/* The key gives the second step a fresh, empty search box. */}
      <PlayerSearch
        key={first?.id ?? "first"}
        hrefPrefix={first ? `/compare/${first.id}/` : "/compare?a="}
        excludeId={first?.id}
      />
      {first && (
        <Link href="/compare" className="text-sm text-blue-600 hover:underline dark:text-blue-400">
          Start over
        </Link>
      )}
    </main>
  );
}
