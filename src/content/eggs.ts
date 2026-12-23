// The eight easter eggs. The ids are also in the database (supabase/migrations): change both together.
export const eggIds = ["train", "coconut", "rickshaw", "sunrise", "helicopter", "wanted", "boat", "gps"] as const;
export type EggId = (typeof eggIds)[number];
export const EGG_COUNT = eggIds.length;

/** These can have a riddle (in the database); solving it is then the point. Without one, and for the others, the card ends in "Claim point". */
export const riddleEggs: readonly EggId[] = ["train", "coconut", "rickshaw"];
export const isEggId = (value: unknown): value is EggId => eggIds.includes(value as EggId);

// What the sign-in card, the "found" notice and Xori say.
export const huntCopy = {
  sealedTitle: "You found a secret",
  sealedBody: "It's sealed. Sign in to open it and start your count.",
  privacy: "Find all 8 and your first name and last initial go on the public leaderboard.",
  offTitle: "Sign-in opens soon",
  offBody: "This secret stays sealed until then. Remember where you found it.",
  opening: "Breaking the seal",
  errorTitle: "The seal won't budge",
  errorBody: "We couldn't reach the server. Check your connection and try again.",
  retry: "Try again",
  later: "Not now",
  gotIt: "Got it",
  claim: "Claim point",
  claiming: "Claiming",
  claimed: "Point claimed",
  claimError: "That didn't go through. Try again.",
  claimRiddle: "This secret has a riddle now. Close it and open it again to solve it.",
  gpsTitle: "You found the wrong turn",
  close: "Close",
  found: "Secret found",
  allFound: "All 8 found",
  seeBoard: "See the leaderboard",
  wait: (seconds: number) => `Too many guesses. Try again in ${seconds} seconds.`,
  answerError: "That didn't reach us. Check your connection and try again.",
};
