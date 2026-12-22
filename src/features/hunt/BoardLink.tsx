"use client";

import type { MouseEvent, ReactNode } from "react";

/**
 * The way from the main site to /leaderboard. A full page load on purpose: the menu's open scenes scroll the page to its end as
 * they close, which would leave the leaderboard scrolled to its end after a client-side navigation.
 * Leaving marks this page as "/#menu", so the browser's Back button returns to the menu instead of the intro (Loader.tsx).
 */
export function BoardLink({ className, children }: { className?: string; children: ReactNode }) {
  const leave = (event: MouseEvent) => {
    const mark = () => history.replaceState(null, "", "/#menu");
    if (!history.state?.hn8Scene) { mark(); return; }
    // Over an open page the current entry is that page's (useBackClosesScene): step off it, or Back would later do nothing once.
    if (event.ctrlKey || event.metaKey || event.shiftKey) return; // a new tab: leave this one as it is
    event.preventDefault();
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load on purpose, as above
    addEventListener("popstate", () => { mark(); location.assign("/leaderboard"); }, { once: true });
    history.back();
  };
  return <a className={className} href="/leaderboard" onClick={leave}>{children}</a>;
}
