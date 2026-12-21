// Everything the Contact phone shows (src/features/contact). Edit here; the phone reads nothing else.
// shortcut: organiser numbers and social handles are placeholders until the team confirms them; fill in before launch.
// An empty phone renders as "TBA" and is not dialable; an empty href hides that app.

export const organisers = [
  { name: "Lead Organiser", role: "General queries", phone: "" },
  { name: "Sponsorship Desk", role: "Partners & sponsors", phone: "" },
  { name: "Outreach Team", role: "Colleges & communities", phone: "" },
  { name: "Tech Team", role: "Platform & submissions", phone: "" },
];

export const mailboxes = [
  { label: "Sponsorship", address: "sponsors@hacknitr.com" },
];

export const socials = [
  { id: "instagram", label: "Instagram", href: "https://www.instagram.com/hacknitr/" },
  { id: "x", label: "X", href: "https://x.com/hacknitr" },
  { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/company/hacknitr/" },
  { id: "web", label: "Website", href: "https://hacknitr.com" },
] as const;

export const venue = {
  name: "NIT Rourkela",
  street: "Sector 1",
  address: "Sector 1, Rourkela, Odisha 769008",
  maps: "https://www.google.com/maps/search/?api=1&query=NIT+Rourkela",
};
