// "SPONSORS" is hidden for now: put it back after "ABOUT HACKNITR" to unhide the page (its scene stays wired in MainMenu).
export const menuItems = ["EVENT MAP", "TIMELINE", "TRACKS", "GALLERY", "ABOUT HACKNITR", "CONTACT"] as const;
export type MenuItem = (typeof menuItems)[number];

// Sections that also have a page of their own (src/app), for search engines and shared links.
export const menuPages: Partial<Record<MenuItem, string>> = { TRACKS: "/tracks", "ABOUT HACKNITR": "/about", CONTACT: "/contact" };
