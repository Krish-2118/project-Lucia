import type { Metadata } from "next";
import Image from "next/image";
import { tracks } from "@/content/tracks";
import { InfoPage } from "@/features/info-pages/InfoPage";

export const metadata: Metadata = {
  title: "Hackathon Tracks and Problem Ideas",
  description: "The six HackNITR 8.0 tracks at NIT Rourkela: AI and machine learning, Web3, sustainability, healthtech, education and open innovation.",
  alternates: { canonical: "/tracks" },
};

export default function TracksPage() {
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
