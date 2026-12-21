import type { Metadata } from "next";
import { mailboxes, socials, venue } from "@/content/contact";
import { InfoPage } from "@/features/info-pages/InfoPage";

export const metadata: Metadata = {
  title: "Contact and Venue",
  description: "Contact the HackNITR team, follow HackNITR on Instagram, X and LinkedIn, and find the venue: NIT Rourkela, Sector 1, Rourkela, Odisha 769008.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <InfoPage path="/contact" title="Contact HackNITR" intro="Reach the HackNITR 8.0 team and find your way to the NIT Rourkela campus.">
      <section>
        <h2>Venue</h2>
        <p>National Institute of Technology Rourkela, {venue.address}</p>
        <p><a href={venue.maps} target="_blank" rel="noreferrer">Get directions to NIT Rourkela</a></p>
      </section>
      <section>
        <h2>Email</h2>
        {mailboxes.map(({ label, address }) => <p key={address}>{label}: <a href={`mailto:${address}`}>{address}</a></p>)}
      </section>
      <section>
        <h2>Follow HackNITR</h2>
        <ul className="info-list">
          {socials.filter((s) => s.id !== "web" && s.href).map(({ id, label, href }) => <li key={id}><a href={href} target="_blank" rel="noreferrer">HackNITR on {label}</a></li>)}
        </ul>
      </section>
    </InfoPage>
  );
}
