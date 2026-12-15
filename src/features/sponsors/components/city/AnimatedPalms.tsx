import React from "react";
import Image from "next/image";

/**
 * Masked copies of the foreground palm crowns from the reference plate,
 * gently swaying in the sunset breeze and moving slightly faster on scroll.
 */
export const AnimatedPalms: React.FC = () => {
  return (
    <div className="vc-palms-layer" aria-hidden="true">
      <div className="vc-palm-sway vc-palm-sway--left">
        <Image
          src="/sponsors/vice-city-plate.jpg"
          alt=""
          width={1024}
          height={576}
          className="vc-palm-slice"
        />
      </div>
      <div className="vc-palm-sway vc-palm-sway--right">
        <Image
          src="/sponsors/vice-city-plate.jpg"
          alt=""
          width={1024}
          height={576}
          className="vc-palm-slice"
        />
      </div>
    </div>
  );
};
