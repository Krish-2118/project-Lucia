import { after } from "next/server";
import { post, reply } from "@/lib/server/api";
import { playerName } from "@/lib/server/player-name";
import { sessionHash, startSession, takeNonce } from "@/lib/server/session";
import { rpc, supabase } from "@/lib/server/supabase";
import type { Me } from "@/features/hunt/types";

/** Google's reply, posted by our page. Supabase checks its signature, audience, expiry and nonce; then we start our own session. */
export const POST = post(async (body, _context, request) => {
  const nonce = await takeNonce(), { credential } = body;
  if (!nonce || typeof credential !== "string" || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(credential)) return reply({ error: "sign-in" }, 400);

  // Supabase limits sign-ins per address; without this every visitor would share this server's.
  const address = (request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0])?.trim();
  const client = supabase(address ? { "sb-forwarded-for": address } : {});
  const { data, error } = await client.auth.signInWithIdToken({ provider: "google", token: credential, nonce });
  if (error || !data.user) {
    console.error("[hunt] sign-in refused:", error?.status, error?.code);
    return reply({ error: error?.status === 429 ? "busy" : "sign-in" }, error?.status === 429 ? 429 : 401);
  }
  after(() => client.auth.signOut({ scope: "local" }).catch(() => {})); // Supabase's own session is not used

  const previous = await sessionHash();
  const meta = data.user.user_metadata;
  const me = await rpc<Me>("hunt_sign_in", {
    p_player: data.user.id, p_name: playerName(meta.full_name ?? meta.name), p_token_hash: await startSession(),
  });
  if (previous) await rpc("hunt_sign_out", { p_token_hash: previous });
  return reply({ me });
});
