"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { Opened } from "@/features/hunt/types";
import { Briefcase } from "./TrainEgg";
import { TrainLetter } from "./TrainLetter";
import "./train.css";

// With reduced motion the intro, and the metro in it, is never shown (Intro.tsx). The briefcase it drops waits on the menu instead.
// The menu holds whether its note is up, so that Back closes it.
export function LostCase({ egg, from, onOpen, onClose }: { egg: Opened | null; from: DOMRect | null; onOpen: (from: DOMRect) => void; onClose: () => void }) {
  const button = useRef<HTMLButtonElement>(null), wasOpen = useRef(false);

  // Back to the briefcase once the note closes, so a keyboard user keeps their place.
  useEffect(() => {
    if (wasOpen.current && !egg) button.current?.focus({ preventScroll: true });
    wasOpen.current = !!egg;
  }, [egg]);

  return (
    <>
      <button ref={button} type="button" className="lost-case" aria-label="Lost & found: open the briefcase" title="Lost & found"
        onClick={(event) => onOpen(event.currentTarget.getBoundingClientRect())}>
        <Briefcase />
      </button>
      {egg && from && createPortal(<TrainLetter egg={egg} from={from} onClose={onClose} />, document.body)}
    </>
  );
}
