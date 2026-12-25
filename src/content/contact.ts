// Everything the Contact phone shows (src/features/contact). Edit here; the phone reads nothing else.
// An empty href hides that app.

export const organisers = [
  { name: "Lead Organiser 1", phone: "+91 72056 80081" },
  { name: "Lead Organiser 2", phone: "+91 95834 59367" },
];

export const mailboxes = [
  { label: "Sponsorship", address: "hacknitr@gmail.com" },
];

export const socials = [
  { id: "instagram", label: "Instagram", href: "https://www.instagram.com/hacknitr/" },
  { id: "x", label: "X", href: "https://x.com/hacknitr" },
  { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/company/hacknitr/" },
  { id: "web", label: "Website", href: "https://hacknitr.in" },
] as const;

export const venue = {
  name: "NIT Rourkela",
  street: "Sector 1",
  address: "Sector 1, Rourkela, Odisha 769008",
  maps: "https://www.google.com/maps/search/?api=1&query=NIT+Rourkela",
};
