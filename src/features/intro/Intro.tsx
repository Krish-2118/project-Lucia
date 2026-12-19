"use client";

import { useEffect, useRef, type ReactNode } from "react";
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
// 100-200vh: the cream wordmark flies onto the menu's logo while the menu (children) fades in underneath.
export function Intro({ children }: { children: ReactNode }) {
  const hero = useRef<HTMLElement>(null), skip = useRef<HTMLButtonElement>(null), ground = useRef<HTMLDivElement>(null);
  const mask = useRef<HTMLDivElement>(null), overlay = useRef<HTMLDivElement>(null), bg = useRef<HTMLDivElement>(null), content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const logo = document.querySelector<HTMLElement>(".brand-logo");
    if (!logo || !hero.current) return;
    if (reduceMotion()) { hero.current.classList.add("done"); return; }
    let frame = 0;
    const draw = () => {
      frame = 0;
      if (!hero.current || !mask.current || !skip.current || !ground.current || !bg.current || !overlay.current || !content.current) return;
      const w = document.documentElement.clientWidth, h = innerHeight; // clientWidth excludes the scrollbar, matching CSS centring
      // progress over the real scroll range (0-200), so mobile URL-bar height can't leave the landing unfinished
      const y = 200 * Math.min(Math.max(-hero.current.getBoundingClientRect().top / (hero.current.offsetHeight - h), 0), 1);
      const rest = Math.min(600, w * 0.8), start = 40 * w;
      const k = at(y, 0, 200, [1, 0, 0]); // zoom: 1 = scene fills the screen, 0 = wordmark at rest; log space so the zoom feels even
      // landing: 0 = centred, 1 = exactly on the menu logo. It lands by 185vh and holds still, so the hand-off below happens with nothing moving.
      const t = at(y, 100, 185, [0, 1]);
      const fadeOut = Math.min(Math.max((y - 185) / 15, 0), 1); // 185-200vh: the wordmark fades away over the identical logo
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
      ground.current.style.opacity = String(1 - Math.min(t / 0.7, 1));
      bg.current.style.transform = `scale(${at(y, 0, 100, [1.2, 1])})`;
      overlay.current.style.opacity = String(at(y, 0, 100, [0, 0, 1]));
      content.current.style.opacity = String(at(y, 0, 100, [1, 0, 0]));
      hero.current.classList.toggle("done", fadeOut > 0.99);
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(draw); };
    draw();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", queue); removeEventListener("resize", queue); logo.style.opacity = ""; };
  }, []);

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
              <p className="opening-hint" aria-hidden="true">Scroll</p>
            </div>
          </div>
        </div>
        <button className="opening-skip" ref={skip} onClick={skipIntro}>Skip intro</button>
      </div>
    </section>
  );
}
