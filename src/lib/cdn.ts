// The site's images are served by Cloudinary (uploaded with scripts/upload-cloudinary.mjs, publicId = path under assets/ without
// the extension). The originals are in assets/, not public/: whatever is in public/ can be downloaded from our host at full size.
// Everything is asked for as AVIF: measured smaller than f_auto for the illustrations and the photos alike, and one format means one
// billed transformation per size instead of one per browser family.
// SVGs stay local: they are tiny, and Cloudinary would rasterise them.
const CLOUD = "njiv5l3m";
export const CDN = `https://res.cloudinary.com/${CLOUD}/image/upload`;
export const LAYER = "f_avif,q_auto";

// The gallery photos (assets/gallery/photos/) are in a second Cloudinary account for now; everything else is in CLOUD.
// To move them into CLOUD: upload them there (set their "uploaded" back to false), then delete GALLERY_CLOUD and its use below.
const GALLERY_CLOUD = "rc3ovz2x";

/** The Cloudinary account (cloud name) that holds a publicId such as "intro/layers/sky". The upload script checks it too. */
export const cloudFor = (publicId: string) => (publicId.startsWith("gallery/photos/") ? GALLERY_CLOUD : CLOUD);

/** Cloudinary URL for an assets/ image path such as "/intro/layers/sky.webp". */
export const cdn = (path: string, transform = LAYER) => {
  if (path.endsWith(".svg")) return path;
  const publicId = path.replace(/^\//, "").replace(/\.\w+$/, "");
  return `https://res.cloudinary.com/${cloudFor(publicId)}/image/upload/${transform}/${publicId}`;
};
