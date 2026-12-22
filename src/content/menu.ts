export const menuItems = ["EVENT MAP", "TIMELINE", "TRACKS", "GALLERY", "ABOUT HACKNITR", "SPONSORS", "CONTACT"] as const;
export type MenuItem = (typeof menuItems)[number];

// Sections that also have a page of their own (src/app), for search engines and shared links.
export const menuPages: Partial<Record<MenuItem, string>> = { TRACKS: "/tracks", "ABOUT HACKNITR": "/about", CONTACT: "/contact" };

export const galleryTitles = ["NIGHT SHIFT", "THE CREW", "BUILD MODE", "CITY LIGHTS", "IDEA IN MOTION", "AFTER HOURS"];
