import { isEggId } from "@/content/eggs";
import type { Opened } from "@/features/hunt/types";
import { post, reply } from "@/lib/server/api";
import { sessionHash } from "@/lib/server/session";
import { rpc } from "@/lib/server/supabase";

/** An egg was found: what is inside, for the signed-in player. 401 when signed out. The point comes from /claim or /answer. */
export const POST = post<RouteContext<"/api/eggs/[egg]">>(async (_body, context) => {
  const { egg } = await context.params, hash = await sessionHash();
  if (!isEggId(egg)) return reply({ error: "not-found" }, 404);
  if (!hash) return reply({ error: "signed-out" }, 401);
  const { status, ...opened } = await rpc<{ status: string } & Opened>("hunt_open", { p_token_hash: hash, p_egg: egg });
  return status === "ok" ? reply(opened) : reply({ error: "signed-out" }, 401);
});
