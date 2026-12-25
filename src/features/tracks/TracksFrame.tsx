import type { ReactNode } from "react";
import { Arrow } from "@/components/ui/Arrow";
import styles from "./tracks.module.css";

/** What the Tracks scene and its "coming soon" version share: the way back, the painted street behind, and the scrolling page. */
export function TracksFrame({ onClose, className, children }: { onClose: () => void; className?: string; children: ReactNode }) {
  return (
    <div className={styles.overlay} role="region" aria-label="HACKNITR 8.0 Tracks">
    <div className={styles.overlayBack}>
      <button type="button" className="back" aria-label="Main menu" onClick={onClose}><Arrow direction="left" /> <kbd>ESC</kbd></button>
    </div>
    <div className={className ? `${styles.page} ${className}` : styles.page}>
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
      {children}
    </div>
    </div>
  );
}
