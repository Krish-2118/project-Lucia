"use client";

import { Arrow } from "@/components/ui/Arrow";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { events, type EventType } from "@/content/events";
import "./timeline.css";

// The schedule as a winding road you scroll down (same data as the event map, src/content/events.ts).
// The road draws itself up to a marker that follows the scroll; each level pops in as the marker reaches it.
const N = events.length;
const VW = 1000, TOP = 150, STEP = 230, DAY_GAP = 150, END = 230; // road geometry in viewBox units (x across 0-1000, y in px)
const key = new Set<EventType>(["code", "ceremony", "judging", "trophy"]); // headline events get the pink accent
const pad = (n: number) => String(n).padStart(2, "0");

// level positions: zig-zag left/right, extra room before each new day for its banner
const pts: { x: number; y: number; dayStart: boolean }[] = [];
events.forEach((e, i) => {
  const dayStart = i === 0 || e.day !== events[i - 1].day;
  const y = i === 0 ? TOP + DAY_GAP : pts[i - 1].y + STEP + (dayStart ? DAY_GAP : 0);
  pts.push({ x: i % 2 ? 700 : 300, y, dayStart });
});
const H = pts[N - 1].y + END;
// Where the road is at each height: [y, x as a share of the width]. Worked out from the curves themselves; asking the browser for points
// along the path (getPointAtLength) froze phones for half a second. y only ever increases along the road, so it can be searched.
const samples: [y: number, x: number][] = [];
{
  const curve = (x0: number, y0: number, c0: number, c1: number, x1: number, y1: number) => {
    for (let i = samples.length ? 1 : 0; i <= 24; i++) {
      const t = i / 24, u = 1 - t; // every curve starts and ends going straight down, so its control points share their end's x
      samples.push([u ** 3 * y0 + 3 * u * u * t * c0 + 3 * u * t * t * c1 + t ** 3 * y1, ((u ** 3 + 3 * u * u * t) * x0 + (3 * u * t * t + t ** 3) * x1) / VW]);
    }
  };
  curve(500, 0, TOP * 0.6, pts[0].y - STEP * 0.6, pts[0].x, pts[0].y);
  for (let i = 1; i < N; i++) {
    const a = pts[i - 1], b = pts[i], k = (b.y - a.y) * 0.55;
    curve(a.x, a.y, a.y + k, b.y - k, b.x, b.y);
  }
  curve(pts[N - 1].x, pts[N - 1].y, pts[N - 1].y + END * 0.5, H - END * 0.5, 500, H - 40);
}
const roadAt = (y: number): [y: number, x: number] => {
  let lo = 1, hi = samples.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (samples[m][0] < y) lo = m + 1; else hi = m; }
  const [y0, x0] = samples[lo - 1], [y1, x1] = samples[lo], t = Math.min(Math.max((y - y0) / (y1 - y0 || 1), 0), 1);
  return [y0 + (y1 - y0) * t, x0 + (x1 - x0) * t];
};
// S-curves with vertical tangents at each level, so the road swings smoothly between sides. Built at the column's real pixel width
// (no stretched viewBox), so the drawn line, its length and the marker all agree.
const roadPath = (w: number) => {
  const X = (x: number) => (x / VW) * w;
  let d = `M${X(500)} 0 C${X(500)} ${TOP * 0.6} ${X(pts[0].x)} ${pts[0].y - STEP * 0.6} ${X(pts[0].x)} ${pts[0].y}`;
  for (let i = 1; i < N; i++) {
    const a = pts[i - 1], b = pts[i], k = (b.y - a.y) * 0.55;
    d += ` C${X(a.x)} ${a.y + k} ${X(b.x)} ${b.y - k} ${X(b.x)} ${b.y}`;
  }
  return d + ` C${X(pts[N - 1].x)} ${pts[N - 1].y + END * 0.5} ${X(500)} ${H - END * 0.5} ${X(500)} ${H - 40}`;
};

export function Timeline({ onClose }: { onClose: () => void }) {
  const root = useRef<HTMLElement>(null), lit = useRef<HTMLDivElement>(null), marker = useRef<HTMLDivElement>(null);
  const column = useRef<HTMLDivElement>(null);
  const [reached, setReached] = useState(0), [w, setW] = useState(VW);
  const d = roadPath(w);

  useLayoutEffect(() => setW(column.current!.clientWidth || VW), []); // the real width before the first paint
  useEffect(() => { // track the column width so the road is drawn at real size
    const ro = new ResizeObserver(([entry]) => setW(Math.round(entry.contentRect.width)));
    ro.observe(column.current!);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = root.current!, col = column.current!, tail = lit.current!, inner = tail.firstElementChild as HTMLElement;
    let frame = 0;
    const draw = () => {
      frame = 0;
      // The marker rides at 55% of the screen height. Over the last stretch of scrolling it speeds up,
      // because the page stops before that line reaches the end of the road (on phones and on tall screens).
      const view = el.clientHeight, top = el.scrollTop, left = el.scrollHeight - view - top;
      const catchUp = Math.max(view * 0.45 - left, 0);
      // Never above the first level: on a short screen the page would otherwise open on an empty road.
      const y = Math.min(Math.max(top + view * 0.55 - col.offsetTop + catchUp, pts[0].y), H);
      const [py, x] = roadAt(y);
      // The pink road is uncovered down to the marker by sliding its window and the road inside it in opposite directions: only
      // transforms move, so scrolling never redraws the (very tall) road.
      tail.style.transform = `translateY(${py - H}px)`;
      inner.style.transform = `translateY(${H - py}px)`;
      marker.current!.style.transform = `translate(${x * w}px,${py}px)`;
      setReached(pts.filter((p) => p.y <= y + 1).length);
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(draw); };
    draw();
    el.addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => { cancelAnimationFrame(frame); el.removeEventListener("scroll", queue); removeEventListener("resize", queue); };
  }, [w]); // the marker's x follows the width

  return (
    <section className="scene timeline" ref={root}>
      <header className="tl-head">
        <button className="back" aria-label="Main menu" onClick={onClose}><Arrow direction="left" /> <kbd>ESC</kbd></button>
        <div className="tl-title">
          <p className="eyebrow">HACKNITR 8.0 • NIT ROURKELA</p>
          <h2>TIMELINE</h2>
        </div>
        <p className="tl-count"><b>{pad(reached)}</b>/{pad(N)}</p>
      </header>

      <div className="tl-road" ref={column} style={{ height: H }}>
        <svg className="tl-svg" viewBox={`0 0 ${w} ${H}`} aria-hidden="true">
          <path className="tl-path-base" d={d} />
          <path className="tl-path-dash" d={d} />
        </svg>
        <div className="tl-lit" ref={lit} aria-hidden="true">
          <svg className="tl-svg" viewBox={`0 0 ${w} ${H}`}><path className="tl-path-lit" d={d} /></svg>
        </div>
        <div className="tl-marker" ref={marker} aria-hidden="true"><i /></div>

        {events.map((e, i) => {
          const p = pts[i];
          return (
            <div key={e.id}>
              {p.dayStart && (
                <p className={`tl-day${reached > i || p.y - DAY_GAP * 0.6 < 0 ? " is-on" : ""}`} style={{ top: p.y - DAY_GAP * 0.62 }}><span>DAY</span>{e.day}</p>
              )}
              <div className={`tl-level ${p.x < VW / 2 ? "is-left" : "is-right"}${key.has(e.type) ? " is-key" : ""}${i < reached ? " is-on" : ""}`}
                style={{ left: `${(p.x / VW) * 100}%`, top: p.y } as CSSProperties}>
                <span className="tl-badge"><b>{pad(i + 1)}</b></span>
                <div className="tl-text">
                  <h3>{e.name}</h3>
                  <p>{e.at} · {e.time}</p>
                </div>
              </div>
            </div>
          );
        })}
        <p className={`tl-finish${reached === N ? " is-on" : ""}`} style={{ top: H - 40 }}>FINISH</p>
      </div>
    </section>
  );
}
