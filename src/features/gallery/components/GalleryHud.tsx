"use client";

import "@/features/gallery/gallery.css";

export interface GalleryHudProps {
  total: number;
  activeIndex: number;
  onSelectWaypoint: (index: number) => void;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * The dots at the bottom of the gallery, one per photo: a click scrolls to that photo.
 */
export function GalleryHud({
  total,
  activeIndex,
  onSelectWaypoint,
}: GalleryHudProps) {
  return (
    <div className="gal-hud-overlay">
      <nav className="gal-hud-bottom-bar" aria-label="Jump to a photo">
        <div className="gal-hud-waypoints">
          {Array.from({ length: total }, (_, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={index}
                type="button"
                onClick={() => onSelectWaypoint(index)}
                className="gal-hud-waypoint-btn"
                data-active={isActive ? "true" : "false"}
                aria-label={`Scroll to photo ${pad2(index + 1)}`}
                aria-current={isActive ? "true" : undefined}
              >
                <span className="gal-hud-waypoint-dot" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
