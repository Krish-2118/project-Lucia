"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./tracks.module.css";

export function TracksIntro({ children }: { children: ReactNode }) {
  const intro = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = intro.current;
    const hero = panel?.closest("section");
    const scroller = panel?.closest<HTMLElement>(`.${styles.overlay}`); // the scene scrolls inside its overlay, not the document
    if (!panel || !hero || !scroller) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const schedule = () => {
      if (frame) return;

      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const distance = hero.offsetHeight * .62;
        const progress = reducedMotion.matches || distance <= 0
          ? 0
          : Math.min(1, Math.max(0, scroller.scrollTop) / distance);
        panel.style.setProperty("--intro-exit", String(progress));
      });
    };

    scroller.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reducedMotion.addEventListener("change", schedule);
    schedule();

    return () => {
      window.cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reducedMotion.removeEventListener("change", schedule);
    };
  }, []);

  return <div ref={intro} className={styles.intro}>{children}</div>;
}
