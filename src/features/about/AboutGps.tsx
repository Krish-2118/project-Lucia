"use client";

import { useBackClosesPopup } from "@/components/ui/useBackClosesPopup";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { huntCopy } from "@/content/eggs";
import { useEscape } from "@/components/ui/useEscape";
import { ClaimPoint } from "@/features/hunt/ClaimPoint";
import { unlock, useHunt } from "@/features/hunt/hunt";
import styles from "./about.module.css";

const TRIP_MS = 3200;
const DETOUR_MS = 5200;
const DISTANCE_M = 420;
const ARRIVED = "Arrived";
const DESTINATION = "Destination";

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const distanceLeft = (progress: number) =>
  progress < 1 ? `${Math.ceil(DISTANCE_M * (1 - Math.max(progress, 0)))} m` : ARRIVED;
const degrees = (radians: number) => (radians * 180) / Math.PI;

/** How the blip is drawn besides its spot on the road. */
type Pose = { facing?: number; offRoad?: number; turn?: number; hidden?: boolean };
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The GPS strip under the hero: the blip drives to the venue once, when the strip scrolls into view.
 * Easter egg: tap the GPS radar and it takes a wrong turn before finding its way.
 * Each time it restarts the trip from "You are here" and goes wrong on the way, sillier every repeat:
 * a U-turn, then flying off the map, then loop-the-loops.
 */
export function AboutGps({ destination, place }: { destination: string; place: string }) {
  const bar = useRef<HTMLDivElement>(null);
  const distance = useRef<HTMLElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const busy = useRef(false);
  const detours = useRef(0);
  // This egg has no card of its own, so a bar with "Claim point" comes up. Claiming swaps it for the "secret found" notice; on later
  // visits it says "Point claimed".
  const [prompt, setPrompt] = useState<"claim" | "claimed" | null>(null);
  const claimed = !!useHunt().me?.found.includes("gps");

  /** Moves the blip: progress along the road (0–1, can overshoot), facing (1 forward, -1 back), rem off the road, tilt. */
  const show = (progress: number, label: string, readout: string, pose: Pose = {}) => {
    const element = bar.current;
    if (!element || !distance.current || !status.current) return;
    const { facing = 1, offRoad = 0, turn = 0, hidden = false } = pose;
    element.style.setProperty("--gps", String(progress));
    element.style.setProperty("--gps-dir", String(facing));
    element.style.setProperty("--gps-y", String(offRoad));
    element.style.setProperty("--gps-turn", `${turn}deg`);
    element.style.setProperty("--gps-show", hidden ? "0" : "1");
    // Only when the text changed: writing it lays the whole strip out again.
    if (status.current.textContent !== label) status.current.textContent = label;
    if (distance.current.textContent !== readout) distance.current.textContent = readout;
  };

  const drive = (ms: number, step: (t: number) => void, done: () => void) => {
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / ms, 1);
      step(t);
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else done();
    };
    frame.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const element = bar.current;
    if (!element || !("IntersectionObserver" in window) || reducedMotion()) return;

    show(0, DESTINATION, distanceLeft(0));
    element.dataset.gps = "waiting";

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        busy.current = true;
        element.dataset.gps = "driving";
        drive(
          TRIP_MS,
          (t) => {
            const progress = easeInOut(t);
            show(progress, DESTINATION, distanceLeft(progress));
          },
          () => {
            busy.current = false;
            element.dataset.gps = "arrived";
          },
        );
      },
      { threshold: 0.6 },
    );
    observer.observe(element);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
      busy.current = false;
      show(1, DESTINATION, ARRIVED);
      delete element.dataset.gps;
    };
  }, []);

  const tapRadar = () => {
    const element = bar.current;
    if (!element || busy.current) return;
    busy.current = true;
    element.dataset.gps = "lost";

    const arrive = async () => {
      busy.current = false;
      element.dataset.gps = "arrived";
      show(1, DESTINATION, ARRIVED);
      const opened = element.isConnected && await unlock("gps");
      if (opened) setPrompt(opened.done ? "claimed" : "claim");
    };

    if (reducedMotion()) {
      show(1, "Recalculating…", "???");
      window.setTimeout(arrive, 1500);
      return;
    }

    const round = detours.current;
    detours.current += 1;
    drive(DETOUR_MS, (t) => detourFrame(round, t), arrive);
  };

  /**
   * One frame of the wrong turn. Every detour restarts the trip from "You are here" and heads for the venue;
   * `round` counts earlier detours, and each one goes wrong in a sillier way than the last.
   */
  const detourFrame = (round: number, t: number) => {
    if (t < 0.1) {
      // Back at the start, shaking while it works out the route.
      show(0, "Recalculating…", "???", { offRoad: Math.sin(t * 160) * 0.15 });
      return;
    }

    const toward = (from: number, to: number, start: number, end: number, label = DESTINATION) => {
      const progress = from + (to - from) * easeInOut((t - start) / (end - start));
      show(progress, label, distanceLeft(progress));
    };

    if (round === 0) {
      // Heads out, makes a U-turn halfway, swerves back, then sorts itself out and arrives.
      if (t < 0.4) toward(0, 0.65, 0.1, 0.4);
      else if (t < 0.65) {
        const k = easeInOut((t - 0.4) / 0.25);
        const progress = 0.65 - 0.35 * k;
        show(progress, "Wrong way!", distanceLeft(progress), { facing: -1, offRoad: Math.sin(k * Math.PI * 3) * 1.1 });
      } else toward(0.3, 1, 0.65, 1);
      return;
    }

    if (round === 1) {
      // Drives all the way in, misses the brakes and launches off the map, then respawns at the start.
      if (t < 0.42) toward(0, 1, 0.1, 0.42);
      else if (t < 0.68) {
        const k = (t - 0.42) / 0.26;
        const lift = -2.4 * k + 3 * k * k; // up, then falling
        show(1 + 0.3 * k, "Off the map!", "???", { offRoad: lift, turn: degrees(Math.atan2(-2.4 + 6 * k, 3)) });
      } else if (t < 0.76) {
        show(0, "Respawning…", distanceLeft(0), { hidden: Math.floor(t * 60) % 2 === 0 });
      } else toward(0, 1, 0.76, 1);
      return;
    }

    // Drives to the middle of the road, does loop-the-loops (one more each time, up to four), then carries on.
    const loops = Math.min(round - 1, 4);
    if (t < 0.3) toward(0, 0.5, 0.1, 0.3);
    else if (t < 0.8) {
      const angle = ((t - 0.3) / 0.5) * loops * 2 * Math.PI;
      const progress = 0.5 + 0.06 * Math.sin(angle);
      const turn = degrees(Math.atan2(-1.2 * Math.sin(angle), 2.6 * Math.cos(angle)));
      show(progress, "Loop-de-loop!", distanceLeft(progress), { offRoad: -1.2 * (1 - Math.cos(angle)), turn });
    } else toward(0.5, 1, 0.8, 1);
  };

  const prompting = prompt === "claimed" || (prompt === "claim" && !claimed);
  useEscape(prompting, () => setPrompt(null));
  useBackClosesPopup(prompting, () => setPrompt(null));

  return (
    <div ref={bar} className={styles.gpsBar} style={{ "--gps": 1 } as CSSProperties}>
      <div className={styles.gpsInner}>
        <button type="button" className={styles.gpsTag} onClick={tapRadar} aria-label="GPS">
          <span className={styles.gpsIcon} aria-hidden="true" />
          GPS
        </button>
        <div className={styles.gpsRoute} aria-hidden="true">
          <span className={styles.gpsStart}>You are here</span>
          <span className={styles.gpsTrack}>
            <i className={styles.gpsBlip} />
          </span>
          <span className={styles.gpsEnd}>★ {place}</span>
        </div>
        <p className={styles.gpsReadout}>
          <span ref={status} className={styles.gpsLabel}>
            {DESTINATION}
          </span>
          {destination}
          <span aria-hidden="true"> · </span>
          <strong ref={distance} aria-hidden="true">
            {ARRIVED}
          </strong>
          <span className="sr-only">, at {place}</span>
        </p>
      </div>
      {prompting && createPortal(
        <div className="hunt-bar" role="region" aria-label={huntCopy.gpsTitle}>
          <p role="status">{huntCopy.gpsTitle}</p>
          <ClaimPoint egg="gps" />
          <button type="button" className="hunt-quiet" onClick={() => setPrompt(null)}>{huntCopy.close}</button>
        </div>,
        document.body,
      )}
    </div>
  );
}
