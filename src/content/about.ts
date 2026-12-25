import { siteConfig, tracksAnnounced } from "@/config/site";

// Text of the /about page. Every answer is a public claim that search engines quote, so keep it confirmed and up to date.
export const aboutPage = {
  title: "About HackNITR",
  intro: "HackNITR is the student hackathon at the National Institute of Technology Rourkela, in Odisha, India. HackNITR 8.0, the eighth edition, runs on 13 and 14 February 2027.",
  sections: [
    {
      heading: "A hackathon at NIT Rourkela",
      body: "HackNITR brings students to the NIT Rourkela campus to question what exists and prototype what comes next. You bring an idea, build it with your team and mentors nearby, and show a working demo to the judges.",
    },
    {
      heading: "What you can build",
      body: tracksAnnounced
        ? "There are six tracks: AI and machine learning, Web3 and decentralization, sustainability, healthtech, education and access, and open innovation. Pick one, combine a few, or go off-script."
        : "The HackNITR 8.0 tracks are coming soon. They will be published on this website.",
    },
    {
      heading: "Who runs it",
      body: "HackNITR 8.0 is organised by OpenCode and DSC NIT Rourkela. The previous edition, HackNITR 7.0, took place in Rourkela on 3 and 4 January 2026.",
    },
  ],
  faqTitle: "Common questions",
  faq: [
    { q: "Where is HackNITR 8.0 held?", a: "On the campus of NIT Rourkela: Sector 1, Rourkela, Odisha 769008." },
    { q: "When is HackNITR 8.0?", a: "HackNITR 8.0 takes place on Saturday 13 and Sunday 14 February 2027." },
    { q: "How do I register for HackNITR 8.0?", a: `Register on Unstop by ${siteConfig.registration.lastDay}, using the Register button on this website.` },
    { q: "Who can take part?", a: "Students from any college and any field. You do not need earlier hackathon experience: teams are selected on their application, and the will to learn and build counts most." },
    { q: "How big is a team?", a: "1 to 4 members." },
    { q: "Is HackNITR the same as Hack NITR or the NITR hackathon?", a: "Yes. NITR is short for NIT Rourkela, and HackNITR is written as one word." },
  ],
};
