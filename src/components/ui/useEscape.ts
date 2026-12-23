import { useEffect } from "react";

// Escape closes a bubble or bar that lies on a page without covering it, and only that: the page under it stays (MainMenu closes it on the
// next Escape). Caught on the way down, before the page hears it. A pop-up on top (sign-in card, poster) goes first.
export function useEscape(active: boolean, close: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector('[role="dialog"][aria-modal="true"], dialog:modal')) return;
      event.stopImmediatePropagation();
      close();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [active, close]);
}
