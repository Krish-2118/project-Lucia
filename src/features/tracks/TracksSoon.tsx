import { Arrow } from "@/components/ui/Arrow";
import { TracksFrame } from "./TracksFrame";
import { TracksIntro } from "./TracksIntro";
import styles from "./tracks.module.css";

/** The menu's TRACKS scene until the tracks are announced (tracksAnnounced in src/config/site.ts). Names none of them. */
export function TracksSoon({ onClose, onRegister }: { onClose: () => void; onRegister: () => void }) {
  return (
    <TracksFrame onClose={onClose} className={styles.soon}>
      <section className={styles.hero} aria-labelledby="tracks-heading">
        <div className={styles.container}>
          <TracksIntro>
            <p className={styles.label}>Tracks</p>
            <h1 id="tracks-heading">Coming<br />soon.</h1>
            <p className={styles.introCopy}>
              The missions are still under wraps. Get your crew together and register while you wait.
            </p>
            <button type="button" className={styles.explore} onClick={onRegister}>
              Register now <Arrow direction="up-right" />
            </button>
          </TracksIntro>
        </div>
      </section>
    </TracksFrame>
  );
}
