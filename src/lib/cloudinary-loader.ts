"use client";

import { cdn } from "./cdn";

// next/image loader (next.config.ts images.loaderFile): Cloudinary resizes to the width next/image asks for, so no request goes
// through the Next.js image optimiser. Remote URLs and SVGs pass through; ?w= keeps the URL width-specific, as next/image expects.
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (!src.startsWith("/") || src.endsWith(".svg")) return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
  return cdn(src, `f_auto,c_limit,w_${width},q_${quality ?? "auto"}`);
}
