"use client";

import { useSyncExternalStore } from "react";
import type { EggId } from "@/content/eggs";
import type { Answer, Me, Opened, Solved } from "./types";

// The egg hunt in the browser: who is signed in, and the one way to open an egg. Any egg calls `await unlock("<id>")` when it is found and
// shows its card only if that returns something. The server decides what counts; this only shows it.

type Gate = { egg: EggId; mode: "sign-in" | "opening" | "error" };
type Hunt = {
  /** off: the server has no keys yet (.env.example) */
  status: "loading" | "off" | "out" | "in";
  me: Me | null;
  /** The sealed-egg card, when it is up (HuntLayer.tsx). */
  gate: Gate | null;
  /** What Back does while a note the menu does not hold is up: the intro's train note (also while it is being unlocked) or the gallery's sunrise letter. The menu handles Back. */
  noteBack: (() => void) | null;
  /** The "secret found" notice. */
  notice: { id: number; found: number; place: number | null } | null;
  signIn: "idle" | "busy" | "failed" | "crowded";
  /** Failed sign-ins so far: each one needs a newly drawn Google button. */
  failures: number;
};

const initial: Hunt = { status: "loading", me: null, gate: null, noteBack: null, notice: null, signIn: "idle", failures: 0 };
let hunt = initial;
const listeners = new Set<() => void>();
const set = (change: Partial<Hunt>) => { hunt = { ...hunt, ...change }; listeners.forEach((tell) => tell()); };

const TIMEOUT_MS = 15_000, RETRIES = 2;

async function call<T>(path: string, body?: unknown): Promise<{ status: number; data: T | null }> {
  try {
    const signal = AbortSignal.timeout(TIMEOUT_MS); // a hung request must end in an error the visitor can act on
    const response = await fetch(path, body === undefined ? { cache: "no-store", signal }
      : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
    return { status: response.status, data: await response.json() as T };
  } catch { return { status: 0, data: null }; }
}
export const post = <T,>(path: string, body: unknown = {}) => call<T>(path, body);

let loading: Promise<void> | null = null, retries = 0;
/** Asks the server who is signed in, once per page load. If that fails it tries again shortly, so a blip does not leave a signed-in visitor signed out. */
const load = (): Promise<void> => loading ??= (async () => {
  const before = hunt.status;
  const { status, data } = await call<{ me?: Me | null; off?: boolean }>("/api/me");
  if (hunt.status !== before) return; // signed in while this was on its way: the reply is out of date
  if (status !== 200 || !data) {
    loading = null;
    set({ status: "out" });
    if (retries < RETRIES) setTimeout(load, ++retries * 2000);
    return;
  }
  set(data.off ? { status: "off" } : { status: data.me ? "in" : "out", me: data.me ?? null });
  if (data.me && hunt.gate?.mode === "sign-in") answerGate(true); // a retry found them signed in: the card has nothing to ask
})();

const subscribe = (tell: () => void) => { listeners.add(tell); void load(); return () => { listeners.delete(tell); }; };
export const useHunt = () => useSyncExternalStore(subscribe, () => hunt, () => initial);

/** Right now, for code outside React. */
export const isSignedIn = () => hunt.status === "in";

// The gate waits for the visitor: signed in / try again (true) or dismissed (false).
let settleGate: ((go: boolean) => void) | null = null;
const ask = (gate: Gate) => new Promise<boolean>((resolve) => { settleGate = resolve; set({ gate, signIn: "idle" }); });
export const answerGate = (go: boolean) => { const settle = settleGate; settleGate = null; settle?.(go); };

const found = (me: Me, isNew: boolean) =>
  set({ me, ...(isNew && { notice: { id: Date.now(), found: me.found.length, place: me.place } }) });
export const setNoteBack = (noteBack: Hunt["noteBack"]) => set({ noteBack });
export const dismissNotice = () => set({ notice: null });

let busy = false, attempt = 0;
let drop = () => {};
/** Drops the unlock under way: its card goes, and whatever the server answers later is ignored. */
export function cancelUnlock() {
  attempt++;
  busy = false;
  drop(); // the caller hears now, not when the server answers
  answerGate(false);
  set({ gate: null });
}
/**
 * Opens an egg: asks the visitor to sign in if needed, then gets what is inside from the server. Opening is not a point yet: that is
 * claim() (the ClaimPoint button) or, for an egg with a riddle, guess().
 * Returns null if they chose not to, so the egg stays sealed where it is. One at a time: a second call while one is running gets null.
 */
export async function unlock(egg: EggId): Promise<Opened | null> {
  if (busy) return null;
  busy = true;
  const mine = ++attempt, dropped = () => mine !== attempt;
  const cancelled = new Promise<null>((resolve) => { drop = () => resolve(null); });
  try {
    await Promise.race([load(), cancelled]);
    if (dropped()) return null;
    for (;;) {
      if (hunt.status !== "in") {
        if (!(await ask({ egg, mode: "sign-in" }))) return null;
        set({ gate: { egg, mode: "opening" } });
      }
      if (dropped()) return null;
      const reply = await Promise.race([post<Opened>(`/api/eggs/${egg}`), cancelled]);
      if (!reply || dropped()) return null;
      const { status, data } = reply;
      if (status === 200 && data) { set({ me: data.me }); return data; }
      if (status === 401) { set({ status: "out", me: null }); continue; } // the session ran out: sign in again
      if (!(await ask({ egg, mode: "error" }))) return null;
      set({ gate: { egg, mode: "opening" } });
    }
  } finally { if (!dropped()) { busy = false; set({ gate: null }); } }
}

/** Claims the point of an egg without a riddle. "riddle": it was given one since its card was opened, so trying again cannot work. "dropped": they dismissed the sign-in card. */
export async function claim(egg: EggId): Promise<"claimed" | "failed" | "riddle" | "dropped"> {
  const { status, data } = await post<{ me: Me; isNew: boolean }>(`/api/eggs/${egg}/claim`);
  if (status === 401) {
    set({ status: "out", me: null });
    return (await unlock(egg)) ? claim(egg) : "dropped";
  }
  if (status === 409) return "riddle";
  if (status !== 200 || !data) return "failed";
  found(data.me, data.isNew);
  return "claimed";
}

export type Verdict = { result: "right"; solved: Solved | null } | { result: "wrong" } | { result: "wait"; seconds: number } | { result: "error" };

/** Sends a guess to the server. Signs the visitor in again first if their session ran out meanwhile. */
export async function guess(egg: EggId, answer: Answer): Promise<Verdict> {
  const { status, data } = await post<{ status: string; seconds?: number; me?: Me; isNew?: boolean; solved?: Solved | null }>(`/api/eggs/${egg}/answer`, { answer });
  if (status === 401) {
    set({ status: "out", me: null });
    return (await unlock(egg)) ? guess(egg, answer) : { result: "error" };
  }
  if (status !== 200 || !data) return { result: "error" };
  if (data.status === "right" && data.me) { found(data.me, !!data.isNew); return { result: "right", solved: data.solved ?? null }; }
  return data.status === "wait" ? { result: "wait", seconds: data.seconds ?? 60 } : { result: "wrong" };
}

/** Google's reply, from the button (google.ts). Returns whether it worked. */
export async function signIn(credential: string) {
  set({ signIn: "busy" });
  const { status, data } = await post<{ me: Me }>("/api/auth/google", { credential });
  if (status !== 200 || !data) { set({ signIn: status === 429 ? "crowded" : "failed", failures: hunt.failures + 1 }); return false; }
  set({ status: "in", me: data.me, signIn: "idle" });
  answerGate(true);
  return true;
}

export async function signOut() {
  const { status } = await post("/api/auth/signout");
  if (status === 200) set({ status: "out", me: null, signIn: "idle" });
}
