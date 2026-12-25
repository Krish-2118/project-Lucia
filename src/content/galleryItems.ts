// The gallery's photos, in the order the scroll passes them (src/features/gallery).
// PLACEHOLDER captions: replace them with confirmed details before launch.
//
// To add or replace a photo: crop it to 16:10, landscape, at least 1920 px wide if possible, and save it as WebP in
// assets/gallery/photos/. List it in assets/cloudinary-metadata/gallery/photos.json and index.json with "uploaded": false, then
// run `node scripts/upload-cloudinary.mjs`. The site loads its photos from Cloudinary, so a photo shows up only once it is uploaded.

export interface GalleryItem {
  id: string;
  title: string;
  /** Shown under the photo when it is opened. */
  caption: string;
  /** Path inside /assets (its Cloudinary publicId, plus the extension). */
  image: string;
  /** What the photo shows, for screen readers. */
  alt: string;
}

export const galleryItems: readonly GalleryItem[] = [
  {
    id: "arrival",
    title: "Arrival",
    caption: "The auditorium, set up before everyone arrived.",
    image: "/gallery/photos/01-arrival.webp",
    alt: "The auditorium stage before the event, with a large screen reading Welcome to HackNITR",
  },
  {
    id: "opening-ceremony",
    title: "Opening Ceremony",
    caption: "Lighting the lamp to open the hackathon.",
    image: "/gallery/photos/02-opening-ceremony.webp",
    alt: "Three guests lighting a traditional brass lamp on stage",
  },
  {
    id: "hacking-begins",
    title: "Hacking Begins",
    caption: "The hosts announce the start of hacking.",
    image: "/gallery/photos/03-hacking-begins.webp",
    alt: "Two hosts at the podium beside a screen reading May the Hacking Begin, with guests seated on stage",
  },
  {
    id: "idea-in-motion",
    title: "Idea in Motion",
    caption: "Teams settle in with their first ideas.",
    image: "/gallery/photos/04-idea-in-motion.webp",
    alt: "A hall of participants working on laptops at long desks",
  },
  {
    id: "mentors",
    title: "Mentors",
    caption: "A mentor helping a team at their desk.",
    image: "/gallery/photos/05-mentors.webp",
    alt: "A mentor leaning over a team's laptop to help them",
  },
  {
    id: "build-mode",
    title: "Build Mode",
    caption: "Teams at work on their projects.",
    image: "/gallery/photos/06-build-mode.webp",
    alt: "Participants concentrating on their laptops, rows of teams behind them",
  },
  {
    id: "takeaways",
    title: "Takeaways",
    caption: "Every participant got a coding book to take home.",
    image: "/gallery/photos/07-takeaways.webp",
    alt: "A participant receiving a coding book from an organiser",
  },
  {
    id: "demos-and-pitching",
    title: "Demos and Pitching",
    caption: "A team shows a judge what they built.",
    image: "/gallery/photos/08-demos-and-pitching.webp",
    alt: "A participant explaining the team's project to a judge, with teammates standing beside them",
  },
  {
    id: "winners",
    title: "Winners",
    caption: "A winning team on stage with their awards.",
    image: "/gallery/photos/09-winners.webp",
    alt: "A winning team on stage holding a certificate and a trophy, with guests beside them",
  },
  {
    id: "crew",
    title: "Crew",
    caption: "Participants and organisers together at the end.",
    image: "/gallery/photos/10-crew.webp",
    alt: "A large group photo of participants and organisers in front of the stage",
  },
];
