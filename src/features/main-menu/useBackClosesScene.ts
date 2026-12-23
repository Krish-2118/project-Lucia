import { useEffect } from "react";

const marked = () => !!window.history.state?.hn8Scene;

/**
 * Makes the browser's Back button (and the phone's back gesture) close the open scene instead of leaving the site: an open scene
 * has one history entry of its own. Closing the scene any other way takes that entry away again.
 */
export function useBackClosesScene(scene: string, close: () => void) {
  useEffect(() => {
    if (!scene) {
      if (marked()) window.history.back(); // closed by Escape or a button
      return;
    }
    if (marked()) return;
    window.history.scrollRestoration = "manual"; // Back must not restore a scroll position: a resize would have moved the intro's end
    window.history.pushState({ hn8Scene: true }, "");
  }, [scene]);

  useEffect(() => {
    const onPop = () => {
      if (scene && !marked()) close();
      else if (!scene && marked()) window.history.back(); // Forward does not reopen a scene
    };
    // A #link inside a scene would add entries of its own, so it takes over the scene's entry instead.
    const onClick = (event: MouseEvent) => {
      const href = (event.target as Element).closest(".scene-layer a[href^='#']")?.getAttribute("href");
      if (!href || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      window.history.replaceState(window.history.state, "", href);
      document.getElementById(href.slice(1))?.scrollIntoView();
      window.dispatchEvent(new HashChangeEvent("hashchange")); // Tracks' slideshow listens for it
    };
    window.addEventListener("popstate", onPop);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("click", onClick, true);
    };
  });
}
