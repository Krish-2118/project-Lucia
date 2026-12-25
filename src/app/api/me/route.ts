import { reply } from "@/lib/server/api";
import { tooMany } from "@/lib/server/rate-limit";
import { endSession, sessionHash } from "@/lib/server/session";
import { huntReady, rpc } from "@/lib/server/supabase";
import type { Me } from "@/features/hunt/types";

/** Who is signed in and what they have found: { me } (null when signed out), or { off: true } before the keys are set. */
export async function GET(request: Request) {
  if (tooMany(request)) return reply({ error: "busy" }, 429);
  if (!huntReady) return reply({ off: true });
  const hash = await sessionHash();
  if (!hash) return reply({ me: null });
  try {
    const me = await rpc<Me | null>("hunt_me", { p_token_hash: hash });
    if (!me) await endSession();
    return reply({ me });
  } catch (error) {
    console.error("[hunt] /api/me", error instanceof Error ? error.message : error);
    return reply({ error: "server" }, 500);
  }
}
