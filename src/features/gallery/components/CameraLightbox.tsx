"use client";

import { useBackClosesPopup } from "@/components/ui/useBackClosesPopup";
import Image from "next/image";
import { useEffect, useRef, type RefObject } from "react";
import { createPortal } from "react-dom";
import { CardArtwork } from "@/features/gallery/components/CardArtwork";
import type { GalleryItem } from "@/content/galleryItems";
import "@/features/gallery/gallery.css";

export interface CameraLightboxProps {
  items: readonly GalleryItem[];
  activeIndex: number | null;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
  scrollContainerRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Full-screen Snapmatic camera viewfinder modal with shutter flash entrance,
 * corner reticle brackets, EXIF metadata, keyboard navigation, and scroll preservation.
 */
export function CameraLightbox({
  items,
  activeIndex,
  returnFocusRef,
  scrollContainerRef,
  onClose,
  onChangeIndex,
}: CameraLightboxProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const isOpen = activeIndex !== null;

  useBackClosesPopup(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;

    const containerEl = scrollContainerRef?.current;
    const savedContainerTop = containerEl ? containerEl.scrollTop : 0;

    // Prevent wheel/touch scrolling on the underlying corridor while keeping
    // html/body overflow untouched so the page's intro scroll state never resets.
    const preventUnderlyingScroll = (event: Event) => {
      event.preventDefault();
    };
    const backdropEl = dialogRef.current;
    backdropEl?.addEventListener("wheel", preventUnderlyingScroll, { passive: false });
    backdropEl?.addEventListener("touchmove", preventUnderlyingScroll, { passive: false });

    closeButtonRef.current?.focus({ preventScroll: true });

    const returnFocusEl = returnFocusRef.current;

    return () => {
      backdropEl?.removeEventListener("wheel", preventUnderlyingScroll);
      backdropEl?.removeEventListener("touchmove", preventUnderlyingScroll);
      if (containerEl) {
        containerEl.scrollTo({ top: savedContainerTop, behavior: "instant" });
      }
      returnFocusEl?.focus({ preventScroll: true });
    };
  }, [isOpen, returnFocusRef, scrollContainerRef]);

  useEffect(() => {
    if (activeIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        onChangeIndex((activeIndex + 1) % items.length);
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, items.length, onChangeIndex, onClose]);

  if (activeIndex === null || typeof document === "undefined") {
    return null;
  }

  const item = items[activeIndex];
  const prevIndex = (activeIndex - 1 + items.length) % items.length;
  const nextIndex = (activeIndex + 1) % items.length;

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Snapmatic Viewfinder: ${item.title}`}
      className="gal-lightbox-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="gal-lightbox-shutter-flash" aria-hidden="true" />

      <div className="gal-lightbox-frame">
        <span
          className="gal-lightbox-bracket gal-lightbox-bracket-tl"
          aria-hidden="true"
        />
        <span
          className="gal-lightbox-bracket gal-lightbox-bracket-tr"
          aria-hidden="true"
        />
        <span
          className="gal-lightbox-bracket gal-lightbox-bracket-bl"
          aria-hidden="true"
        />
        <span
          className="gal-lightbox-bracket gal-lightbox-bracket-br"
          aria-hidden="true"
        />

        <div className="gal-lightbox-top-hud">
          <div className="gal-lightbox-rec-group">
            <span className="gal-lightbox-rec-dot" aria-hidden="true" />
            <span>SNAPMATIC // REC</span>
            <span className="gal-lightbox-index-pill">
              {pad2(activeIndex + 1)} / {pad2(items.length)}
            </span>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="gal-lightbox-close-btn"
            aria-label="Close photo lightbox"
          >
            CLOSE [ESC]
          </button>
        </div>

        <div key={item.id} className="gal-lightbox-stage">
          <div className="gal-lightbox-image-box">
            {item.image ? (
              <Image
                src={item.image}
                alt={`${item.title} — ${item.location}`}
                fill
                sizes="(max-width: 900px) 92vw, 960px"
                className="gal-lightbox-image"
              />
            ) : (
              <CardArtwork kind={item.artwork} className="gal-lightbox-svg" />
            )}

            <div className="gal-lightbox-reticle" aria-hidden="true">
              <span className="gal-lightbox-cross-h" />
              <span className="gal-lightbox-cross-v" />
            </div>
          </div>

          <div className="gal-lightbox-meta-bar">
            <div>
              <p className="gal-lightbox-exif-tag">
                {item.cameraLabel} · {item.timestamp}
              </p>
              <h2 className="gal-lightbox-title">{item.title}</h2>
              <p className="gal-lightbox-caption">{item.caption}</p>
            </div>
            <p className="gal-lightbox-location">{item.location}</p>
          </div>
        </div>

        <div className="gal-lightbox-controls">
          <button
            type="button"
            onClick={() => onChangeIndex(prevIndex)}
            className="gal-lightbox-nav-btn"
            aria-label="Previous photo"
          >
            <span aria-hidden="true">←</span> PREV
          </button>

          <span className="gal-lightbox-key-hint">
            [← / →] BROWSE · [ESC] EXIT
          </span>

          <button
            type="button"
            onClick={() => onChangeIndex(nextIndex)}
            className="gal-lightbox-nav-btn"
            aria-label="Next photo"
          >
            NEXT <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
