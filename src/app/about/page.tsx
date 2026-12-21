import type { Metadata } from "next";
import Link from "next/link";
import { aboutPage } from "@/content/about";
import { InfoPage } from "@/features/info-pages/InfoPage";

export const metadata: Metadata = {
  title: "About the NIT Rourkela Hackathon",
  description: "What HackNITR is, where it is held, who runs it and how to take part in HackNITR 8.0, the student hackathon at NIT Rourkela.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <InfoPage path="/about" title={aboutPage.title} intro={aboutPage.intro}>
      {aboutPage.sections.map(({ heading, body }) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
      <section>
        <h2>{aboutPage.faqTitle}</h2>
        <dl className="info-list">
          {aboutPage.faq.map(({ q, a }) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}
        </dl>
      </section>
      <p>Read about the <Link href="/tracks">HackNITR 8.0 tracks</Link> or <Link href="/contact">contact the team</Link>.</p>
    </InfoPage>
  );
}
