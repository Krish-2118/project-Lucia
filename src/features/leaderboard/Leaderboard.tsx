import { Arrow } from "@/components/ui/Arrow";
import Link from "next/link";
import { LivingScene } from "@/components/scene/LivingScene";
import { boardCopy } from "@/content/leaderboard";
import type { BoardRow } from "@/features/hunt/types";
import { Stars } from "@/features/hunt/Stars";
import { EGG_COUNT } from "@/content/eggs";
import { YourCard } from "./YourCard";
import { YouTag } from "./YouTag";
import "./leaderboard.css";

const when = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** /leaderboard: the menu's city behind, the finishers in order in front. rows: null before the hunt is set up. */
export function Leaderboard({ rows }: { rows: BoardRow[] | null }) {
  return (
    <div className="board">
      <div className="board-city" aria-hidden="true"><LivingScene variant="backdrop" /></div>
      <main className="board-page">
        <header className="board-head">
          <Link className="board-back" href="/#menu"><Arrow direction="left" /> {boardCopy.back}</Link>
          <h1>{boardCopy.title}</h1>
          <p className="board-intro">{boardCopy.intro}</p>
          <YourCard />
        </header>

        {rows?.length ? (
          <ol className="board-list">
            {rows.map(({ place, name, finishedAt }) => (
              <li key={place} className="board-row" data-place={place}>
                <span className="board-place">{place}</span>
                <span className="board-name">{name}<YouTag place={place} /></span>
                <span className="board-score"><Stars lit={EGG_COUNT} /><b aria-hidden="true">{EGG_COUNT}/{EGG_COUNT}</b></span>
                <time className="board-time" dateTime={finishedAt}><span className="sr-only">{boardCopy.finished} </span>{when.format(new Date(finishedAt))}</time>
              </li>
            ))}
          </ol>
        ) : (
          <section className="board-empty">
            <span className="board-empty-place" aria-hidden="true">1</span>
            <div>
              <h2>{rows ? boardCopy.emptyTitle : boardCopy.offTitle}</h2>
              <p>{rows ? boardCopy.emptyBody : boardCopy.offBody}</p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
