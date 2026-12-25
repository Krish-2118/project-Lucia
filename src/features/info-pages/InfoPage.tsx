import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import "./info-pages.css";

const pages = [["/about", "About"], ["/tracks", "Tracks"], ["/contact", "Contact"]] as const;
const legal = [["/privacy", "Privacy"], ["/terms", "Terms"]] as const;

/** Frame of the plain pages (/about, /tracks, /contact, /privacy, /terms): readable without scripts, light to load, and each links to the others. */
export function InfoPage({ path, title, intro, children }: { path: (typeof pages | typeof legal)[number][0]; title: string; intro: string; children: ReactNode }) {
  return (
    <div className="info">
      <header className="info-head">
        <Image className="info-art" src="/about/hero-city.webp" alt="" fill sizes="100vw" preload />
        <div className="info-wrap">
          <nav className="info-nav" aria-label="Pages">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG */}
            <Link className="info-home" href="/#menu"><img src="/intro/brand-hacknitr.svg?v=2" width="694" height="175" alt="HackNITR home" /></Link>
            {pages.map(([href, label]) => <Link key={href} href={href} aria-current={href === path ? "page" : undefined}>{label}</Link>)}
          </nav>
          <h1>{title}</h1>
          <p className="info-intro">{intro}</p>
          <p className="info-register">
            <a className="info-go" href={siteConfig.registration.url} target="_blank" rel="noopener">Register on Unstop</a>
            <span>Open until {siteConfig.registration.lastDay}</span>
          </p>
        </div>
      </header>
      <main className="info-wrap info-body">{children}</main>
      <footer className="info-wrap info-foot">
        <Link className="info-back" href="/#menu">Enter the HackNITR city</Link>
        <nav className="info-legal" aria-label="Legal">
          {legal.map(([href, label]) => <Link key={href} href={href} aria-current={href === path ? "page" : undefined}>{label}</Link>)}
        </nav>
        <p>HackNITR 8.0, NIT Rourkela, Odisha</p>
      </footer>
    </div>
  );
}
