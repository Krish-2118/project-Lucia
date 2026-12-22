// What Xori, the robot on the main menu, says (src/features/xori). Edit the text here; nothing else needs to change.
export const xoriMessages = {
  /** The first thing Xori says, once the menu has landed. */
  welcome: {
    title: "8 secrets are hidden in this city",
    body: "Sign in, track them down and win rewards.",
  },
  /** When sign-in is pressed while the server has no keys yet (.env.example). */
  soon: {
    title: "Sign-in opens soon",
    body: "You can start looking now. Tap anything that seems a little suspicious.",
  },
} as const;

/** Signed in: how the hunt is going. */
export function xoriProgress(name: string, found: number, place: number | null) {
  if (place) return { title: "You found all 8", body: `You're number ${place} on the leaderboard.` };
  if (!found) return { title: "The hunt is on", body: `Hi ${name.split(" ")[0]}. Tap anything that seems a little suspicious.` };
  return { title: `${found} of 8 found`, body: found >= 6 ? "So close. Look where you haven't been yet." : "Keep going. The rest are in the intro, on this menu and on its pages." };
}

export const xoriCopy = {
  name: "Xori",
  signIn: "Sign in with Google",
  later: "Later",
  gotIt: "Got it",
  board: "Leaderboard",
  signOut: "Sign out",
};
