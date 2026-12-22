"use client";

import { useEffect, useRef, useState } from "react";
import { drawButton, insideAnotherApp } from "./google";
import { useHunt } from "./hunt";
import "./hunt.css";

const messages = {
  app: "Google sign-in doesn't work inside this app. Open this page in Chrome or Safari.",
  blocked: "Google's button didn't load. Turn off any blocker for this page and try again.",
  failed: "That sign-in didn't go through. Try again.",
  crowded: "Lots of people are signing in. Wait a minute and try again.",
};

/** Google's sign-in button, with its loading, busy and error states. The result lands in the hunt store (hunt.ts). */
export function GoogleButton({ width = 220 }: { width?: number }) {
  const { signIn, failures } = useHunt();
  const slot = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "app" | "blocked">("loading");
  const [attempt, setAttempt] = useState(0);
  const failed = signIn === "failed" || signIn === "crowded";

  useEffect(() => {
    const parent = slot.current;
    if (!parent) return;
    let current = true;
    const settle = (next: typeof state) => { if (current) setState(next); };
    if (insideAnotherApp()) queueMicrotask(() => settle("app"));
    else drawButton(parent, width).then(() => settle("ready"), () => settle("blocked"));
    return () => { current = false; };
  }, [width, attempt, failures]); // Google's button works once: each failure needs a new one

  const problem = state === "app" || state === "blocked" ? state : failed ? signIn : null;
  return (
    <div className="hunt-google" data-state={signIn === "busy" ? "busy" : state}>
      <div className="hunt-google-slot" style={{ width }}>
        <div ref={slot} />
        {(state === "loading" || signIn === "busy") && <span className="hunt-google-wait" role="status">{signIn === "busy" ? "Signing you in" : "Loading Google"}</span>}
        {state === "blocked" && <button type="button" className="hunt-google-wait" onClick={() => { setState("loading"); setAttempt((n) => n + 1); }}>Try again</button>}
      </div>
      {problem && <p className="hunt-problem" role="alert">{messages[problem]}</p>}
    </div>
  );
}
