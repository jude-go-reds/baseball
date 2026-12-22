export const NICKNAME_MAX = 20;

// A basic filter, not a complete one. BLOCKED matches anywhere, even with
// digits or punctuation mixed in; BLOCKED_WORDS only matches whole words,
// because those letters also turn up inside innocent names.
const BLOCKED =
  /fuck|shit|cunt|bitch|nigg|fagg|whore|penis|vagina|porn|hitler|asshole|bastard|wank|pussy|kkk/;
const BLOCKED_WORDS = /\b(ass|cum|fag|nazi|rape|rapist|slut|tits?|cock|twat|kike|spic|chink|retard|sex)\b/;
const LOOKALIKES: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t",
};

export type NicknameCheck =
  | { ok: true; nickname: string }
  | { ok: false; error: string };

export function checkNickname(raw: unknown): NicknameCheck {
  const nickname =
    typeof raw === "string" ? raw.normalize("NFKC").trim().replace(/\s+/g, " ") : "";
  if (nickname.length < 2 || nickname.length > NICKNAME_MAX) {
    return { ok: false, error: `Use 2 to ${NICKNAME_MAX} characters.` };
  }
  if (!/^[\p{L}\p{N} ._'-]+$/u.test(nickname) || !/[\p{L}\p{N}]/u.test(nickname)) {
    return { ok: false, error: "Use letters, numbers, spaces and . _ ' - only." };
  }
  const plain = nickname
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[013457]/g, (d) => LOOKALIKES[d]);
  if (
    BLOCKED.test(plain.replace(/[^a-z]/g, "")) ||
    BLOCKED_WORDS.test(plain.replace(/[^a-z]+/g, " "))
  ) {
    return { ok: false, error: "Please pick a different nickname." };
  }
  return { ok: true, nickname };
}
