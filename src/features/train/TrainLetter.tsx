"use client";

import { Arrow } from "@/components/ui/Arrow";
import { useEffect, useRef } from "react";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { LetterReveal } from "@/components/ui/letter/LetterReveal";
import { trainCopy } from "@/content/train-notes";
import { ClaimPoint } from "@/features/hunt/ClaimPoint";
import type { Opened } from "@/features/hunt/types";
import { TrainPuzzle } from "./TrainPuzzle";
import "./train.css";

// The note from the briefcase. It arrives in the same envelope as the coconut puzzle and the
// Herald, but is rendered in a body portal (see TrainEgg) so the intro's wordmark mask can't clip it.
export function TrainLetter({ egg, from, onClose }: { egg: Opened; from: DOMRect | null; onClose: () => void }) {
  const riddle = egg.riddle?.kind === "line" ? null : egg.riddle; // none in the database: a plain note with "Claim point"
  const back = useRef<HTMLButtonElement>(null);
  const close = useRef(onClose);
  const layer = useRef<HTMLDivElement>(null);
  useFocusTrap(layer);

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    // The intro is scroll-driven: hold it still while the note is being read, then put it back exactly.
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="train-letter-layer" ref={layer} role="dialog" aria-modal="true" aria-label={trainCopy.title}>
      <LetterReveal
        className="scene info-scene train-letter"
        from={from}
        seal="8"
        onOpened={() => {
          const target = document.querySelector<HTMLElement>(".train-letter [data-autofocus]");
          (target ?? back.current)?.focus({ preventScroll: true });
        }}
      >
        <button ref={back} type="button" className="back" onClick={onClose}>
          <Arrow direction="left" /> BACK TO THE CITY <kbd>ESC</kbd>
        </button>
        <p className="eyebrow">{trainCopy.eyebrow}</p>
        <h2>{trainCopy.title}</h2>
        <article className="info-card train-note" data-letter-card>
          <span className="train-note-stamp" aria-hidden="true">
            METRO
            <br />
            8:08
          </span>
          <h3>{riddle ? riddle.heading : trainCopy.plain.heading}</h3>
          <p>{riddle ? riddle.body : trainCopy.plain.body}</p>
          {riddle ? <TrainPuzzle riddle={riddle} solvedBefore={egg.done ? egg.solved ?? trainCopy.solved : null} /> : <ClaimPoint egg="train" />}
          <p className="train-note-foot">{trainCopy.footer}</p>
        </article>
      </LetterReveal>
    </div>
  );
}
