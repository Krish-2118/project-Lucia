"use client";

import { useRef, useState } from "react";
import { LetterReveal } from "@/components/ui/letter/LetterReveal";
import { bugReports } from "@/content/bug-report";
import "./rickshaw.css";

// Opened by the rickshaw when its passenger is clicked: the shared letter flies in from the auto (from) and opens into the
// five-line report. One line is broken; the reader taps it. Wrong taps shake and nudge (never reveal the answer).
export function BugReport({ from, onClose }: { from: DOMRect | null; onClose: () => void }) {
  const report = bugReports[0];
  const bug = report.lines.findIndex((line) => line.bug);
  const [solved, setSolved] = useState(false), [misses, setMisses] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);

  const pick = (index: number) => {
    if (solved) return;
    if (index === bug) {
      setSolved(true);
      // Seam for the future passport: it can listen for this and count the find.
      window.dispatchEvent(new CustomEvent("hn8:egg", { detail: { id: "rickshaw" } }));
    } else {
      setMisses((n) => n + 1);
    }
  };

  return (
    <LetterReveal className="scene info-scene" from={from} aria-labelledby="bug-title" onOpened={() => title.current?.focus({ preventScroll: true })}>
      <button className="back" aria-label="Main menu" onClick={onClose}>← <kbd>ESC</kbd></button>
      <p className="eyebrow">{solved ? "BUG FOUND" : report.eyebrow}</p>
      <h2 id="bug-title" ref={title} tabIndex={-1}>{report.title}</h2>
      {solved ? (
        <article className="info-card rick-solved" role="status">
          <h3>{report.solvedHeading}</h3>
          <p>{report.solvedBody}</p>
          <p className="rick-found-line">
            <span aria-hidden="true">{bug + 1}</span>
            <code>{report.lines[bug].code.trim()}</code>
          </p>
        </article>
      ) : (
        <article className={`info-card rick-report${misses ? " rick-nope" : ""}`} key={misses} data-letter-card>
          <p className="rick-intro">{report.intro}</p>
          <div className="rick-code">
            {report.lines.map((line, index) => (
              <button key={index} type="button" className="rick-line" onClick={() => pick(index)}>
                <span className="rick-line-no" aria-hidden="true">{index + 1}</span>
                <code>{line.code}</code>
              </button>
            ))}
          </div>
          {misses > 0 && (
            <p className="rick-wrong" role="status">{misses > 1 ? report.hint : report.wrong}</p>
          )}
        </article>
      )}
    </LetterReveal>
  );
}
