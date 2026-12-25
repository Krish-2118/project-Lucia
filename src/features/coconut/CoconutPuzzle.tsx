"use client";

import { Arrow } from "@/components/ui/Arrow";
import { useRef, useState, type FormEvent } from "react";
import { LetterReveal } from "@/components/ui/letter/LetterReveal";
import { coconutCopy } from "@/content/coconut";
import { huntCopy } from "@/content/eggs";
import { ClaimPoint } from "@/features/hunt/ClaimPoint";
import { guess } from "@/features/hunt/hunt";
import type { Opened } from "@/features/hunt/types";
import "./coconut.css";

// Opened by the menu when the coconut's letter is clicked: the shared letter pop-up (src/components/ui/letter) flies the letter in from
// where it floated (from) and opens it into the puzzle card. Same frame as the menu's info scenes, so ESC and the back button close it.
// The server checks the answer: the page never has it. Without a riddle in the database it is a plain letter with "Claim point".
export function CoconutPuzzle({ egg, from, onClose }: { egg: Opened; from: DOMRect | null; onClose: () => void }) {
  const riddle = egg.riddle?.kind === "text" ? egg.riddle : null;
  const [answer, setAnswer] = useState(""), [solved, setSolved] = useState(riddle && egg.done ? egg.solved : undefined);
  const [misses, setMisses] = useState(0), [note, setNote] = useState(""), [checking, setChecking] = useState(false);
  const input = useRef<HTMLInputElement>(null), title = useRef<HTMLHeadingElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (checking || !answer.trim()) return;
    setChecking(true);
    const verdict = await guess("coconut", answer);
    setChecking(false);
    if (verdict.result === "right") return setSolved(verdict.solved);
    setNote(verdict.result === "wrong" ? coconutCopy.wrong : verdict.result === "wait" ? huntCopy.wait(verdict.seconds) : huntCopy.answerError);
    setMisses((m) => m + 1);
  };

  return (
    <LetterReveal className="scene info-scene" from={from} aria-labelledby="coco-title" onOpened={() => (input.current ?? title.current)?.focus({ preventScroll: true })}>
      <button className="back" aria-label="Main menu" onClick={onClose}><Arrow direction="left" /> <kbd>ESC</kbd></button>
      <p className="eyebrow">{solved !== undefined ? "PUZZLE SOLVED" : coconutCopy.eyebrow}</p>
      <h2 id="coco-title" ref={title} tabIndex={-1}>{riddle ? coconutCopy.title : coconutCopy.plain.title}</h2>
      {!riddle ? (
        <article className="info-card" data-letter-card>
          <h3>{coconutCopy.plain.heading}</h3>
          <p>{coconutCopy.plain.body}</p>
          <ClaimPoint egg="coconut" />
        </article>
      ) : solved !== undefined ? (
        <article className="info-card coco-solved" role="status" data-letter-card>
          <h3>{solved?.heading ?? coconutCopy.solvedHeading}</h3>
          <p>{solved?.body ?? coconutCopy.solvedBody}</p>
        </article>
      ) : (
        // the note in the letter turns into this card; keyed on misses so the card replays its shake on every wrong answer
        <article className={`info-card${misses ? " coco-nope" : ""}`} key={misses} data-letter-card>
          <p className="coco-question">{riddle.body}</p>
          {riddle.clue && <p><code className="coco-clue">{riddle.clue}</code></p>}
          <form className="coco-form" onSubmit={submit}>
            <label className="eyebrow" htmlFor="coco-answer">YOUR ANSWER</label>
            <div className="coco-row">
              <input id="coco-answer" className="coco-input" ref={input} value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={100}
                autoFocus={misses > 0} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Type it here" />
              <button className="coco-submit" type="submit" aria-disabled={checking}>{checking ? "CHECKING" : <>CRACK IT <Arrow direction="up-right" /></>}</button>
            </div>
            {misses > 0 && <p className="coco-wrong" role="status">{note}</p>}
          </form>
        </article>
      )}
    </LetterReveal>
  );
}
