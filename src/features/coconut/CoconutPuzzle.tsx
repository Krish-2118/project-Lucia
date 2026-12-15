"use client";

import { useRef, useState, type FormEvent } from "react";
import { LetterReveal } from "@/components/ui/letter/LetterReveal";
import { coconutCopy, coconutPuzzles } from "@/content/coconut-puzzles";
import "./coconut.css";

// Case, spaces and punctuation don't count: "Key-board!" matches "keyboard".
const normal = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Opened by the menu when the coconut's letter is clicked: the shared letter pop-up (src/components/ui/letter) flies the letter in from
// where it floated (from) and opens it into the puzzle card. Same frame as the menu's info scenes, so ESC and the ← button close it.
export function CoconutPuzzle({ index, from, onClose }: { index: number; from: DOMRect | null; onClose: () => void }) {
  const puzzle = coconutPuzzles[index % coconutPuzzles.length];
  const [answer, setAnswer] = useState(""), [solved, setSolved] = useState(false), [misses, setMisses] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!normal(answer)) return;
    if (puzzle.answers.some((a) => normal(a) === normal(answer))) setSolved(true);
    else setMisses((m) => m + 1);
  };

  return (
    <LetterReveal className="scene info-scene" from={from} aria-labelledby="coco-title" onOpened={() => input.current?.focus({ preventScroll: true })}>
      <button className="back" aria-label="Main menu" onClick={onClose}>← <kbd>ESC</kbd></button>
      <p className="eyebrow">{solved ? "PUZZLE SOLVED" : coconutCopy.eyebrow}</p>
      <h2 id="coco-title">{coconutCopy.title}</h2>
      {solved ? (
        <article className="info-card coco-solved" role="status">
          <h3>{coconutCopy.solvedHeading}</h3>
          <p>{coconutCopy.solvedBody}</p>
        </article>
      ) : (
        // the note in the letter turns into this card; keyed on misses so the card replays its shake on every wrong answer
        <article className={`info-card${misses ? " coco-nope" : ""}`} key={misses} data-letter-card>
          <p className="coco-question">{puzzle.question}</p>
          {puzzle.clue && <p><code className="coco-clue">{puzzle.clue}</code></p>}
          <form className="coco-form" onSubmit={submit}>
            <label className="eyebrow" htmlFor="coco-answer">YOUR ANSWER</label>
            <div className="coco-row">
              <input id="coco-answer" className="coco-input" ref={input} value={answer} onChange={(e) => setAnswer(e.target.value)}
                autoFocus={misses > 0} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Type it here" />
              <button className="coco-submit" type="submit">CRACK IT <span>↗</span></button>
            </div>
            {misses > 0 && <p className="coco-wrong" role="status">{coconutCopy.wrong}</p>}
          </form>
        </article>
      )}
    </LetterReveal>
  );
}
