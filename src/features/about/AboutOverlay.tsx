"use client";

import { Arrow } from "@/components/ui/Arrow";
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
    html.style.setProperty("overflow-y", "hidden");

    // The lock doesn't stop the browser scrolling the document to reveal a focused element (Tab back to the top of
    // About), which rewinds the intro and leaves Escape ignored. Hold it at its end.
    const holdAtEnd = () => {
      const end = html.scrollHeight - window.innerHeight;
      if (window.scrollY < end - 1) window.scrollTo({ top: end, behavior: "instant" });
    };
    window.addEventListener("scroll", holdAtEnd);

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
      window.removeEventListener("scroll", holdAtEnd);
      introLayers.forEach((layer, index) => {
        layer.style.visibility = visibility[index] ?? "";
      });
      html.style.setProperty("overflow-y", previous);
      // Back to the intro's end, wherever that is now: a resize moves it.
      window.scrollTo({ top: html.scrollHeight, behavior: "instant" });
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
          <Arrow direction="left" /> <kbd>ESC</kbd>
        </button>
      </div>
      {children}
    </div>
  );
}
