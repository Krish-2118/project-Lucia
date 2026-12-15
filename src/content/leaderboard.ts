// Text on /leaderboard (src/features/leaderboard).
export const boardCopy = {
  title: "Leaderboard",
  intro: "Everyone who found all 8 secrets in the city. First to finish sits on top.",
  back: "Main menu",
  finished: "Finished",
  you: "You",
  emptyTitle: "Nobody has found all 8 yet",
  emptyBody: "The top spot is still open.",
  offTitle: "The hunt starts soon",
  offBody: "Finishers will show up here.",
  signedOut: { title: "Where do you stand?", body: "Sign in to see your own count." },
  off: { title: "Sign-in opens soon", body: "Your count will show up here." },
  progress: (found: number) => ({ title: `${found} of 8 found`, body: found ? "Find the rest to get your name on the board." : "Every secret you open counts. All 8 put you on the board." }),
  done: (place: number) => ({ title: `You're number ${place}`, body: "All 8 secrets found." }),
  hunt: "Back to the hunt",
  signOut: "Sign out",
};
