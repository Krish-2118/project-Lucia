import { tracks } from "@/content/tracks";
import { MissionSelect } from "./MissionSelect";
import { TracksIntro } from "./TracksIntro";
import { TracksMotion } from "./TracksMotion";
import styles from "./tracks.module.css";

const steps = [
  { title: "Pick a direction", description: "Choose a track, or combine a few." },
  { title: "Make it yours", description: "Start with a problem you care about." },
  { title: "Build. Test. Repeat.", description: "Show the idea working, not just talking." },
] as const;

/** The menu's TRACKS scene: the mission grid and the Tracks artwork, scrolling inside its own overlay (the document under the menu is locked). */
export function Tracks({ onClose, onRegister }: { onClose: () => void; onRegister: () => void }) {
  return (
    <div className={styles.overlay} role="region" aria-label="HACKNITR 8.0 Tracks">
    <div className={styles.overlayBack}>
      <button type="button" className="back" aria-label="Main menu" onClick={onClose}>← <kbd>ESC</kbd></button>
    </div>
    <div className={styles.page}>
      <div className={styles.scenery} aria-hidden="true">
        <div className={styles.sceneViewport}>
          <div className={styles.sceneFocus}>
            <div className={styles.sceneArt}>
              <div className={styles.palmCanopies} />
              <div className={styles.wallTrees} />
              <span className={styles.cloud} />
              <span className={styles.cloud} />
            </div>
            <div className={styles.flock}>
              <span className={styles.bird} />
              <span className={styles.bird} />
              <span className={styles.bird} />
              <span className={styles.bird} />
            </div>
          </div>
        </div>
      </div>
      <section className={styles.hero} aria-labelledby="tracks-heading">
        <div className={styles.container}>
          <TracksIntro>
            <p className={styles.label}>Six tracks</p>
            <h1 id="tracks-heading">Choose your<br />mission.</h1>
            <p className={styles.introCopy}>
              Pick the problem that keeps you curious and build something worth staying up for.
            </p>
            <a className={styles.explore} href="#mission-select">
              See the tracks <span aria-hidden="true">↓</span>
            </a>
          </TracksIntro>
        </div>
      </section>

      <TracksMotion className={styles.field}>
        <div className={styles.container}>
          <MissionSelect missions={tracks} onRegister={onRegister} />

          <section
            className={styles.callout}
            aria-labelledby="open-innovation-heading"
            data-track-motion="callout"
          >
            <div>
              <h2 id="open-innovation-heading">Doesn&apos;t fit a track? <span className={styles.nowrap}>Go off-script.</span></h2>
            </div>
            {/* Already on that address, the browser sends no hashchange, so the slideshow would ignore a second click. */}
            <a className={styles.action} href="#open-innovation" onClick={() => {
              if (window.location.hash === "#open-innovation") window.dispatchEvent(new HashChangeEvent("hashchange"));
              // The link picks the district, but the view starts at the heading above it. After the link's own jump.
              requestAnimationFrame(() => document.getElementById("mission-select")?.scrollIntoView());
            }}>
              Open Innovation <span aria-hidden="true">→</span>
            </a>
          </section>

          <section className={styles.howTo} aria-labelledby="how-to-play">
            <h2 id="how-to-play" className={styles.label}>How to play</h2>
            <ol className={styles.steps}>
              {steps.map((step, index) => (
                <li key={step.title}>
                  <span className={styles.stepNumber} aria-hidden="true">0{index + 1}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </TracksMotion>
    </div>
    </div>
  );
}
