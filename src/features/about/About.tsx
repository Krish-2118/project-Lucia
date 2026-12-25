import type { CSSProperties } from "react";
import { Arrow } from "@/components/ui/Arrow";
import Image from "next/image";
import { siteConfig } from "@/config/site";
import { AboutBoat, AboutWanted } from "./AboutEggs";
import { AboutMotion } from "./AboutMotion";
import { AboutGps } from "./AboutGps";
import { AboutOverlay } from "./AboutOverlay";
import { AboutParallax } from "./AboutParallax";
import { aboutBody } from "./fonts";
import styles from "./about.module.css";

/* EDIT ME when announced: event facts shown in the hero "Event intel" card. */
const eventIntel = [
  { label: "Dates", value: siteConfig.dates.label, pending: false },
  { label: "Venue", value: "NIT Rourkela, Odisha", pending: false },
  { label: "Duration", value: "[duration TBA]", pending: true },
  { label: "Team size", value: "1–4 members", pending: false },
] as const;

/* The GPS strip under the hero, like the in-game route to a mission marker. */
const gps = { destination: "HACKNITR 8.0", place: "NIT Rourkela" } as const;

const values = [
  {
    title: "Break the default",
    body: "Question the obvious. The interesting ideas live off the main road.",
  },
  {
    title: "Find your people",
    body: "Different skills, shared ambition. Make room for someone else’s perspective.",
  },
  {
    title: "Ship something real",
    body: "Make it tangible, test it, and show what your crew can do.",
  },
] as const;

/**
 * The About page: mission briefing hero, the story, how we build, the venue and the closing call to action.
 * The home menu opens it in an overlay. Its calls to action open other menu scenes through onOpen (a menu item, e.g. "TIMELINE").
 */
export function About({ onClose, onOpen }: { onClose: () => void; onOpen: (target: string) => void }) {
  return (
    <AboutOverlay onClose={onClose}>
    <div className={`${styles.page} ${aboutBody.variable}`}>
      <AboutParallax className={styles.hero} labelledBy="about-heading">
        <div className={styles.heroArt} aria-hidden="true">
          <span className={styles.heroCity} />
          <span className={styles.bird} />
          <span className={styles.bird} />
        </div>

        {/* The HACKNITR logo, part of the hero: it scrolls away with the page. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- a small logo in the hero; next/image would wrap it */}
        <img className={styles.heroLogo} src="/intro/brand-hacknitr.svg" width={694} height={175} alt="HACKNITR" />

        <div className={styles.hud}>
          <AboutWanted onRegister={() => onOpen("REGISTER NOW")} />
        </div>

        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>
              <span className={styles.levelBadge}>
                <span aria-hidden="true">★</span> Edition 08
              </span>
            </p>
            <h1 id="about-heading" className={styles.title}>
              Welcome to
              <br />
              the new world.
            </h1>
            <p className={styles.lead}>Where bold ideas meet a city that never logs off.</p>
            <button type="button" onClick={() => onOpen("EVENT MAP")} className={styles.missionButton}>
              Explore the venue <Arrow />
            </button>
          </div>

          <aside className={styles.intel} aria-labelledby="intel-heading">
            <h2 id="intel-heading" className={styles.intelTitle}>
              At a glance
            </h2>
            <dl className={styles.intelList}>
              {eventIntel.map((row) => (
                <div key={row.label} className={styles.intelRow}>
                  <dt>{row.label}</dt>
                  <dd data-pending={row.pending || undefined}>{row.value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </AboutParallax>

      <AboutGps destination={gps.destination} place={gps.place} />

      <AboutMotion className={styles.field}>
        <section className={styles.story} aria-labelledby="story-heading" data-about-motion>
          <figure className={styles.storyArt}>
            <Image
              src="/about/campus-street.webp"
              alt="A palm-lined campus street leading into the city at sunset"
              fill
              sizes="(max-width: 64rem) 100vw, 40vw"
              className={styles.cover}
            />
            <div className={styles.minimap} aria-hidden="true">
              <div className={styles.map}>
                <span className={styles.northLabel}>N</span>
                <span className={styles.marker} />
              </div>
              <div className={styles.healthBar}>
                <span />
                <span />
                <span />
              </div>
            </div>
          </figure>

          <div className={styles.storyCopy}>
            <p className={styles.sectionKicker}>The story</p>
            <h2 id="story-heading" className={styles.sectionTitle}>
              Not just an event.
              <br />
              A culture of building.
            </h2>
            <p className={styles.body}>
              HACKNITR brings curious minds into one room to question what exists and prototype what comes next.
              You bring the idea; leave with something people can actually use.
            </p>
          </div>
        </section>

        <section className={styles.values} aria-labelledby="values-heading">
          <h2 id="values-heading" className={styles.sectionKicker}>
            How we build
          </h2>
          <Image
            src="/intro/layers/temple.webp"
            alt=""
            width={1570}
            height={1440}
            sizes="13rem"
            className={styles.temple}
            aria-hidden="true"
          />
          <ol className={styles.valueGrid}>
            {values.map((value, index) => (
              <li
                key={value.title}
                className={styles.valueCard}
                data-about-motion
                style={{ "--stagger": index } as CSSProperties}
              >
                <h3>
                  <span className={styles.valueNumber}>0{index + 1}</span>
                  {value.title}
                </h3>
                <p className={styles.body}>{value.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.venue} aria-labelledby="venue-heading" data-about-motion>
          <div className={styles.venueArt}>
            <Image
              src="/about/web3-and-decentralization-sunset.webp"
              alt="The Rourkela steel plant glowing at sunset"
              fill
              sizes="(max-width: 48rem) 100vw, 32vw"
              className={styles.cover}
            />
            <p className={styles.venueTag}>Spawn point</p>
          </div>
          <div className={styles.venueCopy}>
            <p className={styles.sectionKicker}>The venue</p>
            <h2 id="venue-heading" className={styles.venueTitle}>
              NIT Rourkela
            </h2>
            <p className={styles.body}>A campus of makers in the heart of Odisha&apos;s steel city.</p>
          </div>
        </section>
      </AboutMotion>

      <section className={styles.closing} aria-labelledby="closing-heading">
        <div className={styles.closingArt} aria-hidden="true">
          <span className={styles.closingRiver} />
          {/* The far riverbank the monuments stand on, then the monuments, bushes at their feet, and the bridge in front. */}
          <span className={styles.closingBank} />
          <span className={styles.closingPalace} />
          <span className={styles.closingArch} />
          <span className={styles.closingBush} />
          <span className={styles.closingBush} />
          <span className={styles.closingBridge} />
        </div>
        <AboutBoat onRegister={() => onOpen("REGISTER NOW")} />
        {/* The haze over the left of the scene sits above the boat, so it sails out of the fog. */}
        <span className={styles.closingFog} aria-hidden="true" />
        <div className={styles.closingInner}>
          <h2 id="closing-heading" className={styles.closingTitle}>
            Your next big idea
            <br />
            starts here.
          </h2>
          <p className={styles.closingLead}>Bring your crew. Build something the city remembers.</p>
        </div>
      </section>
    </div>
    </AboutOverlay>
  );
}
