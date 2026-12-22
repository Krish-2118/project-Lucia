import { post, reply } from "@/lib/server/api";
import { endSession, sessionHash } from "@/lib/server/session";
import { rpc } from "@/lib/server/supabase";

export const POST = post(async () => {
  const hash = await sessionHash();
  if (hash) await rpc("hunt_sign_out", { p_token_hash: hash });
  await endSession();
  return reply({ me: null });
});
