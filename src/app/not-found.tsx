import type { Metadata } from "next";
import Link from "next/link";
import "@/features/info-pages/info-pages.css";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="info info-lost">
      <div className="info-wrap">
        <h1>Wrong turn</h1>
        <p className="info-intro">This page doesn&apos;t exist. The city is this way.</p>
        <p className="info-register"><Link className="info-go" href="/#menu">Back to HackNITR</Link></p>
      </div>
    </main>
  );
}
