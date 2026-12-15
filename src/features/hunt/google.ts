"use client";

import { post, signIn } from "./hunt";

// Google Identity Services: loads Google's script the first time a button is shown (never before), and sets it up once for the whole page.
type GoogleId = {
  initialize(options: { client_id: string; nonce: string; callback: (reply: { credential?: string }) => void; auto_select: boolean; ux_mode: "popup"; context: "signin" }): void;
  renderButton(parent: HTMLElement, options: { type: "standard"; theme: "outline"; size: "large"; text: "signin_with"; shape: "rectangular"; logo_alignment: "center"; width: number }): void;
};
const api = () => (window as Window & { google?: { accounts?: { id?: GoogleId } } }).google?.accounts?.id;

const SCRIPT = "https://accounts.google.com/gsi/client";
const FRESH_MS = 50 * 60_000; // the nonce cookie lasts an hour

const loadScript = () => new Promise<void>((resolve, reject) => {
  if (api()) return resolve();
  const script = document.createElement("script");
  script.src = SCRIPT; script.async = true;
  script.onload = () => resolve();
  script.onerror = () => { script.remove(); reject(new Error("Google's script did not load")); };
  document.head.append(script);
});

let setup: { at: number; done: Promise<void> } | null = null;
function prepare() {
  if (setup && Date.now() - setup.at < FRESH_MS) return setup.done;
  const done = Promise.all([post<{ clientId?: string; nonce?: string }>("/api/auth/nonce"), loadScript()]).then(([{ data }]) => {
    const google = api();
    if (!google || !data?.clientId || !data.nonce) throw new Error("sign-in is not available");
    google.initialize({
      client_id: data.clientId, nonce: data.nonce, auto_select: false, ux_mode: "popup", context: "signin",
      // the nonce works once, so whatever happens next time starts from a new one
      callback: ({ credential }) => { setup = null; if (credential) void signIn(credential); },
    });
  });
  setup = { at: Date.now(), done };
  done.catch(() => { setup = null; });
  return done;
}

/** Draws Google's own button into `parent`. Google requires its button: a custom one cannot open the sign-in popup. */
export async function drawButton(parent: HTMLElement, width: number) {
  await prepare();
  parent.replaceChildren();
  api()?.renderButton(parent, { type: "standard", theme: "outline", size: "large", text: "signin_with", shape: "rectangular", logo_alignment: "center", width });
}

/** Browsers built into other apps: Google refuses to sign anyone in there. */
export const insideAnotherApp = () => /FBAN|FBAV|Instagram|LinkedInApp|Snapchat|Twitter|; wv\)/.test(navigator.userAgent);
