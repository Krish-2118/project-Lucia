// The site's images are served by Cloudinary (uploaded with scripts/upload-cloudinary.mjs, publicId = path under public/ without
// the extension). The files in public/ stay as the source.
// LAYER (AVIF) is for the layered illustrations: measured smaller than f_auto, which picks JPEG XL in Chrome and came out
// larger than our WebP originals. Photos keep f_auto (smaller there), via the next/image loader.
// SVGs stay local: they are tiny, and Cloudinary would rasterise them.
export const CDN = "https://res.cloudinary.com/njiv5l3m/image/upload";
export const LAYER = "f_avif,q_auto";

/** Cloudinary URL for a public/ image path such as "/intro/layers/sky.webp". */
export const cdn = (path: string, transform = LAYER) =>
  path.endsWith(".svg") ? path : `${CDN}/${transform}/${path.replace(/^\//, "").replace(/\.\w+$/, "")}`;
