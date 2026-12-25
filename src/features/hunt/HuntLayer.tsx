"use client";

import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { Envelope } from "@/components/ui/letter/Envelope";
import { EGG_COUNT, huntCopy } from "@/content/eggs";
import { BoardLink } from "./BoardLink";
import { GoogleButton } from "./GoogleButton";
import { Stars } from "./Stars";
import { answerGate, cancelUnlock, dismissNotice, useHunt } from "./hunt";
import "./hunt.css";

/** What the hunt puts over the page, when there is something to show: the sealed-egg card and the "secret found" notice. */
export function HuntLayer() {
  const { gate, notice } = useHunt();
  return <>{gate && <Gate />}{notice && <Notice key={notice.id} />}</>;
}

const stop = (event: SyntheticEvent) => event.stopPropagation();

function Gate() {
  const { gate, status } = useHunt();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current, root = document.documentElement, overflow = root.style.overflow;
    const before = document.activeElement as HTMLElement | null;
    element?.showModal();
    root.style.overflow = "hidden"; // the intro is scroll-driven: hold the egg where it is
    return () => {
      element?.close();
      root.style.overflow = overflow;
      // The card is already off the page here, so the browser cannot hand focus back itself.
      if (document.activeElement === document.body && before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);

  if (!gate) return null;
  const opening = gate.mode === "opening", error = gate.mode === "error", off = !error && status === "off";
  const title = opening ? huntCopy.opening : error ? huntCopy.errorTitle : off ? huntCopy.offTitle : huntCopy.sealedTitle;
  const dismiss = () => (opening ? cancelUnlock() : answerGate(false)); // while opening there is no question to answer
  return createPortal(
    // Keys stay in here: the menu behind opens its selected item on Enter, and other cards close on Escape.
    <dialog ref={dialog} className="hunt-gate" aria-labelledby="hunt-gate-title" onKeyDown={stop}
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
      <div className="hunt-card">
        <span className={`hunt-seal${opening ? " is-opening" : ""}`} aria-hidden="true"><Envelope seal="?" /></span>
        <h2 id="hunt-gate-title">{title}</h2>
        {opening && <div className="hunt-actions"><button type="button" className="hunt-quiet" onClick={dismiss}>{huntCopy.later}</button></div>}
        {!opening && <>
          <p>{error ? huntCopy.errorBody : off ? huntCopy.offBody : huntCopy.sealedBody}</p>
          <div className="hunt-actions">
            {error ? <button type="button" className="hunt-go" onClick={() => answerGate(true)}>{huntCopy.retry}</button> : !off && <GoogleButton />}
            <button type="button" className="hunt-quiet" onClick={() => answerGate(false)}>{off ? huntCopy.gotIt : huntCopy.later}</button>
          </div>
          {!error && !off && <p className="hunt-small">{huntCopy.privacy} <a href="/privacy" target="_blank">Privacy policy</a></p>}
        </>}
      </div>
    </dialog>,
    document.body,
  );
}

function Notice() {
  const { notice } = useHunt();
  const [shown] = useState(notice);
  const all = shown?.found === EGG_COUNT;

  useEffect(() => {
    const timer = setTimeout(dismissNotice, all ? 12_000 : 4_500);
    return () => clearTimeout(timer);
  }, [all]);

  if (!shown) return null;
  return createPortal(
    <div className="hunt-notice" role="status">
      <p><b>{all ? huntCopy.allFound : huntCopy.found}</b> <span>{all ? shown.place && `#${shown.place}` : `${shown.found}/${EGG_COUNT}`}</span></p>
      <Stars lit={shown.found} />
      {all && <BoardLink>{huntCopy.seeBoard}</BoardLink>}
    </div>,
    document.body,
  );
}
