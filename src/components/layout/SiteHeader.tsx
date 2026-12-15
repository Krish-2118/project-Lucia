"use client";

import { usePathname } from "next/navigation";
import { RouteLink } from "@/components/layout/RouteLink";
import { SiteNavigation } from "@/components/layout/SiteNavigation";
import { headerRoutes, routes } from "@/config/routes";

export function SiteHeader() {
  const pathname = usePathname();
  if (pathname === routes.sponsors.href || pathname === routes.about.href) {
    return null;
  }

  return (
    <header className="flex flex-wrap items-center gap-4 border-b px-4 py-4">
      <RouteLink route={routes.home} />
      <SiteNavigation label="Main" links={headerRoutes} />
    </header>
  );
}
