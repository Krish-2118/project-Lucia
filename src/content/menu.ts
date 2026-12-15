export const menuItems = ["EVENT MAP", "TIMELINE", "TRACKS", "GALLERY", "ABOUT HACKNITR", "SPONSORS", "CONTACT"] as const;
export type MenuItem = (typeof menuItems)[number];

// Menu targets with no scene of their own open this simple card (MainMenu InfoScene).
export const menuDetails: Record<string, [heading: string, body: string]> = {
  "REGISTER NOW": ["Your next move starts here.", "Registration details and the official signup link will be announced by the HACKNITR team."],
};

export const galleryTitles = ["NIGHT SHIFT", "THE CREW", "BUILD MODE", "CITY LIGHTS", "IDEA IN MOTION", "AFTER HOURS"];
