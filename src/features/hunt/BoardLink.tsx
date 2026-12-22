"use client";

import type { ReactNode } from "react";

/**
 * The way from the main site to /leaderboard. A full page load on purpose: the menu's open scenes scroll the page to its end as
 * they close, which would leave the leaderboard scrolled to its end after a client-side navigation.
 * Leaving marks this page as "/#menu", so the browser's Back button returns to the menu instead of the intro (Loader.tsx).
 */
export function BoardLink({ className, children }: { className?: string; children: ReactNode }) {
  return <a className={className} href="/leaderboard" onClick={() => history.replaceState(null, "", "/#menu")}>{children}</a>;
}
