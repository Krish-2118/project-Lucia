/** Set to true to reveal the tracks. Until then the TRACKS scene, /tracks, /about and the site description only say they are coming soon. */
export const tracksAnnounced: boolean = false;

export const siteConfig = {
  name: "HackNITR",
  edition: "HackNITR 8.0",
  /** The one public address of the site. Canonical links, the sitemap and share images are built from it. */
  url: "https://hacknitr.in",
  title: "HackNITR 8.0 | The NIT Rourkela Hackathon",
  description: `HackNITR 8.0 is the student hackathon at NIT Rourkela, Odisha, on 13–14 February 2027. Explore ${tracksAnnounced ? "the six tracks, " : ""}the venue and how to take part.`,
  /**
   * start and end describe the event to Google; label is what visitors read. Once the opening time is confirmed, start can carry it,
   * with the India offset: "2027-02-13T09:00:00+05:30".
   */
  dates: { start: "2027-02-13", end: "2027-02-14", label: "13–14 February 2027" },
  /** Where every Register button goes. Unstop closes registration at 12:00 AM on 14 January 2027, so 13 January is the last day. */
  registration: { url: "https://unstop.com/hackathons/hacknitr-80-nit-rourkela-1856976", opens: "2026-12-11", lastDay: "13 January 2027" },
} as const;
