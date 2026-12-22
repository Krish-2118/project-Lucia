// Text around the note in the metro's briefcase (src/features/train). The notes themselves, with their answers, are in the database:
// see supabase/riddles.example.sql.
export const trainCopy = {
  eyebrow: "THE 8:08 TO VICE CITY",
  title: "LOST & FOUND",
  footer: "Keep this note. It is stamp one of many.",
  /** The note while this egg has no riddle in the database. */
  plain: {
    heading: "TO WHOEVER STOPS THE TRAIN",
    body: "Most people let the 8:08 go by. You made it brake, and somebody left in such a hurry that they forgot their briefcase. Finders keepers.",
  },
  howTo: "Drag a word into a blank, or tap a word and then a blank. Stamp it when every blank is full.",
  stamp: "STAMP IT",
  wrong: "Not quite. Something is in the wrong place.",
  wrongText: "Not quite. Try again.",
  /** If a note has no solved text of its own. */
  solved: { heading: "STAMPED", body: "This one is solved." },
};
