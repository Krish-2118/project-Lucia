"use client";

import { Arrow } from "@/components/ui/Arrow";
import { memo, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { siteConfig } from "@/config/site";
import { events, places, type EventType, type HackEvent } from "@/content/events";
import { H, W, layers } from "@/content/nitrkl-map";
import "./event-map.css";

const icons: Record<EventType, ReactNode> = {
  checkin: <path d="M6 21V3m0 1h11l-2 4 2 4H6" />,
  ceremony: <path d="M12 3l2.6 5.6 6 .6-4.5 4 1.3 6L12 16l-5.4 3.2 1.3-6-4.5-4 6-.6z" />,
  team: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.4" /><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6m1-5.5c2.8 0 5 2 5 5" /></>,
  code: <path d="M8 7l-5 5 5 5m8-10l5 5-5 5M14 4l-4 16" />,
  workshop: <path d="M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />,
  food: <path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9m8-18c-2.2 2-2.2 7 0 9v9" />,
  mentor: <path d="M4 5h16v11H10l-5 4v-4H4z" />,
  games: <><rect x="2" y="7" width="20" height="11" rx="5" /><path d="M7 10.5v4M5 12.5h4" /><circle cx="16" cy="11" r=".8" /><circle cx="18" cy="14" r=".8" /></>,
  judging: <path d="M9 4h6v3H9zM6 5.5H5v15h14v-15h-1M9 14l2 2 4-4" />,
  trophy: <path d="M7 4h10v5a5 5 0 0 1-10 0zm5 10v3m-4 4h8m-8 0v-1a4 4 0 0 1 8 0v1M7 6H4a3 3 0 0 0 3 4m10-4h3a3 3 0 0 1-3 4" />,
};
const Icon = ({ type }: { type: EventType }) => <svg className="emap-icon" viewBox="0 0 24 24" aria-hidden="true">{icons[type]}</svg>;

// Static campus art from OpenStreetMap: black ground, white roads.
const MapArt = memo(function MapArt() {
  return (
    <svg className="emap-art" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <rect width={W} height={H} fill="#000" />
      <path d={layers.campus} className="l-campus" />
      <path d={layers.green} className="l-green" />
      <path d={layers.water} className="l-water" />
      <path d={layers.pitch} className="l-pitch" />
      <path d={layers.buildings} className="l-building" />
      <path d={layers.foot} className="l-foot" />
      <path d={layers.minor} className="l-road-case" /><path d={layers.major} className="l-major-case" />
      <path d={layers.minor} className="l-road" /><path d={layers.major} className="l-major" />
      <g className="l-labels">{Object.entries(places).map(([n, [x, y]]) => <text key={n} x={x} y={y + 22} textAnchor="middle">{n}</text>)}</g>
    </svg>
  );
});

type Cam = { z: number; x: number; y: number };
type View = Cam & { near: boolean }; // near: zoomed in enough to show building labels
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const tabs: [string, number][] = [["Day 1", 1], ["Day 2", 2], ["All events", 0]];
const HOLD_STEP_MS = 800; // a held arrow key: the 550ms glide plus a short rest on each event

export function EventMap({ onClose }: { onClose: () => void }) {
  const viewport = useRef<HTMLDivElement>(null), reticle = useRef<HTMLDivElement>(null), camRef = useRef<Cam>({ z: 1, x: 0, y: 0 }), anim = useRef(0);
  const drag = useRef<{ x: number; y: number; cam: Cam } | null>(null);
  const lastStep = useRef(0); // when an arrow key last moved to another event
  const [cam, setCamState] = useState<View | null>(null);
  const [day, setDay] = useState(1), [sel, setSel] = useState(events[0].id);
  const shown = day ? events.filter((e) => e.day === day) : events;
  const setCam = (c: Cam) => { camRef.current = c; setCamState({ ...c, near: c.z > limits().min * 2.3 }); };

  const limits = () => {
    // layout size, not getBoundingClientRect: that one is off while the scene zooms in
    const { clientWidth: w, clientHeight: h } = viewport.current!, min = Math.max(w / W, h / H);
    return { w, h, min, max: min * 4 };
  };
  const clamp = (c: Cam): Cam => {
    const L = limits(), z = Math.min(Math.max(c.z, L.min), L.max);
    return { z, x: Math.min(0, Math.max(L.w - W * z, c.x)), y: Math.min(0, Math.max(L.h - H * z, c.y)) };
  };
  const animateTo = (target: Cam) => {
    cancelAnimationFrame(anim.current);
    const from = camRef.current, ms = reduceMotion() ? 1 : 550;
    let t0 = -1; // start time = first frame timestamp
    const tick = (now: number) => {
      if (t0 < 0) t0 = now;
      const p = Math.min((now - t0) / ms, 1), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      setCam({ z: from.z + (target.z - from.z) * e, x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e });
      if (p < 1) anim.current = requestAnimationFrame(tick);
    };
    anim.current = requestAnimationFrame(tick);
  };
  // Centre the event in the part of the screen the panels leave free.
  const flyTo = (ev: HackEvent) => {
    const L = limits(), desk = L.w > 900, z = Math.max(camRef.current.z, L.min * 1.8); // keep the player's zoom if they zoomed in further
    const fx = desk ? L.w * .5 + 40 : L.w / 2, fy = desk ? L.h * .52 : L.h * .36;
    animateTo(clamp({ z, x: fx - ev.x * z, y: fy - ev.y * z }));
  };
  const zoomAt = (cx: number, cy: number, f: number) => {
    cancelAnimationFrame(anim.current);
    const c = camRef.current, L = limits(), z = Math.min(Math.max(c.z * f, L.min), L.max);
    setCam(clamp({ z, x: cx - (cx - c.x) * (z / c.z), y: cy - (cy - c.y) * (z / c.z) }));
  };
  const zoomCentre = (f: number) => { const L = limits(); zoomAt(L.w / 2, L.h / 2, f); };

  const select = (ev: HackEvent) => { setSel(ev.id); flyTo(ev); };
  const step = (dir: number) => { const i = shown.findIndex((e) => e.id === sel); select(shown[(i + dir + shown.length) % shown.length]); };
  const chooseDay = (d: number) => { const first = (d ? events.find((e) => e.day === d) : undefined) ?? events[0]; setDay(d); setSel(first.id); flyTo(first); };

  // Mount-only: camera setup, wheel zoom and resize; the handlers read live values through camRef.
  useEffect(() => {
    const L = limits();
    anim.current = requestAnimationFrame(() => setCam({ z: L.min, x: (L.w - W * L.min) / 2, y: (L.h - H * L.min) / 2 })); // first frame: whole campus, centred
    const t = setTimeout(() => flyTo(events[0]), reduceMotion() ? 0 : 1300); // after the fade-in, the camera glides to the first event
    const resize = () => setCam(clamp(camRef.current));
    const el = viewport.current!;
    const wheel = (e: WheelEvent) => { e.preventDefault(); const r = el.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); };
    el.addEventListener("wheel", wheel, { passive: false });
    addEventListener("resize", resize);
    return () => { clearTimeout(t); cancelAnimationFrame(anim.current); el.removeEventListener("wheel", wheel); removeEventListener("resize", resize); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { // re-bound every render so handlers see current state
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        // Key repeat fires far faster than the camera glides, and every step restarts the glide: let it finish first.
        if (e.repeat && performance.now() - lastStep.current < HOLD_STEP_MS) return;
        lastStep.current = performance.now();
        step(e.key === "ArrowRight" ? 1 : -1);
      }
      else if (e.key === "+" || e.key === "=") zoomCentre(1.4);
      else if (e.key === "-" || e.key === "_") zoomCentre(1 / 1.4);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as Element).closest("button")) return; // left button / touch only; right-click no longer starts a drag
    cancelAnimationFrame(anim.current);
    drag.current = { x: e.clientX, y: e.clientY, cam: camRef.current };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reticle.current) reticle.current.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; // direct style write: no re-render per mouse move
    const d = drag.current; if (d) setCam(clamp({ ...d.cam, x: d.cam.x + e.clientX - d.x, y: d.cam.y + e.clientY - d.y }));
  };
  const up = () => { drag.current = null; };

  return (
    <section className="emap" aria-label="Event map">
      <div className={`emap-viewport${cam?.near ? " is-near" : ""}`} ref={viewport} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}>
        {cam && (
          <div className="emap-world" style={{ transform: `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`, "--z": cam.z } as CSSProperties}>
            <MapArt />
            {shown.map((e, i) => (
              <button key={e.id} className={`emap-blip t-${e.type}${e.id === sel ? " is-sel" : ""}`} style={{ left: e.x, top: e.y, "--i": i } as CSSProperties}
                onClick={() => select(e)} aria-label={`${e.name}, day ${e.day}, time ${e.time}, venue ${e.venue}`} aria-pressed={e.id === sel}>
                <span className="emap-blip-in"><Icon type={e.type} /></span><span className="emap-tip">{e.name}</span>
              </button>
            ))}
          </div>
        )}
        <div className="emap-reticle" ref={reticle} aria-hidden="true" />
      </div>

      <header className="emap-head">
        <button className="back emap-back" aria-label="Main menu" onClick={onClose}><Arrow direction="left" /> <kbd>ESC</kbd></button>
        <p className="emap-title">HACKNITR <b>8.0</b></p>
        <p className="emap-status"><b>OpenCode x DSC presents</b><span>{day ? `Day ${day}` : "Both days"} · {siteConfig.dates.label}</span><span>NIT Rourkela</span></p>
        <nav className="emap-tabs" aria-label="Schedule day">
          <span className="emap-tab is-map" aria-hidden="true">Map</span>
          {tabs.map(([t, d]) => <button key={t} className="emap-tab" aria-pressed={day === d} onClick={() => chooseDay(d)}>{t}</button>)}
        </nav>
      </header>

      <div className="emap-zoom">
        <button aria-label="Zoom in" onClick={() => zoomCentre(1.4)}>+</button>
        <button aria-label="Zoom out" onClick={() => zoomCentre(1 / 1.4)}>−</button>
      </div>

      <ul className="emap-keys" aria-label="Controls">
        <li>Events <kbd><Arrow direction="left" /><span className="sr-only">Left arrow</span></kbd><kbd><Arrow /><span className="sr-only">Right arrow</span></kbd></li>
        <li>Zoom <kbd>Scroll</kbd></li>
        <li>Back <kbd>Esc</kbd></li>
      </ul>
      <p className="emap-credit">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors</p>
    </section>
  );
}
