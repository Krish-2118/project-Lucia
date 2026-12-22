"use client";

import { useCallback, useEffect, useRef } from "react";
import { StreetCruise } from "@/features/gallery/components/StreetCruise";
import "@/features/gallery/gallery.css";

export interface GalleryExperienceProps {
  /** Returns from MainMenu's full-screen gallery overlay back to the Main Menu. */
  onClose: () => void;
}

/**
 * Interactive Street Cruise Gallery experience hosted inside MainMenu's overlay.
 * Locks underlying document vertical scroll so scrolling inside the gallery never
 * rewinds the home opening intro timeline.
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
      aria-label="HackNITR 8.0 Street Cruise Gallery"
    >
      <div className="gal-overlay-back-bar">
        <button type="button" className="back" aria-label="Main menu" onClick={onClose}>
          ← <kbd>ESC</kbd>
        </button>
      </div>

      <StreetCruise scrollContainerRef={scrollContainerRef} />

      <div className="gal-overlay-outro">
        <p className="gal-overlay-outro-label">
          END OF STREET CRUISE // HACKNITR 8.0
        </p>
        <div className="gal-overlay-outro-actions">
          <button type="button" className="back" onClick={onClose}>
            ← BACK TO MAIN MENU
          </button>
          <button
            type="button"
            className="gal-overlay-secondary-action"
            onClick={handleBackToTop}
          >
            CRUISE AGAIN ↑
          </button>
        </div>
      </div>
    </div>
  );
}
