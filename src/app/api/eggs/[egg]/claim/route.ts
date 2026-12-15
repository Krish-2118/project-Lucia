import { revalidatePath } from "next/cache";
import { isEggId } from "@/content/eggs";
import type { Me } from "@/features/hunt/types";
import { post, reply } from "@/lib/server/api";
import { sessionHash } from "@/lib/server/session";
import { rpc } from "@/lib/server/supabase";

/** "Claim point", for an egg without a riddle. 409 if it has one: that has to be solved (/answer). */
export const POST = post<RouteContext<"/api/eggs/[egg]/claim">>(async (_body, context) => {
  const { egg } = await context.params, hash = await sessionHash();
  if (!isEggId(egg)) return reply({ error: "not-found" }, 404);
  if (!hash) return reply({ error: "signed-out" }, 401);
  const { status, ...claimed } = await rpc<{ status: string; isNew: boolean; me: Me }>("hunt_claim", { p_token_hash: hash, p_egg: egg });
  if (status === "signed-out") return reply({ error: "signed-out" }, 401);
  if (status === "riddle") return reply({ error: "riddle" }, 409);
  if (claimed.isNew && claimed.me.place) revalidatePath("/leaderboard");
  return reply(claimed);
});
