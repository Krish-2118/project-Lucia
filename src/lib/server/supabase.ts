import "server-only";
import { createClient } from "@supabase/supabase-js";

// The only place that holds the secret key. Nothing in the browser talks to Supabase: the routes in src/app/api do, through here.
// Only the project's address counts: the dashboard also shows it with /rest/v1/ on the end, which would break sign-in.
const address = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(), url = address && URL.canParse(address) ? new URL(address).origin : undefined;
const secret = process.env.SUPABASE_SECRET_KEY?.trim();
export const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

/** False until the keys in .env.example are filled in: the site works, the eggs stay sealed. */
export const huntReady = !!(url && secret && googleClientId);

/** A fresh client per call: a sign-in stores its session on the client, which must never be shared between visitors. */
export function supabase(headers: Record<string, string> = {}) {
  if (!url || !secret) throw new Error("Supabase is not configured (.env.example)");
  return createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers },
  });
}

/** Calls one of the database's hunt_* functions. */
export async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase().rpc(name, args);
  if (error) throw new Error(`${name}: ${error.code} ${error.message}`);
  return data as T;
}
