/**
 * Preloads the gallery riverfront assets from `/gallery/layers/` (`clouds.png`,
 * `bridge.png`) and `/intro/layers/` once, auto-trims transparent outer padding
 * (ignoring tiny specks) on load so piers sit flush on `horizonY`, and caches
 * day + night offscreen `<canvas>` pairs (zero `getImageData` inside RAF).
 */

import { cdn, LAYER } from "@/lib/cdn";

export interface SpritePair {
  day: HTMLCanvasElement;
  night: HTMLCanvasElement;
  width: number;
  height: number;
}

export interface RiverfrontAssets {
  clouds: SpritePair[];
  birds: SpritePair[];
  bridge: SpritePair;
  metro: SpritePair;
  palmLeft: SpritePair;
  palmRight: SpritePair;
}

const GALLERY_LAYER_BASE = "/gallery/layers";
const INTRO_LAYER_BASE = "/intro/layers";

export const RIVERFRONT_ASSET_PATHS = {
  clouds: `${GALLERY_LAYER_BASE}/clouds.png`,
  birds: [
    `${INTRO_LAYER_BASE}/bird-1.webp`,
    `${INTRO_LAYER_BASE}/bird-3.webp`,
    `${INTRO_LAYER_BASE}/bird-4.webp`,
    `${INTRO_LAYER_BASE}/bird-5.webp`,
  ],
  bridge: `${GALLERY_LAYER_BASE}/bridge.png`,
  metro: `${INTRO_LAYER_BASE}/train.webp`,
  palmLeft: `${INTRO_LAYER_BASE}/palm-left.webp`,
  palmRight: `${INTRO_LAYER_BASE}/palm-right.webp`,
} as const;

let cachedAssetsPromise: Promise<RiverfrontAssets> | null = null;

// Sizes the sprites are baked at. Phones draw them much smaller, so half of it is enough there (and four times less work and memory).
const spriteScale = () => (matchMedia("(max-width: 768px)").matches ? 0.5 : 1);
// Between sprites the browser gets a turn: baked in one go, they froze the page for over half a second just as the gallery opened.
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const TRIM_MARGIN = 1.12; // trimming cuts the empty edges off, so prepare the sprite a little larger than it ends up

function loadImage(src: string, transform = LAYER): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.crossOrigin = "anonymous"; // Cloudinary sends CORS headers; without this the canvas trim (getImageData) is blocked
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load riverfront asset: ${src}`));
    img.src = cdn(src, transform);
  });
}

function createOffscreenCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

function stripOpaqueWhiteIfNeeded(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
): void {
  const tl = ctx.getImageData(0, 0, 1, 1).data;
  const br = ctx.getImageData(Math.max(0, w - 1), Math.max(0, h - 1), 1, 1).data;
  const hasOpaqueWhiteCorners =
    tl[3] > 245 &&
    tl[0] > 242 &&
    tl[1] > 242 &&
    tl[2] > 242 &&
    br[3] > 245 &&
    br[0] > 242 &&
    br[1] > 242 &&
    br[2] > 242;

  if (!hasOpaqueWhiteCorners) return;

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] > 242 && d[i + 1] > 242 && d[i + 2] > 242) {
      d[i + 3] = 0;
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

/**
 * One-time alpha trim cropping each loaded asset to the tight bounding box of its
 * primary opaque segment (ignoring isolated corner watermark sparkles separated by
 * blank vertical gaps) so bottom bridge piers rest 100% flush on `horizonY`.
 */
function trimTransparentBounds(
  source: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  checkOpaqueWhite = false,
  scale = 1,
): HTMLCanvasElement {
  const probeW = Math.max(1, Math.round(sw * scale));
  const probeH = Math.max(1, Math.round(sh * scale));
  const blankGap = Math.max(4, Math.round(16 * scale));
  const probe = createOffscreenCanvas(probeW, probeH);
  const pCtx = probe.getContext("2d", { willReadFrequently: true }); // read back below: keep it in main memory
  if (!pCtx) return probe;

  pCtx.drawImage(source, sx, sy, sw, sh, 0, 0, probeW, probeH);
  if (checkOpaqueWhite) {
    stripOpaqueWhiteIfNeeded(pCtx, probeW, probeH);
  }

  const { data } = pCtx.getImageData(0, 0, probeW, probeH);
  interface VerticalSegment {
    minY: number;
    maxY: number;
    pixels: number;
    emptyGap: number;
  }

  const segments: VerticalSegment[] = [];
  let current: VerticalSegment | null = null;

  for (let y = 0; y < probeH; y += 1) {
    const rowOffset = y * probeW * 4;
    let solidCount = 0;
    for (let x = 0; x < probeW; x += 1) {
      if (data[rowOffset + x * 4 + 3] > 20) {
        solidCount += 1;
      }
    }
    if (solidCount > 0) {
      if (!current) {
        current = { minY: y, maxY: y, pixels: solidCount, emptyGap: 0 };
      } else {
        current.maxY = y;
        current.pixels += solidCount;
        current.emptyGap = 0;
      }
    } else if (current) {
      current.emptyGap += 1;
      if (current.emptyGap >= blankGap) {
        segments.push(current);
        current = null;
      }
    }
  }
  if (current) {
    segments.push(current);
  }

  if (segments.length === 0) {
    return probe;
  }

  let primary = segments[0];
  for (let i = 1; i < segments.length; i += 1) {
    if (segments[i].pixels > primary.pixels) {
      primary = segments[i];
    }
  }

  const { minY, maxY } = primary;
  let minX = probeW;
  let maxX = -1;
  for (let y = minY; y <= maxY; y += 1) {
    const rowOffset = y * probeW * 4;
    for (let x = 0; x < probeW; x += 1) {
      if (data[rowOffset + x * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }

  if (maxX < minX) {
    return probe;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  if (minX === 0 && minY === 0 && cropW === probeW && cropH === probeH) {
    return probe;
  }

  const trimmed = createOffscreenCanvas(cropW, cropH);
  const tCtx = trimmed.getContext("2d");
  if (tCtx) {
    tCtx.drawImage(probe, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
  }
  return trimmed;
}

function bakeSpritePair(
  source: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  maxWidth: number,
  nightTintColor = "#140c3c",
  nightTintAlpha = 0.62,
  options: { trim?: boolean; checkOpaqueWhite?: boolean } = {},
): SpritePair {
  const { trim = false, checkOpaqueWhite = false } = options;

  let workingSource: CanvasImageSource = source;
  let srcX = sx;
  let srcY = sy;
  let srcW = sw;
  let srcH = sh;

  if (trim) {
    const trimmedCanvas = trimTransparentBounds(
      source,
      sx,
      sy,
      sw,
      sh,
      checkOpaqueWhite,
      Math.min(1, (maxWidth * TRIM_MARGIN) / sw), // shrink first, then scan: far fewer pixels to read
    );
    workingSource = trimmedCanvas;
    srcX = 0;
    srcY = 0;
    srcW = trimmedCanvas.width;
    srcH = trimmedCanvas.height;
  }

  const scale = srcW > maxWidth ? maxWidth / srcW : 1;
  const dw = Math.max(1, Math.round(srcW * scale));
  const dh = Math.max(1, Math.round(srcH * scale));

  const day = createOffscreenCanvas(dw, dh);
  const dayCtx = day.getContext("2d");
  if (dayCtx) {
    dayCtx.drawImage(workingSource, srcX, srcY, srcW, srcH, 0, 0, dw, dh);
    if (!trim && checkOpaqueWhite) {
      stripOpaqueWhiteIfNeeded(dayCtx, dw, dh);
    }
  }

  const night = createOffscreenCanvas(dw, dh);
  const nightCtx = night.getContext("2d");
  if (nightCtx) {
    nightCtx.drawImage(day, 0, 0);
    nightCtx.globalCompositeOperation = "source-atop";
    nightCtx.fillStyle = `rgba(22, 14, 66, ${(nightTintAlpha * 0.85).toFixed(2)})`;
    nightCtx.fillRect(0, 0, dw, dh);

    nightCtx.globalCompositeOperation = "multiply";
    nightCtx.fillStyle = nightTintColor;
    nightCtx.fillRect(0, 0, dw, dh);

    nightCtx.globalCompositeOperation = "destination-in";
    nightCtx.drawImage(day, 0, 0);
    nightCtx.globalCompositeOperation = "source-over";
  }

  return { day, night, width: dw, height: dh };
}

async function sliceCloudQuadrants(sheet: HTMLImageElement, maxWidth: number): Promise<SpritePair[]> {
  const halfW = Math.floor(sheet.naturalWidth / 2);
  const halfH = Math.floor(sheet.naturalHeight / 2);
  const boxes: readonly [number, number, number, number][] = [
    [0, 0, halfW, halfH],
    [halfW, 0, sheet.naturalWidth - halfW, halfH],
    [0, halfH, halfW, sheet.naturalHeight - halfH],
    [halfW, halfH, sheet.naturalWidth - halfW, sheet.naturalHeight - halfH],
  ];

  const pairs: SpritePair[] = [];
  for (const [sx, sy, sw, sh] of boxes) {
    await breathe();
    pairs.push(bakeSpritePair(sheet, sx, sy, sw, sh, maxWidth, "#46236d", 0.54, { trim: true, checkOpaqueWhite: true }));
  }
  return pairs;
}

async function buildAssets(): Promise<RiverfrontAssets> {
  const k = spriteScale();
  // These two are only used here, so they are fetched at the size they are baked at. The rest reuses the intro's downloads.
  const sized = (width: number) => `${LAYER},c_limit,w_${width}`;
  const [cloudsImg, bridgeImg, metroImg, palmLeftImg, palmRightImg, ...birdImgs] = await Promise.all([
    loadImage(RIVERFRONT_ASSET_PATHS.clouds, sized(1200 * k)),
    loadImage(RIVERFRONT_ASSET_PATHS.bridge, sized(1800 * k)),
    loadImage(RIVERFRONT_ASSET_PATHS.metro),
    loadImage(RIVERFRONT_ASSET_PATHS.palmLeft),
    loadImage(RIVERFRONT_ASSET_PATHS.palmRight),
    ...RIVERFRONT_ASSET_PATHS.birds.map((src) => loadImage(src)),
  ]);

  const bake = async (img: HTMLImageElement, maxWidth: number, tint: string, alpha: number, checkOpaqueWhite = false) => {
    await breathe();
    return bakeSpritePair(img, 0, 0, img.naturalWidth, img.naturalHeight, maxWidth, tint, alpha, { trim: true, checkOpaqueWhite });
  };

  const clouds = await sliceCloudQuadrants(cloudsImg, 460 * k);
  const birds: SpritePair[] = [];
  for (const img of birdImgs) birds.push(await bake(img, 96, "#24144c", 0.4));

  return {
    clouds,
    birds,
    bridge: await bake(bridgeImg, 1600 * k, "#362169", 0.56, true),
    metro: await bake(metroImg, 900 * k, "#3b2472", 0.42),
    // the palms are taller than the screen, on phones too
    palmLeft: await bake(palmLeftImg, 720, "#180d3d", 0.68),
    palmRight: await bake(palmRightImg, 720, "#180d3d", 0.68),
  };
}

/**
 * Preloads and caches all riverfront artwork once per client session.
 */
export function initRiverfrontAssets(): Promise<RiverfrontAssets> {
  if (!cachedAssetsPromise) {
    cachedAssetsPromise = buildAssets().catch((err) => {
      cachedAssetsPromise = null;
      throw err;
    });
  }
  return cachedAssetsPromise;
}
