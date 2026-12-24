"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

// Pop-ups that sit on a page and that Back should close before it closes the page. The menu handles Back (MainMenu.tsx);
// each pop-up only says when it is up and how to close it. The one opened last goes first.
const stack: (() => void)[] = [];
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function useBackClosesPopup(open: boolean, close: () => void) {
  const latest = useRef(close);
  useEffect(() => { latest.current = close; });
  useEffect(() => {
    if (!open) return;
    const mine = () => latest.current();
    stack.push(mine);
    tell();
    return () => { stack.splice(stack.indexOf(mine), 1); tell(); };
  }, [open]);
}

/** How many are up: the menu keeps its history entry in step with this. */
export const usePopupCount = () => useSyncExternalStore(subscribe, () => stack.length, () => 0);

/** Closes the top one. False: there was none. */
export const closeTopPopup = () => {
  const top = stack.at(-1);
  top?.();
  return !!top;
};
