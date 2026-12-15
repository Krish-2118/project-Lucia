// Text around the passenger's bug report (src/features/rickshaw). The code with the bug is in the database: see supabase/riddles.example.sql.
export const bugReportCopy = {
  eyebrow: "NR-08 • BUG REPORT",
  title: "FOUND THE BUG",
  /** The card while this egg has no riddle in the database. */
  plain: {
    eyebrow: "NR-08 • PASSENGER NOTE",
    title: "THE WINDOW SEAT",
    heading: "Three honks, one passenger.",
    body: "The dev in the back says thanks for the stop. No bugs to report today, which is suspicious in itself.",
  },
  found: "BUG FOUND",
  wrong: "Not that line. Read it once more.",
  /** If a report has no solved text of its own. */
  solved: { heading: "CASE CLOSED", body: "Bug found, report filed." },
};
