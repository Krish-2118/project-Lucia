// Degrees from the one drawing, which points right.
const TURN = { right: 0, down: 90, left: 180, up: -90, "up-right": -45 } as const;

/** The site's arrow, for buttons and links. Drawn rather than typed, so its weight and height do not depend on the font.
 *  Takes the text's colour and scales with it; sizing and alignment are .arrow-icon in globals.css. */
export function Arrow({ direction = "right", className }: { direction?: keyof typeof TURN; className?: string }) {
  return (
    <svg className={className ? `arrow-icon ${className}` : "arrow-icon"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.75" aria-hidden="true" focusable="false">
      {/* Turned in here, which leaves the svg's own transform free for hover effects. */}
      <path d="M2 12H19M12 4l8 8-8 8" transform={`rotate(${TURN[direction]} 12 12)`} />
    </svg>
  );
}
