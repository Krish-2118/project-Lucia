// Text around the coconut's puzzle (src/features/coconut). The puzzles and their answers are in the database: see supabase/riddles.example.sql.
export const coconutCopy = {
  eyebrow: "YOU CRACKED A COCONUT",
  title: "HIDDEN PUZZLE",
  /** The card while this egg has no riddle in the database. */
  plain: {
    title: "A LETTER IN A COCONUT",
    heading: "Nobody shakes a palm tree by accident.",
    body: "You tapped until something fell out, which is how most bugs get found too. Keep it quiet; let the others find it themselves.",
  },
  wrong: "Not quite. Shake it off and try again.",
  solvedHeading: "Sweet as coconut water.",
  solvedBody: "You found the secret in the palm tree and solved it. Keep it quiet; let the others find it themselves.",
};
