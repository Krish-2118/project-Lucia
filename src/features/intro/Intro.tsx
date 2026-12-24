"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LivingScene } from "@/components/scene/LivingScene";
import { TrainEgg } from "@/features/train/TrainEgg";
import "./intro.css";

// Scroll timeline ported from gta6.bsdesign (anime.js onScroll): keyframes spread evenly over [start, end] in vh, out(2) ease per segment.
const ease = (t: number) => 1 - (1 - t) ** 2;
export function at(y: number, start: number, end: number, values: number[]) {
  const n = values.length - 1;
  const p = Math.min(Math.max((y - start) / (end - start), 0), 1) * n;
  const i = Math.min(Math.floor(p), n - 1);
  return values[i] + (values[i + 1] - values[i]) * ease(p - i);
}

// The HACKNITR mask (Anton outlines, 694x175) zooms around the stem of its I, which stays filled at full zoom: the opening frame is all scene, no black.
const RATIO = 175 / 694.14, CROSS = [0.7214, 0.5];

const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const skipIntro = () => scrollTo({ top: document.documentElement.scrollHeight, behavior: reduceMotion() ? "auto" : "smooth" });

// 0-100vh: the scene zooms out into the HACKNITR letters, which turn cream.
// Progress is measured against sizes that do not change while a phone's address bar slides in and out (svh and lvh, not innerHeight):
// otherwise every time the bar moves, the wordmark jumps.
// 100-200vh: the cream wordmark flies onto the menu's logo while the menu (children) fades in underneath.
export function Intro({ children }: { children: ReactNode }) {
  const skipping = useRef(false); // "Skip intro" is on its way to the end
  const hero = useRef<HTMLElement>(null), skip = useRef<HTMLButtonElement>(null), ground = useRef<HTMLDivElement>(null);
  const mask = useRef<HTMLDivElement>(null), overlay = useRef<HTMLDivElement>(null), bg = useRef<HTMLDivElement>(null), content = useRef<HTMLDivElement>(null);

  // Reduced motion switched on or off while the page is open: the intro below sets itself up again.
  const [turn, setTurn] = useState(0), wasStill = useRef(false);
  useEffect(() => {
    const setting = matchMedia("(prefers-reduced-motion: reduce)"), change = () => setTurn((n) => n + 1);
    setting.addEventListener("change", change);
    return () => setting.removeEventListener("change", change);
  }, []);

  useEffect(() => {
    const logo = document.querySelector<HTMLElement>(".brand-logo");
    if (!logo || !hero.current) return;
    if (reduceMotion()) { wasStill.current = true; hero.current.classList.add("done"); return; }
    const section = hero.current, stage = section.firstElementChild as HTMLElement;
    const menu = logo.closest("main");
    const probe = document.createElement("div"); // 100lvh in px: the screen with the address bar hidden
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:0;height:100lvh";
    section.append(probe);
    let frame = 0, w = 0, h = 0, range = 1, seen = 0; // seen: progress (0-1) as last drawn
    const measure = () => {
      w = document.documentElement.clientWidth; // excludes the scrollbar, matching CSS centring
      h = stage.offsetHeight;
      range = Math.max(1, section.offsetHeight - (probe.offsetHeight || innerHeight));
    };
    const draw = () => {
      frame = 0;
      if (!hero.current || !mask.current || !skip.current || !ground.current || !bg.current || !overlay.current || !content.current) return;
      const y = 200 * Math.min(Math.max(-hero.current.getBoundingClientRect().top / range, 0), 1); // 0-200
      seen = y / 200;
      if (seen >= 0.999) skipping.current = false; // arrived
      const rest = Math.min(600, w * 0.8), start = 40 * w;
      const k = at(y, 0, 200, [1, 0, 0]); // zoom: 1 = scene fills the screen, 0 = wordmark at rest; log space so the zoom feels even
      // landing: 0 = centred, 1 = exactly on the menu logo. It lands by 180vh and holds still, so the hand-off below happens with nothing moving.
      const t = at(y, 100, 180, [0, 1]);
      const fadeOut = Math.min(Math.max((y - 180) / 13, 0), 1); // 180-193vh: the wordmark fades away over the identical logo; the rest is slack, so a finger resting on the menu can't un-land it
      const b = logo.getBoundingClientRect();
      const size = rest * (start / rest) ** k * (b.width / rest) ** t;
      const ax = 0.5 + (CROSS[0] - 0.5) * k, ay = 0.5 + (CROSS[1] - 0.5) * k;
      const x = (w / 2 - ax * size) * (1 - t) + b.left * t, top = (h / 2 - ay * size * RATIO) * (1 - t) + b.top * t;
      const s = mask.current.style;
      s.webkitMaskSize = s.maskSize = `${size}px auto`;
      s.webkitMaskPosition = s.maskPosition = `${x}px ${top}px`;
      s.opacity = String(1 - fadeOut);
      logo.style.opacity = t >= 1 ? "1" : "0"; // fully on underneath once landed: no double image, no half-transparent dip
      skip.current.style.opacity = String(1 - Math.min(t / 0.3, 1));
      skip.current.style.visibility = t >= 0.3 ? "hidden" : ""; // faded out = not clickable or focusable
      if (menu) menu.inert = t === 0; // still fully covered: Tab must not go through a menu nobody can see
      ground.current.style.opacity = String(1 - Math.min(t / 0.7, 1));
      bg.current.style.transform = `scale(${at(y, 0, 100, [1.2, 1])})`;
      overlay.current.style.opacity = String(at(y, 0, 100, [0, 0, 1]));
      content.current.style.opacity = String(at(y, 0, 100, [1, 0, 0]));
      hero.current.classList.toggle("done", fadeOut > 0.99);
      hero.current.classList.toggle("covering", y < 70); // the menu under the intro cannot be seen yet: intro.css stops drawing it
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(draw); };
    // The position is measured against the window's height, so a resize (closing DevTools, rotating a tablet) would move
    // it: a landed intro would rewind over the menu or an open page, whose scroll is locked. Stay on the same frame.
    const resize = () => {
      const oldRange = range, oldWidth = w;
      // The page knows about a scroll that is not drawn yet. At the very bottom it may not: on shrinking, the browser has
      // already pulled the position back by now, so use the last drawn one.
      const pulledBack = scrollY >= document.documentElement.scrollHeight - innerHeight - 1;
      const before = pulledBack ? seen : Math.min(scrollY / oldRange, 1);
      measure();
      // Only for a real size change: a phone toolbar also fires resize, mid-scroll, without changing either.
      if (range !== oldRange || w !== oldWidth) {
        // The instant scroll below would stop a skip halfway: finish it instead.
        // From 0.9 (draw's 180) the wordmark is on the logo: go to the very end.
        const top = skipping.current || before >= 0.9 ? document.documentElement.scrollHeight : before * range;
        scrollTo({ top, behavior: "instant" });
      }
      queue();
    };
    // The visitor scrolls for themselves: the skip is over. Other keys (F12, to open DevTools, say) leave it running.
    const scrollKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"];
    const interrupt = (event: Event) => { if (!(event instanceof KeyboardEvent) || scrollKeys.includes(event.key)) skipping.current = false; };
    const inputs = ["wheel", "touchstart", "keydown"] as const;
    for (const type of inputs) addEventListener(type, interrupt, { passive: true });
    measure();
    // Motion is back on: the visitor was on the menu or a page, so do not put the intro over it.
    if (wasStill.current) { wasStill.current = false; scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }); }
    draw();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", resize);
    return () => { cancelAnimationFrame(frame); probe.remove(); removeEventListener("scroll", queue); removeEventListener("resize", resize); for (const type of inputs) removeEventListener(type, interrupt); logo.style.opacity = ""; if (menu) menu.inert = false; section.classList.remove("covering"); };
  }, [turn]);

  return (
    <section className="opening" ref={hero} aria-label="HackNITR 8.0 opening">
      <div className="opening-stage">
        {children}
        <div className="opening-ground" ref={ground} />
        <div className="opening-mask" ref={mask}>
          <div className="opening-bg" ref={bg}>
            <LivingScene variant="scene">
              <TrainEgg />
            </LivingScene>
            <div className="opening-overlay" ref={overlay} />
            <div className="opening-content" ref={content}>
              <p className="opening-kicker">OpenCode x DSC presents</p>
            </div>
          </div>
        </div>
        <button className="opening-skip" ref={skip} onClick={() => { skipping.current = true; skipIntro(); }}>Skip intro</button>
      </div>
    </section>
  );
}
