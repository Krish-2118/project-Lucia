"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The About hero. As the page scrolls, it writes how far the hero has scrolled away (0 to 1) to `--hero-scroll`,
 * and the stylesheet moves each art layer at its own speed from that.
 */
export function AboutParallax({
  children,
  className,
  labelledBy,
}: {
  children: ReactNode;
  className: string;
  labelledBy: string;
}) {
  const hero = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = hero.current;
    if (!section) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, written = "";

    const schedule = () => {
      if (frame) return;

      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const height = section.offsetHeight;
        const progress = reducedMotion.matches || height <= 0
          ? 0
          : Math.min(1, Math.max(0, -section.getBoundingClientRect().top / height));
        const value = progress.toFixed(3);
        if (value === written) return; // scrolled past the hero: nothing in it moves any more
        written = value;
        section.style.setProperty("--hero-scroll", value);
      });
    };

    // Capture scrolls from any scroller: the window on /about, or the overlay box when the home menu opens About.
    document.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", schedule);
    reducedMotion.addEventListener("change", schedule);
    schedule();

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      reducedMotion.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <section ref={hero} className={className} aria-labelledby={labelledBy}>
      {children}
    </section>
  );
}
