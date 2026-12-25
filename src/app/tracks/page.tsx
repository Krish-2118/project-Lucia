import type { Metadata } from "next";
import Image from "next/image";
import { tracksAnnounced } from "@/config/site";
import { tracks } from "@/content/tracks";
import { InfoPage } from "@/features/info-pages/InfoPage";

export const metadata: Metadata = {
  title: tracksAnnounced ? "Hackathon Tracks and Problem Ideas" : "Hackathon Tracks, Coming Soon",
  description: tracksAnnounced
    ? "The six HackNITR 8.0 tracks at NIT Rourkela: AI and machine learning, Web3, sustainability, healthtech, education and open innovation."
    : "The HackNITR 8.0 tracks are coming soon. HackNITR is the student hackathon at NIT Rourkela, Odisha, on 13–14 February 2027.",
  alternates: { canonical: "/tracks" },
};

export default function TracksPage() {
  if (!tracksAnnounced) {
    return (
      <InfoPage path="/tracks" title="HackNITR 8.0 tracks" intro="Coming soon. The missions are still under wraps.">
        <section>
          <h2>What to do until then</h2>
          <p>Get your crew together and register. The tracks will be published on this page.</p>
        </section>
      </InfoPage>
    );
  }
  return (
    <InfoPage path="/tracks" title="HackNITR 8.0 tracks" intro="Six directions to build in at NIT Rourkela. Each comes with a problem to start from and suggested objectives.">
      {tracks.map(({ id, name, description, briefing }) => (
        <section key={id} id={id} className="info-track">
          <Image src={`/tracks/${id}-sunset.webp`} alt="" width={680} height={425} sizes="(max-width: 700px) 100vw, 340px" />
          <div>
            <h2>{name}</h2>
            <p>{description}</p>
            <p>{briefing.description}</p>
            <ul>{briefing.objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul>
          </div>
        </section>
      ))}
    </InfoPage>
  );
}
