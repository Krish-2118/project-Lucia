import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: { loader: "custom", loaderFile: "./src/lib/cloudinary-loader.ts" },
};

export default nextConfig;
