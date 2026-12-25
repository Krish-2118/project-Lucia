"use client";

import { Arrow } from "@/components/ui/Arrow";
import { useEffect, useRef, useState } from "react";
import { LetterReveal } from "@/components/ui/letter/LetterReveal";
import { bugReportCopy } from "@/content/bug-report";
import { huntCopy } from "@/content/eggs";
import { ClaimPoint } from "@/features/hunt/ClaimPoint";
import { guess } from "@/features/hunt/hunt";
import type { Opened, Solved } from "@/features/hunt/types";
import "./rickshaw.css";

// Opened by the rickshaw when its passenger is clicked: the shared letter flies in from the auto (from) and opens into the report.
// One line is broken; the reader taps it. The server knows which: wrong taps shake and nudge (never reveal the answer).
// Without a riddle in the database it is a plain note with "Claim point".
export function BugReport({ egg, from, onClose }: { egg: Opened; from: DOMRect | null; onClose: () => void }) {
  const riddle = egg.riddle?.kind === "line" ? egg.riddle : null;
  const [solved, setSolved] = useState<Solved | null>(riddle && egg.done ? egg.solved ?? bugReportCopy.solved : null);
  const [found, setFound] = useState<number | null>(null); // the line, once tapped right in this visit
  const [misses, setMisses] = useState(0), [note, setNote] = useState(""), [checking, setChecking] = useState<number | null>(null);
  const [last, setLast] = useState<number | null>(null); // the line last tapped wrong
  const title = useRef<HTMLHeadingElement>(null), tapped = useRef<HTMLButtonElement>(null);
  // An answer redraws the card (a wrong one to shake it), which drops focus. Put it back, but only if the visitor has not moved it since.
  useEffect(() => {
    if ((misses || found !== null) && document.activeElement === document.body) (tapped.current ?? title.current)?.focus({ preventScroll: true });
  }, [misses, found]);

  const pick = async (index: number) => {
    if (solved || checking !== null) return;
    setChecking(index);
    const verdict = await guess("rickshaw", index);
    setChecking(null);
    if (verdict.result === "right") { setFound(index); return setSolved(verdict.solved ?? bugReportCopy.solved); }
    setNote(verdict.result === "wait" ? huntCopy.wait(verdict.seconds) : verdict.result === "error" ? huntCopy.answerError
      : misses > 0 && riddle?.hint ? riddle.hint : bugReportCopy.wrong);
    setLast(index);
    setMisses((n) => n + 1);
  };

  return (
    <LetterReveal className="scene info-scene" from={from} aria-labelledby="bug-title" onOpened={() => title.current?.focus({ preventScroll: true })}>
      <button className="back" aria-label="Main menu" onClick={onClose}><Arrow direction="left" /> <kbd>ESC</kbd></button>
      <p className="eyebrow">{!riddle ? bugReportCopy.plain.eyebrow : solved ? bugReportCopy.found : bugReportCopy.eyebrow}</p>
      <h2 id="bug-title" ref={title} tabIndex={-1}>{riddle ? bugReportCopy.title : bugReportCopy.plain.title}</h2>
      {!riddle ? (
        <article className="info-card" data-letter-card>
          <h3>{bugReportCopy.plain.heading}</h3>
          <p>{bugReportCopy.plain.body}</p>
          <ClaimPoint egg="rickshaw" />
        </article>
      ) : solved ? (
        <article className="info-card rick-solved" role="status" data-letter-card>
          <h3>{solved.heading}</h3>
          <p>{solved.body}</p>
          {found !== null && (
            <p className="rick-found-line">
              <span aria-hidden="true">{found + 1}</span>
              <code>{riddle.lines[found].trim()}</code>
            </p>
          )}
        </article>
      ) : (
        <article className={`info-card rick-report${misses ? " rick-nope" : ""}`} key={misses} data-letter-card>
          <p className="rick-intro">{riddle.body}</p>
          <div className="rick-code" aria-busy={checking !== null}>
            {riddle.lines.map((line, index) => (
              <button key={index} type="button" className={`rick-line${checking === index ? " is-checking" : ""}`} ref={last === index ? tapped : undefined} onClick={() => pick(index)}>
                <span className="rick-line-no" aria-hidden="true">{index + 1}</span>
                <code>{line}</code>
              </button>
            ))}
          </div>
          {misses > 0 && <p className="rick-wrong" role="status">{note}</p>}
        </article>
      )}
    </LetterReveal>
  );
}
