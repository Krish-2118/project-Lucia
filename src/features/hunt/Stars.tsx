import { EGG_COUNT } from "@/content/eggs";
import "./hunt.css";

/** Eight stars, one per secret, like the ones under the HACKNITR wordmark. */
export function Stars({ lit }: { lit: number }) {
  return (
    <span className="hunt-stars" role="img" aria-label={`${lit} of ${EGG_COUNT} found`}>
      {Array.from({ length: EGG_COUNT }, (_, i) => <i key={i} className={i < lit ? "is-lit" : undefined} aria-hidden="true">★</i>)}
    </span>
  );
}
