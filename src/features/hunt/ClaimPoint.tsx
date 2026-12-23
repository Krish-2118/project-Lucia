"use client";

import { useState } from "react";
import { huntCopy, type EggId } from "@/content/eggs";
import { claim, useHunt } from "./hunt";
import "./hunt.css";

/** Ends the card of an egg without a riddle: "Claim point", then "Point claimed" for good, so a visitor sees they have been here. */
export function ClaimPoint({ egg, className = "" }: { egg: EggId; className?: string }) {
  const { me } = useHunt();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const claimed = !!me?.found.includes(egg);
  const press = async () => {
    if (claimed || state === "busy") return;
    setState("busy");
    setState(await claim(egg) === false ? "failed" : "idle");
  };
  return (
    <div className={`hunt-claim ${className}`}>
      {/* one element throughout, so keyboard focus stays on it after claiming */}
      <button type="button" className={claimed ? "is-claimed" : undefined} aria-disabled={claimed || state === "busy"} onClick={press}>
        <span aria-hidden="true">{claimed ? "✓" : "★"}</span> {claimed ? huntCopy.claimed : state === "busy" ? huntCopy.claiming : huntCopy.claim}
      </button>
      {state === "failed" && !claimed && <p role="alert">{huntCopy.claimError}</p>}
    </div>
  );
}
