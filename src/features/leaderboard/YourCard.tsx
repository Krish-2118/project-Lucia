"use client";

import Link from "next/link";
import { boardCopy } from "@/content/leaderboard";
import { GoogleButton } from "@/features/hunt/GoogleButton";
import { Stars } from "@/features/hunt/Stars";
import { signOut, useHunt } from "@/features/hunt/hunt";
import { XORI_ART } from "@/features/xori/Xori";

/** Xori and the visitor's own count, or the sign-in button. */
export function YourCard() {
  const { status, me } = useHunt();
  const { title, body } = me ? (me.place ? boardCopy.done(me.place) : boardCopy.progress(me.found.length)) : status === "off" ? boardCopy.off : boardCopy.signedOut;
  return (
    <section className="board-card" data-status={status} aria-busy={status === "loading"}>
      {/* eslint-disable-next-line @next/next/no-img-element -- next/image would fetch it from Cloudinary, where it is not uploaded */}
      <img className="board-xori" src={XORI_ART} alt="" width={560} height={600} />
      <div className="board-card-text">
        <h2>{title}</h2>
        {me && <p className="board-card-stars"><Stars lit={me.found.length} /></p>}
        <p>{body}</p>
        {me ? (
          <div className="board-card-actions">
            {!me.place && <Link className="board-go" href="/#menu">{boardCopy.hunt}</Link>}
            <button type="button" className="board-quiet" onClick={signOut}>{boardCopy.signOut}</button>
          </div>
        ) : status === "out" && <div className="board-card-actions"><GoogleButton width={200} /></div>}
      </div>
    </section>
  );
}
