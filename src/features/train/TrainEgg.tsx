"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { cancelUnlock, setNoteBack, unlock } from "@/features/hunt/hunt";
import type { Opened } from "@/features/hunt/types";
import { TrainLetter } from "./TrainLetter";
import { playCaseThud, playTrainHorn } from "./train-sound";
import "./train.css";

type Vars = CSSProperties & Record<`--${string}`, string>;
type Phase = "idle" | "dropping" | "ready" | "opened";
type Geometry = { x: number; door: number; platform: number; caseTo: number };

// Click the passing metro: it brakes, its doors open, a commuter steps out and drops a briefcase
// on the platform. Click the briefcase for a note. Everything is positioned in % of the scene art,
// so it follows the intro's cover scaling and wordmark mask; the letter itself is portalled out of
// the mask so it can open on a clean screen.
const READY_MS = 1_450; // the case lands at ~1,440ms (520ms delay + 920ms drop)
const STALE_MS = 14_000; // an unread case tidies itself away
const RESUME_MS = 2_800; // the train moves on even if the note is still open
// Door centres as a fraction of train.webp's width (the tall seams in the sprite: 197, 429, 664, 894, 1137, 1368 of 1640).
// The commuter exits the one nearest the click, so the doors always line up with the art.
const DOORS = [0.1201, 0.2616, 0.4049, 0.5451, 0.6933, 0.8341];

export function TrainEgg() {
  const root = useRef<HTMLDivElement>(null);
  const train = useRef<HTMLDivElement | null>(null);
  const briefcase = useRef<HTMLButtonElement>(null);
  const stopButton = useRef<HTMLButtonElement>(null);
  const waiting = useRef<ReturnType<typeof setInterval>>(undefined);
  const opening = useRef(false);
  const byKeys = useRef(false); // the note was opened from the keyboard
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const phase = useRef<Phase>("idle");
  const stale = useRef<ReturnType<typeof setTimeout>>(undefined);
  const startRef = useRef<(clickX?: number) => void>(() => {});
  const [shown, setShown] = useState<Phase>("idle");
  const [geometry, setGeometry] = useState<Geometry | null>(null);
  const [note, setNote] = useState<Opened | null>(null);
  const [from, setFrom] = useState<DOMRect | null>(null);
  const [coming, setComing] = useState(false);

  const clearTimers = () => {
    clearTimeout(stale.current);
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const later = (ms: number, run: () => void) => {
    timers.current.push(setTimeout(run, ms));
  };

  const setPhase = (next: Phase) => {
    phase.current = next;
    setShown(next);
  };

  const reset = () => {
    clearTimers();
    if (train.current) {
      train.current.style.animationPlayState = "";
      train.current.classList.remove("is-honking");
    }
    setGeometry(null);
    setNote(null);
    setFrom(null);
    setPhase("idle");
    setNoteBack(null);
  };

  const expire = () => {
    clearTimeout(stale.current);
    stale.current = setTimeout(() => {
      if (phase.current !== "ready") return;
      if (briefcase.current?.matches(":focus-visible")) return expire(); // a keyboard user is on it
      reset();
    }, STALE_MS);
  };

  const open = async () => {
    if (phase.current !== "ready" || !briefcase.current || opening.current) return;
    const box = briefcase.current.getBoundingClientRect(), keys = briefcase.current.matches(":focus-visible");
    clearTimeout(stale.current); // the case waits while the visitor signs in
    // Back drops the unlock, or closes the note once it is up.
    setNoteBack(() => (phase.current === "opened" ? reset() : cancelUnlock()));
    opening.current = true; // a second click meanwhile must not touch the first one's Back
    const opened = await unlock("train");
    opening.current = false;
    if (phase.current !== "ready") return;
    if (!opened) { setNoteBack(null); return expire(); }
    byKeys.current = keys;
    setNote(opened);
    setFrom(box);
    setPhase("opened");
  };

  const start = (clickX?: number) => {
    if (phase.current !== "idle") return;
    // Only when the city is actually on screen: the white overlay hides it after the first scroll,
    // and an invisible train should not be able to start the show.
    if (document.querySelector(".opening")?.classList.contains("done")) return;
    const overlay = document.querySelector<HTMLElement>(".opening-overlay");
    if (overlay && Number(getComputedStyle(overlay).opacity) > 0.4) return;
    const art = root.current?.parentElement;
    const trainEl = train.current;
    if (!art || !trainEl) return;
    const artBox = art.getBoundingClientRect();
    const trainBox = trainEl.getBoundingClientRect();
    const trackBox = trainEl.parentElement?.getBoundingClientRect();
    if (artBox.width < 1 || trainBox.width < 1) return;

    // Pick the door nearest the click, but only one the track window is actually showing.
    // From the keyboard there is no click to say it is in view: narrow screens show only part of the track, so stay inside the window.
    const view = clickX === undefined ? [0, innerWidth] : [-Infinity, Infinity];
    const left = Math.max(trainBox.left, trackBox?.left ?? trainBox.left, view[0]);
    const right = Math.min(trainBox.right, trackBox?.right ?? trainBox.right, view[1]);
    const margin = trainBox.width * 0.05;
    const doors = DOORS.map((f) => ({ f, at: trainBox.left + trainBox.width * f }))
      .filter((d) => d.at > left + margin && d.at < right - margin);
    if (!doors.length) return; // a sliver of train: no door to open yet
    const target = clickX ?? (left + right) / 2;
    const doorFraction = doors.reduce((best, d) => (Math.abs(d.at - target) < Math.abs(best.at - target) ? d : best)).f;

    const platform = (((trackBox ? trackBox.bottom : trainBox.bottom) - artBox.top) / artBox.height) * 100;
    // The doors in the sprite run from 14% to 74% of its height; the void is drawn over that span.
    const door = ((trainBox.top + trainBox.height * 0.142 - artBox.top) / artBox.height) * 100;
    const x = ((trainBox.left + trainBox.width * doorFraction - artBox.left) / artBox.width) * 100;
    setGeometry({ x, door, platform, caseTo: platform - 2.2 });
    setPhase("dropping");

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    playTrainHorn();
    if (!reduce) {
      trainEl.style.animationPlayState = "paused";
      trainEl.classList.add("is-honking");
      later(760, () => trainEl.classList.remove("is-honking"));
      later(RESUME_MS, () => {
        trainEl.style.animationPlayState = "";
      });
    }

    later(reduce ? 60 : READY_MS, () => {
      if (phase.current !== "dropping") return;
      setPhase("ready");
      playCaseThud();
      expire();
    });
  };

  useEffect(() => {
    startRef.current = start;
  });

  // The keyboard's way to stop the metro. It may be out of sight just now, so this waits until it can stop.
  const hail = () => {
    clearInterval(waiting.current);
    if (phase.current !== "idle") return;
    start();
    const stopped = () => (phase.current as Phase) !== "idle";
    if (stopped()) return;
    setComing(true);
    waiting.current = setInterval(() => {
      const watching = !!document.querySelector(".opening.covering");
      if (watching) startRef.current();
      if (watching && !stopped()) return;
      clearInterval(waiting.current);
      setComing(false);
    }, 200);
  };
  useEffect(() => () => clearInterval(waiting.current), []);

  // Once a note opened from the keyboard closes, the briefcase is gone: back to the button that called the metro.
  useEffect(() => {
    if (note || !byKeys.current) return;
    byKeys.current = false;
    stopButton.current?.focus({ preventScroll: true });
  }, [note]);

  useEffect(() => {
    const art = root.current?.parentElement;
    const trainEl = art?.querySelector<HTMLDivElement>(".living-train");
    if (!trainEl) return;
    train.current = trainEl;
    trainEl.classList.add("is-egg");
    const onClick = (event: MouseEvent) => startRef.current(event.clientX);
    trainEl.addEventListener("click", onClick);
    return () => {
      trainEl.removeEventListener("click", onClick);
      trainEl.classList.remove("is-egg", "is-honking");
      trainEl.style.animationPlayState = "";
      train.current = null;
    };
  }, []);

  useEffect(
    () => () => {
      clearTimers();
      setNoteBack(null);
    },
    [],
  );

  return (
    <>
      <div className="train-egg" ref={root}>
        <button ref={stopButton} type="button" className="train-hail" onClick={hail}>{coming ? "The metro is coming" : "Stop the metro"}</button>
        <span className="sr-only" role="status">
          {coming ? "The metro is coming." : shown === "dropping" ? "The metro stops." : shown === "ready" ? "A commuter dropped a briefcase." : ""}
        </span>
        {geometry && shown !== "idle" && (
          <>
            <span
              className="train-door"
              style={{ left: `${geometry.x}%`, top: `${geometry.door}%` }}
            />
            <span
              className="train-commuter"
              style={
                {
                  left: `${geometry.x}%`,
                  top: `${geometry.door}%`,
                  "--commuter-from": `${geometry.door + 0.6}%`,
                  "--commuter-to": `${geometry.platform - 5.2}%`,
                } as Vars
              }
            >
              <Commuter />
            </span>
            <button
              ref={briefcase}
              type="button"
              className={`train-case${shown === "ready" ? " is-ready" : ""}${shown === "opened" ? " is-open" : ""}`}
              style={
                {
                  left: `${geometry.x}%`,
                  "--case-from": `${geometry.door + 3.2}%`,
                  "--case-to": `${geometry.caseTo}%`,
                } as Vars
              }
              onClick={open}
              title="Lost & found: open the briefcase"
              aria-label="Lost & found: open the briefcase"
            >
              <span className="train-case-glow" />
              <span className="train-case-art">
                <Briefcase />
              </span>
              <span className="train-case-tag">LOST &amp; FOUND</span>
            </button>
          </>
        )}
      </div>
      {note && createPortal(
        <TrainLetter egg={note} from={from} onClose={reset} />,
        document.body,
      )}
    </>
  );
}

// A tiny commuter: hat, coat, one arm out, one leg already on the platform.
function Commuter() {
  return (
    <svg viewBox="0 0 24 46" aria-hidden="true">
      <circle cx="12" cy="6" r="4" fill="#1f0743" stroke="#fff3dc" strokeWidth="1.6" />
      <path d="M6.5 15.5h11l1.6 14h-14.2z" fill="#1f0743" stroke="#fff3dc" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M17.5 18.5l5.5 6" stroke="#fff3dc" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M9.5 29.5l-2 13M14.5 29.5l2 13" stroke="#1f0743" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M4 42.5h5M15 42.5h5" stroke="#fff3dc" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Briefcase() {
  return (
    <svg viewBox="0 0 40 30" aria-hidden="true">
      <rect x="2.5" y="8.5" width="35" height="19" rx="3.5" fill="#1f0743" stroke="#fff3dc" strokeWidth="2.4" />
      <path d="M14 8.5V6a2.5 2.5 0 0 1 2.5-2.5h7A2.5 2.5 0 0 1 26 6v2.5" fill="none" stroke="#fff3dc" strokeWidth="2.4" />
      <rect x="16.5" y="15.5" width="7" height="5" rx="1" fill="#ffd24a" />
      <path d="M2.5 14h35" stroke="#fff3dc" strokeWidth="1.2" opacity=".45" />
    </svg>
  );
}
