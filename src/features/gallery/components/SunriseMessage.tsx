"use client";

import { Arrow } from "@/components/ui/Arrow";
import { useEffect, useRef, type RefObject } from "react";
import { LetterReveal } from "@/components/ui/letter/LetterReveal";
import { ClaimPoint } from "@/features/hunt/ClaimPoint";
import { sunriseLetter } from "@/content/gallery-sunrise";

export interface SunriseMessageProps {
  /** Where the clicked letter was, so it flies in from the sky. */
  from: DOMRect | null;
  /** The gallery's scroll container: frozen while the message is open, so the sunrise behind stays put. */
  scrollContainerRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
}

/**
 * The gallery's sunrise easter egg message (text in src/content/gallery-sunrise.ts), opened with the shared letter pop-up.
 * A modal dialog: ESC closes it (and the main menu leaves ESC to it), and the gallery behind does not scroll.
 */
export function SunriseMessage({ from, scrollContainerRef, onClose }: SunriseMessageProps) {
  const backRef = useRef<HTMLButtonElement | null>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const containerEl = scrollContainerRef?.current;
    const prevOverflowY = containerEl?.style.overflowY ?? "";
    containerEl?.style.setProperty("overflow-y", "hidden");
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      containerEl?.style.setProperty("overflow-y", prevOverflowY);
    };
  }, [scrollContainerRef]);

  return (
    <div className="gal-sunrise-layer" role="dialog" aria-modal="true" aria-labelledby="gal-sunrise-title">
      <LetterReveal className="scene info-scene" from={from} onOpened={() => backRef.current?.focus({ preventScroll: true })}>
        <button ref={backRef} type="button" className="back" onClick={onClose}><Arrow direction="left" /> {sunriseLetter.back} <kbd>ESC</kbd></button>
        <p className="eyebrow">{sunriseLetter.eyebrow}</p>
        <h2 id="gal-sunrise-title">{sunriseLetter.title}</h2>
        <article className="info-card gal-sunrise-card" data-letter-card>
          {sunriseLetter.paragraphs.map((text) => <p key={text}>{text}</p>)}
          <p className="gal-sunrise-signoff">— {sunriseLetter.signoff}</p>
          <ClaimPoint egg="sunrise" />
        </article>
      </LetterReveal>
    </div>
  );
}
