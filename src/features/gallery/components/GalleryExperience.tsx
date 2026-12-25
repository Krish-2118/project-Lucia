"use client";

import { Arrow } from "@/components/ui/Arrow";
import { useCallback, useEffect, useRef } from "react";
import { StreetCruise } from "@/features/gallery/components/StreetCruise";
import "@/features/gallery/gallery.css";

export interface GalleryExperienceProps {
  /** Returns from MainMenu's full-screen gallery overlay back to the Main Menu. */
  onClose: () => void;
}

/**
 * The gallery scene, opened from the main menu. It scrolls on its own and locks the page's scroll meanwhile,
 * so scrolling the gallery never rewinds the intro.
 */
export function GalleryExperience({ onClose }: GalleryExperienceProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const htmlEl = document.documentElement;
    if (document.querySelector(".opening:not(.done)")) {
      window.scrollTo({ top: htmlEl.scrollHeight, behavior: "instant" });
    }

    const prevOverflowY = htmlEl.style.overflowY;
    htmlEl.style.setProperty("overflow-y", "hidden");

    return () => {
      htmlEl.style.setProperty("overflow-y", prevOverflowY);
      // Back to the intro's end, wherever that is now: a resize moves it.
      window.scrollTo({ top: htmlEl.scrollHeight, behavior: "instant" });
    };
  }, []);

  const handleBackToTop = useCallback(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div
      ref={scrollContainerRef}
      className="gal-overlay-scroll"
      role="region"
      aria-label="Gallery"
    >
      <div className="gal-overlay-back-bar">
        <button type="button" className="back" aria-label="Main menu" onClick={onClose}>
          <Arrow direction="left" /> <kbd>ESC</kbd>
        </button>
      </div>

      <StreetCruise scrollContainerRef={scrollContainerRef} />

      <div className="gal-overlay-outro">
        <p className="gal-overlay-outro-label">
          END OF ROLL
        </p>
        <div className="gal-overlay-outro-actions">
          <button type="button" className="back" onClick={onClose}>
            <Arrow direction="left" /> BACK TO MAIN MENU
          </button>
          <button
            type="button"
            className="gal-overlay-secondary-action"
            onClick={handleBackToTop}
          >
            START OVER <Arrow direction="up" />
          </button>
        </div>
      </div>
    </div>
  );
}
