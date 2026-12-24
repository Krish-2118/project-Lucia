"use client";

import Image from "next/image";
import type { GalleryItem } from "@/content/galleryItems";
import "@/features/gallery/gallery.css";

export interface GalleryCardProps {
  item: GalleryItem;
  index: number;
  isActive: boolean;
  isReducedMotion: boolean;
  onOpen: (index: number, triggerEl: HTMLButtonElement) => void;
  setCardRef: (index: number, el: HTMLDivElement | null) => void;
}

function formatFrameNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

/**
 * One photo card. StreetCruise moves it down the 3D corridor as you scroll; with reduced motion it sits in a flat strip.
 * Its colours follow the sky from sunset to night (applyCardThemeVariables).
 */
export function GalleryCard({
  item,
  index,
  isActive,
  isReducedMotion,
  onOpen,
  setCardRef,
}: GalleryCardProps) {
  const frameNumber = formatFrameNumber(index);
  const laneSign = index % 2 === 0 ? -1 : 1;
  const verticalStaggerPx = index % 2 === 0 ? -12 : 14;

  return (
    <div
      ref={(el) => setCardRef(index, el)}
      className={isReducedMotion ? "gal-reduced-card-wrap" : "gal-card-wrap"}
      data-lane={laneSign}
      style={
        isReducedMotion
          ? undefined
          : ({
              "--lane-sign": laneSign,
              "--lane-y": `${verticalStaggerPx}px`,
            } as React.CSSProperties)
      }
    >
      <button
        type="button"
        className="gal-card-button"
        data-active={isActive ? "true" : "false"}
        onClick={(event) => onOpen(index, event.currentTarget)}
        aria-label={`Open photo: ${item.title}`}
      >
        <span
          className="gal-card-corner gal-card-corner-tl"
          aria-hidden="true"
        />
        <span
          className="gal-card-corner gal-card-corner-tr"
          aria-hidden="true"
        />
        <span
          className="gal-card-corner gal-card-corner-bl"
          aria-hidden="true"
        />
        <span
          className="gal-card-corner gal-card-corner-br"
          aria-hidden="true"
        />

        <div className="gal-card-header">
          <span className="gal-card-camera-label">CAM {frameNumber}</span>
        </div>

        <div className="gal-card-aperture" aria-hidden="true">
          <Image
            src={item.image}
            alt=""
            fill
            sizes="(max-width: 640px) 75vw, 380px"
            className="gal-card-artwork-img"
          />
        </div>

        <div className="gal-card-footer">
          <p className="gal-card-title">{item.title}</p>
        </div>
      </button>
    </div>
  );
}
