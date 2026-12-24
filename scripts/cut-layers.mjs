// Cuts the raw Gemini layers in assets/intro/raw/ out of their chroma-key backgrounds and writes them, plus the train, track and bird sprites,
// to public/intro/layers/. Layout lives in src/content/scene-layout.ts (edit that; the page updates as you save).
// Run only after adding or replacing a raw layer: npm run art   (add -- --recut to redo cached cuts in assets/intro/raw/cut/)
// shortcut: sharp comes in through next (not a direct dependency); add it to devDependencies if next ever drops it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '..', 'assets', 'intro', 'raw'), cutDir = path.join(dir, 'cut'), out = path.join(here, '..', 'public', 'intro', 'layers');
fs.mkdirSync(cutDir, { recursive: true });
fs.mkdirSync(out, { recursive: true });

const G = [0, 255, 0], M = [255, 0, 255], Wt = [255, 255, 255];
// Key colour per layer (see IMAGE-PROMPTS.md). sky and river are full-bleed and are not cut.
const keys = {
  temple: G, bridge: G, arch: G, palace: G, skyline: G, metro: G, clouds: G,
  promenade: M, 'palm-left': M, 'palm-right': M, 'bush-cluster': M, rickshaw: M, birds: Wt,
};
// strict: how close to the key colour an enclosed pixel must be to count as background (rickshaw windows are an off-magenta).
// haze: the layer is soft atmospheric haze painted over green, so green tint anywhere becomes transparency.
// fadeSides: fade alpha out over this fraction of the width at the left and right ends (so a strip does not stop in a hard vertical line).
// fadeTop: fade alpha out over this fraction of the image height from the top (for subjects Gemini cropped at the frame edge).
const tune = { rickshaw: { strict: 115 }, skyline: { fadeSides: 0.1 } };


// Background = pixels near the key colour that touch the image edge (flood fill), plus pixels that are almost exactly the key colour anywhere
// (holes in the bridge lattice, rickshaw windows). Purple palm fronds sit near magenta, so the loose match only counts when connected to the edge.
// A 2px edge band gets partial alpha with the key colour unmixed (no green/magenta fringe). Small islands (Gemini's sparkle watermark) are dropped.
async function cut(name, key, { strict = 70, haze = false, fadeTop = 0, fadeSides = 0 } = {}) {
  const { data, info } = await sharp(path.join(dir, `${name}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info, n = w * h;
  const dist = new Float32Array(n);
  for (let i = 0; i < n; i++) dist[i] = Math.hypot(data[4 * i] - key[0], data[4 * i + 1] - key[1], data[4 * i + 2] - key[2]);
  const STRICT = strict, LOOSE = Math.max(150, strict + 40), bg = new Uint8Array(n), stack = new Int32Array(n);
  let sp = 0;
  for (let i = 0; i < n; i++) if (dist[i] < STRICT) bg[i] = 1;
  const seed = i => { if (!bg[i] || bg[i] === 1) { if (dist[i] < LOOSE && bg[i] !== 2) { bg[i] = 2; stack[sp++] = i; } } };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (sp) {
    const i = stack[--sp], x = i % w;
    if (x > 0) seed(i - 1); if (x < w - 1) seed(i + 1); if (i >= w) seed(i - w); if (i < n - w) seed(i + w);
  }
  const alpha = new Uint8Array(n);
  for (let i = 0; i < n; i++) alpha[i] = bg[i] ? 0 : 255;
  // soft edge: foreground pixels within 2px of background
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!alpha[i]) continue;
    let near = false;
    for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) {
      const X = x + dx, Y = y + dy;
      if (X >= 0 && Y >= 0 && X < w && Y < h && !alpha[Y * w + X]) { near = true; break; }
    }
    if (!near) continue;
    const a = Math.min(Math.max((dist[i] - STRICT) / (LOOSE + 60 - STRICT), 0), 1);
    alpha[i] = Math.round(a * 255);
    if (a > 0 && a < 1) for (let c = 0; c < 3; c++) data[4 * i + c] = Math.min(Math.max((data[4 * i + c] - (1 - a) * key[c]) / a, 0), 255);
  }
  if (key === G) for (let i = 0; i < n; i++) { // green spill: no layer keyed on green uses green itself (teal keeps g <= b)
    const r = data[4 * i], g = data[4 * i + 1], b = data[4 * i + 2], cap = Math.max(r, b);
    if (g > cap) { if (haze) alpha[i] = Math.round(alpha[i] * Math.max(0, 1 - (g - cap) / 60)); data[4 * i + 1] = cap; }
  }
  if (fadeTop) for (let y = 0; y < h * fadeTop; y++) {
    const t = y / (h * fadeTop), k = t * t * (3 - 2 * t); // smoothstep: thin wisps at the top, full smoke lower down
    for (let x = 0; x < w; x++) alpha[y * w + x] = Math.round(alpha[y * w + x] * k);
  }
  if (fadeSides) for (let x = 0; x < w * fadeSides; x++) {
    const t = x / (w * fadeSides), k = t * t * (3 - 2 * t);
    for (let y = 0; y < h; y++) { alpha[y * w + x] = Math.round(alpha[y * w + x] * k); alpha[y * w + w - 1 - x] = Math.round(alpha[y * w + w - 1 - x] * k); }
  }
  // drop islands smaller than 0.15% of the image (watermark sparkle, specks)
  const comp = new Int32Array(n).fill(-1), minArea = n * 0.0015;
  for (let s = 0; s < n; s++) {
    if (!alpha[s] || comp[s] >= 0) continue;
    const members = []; comp[s] = s; stack[0] = s; sp = 1;
    while (sp) {
      const i = stack[--sp], x = i % w; members.push(i);
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && alpha[j] && comp[j] < 0) { comp[j] = s; stack[sp++] = j; }
    }
    if (members.length < minArea) for (const i of members) alpha[i] = 0;
  }
  for (let i = 0; i < n; i++) { data[4 * i + 3] = alpha[i]; if (!alpha[i]) data[4 * i] = data[4 * i + 1] = data[4 * i + 2] = 0; } // clear RGB so trim sees one background
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 0 }).png().toFile(path.join(cutDir, `${name}.png`));
}
const METRO_SPLIT = 512; // row in cut/metro.png where the wheels meet the rail
async function splitSprites() {
  const metro = path.join(cutDir, 'metro.png'), m = await sharp(metro).metadata();
  await sharp(metro).extract({ left: 0, top: 0, width: m.width, height: METRO_SPLIT }).png().toFile(path.join(cutDir, 'metro-train.png'));
  await sharp(metro).extract({ left: 0, top: METRO_SPLIT, width: m.width, height: m.height - METRO_SPLIT }).png().toFile(path.join(cutDir, 'metro-track.png'));
  // repeatable middle section: no end caps, so tiles join into one continuous track (the rails are horizontal, the joins vanish)
  // cut where the left and right columns match best (the deck runs at a slight angle, so a fixed cut leaves a step at every join)
  const { data: td, info: ti } = await sharp(path.join(cutDir, 'metro-track.png')).raw().toBuffer({ resolveWithObject: true });
  const colDiff = (a, b) => { let d = 0; for (let y = 0; y < ti.height; y++) for (let c = 0; c < 4; c++) d += Math.abs(td[(y * ti.width + a) * 4 + c] - td[(y * ti.width + b) * 4 + c]); return d; };
  let capL = 0, capR = 0, best = Infinity;
  for (let a = Math.round(ti.width * 0.1); a < ti.width * 0.2; a += 2) for (let b = Math.round(ti.width * 0.8); b < ti.width * 0.9; b += 2) { const d = colDiff(a, b); if (d < best) { best = d; capL = a; capR = b; } }
  await sharp(path.join(cutDir, 'metro-track.png')).extract({ left: capL, top: 0, width: capR - capL, height: m.height - METRO_SPLIT }).png().toFile(path.join(cutDir, 'metro-track-mid.png'));
  // the cab is drawn on the left; mirror it so the train drives to the right cab-first. Train and track share one scale (SCALE px per metro px).
  const SCALE = 1640 / m.width;
  const train = await sharp(path.join(cutDir, 'metro-train.png')).flop().resize({ width: 1640 }).webp({ quality: 85 }).toFile(path.join(out, 'train.webp'));
  sizes.train = [train.width, train.height];
  // track: the middle section repeated into one long strip (8 tiles, 1px overlap so no seam)
  const tile = await sharp(path.join(cutDir, 'metro-track-mid.png')).resize({ width: Math.round((capR - capL) * SCALE) }).png().toBuffer(), tm = await sharp(tile).metadata();
  const stripW = 8 * (tm.width - 1) + 1;
  const track = await sharp({ create: { width: stripW, height: tm.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([...Array(8)].map((_, k) => ({ input: tile, left: k * (tm.width - 1), top: 0 }))).webp({ quality: 85 }).toFile(path.join(out, 'track.webp'));
  sizes.track = [track.width, track.height];
  // birds: one sprite per connected shape, left to right
  const { data, info } = await sharp(path.join(cutDir, 'birds.png')).raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info, seen = new Uint8Array(w * h), boxes = [];
  for (let s0 = 0; s0 < w * h; s0++) {
    if (seen[s0] || data[4 * s0 + 3] < 40) continue;
    const st = [s0]; seen[s0] = 1; let x0 = w, y0 = h, x1 = 0, y1 = 0, area = 0;
    while (st.length) {
      const p = st.pop(), x = p % w, y = (p - x) / w; area++;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < w * h && !seen[q] && data[4 * q + 3] >= 40) { seen[q] = 1; st.push(q); }
    }
    if (area > 2000) boxes.push({ x0, y0, x1, y1 });
  }
  boxes.sort((a, b) => a.x0 - b.x0);
  for (const [k, b] of boxes.entries()) {
    if (k + 1 === 2) continue; // bird 2 reads as flying backwards once mirrored: not exported
    const pad = 6, left = Math.max(0, b.x0 - pad), top = Math.max(0, b.y0 - pad);
    const bird = await sharp(path.join(cutDir, 'birds.png')).extract({ left, top, width: Math.min(w - left, b.x1 - b.x0 + 2 * pad), height: Math.min(h - top, b.y1 - b.y0 + 2 * pad) })
      .resize({ width: 160 }).webp({ quality: 85 }).toFile(path.join(out, `bird-${k + 1}.webp`));
    sizes[`bird-${k + 1}`] = [bird.width, bird.height];
  }
}

// Natural pixel size of every exported image, so the page can size them before they load.
const sizes = {};
const recut = process.argv.includes('--recut');
for (const [name, key] of Object.entries(keys)) {
  if (recut || !fs.existsSync(path.join(cutDir, `${name}.png`))) { await cut(name, key, tune[name]); console.log('cut', name); }
}
for (const name of ['sky', 'river', ...Object.keys(keys).filter(n => n !== 'metro' && n !== 'birds')]) {
  const src = name === 'sky' || name === 'river' ? path.join(dir, `${name}.png`) : path.join(cutDir, `${name}.png`);
  const info = await sharp(src).resize({ width: 2560, height: 1440, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(out, `${name}.webp`));
  sizes[name] = [info.width, info.height];
}
await splitSprites();
fs.writeFileSync(path.join(here, '..', 'src', 'content', 'scene-art.json'), JSON.stringify(sizes, null, 2) + '\n');
console.log(sizes);
