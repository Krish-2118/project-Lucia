"use client";

import { Arrow } from "@/components/ui/Arrow";

interface HackNitrHeaderProps {
  onClose?: () => void;
}

/** The only thing at the top of Sponsors: the way back to the main menu, when the menu opened the page. */
export const HackNitrHeader = ({ onClose }: HackNitrHeaderProps) =>
  onClose ? (
    <header className="vc-header">
      <button type="button" className="back" aria-label="Main menu" onClick={onClose}>
        <Arrow direction="left" /> <kbd>ESC</kbd>
      </button>
    </header>
  ) : null;
