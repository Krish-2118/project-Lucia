import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

// No lastModified: a build date is not a content date, and search engines stop trusting dates that change on every deploy.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/about", "/tracks", "/contact", "/privacy", "/terms"].map((path) => ({ url: `${siteConfig.url}${path}` }));
}
