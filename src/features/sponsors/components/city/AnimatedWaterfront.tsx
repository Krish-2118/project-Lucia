import React from "react";

/**
 * Horizontal sunset reflection shimmer across the bottom waterfront band. (It used to also ripple a copy of the plate through
 * an animated SVG turbulence filter, which re-rendered the whole band every frame.)
 */
export const AnimatedWaterfront: React.FC = () => {
  return (
    <div className="vc-waterfront-layer" aria-hidden="true">
      {/* Horizontal sunset reflection shimmer bands */}
      <div className="vc-water-shimmer-bands">
        <span className="vc-shimmer-streak vc-shimmer-streak--gold" />
        <span className="vc-shimmer-streak vc-shimmer-streak--pink" />
        <span className="vc-shimmer-streak vc-shimmer-streak--peach" />
      </div>
    </div>
  );
};
