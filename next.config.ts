import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
const GOOGLE = "https://accounts.google.com/gsi/"; // the sign-in button: its script, styles, frame and calls

// What the page may load and where it may send data. Inline scripts stay allowed: Next.js needs them on prerendered pages.
// Adding an outside script, image host or embed? It must be listed here.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${GOOGLE}client${dev ? " 'unsafe-eval'" : ""}`,
  `style-src 'self' 'unsafe-inline' ${GOOGLE}style`,
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self' data:",
  `connect-src 'self' ${GOOGLE}${dev ? " ws:" : ""}`,
  `frame-src 'self' ${GOOGLE}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    loader: "custom",
    loaderFile: "./src/lib/cloudinary-loader.ts",
    // Cloudinary bills every new image + width once, so only a few widths. No original needs more than 1920.
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [256, 384],
  },
  headers: async () => [{
    source: "/(.*)",
    headers: [
      { key: "Content-Security-Policy", value: csp },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }, // Google signs in through a popup
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ],
  }, {
    // The few images in public/: without this the browser asks for them again on every visit. Changed one? Add or raise ?v= where it is used.
    source: "/:file(.*\\.svg|xori/.*)",
    headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
  }],
};

export default nextConfig;
