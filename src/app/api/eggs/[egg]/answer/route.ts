import { revalidatePath } from "next/cache";
import { riddleEggs, type EggId } from "@/content/eggs";
import type { Me, Solved } from "@/features/hunt/types";
import { post, reply } from "@/lib/server/api";
import { sessionHash } from "@/lib/server/session";
import { rpc } from "@/lib/server/supabase";

const short = (value: unknown) => typeof value === "string" && value.length <= 100;
const isAnswer = (value: unknown) => short(value) || Number.isInteger(value) || (Array.isArray(value) && value.length <= 10 && value.every(short));

/** A guess at a riddle. The database compares it, counts guesses and records the find. */
export const POST = post<RouteContext<"/api/eggs/[egg]/answer">>(async ({ answer }, context) => {
  const { egg } = await context.params, hash = await sessionHash();
  if (!riddleEggs.includes(egg as EggId)) return reply({ error: "not-found" }, 404);
  if (!isAnswer(answer)) return reply({ error: "bad-request" }, 400);
  if (!hash) return reply({ error: "signed-out" }, 401);
  const result = await rpc<{ status: string; seconds?: number; isNew?: boolean; me?: Me; solved?: Solved | null }>(
    "hunt_answer", { p_token_hash: hash, p_egg: egg, p_answer: answer });
  if (result.status === "signed-out") return reply({ error: "signed-out" }, 401);
  if (result.status === "empty") return reply({ error: "not-found" }, 404);
  if (result.isNew && result.me?.place) revalidatePath("/leaderboard");
  return reply(result);
});
