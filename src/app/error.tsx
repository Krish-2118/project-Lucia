"use client";

import Link from "next/link";
import "@/features/info-pages/info-pages.css";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="info info-lost">
      <div className="info-wrap">
        <h1>Something broke</h1>
        <p className="info-intro">That didn&apos;t load properly. Try again, or head back to the city.</p>
        <p className="info-register">
          <button type="button" className="info-go" onClick={retry}>Try again</button>
          <Link className="info-back" href="/#menu">Back to HackNITR</Link>
        </p>
      </div>
    </main>
  );
}
