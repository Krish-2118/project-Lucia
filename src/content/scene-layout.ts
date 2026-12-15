// Where everything sits in the landing scene and the menu backdrop. Edit and save: the page updates instantly.
//
// Units are pixels on a 2560 x 1440 canvas (the scene is scaled to cover the screen, so these stay in proportion on any size).
//   left    x of the layer's left edge (smaller = further left; negative pokes off the left side)
//   bottom  y of the layer's bottom edge (bigger = lower; 1440 is the bottom of the canvas)
//   h / w   height or width; give one and the other follows the image. Give both to stretch.
//   flip    mirror left-right        opacity  0 to 1
// Order = depth: later entries are drawn in front of earlier ones. "track", "train" and "birds" mark where the moving parts go in that order.
//
// Images are in public/intro/layers/. To add or replace one, put the raw Gemini image in assets/layers/ and run node assets/cut-layers.mjs --recut.

export const W = 2560, H = 1440;
const HORIZON = 905; // where the far bank meets the river

export type Layer = { name: string; left: number; bottom: number; h?: number; w?: number; flip?: boolean; opacity?: number };
export type Item = Layer | "track" | "train" | "birds";

// The metro (landing scene only). It runs left to right along the track, then waits and comes again.
export const train = {
  width: 820,                 // train length in px (the track is sized to match)
  track: { left: 560, bottom: 1190 }, // where the track starts and its bottom (bigger = lower)
  window: { left: 700, right: W },    // x where the train appears: must be inside the solid part of the temple (now x 180-775) and where it is gone (past the right edge)
};

// Birds fly right to left: sprite 1-5 (2 is left out, it looks backwards), top y, width px, seconds to cross the screen, start point 0-1.
type Bird = [sprite: number, top: number, width: number, seconds: number, start: number];

export const scene: { items: Item[]; birds: Bird[] } = {
  items: [
    { name: "sky", w: W, left: 0, bottom: H * 0.98 },
    { name: "skyline", h: 340, left: 560, bottom: HORIZON + 6, opacity: 0.5 }, // faint: distance
    { name: "palace", h: 380, left: 1980, bottom: HORIZON + 30 },
    { name: "river", w: W, h: H - HORIZON + 20, left: 0, bottom: H },
    { name: "bridge", w: 1700, left: 430, bottom: HORIZON + 70 },
    "birds",
    "track",
    "train",
    { name: "temple", h: 840, left: 20, bottom: 1320 },
    { name: "promenade", w: W * 0.62, left: -40, bottom: H + 10 },
    { name: "promenade", w: W * 0.62, left: W * 0.42, bottom: H + 10 },
    { name: "bush-cluster", w: 620, left: -80, bottom: H + 20 },
    { name: "bush-cluster", w: 560, left: 2060, bottom: H + 20, flip: true },
    { name: "palm-left", h: 1380, left: -260, bottom: H + 40 },
    { name: "palm-right", h: 1150, left: 1880, bottom: H + 140 },
    { name: "rickshaw", h: 330, left: 1620, bottom: H - 18 },
  ],
  birds: [[1, 250, 62, 46, 0.1], [5, 300, 54, 52, 0.18], [3, 215, 58, 49, 0.27], [4, 340, 48, 58, 0.6], [5, 280, 66, 44, 0.72]],
};

// Menu: the left 40% stays sky, river and low railing (the buttons sit there); landmarks sit right of ~1050px.
export const backdrop: { items: Item[]; birds: Bird[] } = {
  items: [
    { name: "sky", w: W, left: 0, bottom: H * 0.98 },
    { name: "skyline", h: 400, left: 420, bottom: HORIZON + 6, opacity: 0.85 },
    { name: "arch", h: 420, left: 2230, bottom: HORIZON + 30 },
    { name: "river", w: W, h: H - HORIZON + 20, left: 0, bottom: H },
    "birds",
    { name: "promenade", w: W * 0.62, left: -40, bottom: H + 40 },
    { name: "promenade", w: W * 0.62, left: W * 0.42, bottom: H + 40 },
    { name: "bush-cluster", w: 560, left: 2100, bottom: H + 20, flip: true },
    // A coconut of this palm falls and rolls to the auto's back (src/features/coconut): keep the auto left of the trunk.
    { name: "palm-right", h: 1250, left: 2040, bottom: H + 40 },
    { name: "rickshaw", h: 300, left: 1180, bottom: H - 10 },
  ],
  birds: [[1, 300, 52, 54, 0.45], [4, 340, 46, 60, 0.52], [3, 270, 56, 50, 0.58], [5, 380, 44, 64, 0.9]],
};

// Phones held upright (up to 700px wide) only see the middle of the canvas (about x 950-1610), so the menu's palm would be off-screen.
// There it stands just right of the auto instead: mirrored, so it leans over the roof, and big enough that its coconuts hang between the
// corner text and the menu, where nothing covers them (src/features/coconut). The query is repeated in coconut.css and rickshaw.css.
export const PHONE = "(max-width: 700px) and (orientation: portrait)";
export const phonePalm: Layer = { name: "palm-right", h: 1584, left: 1140, bottom: 1394, flip: true };
