"use client";

import { useId, useState, type DragEvent, type FormEvent } from "react";
import { huntCopy } from "@/content/eggs";
import { trainCopy } from "@/content/train-notes";
import { guess, type Verdict } from "@/features/hunt/hunt";
import type { Answer, FillRiddle, Solved, TextRiddle } from "@/features/hunt/types";

// The interactive half of a train note. Fill notes: drag a loose word onto a blank, or tap a word then tap a blank, then stamp it.
// Text notes: type the answer and press Enter. Everything is a real button or input, so the keyboard works too.
// The server checks the answer; the page never has it.

export function TrainPuzzle({ riddle, solvedBefore }: { riddle: FillRiddle | TextRiddle; solvedBefore: Solved | null }) {
  const [solved, setSolved] = useState(solvedBefore), [checking, setChecking] = useState(false);
  const [miss, setMiss] = useState<{ count: number; note: string }>({ count: 0, note: "" });

  const check = async (answer: Answer) => {
    if (checking) return;
    setChecking(true);
    const verdict: Verdict = await guess("train", answer);
    setChecking(false);
    if (verdict.result === "right") return setSolved(verdict.solved ?? trainCopy.solved);
    const note = verdict.result === "wait" ? huntCopy.wait(verdict.seconds) : verdict.result === "error" ? huntCopy.answerError
      : riddle.kind === "fill" ? trainCopy.wrong : trainCopy.wrongText;
    setMiss(({ count }) => ({ count: count + 1, note }));
  };

  if (solved) {
    return (
      <div className="train-puzzle">
        <div className="train-solved" role="status">
          <p className="train-solved-kicker"><span aria-hidden="true">✓</span> SOLVED · STAMPED</p>
          <h4>{solved.heading}</h4>
          <p>{solved.body}</p>
        </div>
      </div>
    );
  }
  const props = { check, checking, misses: miss.count };
  return (
    <div className="train-puzzle">
      {riddle.kind === "fill" ? <FillPuzzle riddle={riddle} {...props} /> : <TextPuzzle riddle={riddle} {...props} />}
      {miss.count > 0 && <p className="train-miss" role="status">{miss.note}</p>}
    </div>
  );
}

type PuzzleProps<R> = { riddle: R; check: (answer: Answer) => void; checking: boolean; misses: number };
const BLANK = /^\{\{(\d+)\}\}$/;

function FillPuzzle({ riddle, check, checking, misses }: PuzzleProps<FillRiddle>) {
  // Shuffle the chips once so the answer is not simply the order they are written in.
  const [pool, setPool] = useState(() => [...riddle.words].sort(() => Math.random() - 0.5));
  const [placed, setPlaced] = useState<Record<number, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const blanks = new Set(riddle.lines.join("").match(/\{\{\d+\}\}/g)).size;
  const full = Object.keys(placed).length === blanks;

  const place = (index: number, word: string) => {
    if (checking || !pool.includes(word)) return;
    // If a word was already there, send it back to the pool instead of dropping it.
    setPool([...pool.filter((chip) => chip !== word), ...(placed[index] ? [placed[index]] : [])]);
    setPlaced({ ...placed, [index]: word });
    setSelected(null);
  };

  const takeBack = (index: number) => {
    if (checking) return;
    const { [index]: word, ...rest } = placed;
    setPool([...pool, word]);
    setPlaced(rest);
    setSelected(null);
  };

  const blank = (index: number, key: string) => {
    const value = placed[index];
    return (
      <button
        key={key}
        type="button"
        className={`train-blank${value ? " is-filled" : ""}`}
        onClick={() => (selected ? place(index, selected) : value && takeBack(index))}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
        }}
        onDrop={(event) => {
          event.preventDefault();
          place(index, event.dataTransfer.getData("text/plain"));
        }}
        aria-label={value ? `Blank ${index + 1}: ${value}. Click to take it back.` : `Blank ${index + 1}. Drop or tap a word here.`}
      >
        {value ?? "DROP"}
      </button>
    );
  };

  return (
    <>
      <p className="train-how"><span aria-hidden="true">↔</span> {trainCopy.howTo}</p>
      <div className={`train-code${misses ? " is-wrong" : ""}`} key={misses} role="group" aria-label="Fill the blanks">
        {riddle.lines.map((line, lineIndex) => (
          <div className="train-code-line" key={lineIndex}>
            {line.split(/(\{\{\d+\}\})/g).map((part, partIndex) => {
              const match = part.match(BLANK);
              return match ? blank(Number(match[1]), `${lineIndex}-${partIndex}`) : <span key={partIndex}>{part}</span>;
            })}
          </div>
        ))}
      </div>
      <div className="train-chips" role="group" aria-label="Words that lost their place">
        {pool.map((word, index) => (
          <button
            key={word}
            type="button"
            draggable
            className={`train-chip${selected === word ? " is-selected" : ""}`}
            aria-pressed={selected === word}
            data-autofocus={index === 0 ? "" : undefined}
            onClick={() => setSelected((current) => (current === word ? null : word))}
            onDragStart={(event: DragEvent<HTMLButtonElement>) => {
              event.dataTransfer.setData("text/plain", word);
              event.dataTransfer.effectAllowed = "move";
              setSelected(word);
            }}
            onDragEnd={() => setSelected(null)}
          >
            {word}
          </button>
        ))}
      </div>
      <button type="button" className="train-stamp" disabled={!full || checking}
        onClick={() => check(Array.from({ length: blanks }, (_, i) => placed[i]))}>
        {checking ? "CHECKING" : trainCopy.stamp}
      </button>
    </>
  );
}

function TextPuzzle({ riddle, check, checking, misses }: PuzzleProps<TextRiddle>) {
  const id = useId();
  const [value, setValue] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (/[a-z0-9]/i.test(value)) check(value);
  };
  return (
    <form className={`train-answer${misses ? " is-wrong" : ""}`} key={misses} onSubmit={submit}>
      {riddle.clue && <div className="train-code train-clue">{riddle.clue}</div>}
      <label className="train-answer-label" htmlFor={id}>Your answer</label>
      <div className="train-answer-row">
        <input
          id={id}
          data-autofocus
          autoFocus={misses > 0}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={100}
          value={value}
          placeholder={riddle.placeholder}
          onChange={(event) => setValue(event.target.value)}
        />
        <button type="submit" aria-disabled={checking}>{checking ? "CHECKING" : trainCopy.stamp}</button>
      </div>
    </form>
  );
}
