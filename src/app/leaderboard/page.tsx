import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import type { BoardRow } from "@/features/hunt/types";
import { Leaderboard } from "@/features/leaderboard/Leaderboard";
import { huntReady, rpc } from "@/lib/server/supabase";

export const metadata: Metadata = { title: `Leaderboard — ${siteConfig.name}`, description: "Everyone who found all 8 secrets hidden in the HACKNITR city." };

// The same page for everyone, rebuilt at most every 30 seconds, and right away when someone finishes (api/eggs). Who is looking is worked
// out in the browser (YourCard), so nothing personal is ever in the cached page.
export const revalidate = 30;

async function getBoard() {
  // No keys, or building without reaching the database. While running, an error is thrown instead: Next.js then keeps the last good page.
  if (!huntReady) return null;
  try { return await rpc<BoardRow[]>("hunt_board", { p_limit: 100 }); }
  catch (error) {
    if (process.env.NEXT_PHASE === "phase-production-build") return null;
    throw error;
  }
}

export default async function LeaderboardPage() {
  return <Leaderboard rows={await getBoard()} />;
}
