import "server-only";

// The leaderboard is public, so it gets a first name and a last initial ("Asha R."), never the full name or the email.
const clean = (value: unknown) => (typeof value === "string" ? value.normalize("NFC").replace(/[^\p{L}\p{M}\p{N} .'’-]/gu, " ").replace(/\s+/g, " ").trim() : "");
const letters = (text: string) => Array.from(new Intl.Segmenter().segment(text), (part) => part.segment);

export function playerName(fullName: unknown) {
  const [first = "", ...rest] = clean(fullName).split(" ").filter((word) => /\p{L}/u.test(word));
  if (!first) return "Player";
  const initial = letters(rest.at(-1) ?? "").find((letter) => /\p{L}/u.test(letter));
  let short = "";
  for (const letter of letters(first)) { if (short.length + letter.length > 20) break; short += letter; }
  const name = initial && initial.length <= 6 ? `${short} ${initial.toUpperCase()}.` : short;
  return name || "Player";
}
