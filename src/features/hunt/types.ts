import type { EggId } from "@/content/eggs";

/** The signed-in player, as the browser sees them. `place` is their leaderboard place once all eggs are found. */
export type Me = { name: string; found: EggId[]; place: number | null };

// A riddle as the player sees it. The answers stay in the database (supabase/migrations).
export type TextRiddle = { kind: "text"; heading?: string; body: string; clue?: string; placeholder?: string };
/** Words to put into the blanks {{0}}, {{1}}... of some lines. */
export type FillRiddle = { kind: "fill"; heading?: string; body: string; lines: string[]; words: string[] };
/** Tap the broken line. */
export type LineRiddle = { kind: "line"; body: string; lines: string[]; hint?: string };
export type Riddle = TextRiddle | FillRiddle | LineRiddle;
export type Solved = { heading: string; body: string };

/** What is inside an egg. No riddle: its card ends in the "Claim point" button (ClaimPoint.tsx). done: they already have this point. */
export type Opened = { me: Me; done: boolean; riddle: Riddle | null; solved: Solved | null };
export type Answer = string | number | string[];
export type BoardRow = { place: number; name: string; finishedAt: string };
