"use client";

import { useEffect, type ReactNode } from "react";
import styles from "./about.module.css";

/**
 * Frame for the About page when the home menu opens it ("ABOUT HACKNITR"): a button back to the menu. Like Sponsors, the page scrolls inside this box
 * and the document underneath is locked, so scrolling About never rewinds the home intro.
 */
export function AboutOverlay({
  children,
  onClose,
}: {
  children: ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    const html = document.documentElement;
    // If the intro is not at its end (still mid-animation), jump there first, as Sponsors does.
    if (window.scrollY < html.scrollHeight - window.innerHeight - 1) {
      window.scrollTo({ top: html.scrollHeight, behavior: "instant" });
    }
    const previous = html.style.overflowY;
    const lockedAt = window.scrollY;
    html.style.setProperty("overflow-y", "hidden");

    // The intro's flying HACKNITR wordmark sits above the whole home page, this overlay included, and it moves whenever the
    // page underneath does. Hide the intro's layers while About is open (About shows its own logo in the hero).
    const introLayers = [
      ...document.querySelectorAll<HTMLElement>(
        ".opening-mask, .opening-ground, .opening-skip",
      ),
    ];
    const visibility = introLayers.map((layer) => layer.style.visibility);
    for (const layer of introLayers) layer.style.visibility = "hidden";

    return () => {
      introLayers.forEach((layer, index) => {
        layer.style.visibility = visibility[index] ?? "";
      });
      html.style.setProperty("overflow-y", previous);
      window.scrollTo({ top: lockedAt, behavior: "instant" });
    };
  }, []);

  return (
    <div
      className={styles.overlayScroll}
      role="region"
      aria-label="About HACKNITR 8.0"
    >
      <div className={styles.overlayBack}>
        <button type="button" className="back" aria-label="Main menu" onClick={onClose}>
          ← <kbd>ESC</kbd>
        </button>
      </div>
      {children}
    </div>
  );
}
