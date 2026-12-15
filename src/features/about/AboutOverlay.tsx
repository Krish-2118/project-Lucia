"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import {
  footerRoutes,
  routes,
  type SiteRoute,
} from "@/config/routes";
import styles from "./about.module.css";

// Same classes as the shared RouteLink (src/components/layout/RouteLink.tsx), so the links look identical.
const linkClassName =
  "rounded px-2 py-1 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current=page]:font-semibold aria-[current=page]:underline";

/**
 * Frame for the About page when the home menu opens it ("ABOUT HACKNITR"). It draws a button back to the menu and the same footer as /about,
 * so the page looks the same both ways; "Home" in the footer also goes back to the menu. Like Sponsors, the page scrolls inside this box
 * and the document underneath is locked, so scrolling About never rewinds the home intro.
 */
export function AboutOverlay({
  children,
  onClose,
}: {
  children: ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    const html = document.documentElement;
    // If the intro is not at its end (still mid-animation), jump there first, as Sponsors does.
    if (window.scrollY < html.scrollHeight - window.innerHeight - 1) {
      window.scrollTo({ top: html.scrollHeight, behavior: "instant" });
    }
    const previous = html.style.overflowY;
    const lockedAt = window.scrollY;
    html.style.setProperty("overflow-y", "hidden");

    // The intro's flying HACKNITR wordmark sits above the whole home page, this overlay included, and it moves whenever the
    // page underneath does. Hide the intro's layers while About is open (About shows its own logo in the hero).
    const introLayers = [
      ...document.querySelectorAll<HTMLElement>(
        ".opening-mask, .opening-ground, .opening-skip",
      ),
    ];
    const visibility = introLayers.map((layer) => layer.style.visibility);
    for (const layer of introLayers) layer.style.visibility = "hidden";

    return () => {
      introLayers.forEach((layer, index) => {
        layer.style.visibility = visibility[index] ?? "";
      });
      html.style.setProperty("overflow-y", previous);
      window.scrollTo({ top: lockedAt, behavior: "instant" });
    };
  }, []);

  const item = (route: SiteRoute) =>
    route.href === routes.home.href ? (
      <button type="button" className={linkClassName} onClick={onClose}>
        {route.label}
      </button>
    ) : (
      <Link
        className={linkClassName}
        href={route.href}
        aria-current={route.href === routes.about.href ? "page" : undefined}
      >
        {route.label}
      </Link>
    );

  return (
    <div
      className={styles.overlayScroll}
      role="region"
      aria-label="About HACKNITR 8.0"
    >
      <div className={styles.overlayBack}>
        <button type="button" className="back" onClick={onClose}>
          ← MAIN MENU <kbd>ESC</kbd>
        </button>
      </div>
      {children}
      <footer className={`border-t px-4 py-4 ${styles.overlayFooter}`}>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-2 gap-y-3">
            {footerRoutes.map((route) => (
              <li key={route.href}>{item(route)}</li>
            ))}
          </ul>
        </nav>
      </footer>
    </div>
  );
}
