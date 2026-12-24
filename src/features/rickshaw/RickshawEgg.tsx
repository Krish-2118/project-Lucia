"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactElement, type Ref } from "react";
import { LetterButton } from "@/components/ui/letter/LetterButton";
import { playRickshawHorn } from "./rickshaw-sound";
import "./rickshaw.css";

// Easter egg on the menu's auto (scene-layout backdrop "rickshaw"). Hover: the whole auto leans a little.
// Tap three times in quick succession: it honks, backs off to the right, and returns with a dev passenger holding a laptop.
// Click the passenger to open the bug report (BugReport.tsx) from where they sit. The auto stays put afterwards, so the
// report can be reopened as often as you like. Nothing happens until the intro has landed on the menu.
// On phones the menu's Register button covers the back seat, so there the auto brings the letter on its roof instead (rickshaw.css).
const TAPS = 3;
const TAP_WINDOW = 700; // ms between taps that still count as one gesture
const HONK_SHAKE = 520;

// Same guard as the menu keys and the coconut: the backdrop sits under the intro until it lands.
const menuReady = () => !!document.querySelector(".opening.done");
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type Phase = "parked" | "off" | "away" | "back" | "arrived";

// onOpen gets the passenger's (or roof letter's) box on screen and opens the report from there.
// roofRef gets the element on the auto's roof: on phones a coconut from the palm lands there and rides along (src/features/coconut).
export function RickshawEgg({ img, box, roofRef, onOpen }: {
  img: ReactElement<{ src: string }>; box: CSSProperties; roofRef?: Ref<HTMLDivElement>; onOpen: (from: DOMRect) => void;
}) {
  const [phase, setPhase] = useState<Phase>("parked");
  const [hover, setHover] = useState(false);
  const taps = useRef<number[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const art = useRef<HTMLDivElement>(null);
  const passenger = useRef<HTMLButtonElement>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));

  // A coconut bonking the roof (phones) sinks the auto on its springs by detail.dip % of its height, and it bobs back.
  useEffect(() => {
    const rock = (event: Event) => {
      const dip = (event as CustomEvent<{ dip?: number }>).detail?.dip ?? 1.5;
      if (reduceMotion()) return;
      art.current?.animate(
        [{ transform: "none" }, { transform: `translateY(${dip}%)`, offset: 0.25 }, { transform: `translateY(${-dip / 4}%)`, offset: 0.6 }, { transform: "none" }],
        { duration: 420, easing: "ease-out" },
      );
    };
    addEventListener("hn8:roof", rock);
    return () => removeEventListener("hn8:roof", rock);
  }, []);

  const drive = () => {
    setPhase("off");
    later(950, () => setPhase("away"));
    later(1700, () => setPhase("back"));
    later(2650, () => setPhase("arrived"));
  };

  const tap = (event: ReactMouseEvent) => {
    if (!menuReady() || phase !== "parked") return;
    const now = performance.now(); // detail 0: pressed from the keyboard or a screen reader, where three quick taps are too much to ask
    taps.current = taps.current.filter((t) => event.detail === 0 || now - t < TAP_WINDOW).concat(now);
    playRickshawHorn();
    if (!reduceMotion()) {
      art.current?.animate(
        [0, -1.1, 0.9, -0.5, 0].map((deg) => ({ transform: `rotate(${deg}deg) translateY(${deg ? -1 : 0}%)` })),
        { duration: HONK_SHAKE, easing: "ease-out" },
      );
    }
    if (taps.current.length >= TAPS) {
      taps.current = [];
      drive();
    }
  };

  const openReport = (event: ReactMouseEvent) => {
    event.stopPropagation();
    if (phase !== "arrived" || !passenger.current) return;
    onOpen(passenger.current.getBoundingClientRect());
  };
  // Phones: the letter riding on the roof opens it, once the auto has stopped.
  const openLetter = (from: DOMRect) => {
    if (phase === "arrived") onOpen(from);
  };

  const aboard = phase === "back" || phase === "arrived";

  return (
    <div className={`rick rick-${phase}${hover && phase === "parked" ? " hover" : ""}`} style={box}>
      <span className="sr-only" role="status">{phase === "off" ? "The auto drives off." : phase === "arrived" ? "The auto is back, with a bug report." : ""}</span>
      <div className="rick-ride">
        {/* As on the palm: a mouse press does not take focus from the menu. */}
        <button type="button" className="rick-hit" aria-label="Auto-rickshaw: honk the horn" onMouseDown={(e) => e.preventDefault()} onPointerEnter={() => setHover(menuReady())} onPointerLeave={() => setHover(false)} onClick={tap} />
        <div className="rick-art" ref={art}>
          {img}
          {aboard &&
            (phase === "arrived" ? (
              <button ref={passenger} type="button" className="rick-passenger" onClick={openReport}
                title="Open the bug report" aria-label="Open the bug report">
                <Dev />
                <span className="rick-tag">BUG REPORT</span>
              </button>
            ) : (
              <span className="rick-passenger rick-quiet" aria-hidden="true"><Dev /></span>
            ))}
          {/* Phones only (rickshaw.css): the shared letter, riding in on the roof. The same element from "back" to "arrived", so it
              comes in already in place and starts to glow and bob as the auto stops. */}
          {aboard && <LetterButton className="rick-letter" label="Open the bug report" onOpen={openLetter} />}
          <div className="rick-roof" ref={roofRef} />
        </div>
      </div>
    </div>
  );
}

// The dev in the back: hoodie, glasses, and a laptop that is definitely not showing a stack trace.
function Dev() {
  return (
    <svg viewBox="0 0 60 88" aria-hidden="true">
      <path d="M10 86c0-17 8-27 20-27s20 10 20 27Z" fill="#1f0743" stroke="#fff3dc" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="30" cy="26" r="12.5" fill="#e7b48f" stroke="#1f0743" strokeWidth="2.6" />
      <path d="M18 24c1-9 6-14 12-14s11 5 12 14c-4-4-8-5-12-5s-8 1-12 5Z" fill="#1f0743" stroke="#fff3dc" strokeWidth="2" strokeLinejoin="round" />
      <g fill="none" stroke="#ffd24a" strokeWidth="2.2">
        <rect x="21" y="23" width="7.5" height="5.5" rx="1" />
        <rect x="31.5" y="23" width="7.5" height="5.5" rx="1" />
        <path d="M28.5 25.5h3" />
      </g>
      <path d="M11 59h38" stroke="#fff3dc" strokeWidth="3" strokeLinecap="round" />
      <rect x="9" y="51" width="42" height="8" rx="1.6" fill="#1f0743" stroke="#fff3dc" strokeWidth="2.4" />
      <rect x="13" y="36" width="34" height="18" rx="2" fill="#1f0743" stroke="#fff3dc" strokeWidth="2.4" />
      <rect className="rick-screen" x="16" y="39" width="28" height="12" rx="1" fill="#ffd24a" opacity=".9" />
      <path d="M8.5 61c2.5-5 6-7 9-6M51.5 61c-2.5-5-6-7-9-6" fill="none" stroke="#fff3dc" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
