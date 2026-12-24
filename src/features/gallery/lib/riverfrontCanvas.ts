import type {
  RiverfrontAssets,
  SpritePair,
} from "@/features/gallery/lib/riverfrontAssets";

export interface RiverfrontDrawParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  smoothP: number;
  absVel: number;
  smoothMX: number;
  smoothMY: number;
  timeSec: number;
  reducedMotion: boolean;
  assets: RiverfrontAssets | null;
  /**
   * The sunrise easter egg, past the last photo (StreetCruise works these out from the scroll). moon, 0..1: the moon rises from
   * behind the bridge, shines over it and sets behind it again. dawn, 0..1: then the night ends and a new sun rises from behind the bridge.
   */
  moon?: number;
  dawn?: number;
}

const HORIZON_FRAC = 0.61;

export interface NightMoon {
  x: number;
  y: number;
  r: number;
  /** 0..1: how high it is, for its glow and the moonlight on the river. */
  height: number;
}

/**
 * The moon for a given moon phase (0..1): like the sun, it rises straight up from behind the bridge, hangs high over it, and goes
 * back down behind it. The horizon and the bridge hide it at both ends.
 */
export function getNightMoon(
  width: number,
  height: number,
  moon: number,
  smoothMX: number,
  assets: RiverfrontAssets | null,
): NightMoon {
  const horizonY = Math.round(height * HORIZON_FRAC);
  const { bridgeY } = getBridgeBox(width, height, horizonY, smoothMX, assets);
  const r = Math.max(30, Math.min(width, height) * 0.07);
  const peakY = Math.max(r * 1.6, bridgeY - r * 1.6);
  // quick to clear the bridge (so scrolling past the last photo shows it straight away), then it hangs high and sets as quickly
  const arc = smoothstep(0, 0.25, moon) * (1 - smoothstep(0.75, 1, moon));
  return {
    x: width * 0.5 + smoothMX * -8,
    y: lerp(horizonY + r * 1.2, peakY, arc),
    r,
    height: arc,
  };
}

/** The moon: a pale disc with a few soft craters and a cool glow. Drawn before the bridge and the palms, so they stay in front of it. */
function drawMoon(ctx: CanvasRenderingContext2D, width: number, waterlineY: number, moon: NightMoon): void {
  const { x, y, r } = moon;
  const glowA = smoothstep(0, 0.5, moon.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, waterlineY);
  ctx.clip();

  const glow = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 4.2);
  glow.addColorStop(0, `rgba(214, 218, 255, ${(0.34 * glowA).toFixed(3)})`);
  glow.addColorStop(0.4, `rgba(170, 160, 255, ${(0.12 * glowA).toFixed(3)})`);
  glow.addColorStop(1, "rgba(170, 160, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 4.2, y - r * 4.2, r * 8.4, r * 8.4); // the glow ends there

  const disc = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  disc.addColorStop(0, "rgb(255, 252, 240)");
  disc.addColorStop(0.7, "rgb(232, 226, 255)");
  disc.addColorStop(1, "rgb(186, 176, 238)");
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(150, 138, 210, 0.32)";
  for (const [cx, cy, cr] of MOON_CRATERS) {
    ctx.beginPath();
    ctx.arc(x + cx * r, y + cy * r, cr * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const MOON_CRATERS: readonly (readonly [number, number, number])[] = [
  [-0.32, -0.18, 0.2], [0.28, 0.22, 0.16], [0.05, -0.42, 0.1], [-0.12, 0.4, 0.12], [0.42, -0.12, 0.08],
];

/** The bridge's box on the canvas, grounded flush on the horizon (zoomed in ~1.22x and trimmed). */
function getBridgeBox(width: number, height: number, horizonY: number, smoothMX: number, assets: RiverfrontAssets | null) {
  const bridgeW = Math.min(width * 0.68, height * 1.46);
  const bridgeH = assets ? bridgeW * (assets.bridge.height / assets.bridge.width) : height * 0.23;
  const bridgeX = width * 0.5 - bridgeW * 0.5 + smoothMX * -8;
  const bridgeY = horizonY - bridgeH + Math.round(bridgeH * 0.025);
  return { bridgeW, bridgeH, bridgeX, bridgeY };
}

export interface DawnSun {
  /** Centre and radius of the rising sun, in canvas (= gallery viewport) pixels. */
  x: number;
  y: number;
  r: number;
  /** 0..1: the warm glow spreading over the night sky. */
  glow: number;
  /** 0..1: how far the sun has risen, from below the horizon to clear of the bridge. */
  rise: number;
  /** Opacity of the sun's disc: it gives way to the letter once it is up. */
  disc: number;
}

/**
 * The sunrise easter egg's sun for a given dawn (0..1). Shared with StreetCruise, which puts the clickable letter exactly on it.
 * It rises from behind the bridge, where the evening sun set, and stops clear of the bridge's top.
 */
export function getDawnSun(width: number, height: number, dawn: number, smoothMX: number, assets: RiverfrontAssets | null): DawnSun {
  const horizonY = Math.round(height * HORIZON_FRAC);
  const { bridgeY } = getBridgeBox(width, height, horizonY, smoothMX, assets);
  const r = Math.max(54, Math.min(width, height) * 0.13);  // the same size as the evening sun
  const restY = Math.max(r * 1.2, bridgeY - r * 0.55);
  const rise = smoothstep(0.25, 0.85, dawn);
  return {
    x: width * 0.5 + smoothMX * -8,
    y: lerp(horizonY + r * 1.1, restY, rise),
    r,
    glow: smoothstep(0.05, 0.6, dawn),
    rise,
    disc: 1 - 0.75 * smoothstep(0.8, 0.97, dawn),
  };
}

/** The dawn: a warm wash over the night sky, a glow on the horizon, and the new sun with slow beams. Drawn before the bridge, so it rises behind it. */
function drawDawn(ctx: CanvasRenderingContext2D, width: number, horizonY: number, waterlineY: number, sun: DawnSun, t: number): void {
  const { x, y, r, glow, rise, disc } = sun;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, waterlineY);
  ctx.clip();

  const wash = ctx.createLinearGradient(0, waterlineY, 0, 0);
  wash.addColorStop(0, `rgba(255, 170, 122, ${(0.55 * glow).toFixed(3)})`);
  wash.addColorStop(0.45, `rgba(255, 108, 152, ${(0.24 * glow).toFixed(3)})`);
  wash.addColorStop(1, `rgba(96, 70, 180, ${(0.14 * glow).toFixed(3)})`);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, waterlineY);

  const horizonGlow = ctx.createRadialGradient(x, horizonY, 0, x, horizonY, width * 0.55);
  horizonGlow.addColorStop(0, `rgba(255, 222, 150, ${(0.6 * glow).toFixed(3)})`);
  horizonGlow.addColorStop(0.4, `rgba(255, 140, 150, ${(0.25 * glow).toFixed(3)})`);
  horizonGlow.addColorStop(1, "rgba(255, 140, 150, 0)");
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 0, width, waterlineY);

  if (rise > 0.001) {
    const sunGlow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.4);
    sunGlow.addColorStop(0, `rgba(255, 232, 150, ${(0.42 * glow).toFixed(3)})`);
    sunGlow.addColorStop(0.45, `rgba(255, 136, 152, ${(0.18 * glow).toFixed(3)})`);
    sunGlow.addColorStop(1, "rgba(255, 136, 152, 0)");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);

    const beamRadius = width * 0.65;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-t * 0.032);
    ctx.globalAlpha = 0.1 * rise;
    const beamGrad = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, beamRadius);
    beamGrad.addColorStop(0, "rgba(255, 236, 170, 0.95)");
    beamGrad.addColorStop(0.55, "rgba(255, 212, 150, 0.35)");
    beamGrad.addColorStop(1, "rgba(255, 212, 150, 0)");
    ctx.fillStyle = beamGrad;
    for (let i = 0; i < 10; i += 1) {
      const angle = (i / 10) * Math.PI * 2, spread = 0.07;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle - spread) * beamRadius, Math.sin(angle - spread) * beamRadius);
      ctx.lineTo(Math.cos(angle + spread) * beamRadius, Math.sin(angle + spread) * beamRadius);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    const discGrad = ctx.createRadialGradient(x, y - r * 0.12, r * 0.1, x, y, r);
    discGrad.addColorStop(0, `rgba(255, 252, 220, ${disc.toFixed(3)})`);
    discGrad.addColorStop(0.68, `rgba(255, 206, 112, ${disc.toFixed(3)})`);
    discGrad.addColorStop(0.95, `rgba(255, 118, 140, ${(0.92 * disc).toFixed(3)})`);
    discGrad.addColorStop(1, "rgba(255, 118, 140, 0)");
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

type Rgb = readonly [number, number, number];

interface SkyStop {
  p: number;
  top: Rgb;
  mid: Rgb;
  horizon: Rgb;
  waterTop: Rgb;
  waterBottom: Rgb;
}

const SKY_STOPS: readonly SkyStop[] = [
  {
    p: 0.0,
    top: [32, 202, 234],
    mid: [122, 228, 240],
    horizon: [255, 224, 130],
    waterTop: [255, 162, 136],
    waterBottom: [88, 42, 132],
  },
  {
    p: 0.35,
    top: [216, 108, 152],
    mid: [255, 162, 102],
    horizon: [255, 114, 152],
    waterTop: [224, 96, 148],
    waterBottom: [52, 24, 102],
  },
  {
    p: 0.7,
    top: [46, 18, 94],
    mid: [176, 48, 118],
    horizon: [255, 128, 88],
    waterTop: [124, 40, 116],
    waterBottom: [24, 14, 64],
  },
  {
    p: 1.0,
    top: [7, 6, 28],
    mid: [24, 16, 68],
    horizon: [56, 26, 102],
    waterTop: [30, 18, 72],
    waterBottom: [9, 6, 30],
  },
];

const STARS: readonly { x: number; y: number; r: number; speed: number; phase: number }[] = [
  { x: 0.08, y: 0.08, r: 1.4, speed: 1.7, phase: 0.2 },
  { x: 0.14, y: 0.19, r: 1.1, speed: 2.3, phase: 1.5 },
  { x: 0.21, y: 0.11, r: 1.6, speed: 1.4, phase: 2.8 },
  { x: 0.29, y: 0.24, r: 1.2, speed: 2.1, phase: 0.9 },
  { x: 0.36, y: 0.09, r: 1.5, speed: 1.9, phase: 3.1 },
  { x: 0.44, y: 0.16, r: 1.0, speed: 2.6, phase: 1.1 },
  { x: 0.52, y: 0.07, r: 1.7, speed: 1.5, phase: 4.0 },
  { x: 0.61, y: 0.14, r: 1.2, speed: 2.4, phase: 2.2 },
  { x: 0.68, y: 0.22, r: 1.4, speed: 1.8, phase: 0.6 },
  { x: 0.75, y: 0.1, r: 1.6, speed: 2.0, phase: 3.7 },
  { x: 0.84, y: 0.18, r: 1.1, speed: 2.5, phase: 1.9 },
  { x: 0.91, y: 0.09, r: 1.5, speed: 1.6, phase: 2.5 },
  { x: 0.19, y: 0.33, r: 1.0, speed: 2.2, phase: 4.4 },
  { x: 0.48, y: 0.29, r: 1.2, speed: 1.7, phase: 5.1 },
  { x: 0.79, y: 0.31, r: 1.3, speed: 2.1, phase: 0.4 },
  { x: 0.94, y: 0.27, r: 1.1, speed: 1.9, phase: 3.3 },
];

// Balanced wispy clouds (`0.45–0.52` relative scale) drifting across `y: 6%–20%`
const CLOUD_LANES: readonly { yFrac: number; speed: number; offset: number; scale: number; depth: number }[] = [
  { yFrac: 0.06, speed: 0.008, offset: 0.08, scale: 0.16, depth: 6 },
  { yFrac: 0.135, speed: 0.0055, offset: 0.37, scale: 0.142, depth: 4 },
  { yFrac: 0.085, speed: 0.007, offset: 0.66, scale: 0.155, depth: 5 },
  { yFrac: 0.185, speed: 0.0046, offset: 0.89, scale: 0.136, depth: 3 },
];

// Small distant birds (~22–30px wide) gliding high in the upper sky
const BIRD_FLIGHT: readonly {
  baseX: number;
  baseY: number;
  speed: number;
  bobAmp: number;
  bobFreq: number;
  phase: number;
  widthPx: number;
}[] = [
    { baseX: 0.16, baseY: 0.1, speed: -0.016, bobAmp: 4.5, bobFreq: 2.1, phase: 0.4, widthPx: 28 },
    { baseX: 0.25, baseY: 0.07, speed: -0.02, bobAmp: 4, bobFreq: 2.5, phase: 1.9, widthPx: 24 },
    { baseX: 0.72, baseY: 0.09, speed: -0.018, bobAmp: 5, bobFreq: 2.0, phase: 3.1, widthPx: 27 },
    { baseX: 0.82, baseY: 0.145, speed: -0.014, bobAmp: 4, bobFreq: 2.3, phase: 4.5, widthPx: 22 },
  ];

const DIYAS: readonly { xFrac: number; yFrac: number; speed: number; phase: number }[] = [
  { xFrac: 0.24, yFrac: 0.77, speed: 2.4, phase: 0.2 },
  { xFrac: 0.35, yFrac: 0.84, speed: 2.9, phase: 1.4 },
  { xFrac: 0.43, yFrac: 0.74, speed: 2.1, phase: 2.7 },
  { xFrac: 0.56, yFrac: 0.8, speed: 2.6, phase: 0.8 },
  { xFrac: 0.64, yFrac: 0.88, speed: 3.1, phase: 3.4 },
  { xFrac: 0.75, yFrac: 0.76, speed: 2.2, phase: 1.9 },
];

// The reflections are drawn at 15% opacity: half resolution is plenty.
const REFLECTION_SCALE = 0.5;
let reflectionBuffer: HTMLCanvasElement | null = null;

function getReflectionBuffer(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  if (!reflectionBuffer) {
    reflectionBuffer = document.createElement("canvas");
  }
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  if (reflectionBuffer.width !== w || reflectionBuffer.height !== h) {
    reflectionBuffer.width = w;
    reflectionBuffer.height = h;
  }
  return reflectionBuffer;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

function rgbCss(c: Rgb, alpha = 1): string {
  return alpha >= 0.999
    ? `rgb(${c[0]}, ${c[1]}, ${c[2]})`
    : `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha.toFixed(3)})`;
}

function samplePalette(p: number): {
  top: Rgb;
  mid: Rgb;
  horizon: Rgb;
  waterTop: Rgb;
  waterBottom: Rgb;
} {
  const clamped = clamp01(p);
  for (let i = 0; i < SKY_STOPS.length - 1; i += 1) {
    const a = SKY_STOPS[i];
    const b = SKY_STOPS[i + 1];
    if (clamped <= b.p) {
      const t = (clamped - a.p) / Math.max(0.0001, b.p - a.p);
      return {
        top: lerpRgb(a.top, b.top, t),
        mid: lerpRgb(a.mid, b.mid, t),
        horizon: lerpRgb(a.horizon, b.horizon, t),
        waterTop: lerpRgb(a.waterTop, b.waterTop, t),
        waterBottom: lerpRgb(a.waterBottom, b.waterBottom, t),
      };
    }
  }
  return SKY_STOPS[SKY_STOPS.length - 1];
}

function drawLitSprite(
  ctx: CanvasRenderingContext2D,
  pair: SpritePair,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  nightBlend: number,
  alpha = 1,
  flipX = false,
): void {
  ctx.save();
  if (flipX) {
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    dx = 0;
    dy = 0;
  }

  const dayAlpha = alpha * (1 - nightBlend * 0.75);
  if (dayAlpha > 0.01) {
    ctx.globalAlpha = dayAlpha;
    ctx.drawImage(pair.day, dx, dy, dw, dh);
  }

  if (nightBlend > 0.01) {
    ctx.globalAlpha = alpha * nightBlend;
    ctx.drawImage(pair.night, dx, dy, dw, dh);
  }

  ctx.restore();
}

function drawProceduralViaduct(
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonY: number,
  deckY: number,
  bridgeX: number,
  bridgeW: number,
  nightBlend: number,
  alphaScale = 1,
): void {
  const waterlineY = horizonY + 2;
  const beamH = Math.max(13, Math.round((waterlineY - deckY) * 0.34));
  const soffitY = deckY + beamH;
  const pierH = Math.max(4, waterlineY - soffitY);

  const deckTopRgb = lerpRgb([244, 174, 146], [108, 74, 158], nightBlend);
  const girderTopRgb = lerpRgb([164, 92, 134], [52, 34, 98], nightBlend);
  const girderBotRgb = lerpRgb([72, 34, 96], [20, 14, 52], nightBlend);
  const pierMainRgb = lerpRgb([86, 42, 108], [26, 18, 62], nightBlend);
  const pierLitRgb = lerpRgb([214, 128, 126], [84, 58, 138], nightBlend);
  const pierBaseRgb = lerpRgb([58, 28, 86], [16, 11, 42], nightBlend);
  const railLineRgb = lerpRgb([255, 226, 176], [176, 132, 236], nightBlend);
  const sleeperRgb = lerpRgb([64, 30, 88], [18, 12, 46], nightBlend);

  ctx.save();
  ctx.globalAlpha = alphaScale;

  // Wider spacing & thicker support piers so viaduct feels closer in depth
  const spanStep = Math.max(82, Math.round(width / 11));
  const pierW = Math.max(13, Math.round(beamH * 1.15));

  for (let x = spanStep * 0.4; x < width - 10; x += spanStep) {
    if (x > bridgeX + bridgeW * 0.04 && x < bridgeX + bridgeW * 0.96) {
      continue;
    }
    const capW = pierW * 1.42;
    const capH = Math.max(5, Math.round(pierH * 0.16));
    const footW = pierW * 1.48;
    const footH = Math.max(5, Math.round(pierH * 0.2));

    ctx.fillStyle = rgbCss(pierMainRgb, 0.96);
    ctx.fillRect(Math.round(x - pierW * 0.5), soffitY, pierW, pierH);

    ctx.fillStyle = rgbCss(pierLitRgb, 0.75);
    ctx.fillRect(
      Math.round(x - pierW * 0.5),
      soffitY,
      Math.max(3, Math.round(pierW * 0.26)),
      pierH,
    );

    ctx.fillStyle = rgbCss(pierMainRgb, 0.98);
    ctx.fillRect(Math.round(x - capW * 0.5), soffitY, capW, capH);

    ctx.fillStyle = rgbCss(pierBaseRgb, 0.98);
    ctx.fillRect(Math.round(x - footW * 0.5), waterlineY - footH, footW, footH);
  }

  // Girder fascia with bold lower chord shadow
  const beamGrad = ctx.createLinearGradient(0, deckY, 0, soffitY);
  beamGrad.addColorStop(0, rgbCss(girderTopRgb, 0.98));
  beamGrad.addColorStop(1, rgbCss(girderBotRgb, 0.98));
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, deckY, width, beamH);

  // Subtle sleeper / tie ticks along the closer rail bed outside the bridge
  const tieStep = Math.max(12, Math.round(width / 96));
  ctx.fillStyle = rgbCss(sleeperRgb, 0.8);
  for (let x = 4; x < width; x += tieStep) {
    if (x > bridgeX && x < bridgeX + bridgeW) continue;
    ctx.fillRect(x, deckY - 3, 4, 3);
  }

  // Prominent twin running rails along deckY
  ctx.fillStyle = rgbCss(deckTopRgb, 0.95);
  ctx.fillRect(0, deckY - 2.5, width, 2.5);
  ctx.fillStyle = rgbCss(railLineRgb, 0.78);
  ctx.fillRect(0, deckY - 3.5, width, 1.5);
  ctx.fillStyle = rgbCss(railLineRgb, 0.52);
  ctx.fillRect(0, deckY + 2, width, 1.2);

  // Parapet handrail posts on outer viaduct spans
  const postStep = Math.max(22, Math.round(width / 56));
  ctx.fillStyle = rgbCss(girderBotRgb, 0.78);
  for (let x = 8; x < width; x += postStep) {
    if (x > bridgeX && x < bridgeX + bridgeW) continue;
    ctx.fillRect(x, deckY - 7, 2.5, 4.5);
  }
  ctx.fillStyle = rgbCss(railLineRgb, 0.55);
  ctx.fillRect(0, deckY - 7.5, Math.max(0, bridgeX), 1.5);
  ctx.fillRect(
    bridgeX + bridgeW,
    deckY - 7.5,
    Math.max(0, width - (bridgeX + bridgeW)),
    1.5,
  );

  ctx.restore();
}

/**
 * Draws the 60fps scroll-driven Indian × Vice City riverfront canvas world.
 */
export function drawRiverfrontScene({
  ctx,
  width,
  height,
  smoothP,
  absVel,
  smoothMX,
  smoothMY,
  timeSec,
  reducedMotion,
  assets,
  moon = 0,
  dawn = 0,
}: RiverfrontDrawParams): void {
  const p = clamp01(smoothP);
  const t = reducedMotion ? 0 : timeSec;
  const horizonY = Math.round(height * HORIZON_FRAC);
  const moonT = clamp01(moon);
  const dawnT = clamp01(dawn);
  const nightMoon = moonT > 0 && moonT < 1 ? getNightMoon(width, height, moonT, smoothMX, assets) : null;
  const dawnSun = dawnT > 0 ? getDawnSun(width, height, dawnT, smoothMX, assets) : null;
  const waterlineY = horizonY + 2;
  const nightBlend = smoothstep(0.12, 0.95, p);
  const duskGlow = smoothstep(0.55, 0.9, p);
  const palette = samplePalette(p);

  // =========================================================================
  // LAYER 1: 4-Stage Sky Gradient & Stars
  // =========================================================================
  const skyGrad = ctx.createLinearGradient(0, 0, 0, waterlineY);
  skyGrad.addColorStop(0, rgbCss(palette.top));
  skyGrad.addColorStop(0.54, rgbCss(palette.mid));
  skyGrad.addColorStop(1, rgbCss(palette.horizon));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, waterlineY);

  const starsAlpha = smoothstep(0.55, 0.9, p) * (1 - smoothstep(0.05, 0.55, dawnT));
  if (starsAlpha > 0.01) {
    ctx.save();
    for (const star of STARS) {
      const twinkle = 0.45 + 0.55 * Math.sin(t * star.speed + star.phase);
      ctx.globalAlpha = starsAlpha * twinkle;
      ctx.fillStyle = "#FFF7D6";
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * horizonY, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // LAYER 1b: past the last photo (the sunrise easter egg), the moon rising and setting, then the dawn and the new sun, behind the bridge
  if (nightMoon) drawMoon(ctx, width, waterlineY, nightMoon);
  if (dawnSun) drawDawn(ctx, width, horizonY, waterlineY, dawnSun, t);

  // =========================================================================
  // LAYER 2: Clean Natural Retro Sun + Soft Glow + Gentle Sunbeams (No Stripes)
  // =========================================================================
  const sunX = width * 0.5 + smoothMX * -8;
  const sunY = lerp(horizonY - height * 0.24, horizonY - height * 0.02, smoothstep(0, 0.96, p));
  const sunRadius = Math.max(54, Math.min(width, height) * 0.13);
  const sunVis = 1 - smoothstep(0.72, 0.98, p);

  if (sunVis > 0.01) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, waterlineY);
    ctx.clip();

    // Soft diffused radial glow behind sun
    const outerGlow = ctx.createRadialGradient(
      sunX,
      sunY,
      sunRadius * 0.4,
      sunX,
      sunY,
      sunRadius * 3.4,
    );
    outerGlow.addColorStop(0, `rgba(255, 224, 130, ${(0.35 * sunVis).toFixed(3)})`);
    outerGlow.addColorStop(0.45, `rgba(255, 136, 152, ${(0.16 * sunVis).toFixed(3)})`);
    outerGlow.addColorStop(1, "rgba(255, 136, 152, 0)");
    ctx.fillStyle = outerGlow;
    ctx.fillRect(sunX - sunRadius * 3.4, sunY - sunRadius * 3.4, sunRadius * 6.8, sunRadius * 6.8);

    // Subtle slow-rotating volumetric sunbeams with radial fade (never harsh polygons)
    const beamRadius = Math.max(width, height) * 0.65;
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(t * 0.032);
    ctx.globalAlpha = 0.08 * sunVis;
    const beamCount = 8;
    const beamGrad = ctx.createRadialGradient(0, 0, sunRadius * 0.8, 0, 0, beamRadius);
    beamGrad.addColorStop(0, "rgba(255, 232, 160, 0.95)");
    beamGrad.addColorStop(0.55, "rgba(255, 210, 145, 0.35)");
    beamGrad.addColorStop(1, "rgba(255, 210, 145, 0)");
    ctx.fillStyle = beamGrad;

    for (let i = 0; i < beamCount; i += 1) {
      const angle = (i / beamCount) * Math.PI * 2;
      const spread = 0.085;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle - spread) * beamRadius, Math.sin(angle - spread) * beamRadius);
      ctx.lineTo(Math.cos(angle + spread) * beamRadius, Math.sin(angle + spread) * beamRadius);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Clean, natural radial-gradient sun disc (zero harsh stripe cuts)
    const discGrad = ctx.createRadialGradient(
      sunX,
      sunY - sunRadius * 0.12,
      sunRadius * 0.1,
      sunX,
      sunY,
      sunRadius,
    );
    discGrad.addColorStop(0, `rgba(255, 250, 206, ${sunVis.toFixed(3)})`);
    discGrad.addColorStop(0.68, `rgba(255, 192, 98, ${sunVis.toFixed(3)})`);
    discGrad.addColorStop(0.95, `rgba(255, 108, 134, ${(0.92 * sunVis).toFixed(3)})`);
    discGrad.addColorStop(1, "rgba(255, 108, 134, 0)");

    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  const { bridgeW, bridgeH, bridgeX, bridgeY } = getBridgeBox(width, height, horizonY, smoothMX, assets);
  const deckY = bridgeY + bridgeH * 0.775;

  const metroH = Math.max(24, Math.round(bridgeH * 0.195));
  const metroW = assets
    ? metroH * (assets.metro.width / assets.metro.height)
    : metroH * 5.8;
  const metroTravelSpan = width + metroW * 1.4;
  const metroX = ((t * Math.max(85, width * 0.075)) % metroTravelSpan) - metroW * 1.15;
  const metroY = deckY - metroH + 1;

  // =========================================================================
  // LAYER 3: Drifting Upper Clouds & Gliding Distant Birds
  // =========================================================================
  if (assets) {
    for (let i = 0; i < assets.clouds.length; i += 1) {
      const cloud = assets.clouds[i];
      const lane = CLOUD_LANES[i];
      const cw = Math.max(145, Math.min(width * lane.scale, 260));
      const ch = cw * (cloud.height / cloud.width);
      const wrapSpan = width + cw * 1.5;
      const cx =
        ((lane.offset * width + t * width * lane.speed) % wrapSpan) - cw * 0.75 + smoothMX * -lane.depth;
      const cy = height * lane.yFrac + smoothMY * -lane.depth * 0.45;
      drawLitSprite(ctx, cloud, cx, cy, cw, ch, nightBlend * 0.85, 0.88);
    }

    const birdAlpha = 1 - smoothstep(0.45, 0.7, p);
    if (birdAlpha > 0.01) {
      for (let i = 0; i < assets.birds.length; i += 1) {
        const bird = assets.birds[i];
        const cfg = BIRD_FLIGHT[i];
        const bw = Math.min(30, Math.max(22, cfg.widthPx));
        const bh = bw * (bird.height / bird.width);
        const wrapSpan = width + bw * 5;
        const bxRaw = (cfg.baseX * width + t * width * cfg.speed) % wrapSpan;
        const bx = (bxRaw < -bw ? bxRaw + wrapSpan : bxRaw) + smoothMX * -5;
        const by =
          cfg.baseY * height + Math.sin(t * cfg.bobFreq + cfg.phase) * cfg.bobAmp + smoothMY * -3;
        drawLitSprite(ctx, bird, bx, by, bw, bh, nightBlend, birdAlpha, true);
      }
    }
  }

  // =========================================================================
  // LAYER 4: Procedural Viaduct + Gliding Metro Train + Howrah Bridge
  // =========================================================================
  drawProceduralViaduct(
    ctx,
    width,
    horizonY,
    deckY,
    bridgeX,
    bridgeW,
    nightBlend,
  );

  if (assets) {
    drawLitSprite(ctx, assets.metro, metroX, metroY, metroW, metroH, nightBlend);

    if (duskGlow > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const beamStartX = metroX + metroW * 0.96;
      const beamStartY = metroY + metroH * 0.72;
      const beamLen = Math.max(70, metroW * 0.42);
      const beamGrad = ctx.createLinearGradient(
        beamStartX,
        beamStartY,
        beamStartX + beamLen,
        beamStartY,
      );
      beamGrad.addColorStop(0, `rgba(255, 226, 138, ${(0.55 * duskGlow).toFixed(3)})`);
      beamGrad.addColorStop(1, "rgba(255, 190, 96, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(beamStartX, beamStartY - metroH * 0.12);
      ctx.lineTo(beamStartX + beamLen, beamStartY - metroH * 0.55);
      ctx.lineTo(beamStartX + beamLen, beamStartY + metroH * 0.42);
      ctx.lineTo(beamStartX, beamStartY + metroH * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawLitSprite(ctx, assets.bridge, bridgeX, bridgeY, bridgeW, bridgeH, nightBlend);
  }

  // =========================================================================
  // LAYER 5: Full-Width Reflective River (`0.15` Faded Reflections + Ripples)
  // =========================================================================
  const riverH = Math.max(1, height - horizonY);
  const riverGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  riverGrad.addColorStop(0, rgbCss(palette.waterTop));
  riverGrad.addColorStop(1, rgbCss(palette.waterBottom));
  ctx.fillStyle = riverGrad;
  ctx.fillRect(0, horizonY, width, riverH);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizonY, width, riverH);
  ctx.clip();

  if (assets) {
    const reflCanvas = getReflectionBuffer(width * REFLECTION_SCALE, riverH * REFLECTION_SCALE);
    const reflCtx = reflCanvas?.getContext("2d");
    if (reflCanvas && reflCtx) {
      reflCtx.setTransform(1, 0, 0, 1, 0, 0);
      reflCtx.clearRect(0, 0, reflCanvas.width, reflCanvas.height);
      reflCtx.scale(REFLECTION_SCALE, REFLECTION_SCALE);
      reflCtx.save();
      reflCtx.translate(0, horizonY);
      reflCtx.scale(1, -1);

      drawProceduralViaduct(
        reflCtx,
        width,
        horizonY,
        deckY,
        bridgeX,
        bridgeW,
        nightBlend,
        0.75,
      );
      drawLitSprite(reflCtx, assets.metro, metroX, metroY, metroW, metroH, nightBlend, 0.9);
      drawLitSprite(reflCtx, assets.bridge, bridgeX, bridgeY, bridgeW, bridgeH, nightBlend, 1);
      reflCtx.restore();

      reflCtx.save();
      reflCtx.globalCompositeOperation = "destination-out";
      const fadeGrad = reflCtx.createLinearGradient(0, 0, 0, riverH * 0.7);
      fadeGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
      fadeGrad.addColorStop(1, "rgba(0, 0, 0, 1)");
      reflCtx.fillStyle = fadeGrad;
      reflCtx.fillRect(0, 0, width, riverH);
      reflCtx.restore();

      ctx.save();
      ctx.globalAlpha = 0.15;
      ctx.drawImage(reflCanvas, 0, horizonY, width, riverH);
      ctx.restore();
    }
  }

  const colW = Math.max(90, sunRadius * 2.1);
  const dawnGlow = dawnSun ? dawnSun.glow : 0;
  const colAlpha = Math.max(0.14, sunVis * 0.5, dawnGlow * 0.5);
  const colGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  colGrad.addColorStop(0, `rgba(255, 224, 138, ${colAlpha.toFixed(3)})`);
  colGrad.addColorStop(0.55, `rgba(255, 102, 152, ${(colAlpha * 0.55).toFixed(3)})`);
  colGrad.addColorStop(1, "rgba(120, 48, 148, 0)");
  ctx.fillStyle = colGrad;
  ctx.fillRect(sunX - colW * 0.5, horizonY, colW, riverH);

  const rippleRows = 16;
  for (let r = 0; r < rippleRows; r += 1) {
    const frac = (r + 0.5) / rippleRows;
    const ry = horizonY + Math.pow(frac, 1.35) * riverH;
    const rw = colW * (0.35 + frac * 1.15) * (0.7 + 0.3 * Math.sin(t * 2.1 + r * 1.4));
    const rx = sunX - rw * 0.5 + Math.sin(t * 1.4 + r * 2.2) * (10 + frac * 16);
    const shimmerAlpha = (0.14 + 0.16 * Math.sin(t * 2.6 + r)) * Math.max(0.35, sunVis, dawnGlow);
    ctx.fillStyle =
      nightBlend > 0.65
        ? `rgba(255, 130, 178, ${shimmerAlpha.toFixed(3)})`
        : `rgba(255, 234, 166, ${shimmerAlpha.toFixed(3)})`;
    ctx.fillRect(rx, ry, rw, 1.5 + frac * 1.5);
  }

  // Moonlight on the river under the moon, brightest when it is high (sunrise easter egg)
  if (nightMoon) {
    const moonA = smoothstep(0, 0.6, nightMoon.height);
    const moonColW = nightMoon.r * 2.4;
    const moonCol = ctx.createLinearGradient(0, horizonY, 0, height);
    moonCol.addColorStop(0, `rgba(214, 218, 255, ${(0.32 * moonA).toFixed(3)})`);
    moonCol.addColorStop(0.6, `rgba(160, 150, 255, ${(0.12 * moonA).toFixed(3)})`);
    moonCol.addColorStop(1, "rgba(160, 150, 255, 0)");
    ctx.fillStyle = moonCol;
    ctx.fillRect(nightMoon.x - moonColW * 0.5, horizonY, moonColW, riverH);
    for (let r = 0; r < 10; r += 1) {
      const frac = (r + 0.5) / 10;
      const ry = horizonY + Math.pow(frac, 1.35) * riverH;
      const rw = moonColW * (0.4 + frac) * (0.7 + 0.3 * Math.sin(t * 1.9 + r * 1.7));
      const rx = nightMoon.x - rw * 0.5 + Math.sin(t * 1.2 + r * 2.4) * (6 + frac * 12);
      ctx.fillStyle = `rgba(226, 228, 255, ${((0.16 + 0.14 * Math.sin(t * 2.3 + r)) * moonA).toFixed(3)})`;
      ctx.fillRect(rx, ry, rw, 1.2 + frac * 1.2);
    }
  }

  const diyaAlpha = smoothstep(0.6, 0.9, p);
  if (diyaAlpha > 0.01) {
    ctx.save();
    for (const diya of DIYAS) {
      const flicker = 0.6 + 0.4 * Math.sin(t * diya.speed + diya.phase);
      const dx = diya.xFrac * width + Math.sin(t * 0.7 + diya.phase) * 5;
      const dy = diya.yFrac * height;
      const glow = ctx.createRadialGradient(dx, dy, 1, dx, dy, 14);
      glow.addColorStop(0, `rgba(255, 232, 148, ${(diyaAlpha * flicker).toFixed(3)})`);
      glow.addColorStop(0.5, `rgba(255, 132, 74, ${(0.45 * diyaAlpha * flicker).toFixed(3)})`);
      glow.addColorStop(1, "rgba(255, 94, 156, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(dx, dy, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();

  ctx.fillStyle = `rgba(255, 226, 158, ${(0.35 * (1 - nightBlend * 0.6)).toFixed(3)})`;
  ctx.fillRect(0, horizonY, width, 1.5);

  // =========================================================================
  // LAYER 6: Tall Framing Palms (roots/grass anchored well below bottom edge)
  // =========================================================================
  if (assets) {
    const palmH = Math.max(460, height * 1.04);
    const palmSink = Math.round(palmH * 0.155);
    // The sun sets in the middle of the sky, and nothing else that rises or sets there is bigger than it. On a screen taller than it is
    // wide (a phone held upright), palms this tall are each wider than half of it, and their leaves would cover that middle. There each
    // palm is pushed out to its side until it stops short of the middle column, so the trees frame the sky from the edges. Wide screens
    // keep the usual places.
    const clearX = sunRadius * 1.2;

    if (assets.palmLeft) {
      const leftW = palmH * (assets.palmLeft.width / assets.palmLeft.height);
      const leftX = Math.min(-leftW * 0.3, width * 0.5 - clearX - leftW) + smoothMX * -16;
      const leftPivotX = leftX + leftW * 0.72;
      const leftPivotY = height + palmSink + smoothMY * -6;
      const leftSway = Math.sin(t * 0.8) * 0.018;
      ctx.save();
      ctx.translate(leftPivotX, leftPivotY);
      ctx.rotate(leftSway);
      drawLitSprite(ctx, assets.palmLeft, leftX - leftPivotX, -palmH, leftW, palmH, nightBlend);
      ctx.restore();
    }

    if (assets.palmRight) {
      const rightW = palmH * (assets.palmRight.width / assets.palmRight.height);
      const rightX = Math.max(width - rightW * 0.7, width * 0.5 + clearX) + smoothMX * -16;
      const rightPivotX = rightX + rightW * 0.28;
      const rightPivotY = height + palmSink + smoothMY * -6;
      const rightSway = Math.sin(t * 0.8 + 1.4) * 0.018;
      ctx.save();
      ctx.translate(rightPivotX, rightPivotY);
      ctx.rotate(rightSway);
      drawLitSprite(ctx, assets.palmRight, rightX - rightPivotX, -palmH, rightW, palmH, nightBlend);
      ctx.restore();
    }
  }

  // Peripheral velocity speed streaks scaled by scroll velocity
  const streakIntensity = clamp01((absVel - 0.00025) / 0.0045);
  if (!reducedMotion && streakIntensity > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const streakCount = 8;
    for (let s = 0; s < streakCount; s += 1) {
      const isRight = s % 2 === 1;
      const y = height * (0.14 + (s / streakCount) * 0.72);
      const len = (50 + (s % 3) * 35) * streakIntensity;
      const x = isRight ? width - len - 8 : 8;
      ctx.strokeStyle = isRight
        ? `rgba(255, 94, 156, ${(0.28 * streakIntensity).toFixed(3)})`
        : `rgba(67, 212, 245, ${(0.28 * streakIntensity).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
