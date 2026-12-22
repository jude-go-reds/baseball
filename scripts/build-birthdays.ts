// Fetches birth dates for every player in public/players.json and writes
// data/birthdays.json, keyed by "MM-DD". Kept out of players.json because
// the browser downloads that file and only the server needs birthdays.
//
// Run with: `npm run build:birthdays`

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const BASE = "https://statsapi.mlb.com/api/v1";
const BATCH = 200;
const CONCURRENCY = 4;

type ApiPerson = { id: number; birthDate?: string };

async function fetchBatch(ids: string[]): Promise<ApiPerson[]> {
  const res = await fetch(
    `${BASE}/people?personIds=${ids.join(",")}&fields=people,id,birthDate`,
    { headers: { "User-Agent": "BaseballCardsApp/0.1 (build-birthdays)" } },
  );
  if (!res.ok) throw new Error(`MLB API ${res.status} for people batch`);
  const json = (await res.json()) as { people?: ApiPerson[] };
  return json.people ?? [];
}

async function main() {
  const index = join(process.cwd(), "public", "players.json");
  const players = JSON.parse(await readFile(index, "utf8")) as { id: string }[];
  const batches: string[][] = [];
  for (let i = 0; i < players.length; i += BATCH) {
    batches.push(players.slice(i, i + BATCH).map((p) => p.id));
  }

  // "MM-DD" -> [player id, birth year][]
  const byDay: Record<string, Array<[string, number]>> = {};
  let found = 0;
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < batches.length) {
        for (const p of await fetchBatch(batches[next++])) {
          const m = /^(\d{4})-(\d{2}-\d{2})$/.exec(p.birthDate ?? "");
          if (!m) continue;
          (byDay[m[2]] ??= []).push([String(p.id), Number(m[1])]);
          found++;
        }
      }
    }),
  );

  // Sort so rebuilding with the same data gives the same file.
  const sorted = Object.fromEntries(
    Object.keys(byDay)
      .sort()
      .map((day) => [
        day,
        byDay[day].sort((a, b) => Number(a[0]) - Number(b[0])),
      ]),
  );
  await writeFile(
    join(process.cwd(), "data", "birthdays.json"),
    JSON.stringify(sorted),
  );
  console.log(
    `Wrote ${found} of ${players.length} birthdays across ${Object.keys(sorted).length} days`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
