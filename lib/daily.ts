// Helpers for features that change once a day for everyone.

/** FNV-1a with a final mix: a stable pseudo-random number per string. */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  return (h ^ (h >>> 13)) >>> 0;
}

/** "YYYY-MM-DD" in US Eastern, whatever the server's time zone. */
export function easternDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Whole days since 1970 for a "YYYY-MM-DD" date. */
export function dayNumber(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
}

/** True when `earlier` is the calendar day right before `date`. */
export function isDayBefore(earlier: string | null, date: string): boolean {
  return earlier !== null && dayNumber(date) - dayNumber(earlier) === 1;
}
