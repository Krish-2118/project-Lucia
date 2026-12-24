"use client";

import { BoardLink } from "@/features/hunt/BoardLink";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { xoriCopy, xoriMessages, xoriProgress } from "@/content/xori";
import { GoogleButton } from "@/features/hunt/GoogleButton";
import { Stars } from "@/features/hunt/Stars";
import { isSignedIn, signOut, useHunt } from "@/features/hunt/hunt";
import "./xori.css";

// Xori, the robot on the main menu: flies in once the intro has landed, then a speech bubble invites the visitor to sign in and hunt
// for easter eggs. "Later" (or Escape inside the bubble) shrinks Xori to a small button that brings the bubble back. Signed-in visitors
// and phones only get the small Xori; a signed-in bubble shows how many they have found.
// The text is in src/content/xori.ts.
export const XORI_ART = "/xori/xori.webp"; // local, not on Cloudinary yet; the loader preloads it

const ARRIVE_MS = 500;  // after the menu lands
const SPEAK_MS = 1100;  // after Xori starts flying in
const KEY = "hn8:xori"; // sessionStorage: "small" once dismissed, so a refresh does not ask again

type View = "away" | "arriving" | "open" | "small";

// Private mode can block storage: Xori then simply asks again on the next load.
const dismissed = () => { try { return sessionStorage.getItem(KEY) === "small"; } catch { return false; } };
const remember = (small: boolean) => { try { if (small) sessionStorage.setItem(KEY, "small"); else sessionStorage.removeItem(KEY); } catch {} };

export function Xori() {
  const [view, setView] = useState<View>("away");
  const [soon, setSoon] = useState(false);
  const { status, me } = useHunt();
  const bot = useRef<HTMLButtonElement>(null);

  // Wait for the loader to lift and the intro to land on the menu.
  useEffect(() => {
    const hero = document.querySelector(".opening"), root = document.documentElement;
    if (!hero) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let landed = false;
    const check = () => {
      if (landed || !hero.classList.contains("done") || root.classList.contains("is-loading")) return;
      landed = true;
      observer.disconnect();
      // On phones the bubble would lie over the menu, so there Xori starts small and waits to be tapped.
      const small = dismissed() || isSignedIn() || matchMedia("(max-width:700px)").matches;
      timers.push(setTimeout(() => setView(small ? "small" : "arriving"), ARRIVE_MS));
      // only if still arriving: Xori can be clicked before the bubble opens by itself
      if (!small) timers.push(setTimeout(() => setView((v) => (v === "arriving" ? "open" : v)), ARRIVE_MS + SPEAK_MS));
    };
    const observer = new MutationObserver(check);
    for (const el of [hero, root]) observer.observe(el, { attributeFilter: ["class"] });
    timers.push(setTimeout(check)); // already landed (after the loader's own effect has run)
    return () => { observer.disconnect(); timers.forEach(clearTimeout); };
  }, []);

  if (view === "away") return null;

  const open = view === "open";
  const shrink = () => { remember(true); setView("small"); bot.current?.focus({ preventScroll: true }); };
  const toggle = () => {
    if (open) return shrink();
    remember(false); setSoon(false); setView("open");
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") e.stopPropagation(); // the menu opens its selected item on Enter; here it should press our button
    if (e.key === "Escape" && open) { e.stopPropagation(); shrink(); }
  };
  const message = me ? "progress" : soon ? "soon" : "welcome";
  const { title, body } = me ? xoriProgress(me.name, me.found.length, me.place) : xoriMessages[soon ? "soon" : "welcome"];

  return (
    <aside className="xori" data-view={view} aria-label={xoriCopy.name} onKeyDown={onKeyDown}>
      <div aria-live="polite">
        {open && (
          <div className="xori-bubble" key={message}>
            <p className="xori-name">{xoriCopy.name}</p>
            <p className="xori-title">{title}</p>
            <p className="xori-body">{body}</p>
            {me && <p className="xori-stars"><Stars lit={me.found.length} /></p>}
            <div className="xori-actions">
              {me ? <>
                <BoardLink className="xori-go">{xoriCopy.board}</BoardLink>
                <button type="button" className="xori-later" onClick={signOut}>{xoriCopy.signOut}</button>
              </> : soon ? (
                <button type="button" className="xori-later" autoFocus onClick={shrink}>{xoriCopy.gotIt}</button>
              ) : <>
                {status === "off" // no keys on the server yet
                  ? <button type="button" className="xori-go" onClick={() => setSoon(true)}>{xoriCopy.signIn}</button>
                  : <GoogleButton width={200} />}
                <button type="button" className="xori-later" onClick={shrink}>{xoriCopy.later}</button>
              </>}
            </div>
          </div>
        )}
      </div>
      <button ref={bot} type="button" className="xori-bot" onClick={toggle} aria-expanded={open}
        aria-label={open ? "Hide Xori's message" : "Show Xori's message"}>
        <span className="xori-float">
          {/* eslint-disable-next-line @next/next/no-img-element -- next/image would fetch it from Cloudinary, where it is not uploaded */}
          <img src={XORI_ART} alt="" width={560} height={600} draggable={false} />
        </span>
        <span className="xori-badge" aria-hidden="true">{me ? me.found.length : "?"}</span>
      </button>
    </aside>
  );
}
