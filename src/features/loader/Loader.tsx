"use client";

import { useEffect, useState } from "react";
import * as layout from "@/content/scene-layout";
import { cdn } from "@/lib/cdn";
import { XORI_ART } from "@/features/xori/Xori";
import "./loader.css";

// Everything the intro and menu draw: scene layers, train, track, birds, wordmark and its mask.
const layerNames = new Set<string>(["train", "track"]);
for (const set of [layout.scene, layout.backdrop]) {
  for (const item of set.items) if (typeof item === "object") layerNames.add(item.name);
  for (const [sprite] of set.birds) layerNames.add(`bird-${sprite}`);
}
const assets = [...[...layerNames].map((n) => cdn(`/intro/layers/${n}.webp`)), "/intro/brand-hacknitr.svg?v=2", "/intro/mask-hacknitr.svg", XORI_ART];

const MIN_MS = 3000; // never just flash: the badge always holds at least 3s
const MAX_MS = 15000; // a stalled request must not trap the visitor
const STARS = 8;
// "/#menu" (the links on /leaderboard) skips the intro: the page opens already scrolled to the menu, and the badge need not hold its 3s.
const MENU = "#menu";

// 5-point star centred on (cx, cy)
const star = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2, d = i % 2 ? r * 0.45 : r;
    return `${(cx + d * Math.cos(a)).toFixed(2)},${(cy + d * Math.sin(a)).toFixed(2)}`;
  }).join(" ");

// The HN mark with its 8-star progress row. Drawn three times: white on top, blue and red blurred copies behind for the colour-split glow.
const Mark = ({ className, lit }: { className: string; lit: number }) => (
  <svg className={className} viewBox="0 0 220 170" aria-hidden="true">
    <text className="loader-hn" x="110" y="112" textAnchor="middle">HN</text>
    {Array.from({ length: STARS }, (_, i) => (
      <polygon key={i} className={`loader-star${i < lit ? " is-lit" : ""}`} points={star(33 + i * 22, 145, 8)} />
    ))}
  </svg>
);

export function Loader() {
  const [loaded, setLoaded] = useState(0), [phase, setPhase] = useState<"loading" | "leaving" | "gone">("loading");
  const total = assets.length + 1; // + fonts

  useEffect(() => {
    const root = document.documentElement;
    root.style.overflow = "hidden"; // the intro is scroll-driven: hold it at the top until the scene is ready
    root.classList.add("is-loading"); // pauses the covered page (loader.css)
    const toMenu = location.hash === MENU;
    const place = () => scrollTo({ top: toMenu ? root.scrollHeight : 0, behavior: "instant" });
    place();
    const tick = () => setLoaded((n) => n + 1);
    // decode() so images are ready to paint the moment the loader lifts; failures still count, so one bad file can't block
    const jobs = assets.map((src) => { const img = new Image(); img.src = src; return img.decode().catch(() => {}).then(tick); });
    jobs.push(document.fonts.ready.then(tick));
    const started = performance.now();
    let leave = 0, gone = 0, finished = false;
    const finish = () => {
      if (finished) return; // the time cap and the last asset can both call this
      finished = true;
      clearTimeout(cap);
      leave = window.setTimeout(() => {
        if (toMenu) {
          place(); // again: the page may have grown while loading
          history.replaceState(null, "", location.pathname); // a refresh plays the intro as usual
        }
        setPhase("leaving");
        root.style.overflow = "";
        root.classList.remove("is-loading");
        gone = window.setTimeout(() => setPhase("gone"), 900);
      }, Math.max(0, (toMenu ? 0 : MIN_MS) - (performance.now() - started)) + 450); // hold on the full ring a beat, like a title card
    };
    const cap = window.setTimeout(finish, MAX_MS);
    Promise.all(jobs).then(finish);
    return () => { clearTimeout(cap); clearTimeout(leave); clearTimeout(gone); root.style.overflow = ""; root.classList.remove("is-loading"); };
  }, []);

  if (phase === "gone") return null;
  const lit = Math.floor((loaded / total) * STARS);
  return (
    <div className={`loader${phase === "leaving" ? " is-leaving" : ""}`} role="status" aria-live="polite" aria-label={phase === "leaving" ? "Loaded" : "Loading"}>
      <div className="loader-badge">
        <Mark className="loader-glow loader-glow--blue" lit={lit} />
        <Mark className="loader-glow loader-glow--red" lit={lit} />
        <Mark className="loader-mark" lit={lit} />
      </div>
      <div className="loader-spin" aria-hidden="true"><i /><span>Loading</span></div>
      {/* Shown by CSS alone, for when the script that lifts the loader never runs. Plain <a>: it must work without it. */}
      <div className="loader-stuck">
        <p>Loading is taking too long. Check that JavaScript is on, then reload.</p>
        {/* eslint-disable @next/next/no-html-link-for-pages */}
        <p><a href="/">Reload</a><a href="/about">About</a><a href="/tracks">Tracks</a><a href="/contact">Contact</a></p>
        {/* eslint-enable @next/next/no-html-link-for-pages */}
      </div>
    </div>
  );
}
