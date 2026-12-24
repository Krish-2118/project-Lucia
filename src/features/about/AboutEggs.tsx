"use client";

import { useBackClosesPopup } from "@/components/ui/useBackClosesPopup";
import { useCallback, useEffect, useRef, useState } from "react";
import { useEscape } from "@/components/ui/useEscape";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { createPortal } from "react-dom";
import { ClaimPoint } from "@/features/hunt/ClaimPoint";
import { unlock } from "@/features/hunt/hunt";
import styles from "./about.module.css";

/* Easter eggs on the About page. The GPS wrong turn lives in AboutGps.tsx. */

const MAX_STARS = 6;
const START_STARS = 0;

/** A flag that turns on when triggered and switches itself off after `ms`. `run` counts the triggers. */
function useTimedFlag(ms: number) {
  const [run, setRun] = useState(0);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!run) return;
    const timer = window.setTimeout(() => setShown(false), ms);
    return () => window.clearTimeout(timer);
  }, [run, ms]);

  const trigger = useCallback(() => {
    setShown(true);
    setRun((count) => count + 1);
  }, []);

  const stop = useCallback(() => setShown(false), []);

  return { shown, run, trigger, stop };
}

const SIREN_SECONDS = 3;
const SIREN_SWEEP = 0.32; // one rise-and-fall of the yelp

/** A police "yelp" siren (pitch sweeping up and down fast), made with the Web Audio API (no sound file). */
const playSiren = () => {
  if (!("AudioContext" in window)) return;
  const audio = new AudioContext();
  const stop = () => { if (audio.state !== "closed") void audio.close(); };
  const filter = audio.createBiquadFilter();
  const volume = audio.createGain();
  filter.type = "lowpass";
  filter.frequency.value = 2600;
  volume.connect(filter).connect(audio.destination);

  const now = audio.currentTime;
  const end = now + SIREN_SECONDS;
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime(0.09, now + 0.08);
  volume.gain.setValueAtTime(0.09, end - 0.3);
  volume.gain.linearRampToValueAtTime(0, end);

  for (const [type, level] of [
    ["triangle", 1],
    ["square", 0.18],
  ] as const) {
    const tone = audio.createOscillator();
    const mix = audio.createGain();
    tone.type = type;
    mix.gain.value = level;
    tone.frequency.setValueAtTime(700, now);
    for (let at = now; at < end; at += SIREN_SWEEP) {
      tone.frequency.linearRampToValueAtTime(1500, at + SIREN_SWEEP / 2);
      tone.frequency.linearRampToValueAtTime(700, at + SIREN_SWEEP);
    }
    tone.connect(mix).connect(volume);
    tone.start(now);
    tone.stop(end);
  }
  window.setTimeout(stop, SIREN_SECONDS * 1000 + 300);
  return stop;
};

/* EDIT ME: the wanted poster that opens at the top wanted level. */
const poster = {
  wanted: ["Builders", "Designers", "Dreamers"],
  crime: "For crimes against boring ideas",
  reward: "₹ 8,00,000",
  lastSeen: "Heading to NIT Rourkela for HACKNITR 8.0",
};

/**
 * Wanted stars: each click adds one. At the top level (six stars) a siren wails, the stars blink, police lights flash round the screen,
 * and a WANTED poster invites you to the hackathon. Closing the poster loses the cops: the stars drop to zero.
 */
export function AboutWanted({ onRegister }: { onRegister: () => void }) {
  const [stars, setStars] = useState(START_STARS);
  const [bumps, setBumps] = useState(0);
  const [posterOpen, setPosterOpen] = useState(false);
  const { shown: flashing, run, trigger, stop: stopFlashing } = useTimedFlag(3200);
  const close = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  useFocusTrap(dialog, posterOpen);
  const caught = useRef(false); // at the top level, until the poster is up or was left sealed

  const siren = useRef<() => void>(undefined);
  useEffect(() => () => siren.current?.(), []); // leaving About silences it

  const tap = async () => {
    if (caught.current) return;
    const next = Math.min(stars + 1, MAX_STARS);
    setStars(next);
    setBumps((count) => count + 1);
    if (next < MAX_STARS) return;
    caught.current = true;
    siren.current = playSiren();
    trigger();
    if (await unlock("wanted")) setPosterOpen(true);
    else {
      siren.current?.();
      stopFlashing();
      setStars(0);
    }
    caught.current = false;
  };

  const losePolice = useCallback(() => {
    siren.current?.();
    stopFlashing();
    setPosterOpen(false);
    setStars(0);
  }, [stopFlashing]);
  useBackClosesPopup(posterOpen, losePolice);

  // While the poster is up: focus its close button, and Escape closes it.
  useEffect(() => {
    if (!posterOpen) return;
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") losePolice();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [posterOpen, losePolice]);

  const bumpClass = flashing ? styles.wantedFlash : bumps ? styles.wantedBump : undefined;

  return (
    <>
      <button type="button" className={styles.wanted} onClick={tap} aria-label={`Wanted level: ${stars} of ${MAX_STARS} stars`}>
        <span key={bumps} className={bumpClass}>
          {"★".repeat(stars) + "☆".repeat(MAX_STARS - stars)}
        </span>
      </button>
      {flashing &&
        createPortal(<div key={run} className={`${styles.eggLayer} ${styles.policeLayer}`} aria-hidden="true" />, document.body)}
      {posterOpen &&
        createPortal(
          <div className={`${styles.eggLayer} ${styles.posterLayer}`}>
            <div ref={dialog} className={styles.poster} role="dialog" aria-modal="true" aria-labelledby="wanted-poster-title">
              <button ref={close} type="button" className={styles.posterClose} onClick={losePolice} aria-label="Close the poster">
                ×
              </button>
              <p className={styles.posterStars} aria-hidden="true">
                {"★".repeat(MAX_STARS)}
              </p>
              <h2 id="wanted-poster-title" className={styles.posterTitle}>
                Wanted
              </h2>
              <p className={styles.posterWho}>{poster.wanted.join(" · ")}</p>
              <p className={styles.posterCrime}>{poster.crime}</p>
              <p className={styles.posterReward}>
                <span>Reward</span>
                {poster.reward}
              </p>
              <p className={styles.posterSeen}>
                <span>Last seen</span>
                {poster.lastSeen}
              </p>
              <ClaimPoint egg="wanted" className={styles.eggClaim} />
              <button type="button" onClick={onRegister} className={styles.posterLink}>
                Turn yourself in <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** A deep ship's horn (one short blast, one long), made with the Web Audio API (no sound file). */
const playHorn = () => {
  if (!("AudioContext" in window)) return;
  const audio = new AudioContext();
  const filter = audio.createBiquadFilter();
  const volume = audio.createGain();
  filter.type = "lowpass";
  filter.frequency.value = 700;
  volume.gain.value = 0;
  volume.connect(filter).connect(audio.destination);

  const now = audio.currentTime;
  for (const [start, end] of [
    [0, 0.45],
    [0.6, 1.7],
  ] as const) {
    volume.gain.setValueAtTime(0, now + start);
    volume.gain.linearRampToValueAtTime(0.16, now + start + 0.08);
    volume.gain.setValueAtTime(0.16, now + end - 0.12);
    volume.gain.linearRampToValueAtTime(0, now + end);
  }

  for (const frequency of [98, 123, 147]) {
    const tone = audio.createOscillator();
    tone.type = "sawtooth";
    tone.frequency.value = frequency;
    tone.connect(volume);
    tone.start(now);
    tone.stop(now + 1.8);
  }
  window.setTimeout(() => void audio.close(), 2100);
};

const HONKS_TO_STOP = 3;
const BRAKE_MS = 450;

/** Where the stopped boat sits inside the closing scene, so the captain's bubble can sit above it. */
type Spot = { left: number; top: number };

/**
 * Cruise boat horn: click the boat on the river in the closing scene and it sounds its horn (with a little jolt).
 * Sound it three times and it stops; the captain offers you a boarding pass to HACKNITR.
 * Close the bubble and the boat sails on.
 */
export function AboutBoat({ onRegister }: { onRegister: () => void }) {
  const boat = useRef<HTMLDivElement>(null);
  const [honks, setHonks] = useState(0);
  const [spot, setSpot] = useState<Spot | null>(null);
  const stopped = honks >= HONKS_TO_STOP;

  // Stop: slow the boat's own sailing animation, then hold it (so it never jumps), and call the captain.
  useEffect(() => {
    const element = boat.current;
    if (!stopped || !element) return;
    const drives = element.getAnimations();
    for (const drive of drives) drive.updatePlaybackRate(0.3);
    let here = true;
    const brake = window.setTimeout(async () => {
      for (const drive of drives) drive.pause();
      const opened = await unlock("boat");
      if (!here) return;
      if (!opened) return setHonks(0); // left sealed: it sails on
      const scene = element.offsetParent?.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      setSpot({ left: box.left - (scene?.left ?? 0), top: box.top - (scene?.top ?? 0) });
    }, BRAKE_MS);
    return () => {
      here = false;
      window.clearTimeout(brake);
      for (const drive of drives) {
        drive.updatePlaybackRate(1);
        drive.play();
      }
    };
  }, [stopped]);

  const honk = () => {
    playHorn();
    if (!stopped) setHonks(honks + 1);
  };

  const leave = () => {
    setSpot(null);
    setHonks(0);
  };
  useEscape(!!spot, leave);
  useBackClosesPopup(!!spot, leave);

  return (
    <>
      <div ref={boat} className={styles.closingBoat}>
        <button type="button" className={styles.boatButton} aria-label="Cruise boat: sound the horn" onClick={honk}>
          <span key={honks} className={`${styles.boatArt} ${honks ? styles.boatJolt : ""}`} />
        </button>
      </div>
      {spot && (
        <div className={styles.captain} style={{ left: spot.left, top: spot.top }} role="status">
          <button type="button" className={styles.captainClose} onClick={leave} aria-label="Close and let the boat sail on">
            ×
          </button>
          <span className={styles.captainName}>Captain</span>
          Boarding pass to HACKNITR 8.0?
          <ClaimPoint egg="boat" className={styles.eggClaim} />
          <button type="button" onClick={onRegister} className={styles.captainLink}>
            Register now <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </>
  );
}
