import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

// Sign-in state is one random token in an httpOnly cookie. The database keeps only its SHA-256, so neither page scripts nor a leaked
// table can be used to sign in, and no Google or Supabase token ever reaches the browser's storage.
const secure = process.env.NODE_ENV === "production";
const SESSION = secure ? "__Host-hn8" : "hn8", NONCE = secure ? "__Host-hn8-nonce" : "hn8-nonce"; // __Host-: https only, this exact host only
const base = { httpOnly: true, secure, path: "/" } as const;
const TOKEN = /^[\w-]{43}$/; // 32 random bytes, base64url

export const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
const token = () => randomBytes(32).toString("base64url");

/** The hash the database knows this visitor by, or null when there is no (well-formed) session cookie. */
export async function sessionHash() {
  const value = (await cookies()).get(SESSION)?.value;
  return value && TOKEN.test(value) ? sha256(value) : null;
}

/** A new token every sign-in (never one the browser brought along). Returns its hash to store. */
export async function startSession() {
  const value = token();
  (await cookies()).set(SESSION, value, { ...base, sameSite: "lax", maxAge: 30 * 24 * 60 * 60 });
  return sha256(value);
}

export async function endSession() { (await cookies()).delete({ name: SESSION, ...base }); }

/** The nonce ties Google's reply to this browser. An unused one is kept, so two open tabs can both sign in. */
export async function issueNonce() {
  const jar = await cookies(), kept = jar.get(NONCE)?.value, value = kept && TOKEN.test(kept) ? kept : token();
  jar.set(NONCE, value, { ...base, sameSite: "strict", maxAge: 60 * 60 });
  return value;
}

/** Single use: reading it clears it. */
export async function takeNonce() {
  const jar = await cookies(), value = jar.get(NONCE)?.value;
  jar.delete({ name: NONCE, ...base });
  return value && TOKEN.test(value) ? value : null;
}
