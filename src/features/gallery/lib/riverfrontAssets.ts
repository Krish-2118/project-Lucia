/**
 * Preloads the gallery riverfront assets from `/gallery/layers/` (`clouds.png`,
 * `bridge.png`) and `/intro/layers/` once, auto-trims transparent outer padding
 * (ignoring tiny specks) on load so piers sit flush on `horizonY`, and caches
 * day + night offscreen `<canvas>` pairs (zero `getImageData` inside RAF).
 */

import { cdn } from "@/lib/cdn";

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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.crossOrigin = "anonymous"; // Cloudinary sends CORS headers; without this the canvas trim (getImageData) is blocked
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load riverfront asset: ${src}`));
    img.src = cdn(src);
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
): HTMLCanvasElement {
  const probeW = Math.max(1, Math.round(sw));
  const probeH = Math.max(1, Math.round(sh));
  const probe = createOffscreenCanvas(probeW, probeH);
  const pCtx = probe.getContext("2d");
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
      if (current.emptyGap >= 16) {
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

function sliceCloudQuadrants(sheet: HTMLImageElement): SpritePair[] {
  const halfW = Math.floor(sheet.naturalWidth / 2);
  const halfH = Math.floor(sheet.naturalHeight / 2);
  const boxes: readonly [number, number, number, number][] = [
    [0, 0, halfW, halfH],
    [halfW, 0, sheet.naturalWidth - halfW, halfH],
    [0, halfH, halfW, sheet.naturalHeight - halfH],
    [halfW, halfH, sheet.naturalWidth - halfW, sheet.naturalHeight - halfH],
  ];

  return boxes.map(([sx, sy, sw, sh]) =>
    bakeSpritePair(sheet, sx, sy, sw, sh, 460, "#46236d", 0.54, {
      trim: true,
      checkOpaqueWhite: true,
    }),
  );
}

async function buildAssets(): Promise<RiverfrontAssets> {
  const [
    cloudsImg,
    bird1Img,
    bird3Img,
    bird4Img,
    bird5Img,
    bridgeImg,
    metroImg,
    palmLeftImg,
    palmRightImg,
  ] = await Promise.all([
    loadImage(RIVERFRONT_ASSET_PATHS.clouds),
    loadImage(RIVERFRONT_ASSET_PATHS.birds[0]),
    loadImage(RIVERFRONT_ASSET_PATHS.birds[1]),
    loadImage(RIVERFRONT_ASSET_PATHS.birds[2]),
    loadImage(RIVERFRONT_ASSET_PATHS.birds[3]),
    loadImage(RIVERFRONT_ASSET_PATHS.bridge),
    loadImage(RIVERFRONT_ASSET_PATHS.metro),
    loadImage(RIVERFRONT_ASSET_PATHS.palmLeft),
    loadImage(RIVERFRONT_ASSET_PATHS.palmRight),
  ]);

  const clouds = sliceCloudQuadrants(cloudsImg);
  const birds = [bird1Img, bird3Img, bird4Img, bird5Img].map((img) =>
    bakeSpritePair(img, 0, 0, img.naturalWidth, img.naturalHeight, 96, "#24144c", 0.4, {
      trim: true,
    }),
  );

  return {
    clouds,
    birds,
    bridge: bakeSpritePair(
      bridgeImg,
      0,
      0,
      bridgeImg.naturalWidth,
      bridgeImg.naturalHeight,
      1600,
      "#362169",
      0.56,
      { trim: true, checkOpaqueWhite: true },
    ),
    metro: bakeSpritePair(
      metroImg,
      0,
      0,
      metroImg.naturalWidth,
      metroImg.naturalHeight,
      900,
      "#3b2472",
      0.42,
      { trim: true },
    ),
    palmLeft: bakeSpritePair(
      palmLeftImg,
      0,
      0,
      palmLeftImg.naturalWidth,
      palmLeftImg.naturalHeight,
      720,
      "#180d3d",
      0.68,
      { trim: true },
    ),
    palmRight: bakeSpritePair(
      palmRightImg,
      0,
      0,
      palmRightImg.naturalWidth,
      palmRightImg.naturalHeight,
      720,
      "#180d3d",
      0.68,
      { trim: true },
    ),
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
