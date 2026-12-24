"use client";

import { useState } from "react";
import { huntCopy, type EggId } from "@/content/eggs";
import { claim, useHunt } from "./hunt";
import "./hunt.css";

/** Ends the card of an egg without a riddle: "Claim point", then "Point claimed" for good, so a visitor sees they have been here. */
export function ClaimPoint({ egg, className = "" }: { egg: EggId; className?: string }) {
  const { me } = useHunt();
  const [state, setState] = useState<"idle" | "busy" | "failed" | "riddle">("idle");
  const claimed = !!me?.found.includes(egg);
  const press = async () => {
    if (claimed || state === "busy") return;
    setState("busy");
    const result = await claim(egg);
    setState(result === "failed" || result === "riddle" ? result : "idle");
  };
  return (
    <div className={`hunt-claim ${className}`}>
      {/* one element throughout, so keyboard focus stays on it after claiming */}
      <button type="button" className={claimed ? "is-claimed" : undefined} aria-disabled={claimed || state === "busy"} onClick={press}>
        <span aria-hidden="true">{claimed ? "✓" : "★"}</span> {claimed ? huntCopy.claimed : state === "busy" ? huntCopy.claiming : huntCopy.claim}
      </button>
      {(state === "failed" || state === "riddle") && !claimed && <p role="alert">{state === "riddle" ? huntCopy.claimRiddle : huntCopy.claimError}</p>}
    </div>
  );
}
