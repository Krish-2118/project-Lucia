"use client";

import { boardCopy } from "@/content/leaderboard";
import { useHunt } from "@/features/hunt/hunt";

/** Marks the visitor's own row. The page itself is the same for everyone. */
export function YouTag({ place }: { place: number }) {
  const { me } = useHunt();
  return me?.place === place ? <em className="board-you">{boardCopy.you}</em> : null;
}
