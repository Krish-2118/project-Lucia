import { MissionSelect } from "./MissionSelect";
import { TracksIntro } from "./TracksIntro";
import { TracksMotion } from "./TracksMotion";
import styles from "./tracks.module.css";

const tracks = [
  {
    id: "ai-and-machine-learning",
    name: "AI & Machine Learning",
    district: "AI & ML",
    description:
      "Teach machines to do more for people. Turn data, models, and intelligent systems into useful, human-centered tools.",
    topics: "Models / Data / Agents",
    briefing: {
      title: "Signal Through the Noise",
      description:
        "The campus group chats are moving faster than the updates they carry. Pick one decision that gets buried in the noise and build a tool that gives people a clear answer they can verify.",
      objectives: [
        "Find a real decision that gets buried in too much data.",
        "Build a model or assistant and show when its answer can be trusted.",
      ],
    },
  },
  {
    id: "web3-and-decentralization",
    name: "Web3 & Decentralization",
    district: "Web3",
    description:
      "Rethink trust, ownership, and digital communities. Build transparent systems that give people more control.",
    topics: "Onchain / Identity / Trust",
    briefing: {
      title: "Who Holds the Keys?",
      description:
        "Three student clubs have three versions of the same event list. Pick something they need to verify together and build a way to agree on the record while keeping private details under control.",
      objectives: [
        "Pick a record, credential, or asset that people need to verify.",
        "Prototype a shared system and show who can read, change, and verify it.",
      ],
    },
  },
  {
    id: "sustainability",
    name: "Sustainability",
    district: "Sustainability",
    description:
      "Make progress without leaving the planet behind. Explore smarter resources, cleaner cities, and circular solutions.",
    topics: "Climate / Energy / Impact",
    briefing: {
      title: "Keep the City Running",
      description:
        "The hostel lights are still on after sunrise. Follow the trail of wasted power, water, or materials, then build something that helps people on campus spot it and cut it down.",
      objectives: [
        "Find a specific source of waste and measure what it costs today.",
        "Demo a way to cut that waste and show how you would measure the savings.",
      ],
    },
  },
  {
    id: "healthtech",
    name: "Healthtech",
    district: "Healthtech",
    description:
      "Make care more accessible and informed. Build thoughtful technology that supports healthier communities.",
    topics: "Care / Access / Wellbeing",
    briefing: {
      title: "The Last Mile of Care",
      description:
        "Someone across town needs care and has one phone call before their shift starts. Find a step where people get stuck between asking for help and getting it, then make that step easier.",
      objectives: [
        "Map a barrier to finding, booking, or following up on care.",
        "Demo a simpler path using fictional patient information.",
      ],
    },
  },
  {
    id: "education-and-access",
    name: "Education & Access",
    district: "Education",
    description:
      "Open new routes to learning. Reimagine how people discover knowledge, develop skills, and share opportunity.",
    topics: "Learning / Tools / Inclusion",
    briefing: {
      title: "Open the Next Door",
      description:
        "A student on the ride home from Rourkela wants to finish a lesson before the signal drops. Pick a real barrier like bandwidth, language, or accessibility and build a way through it.",
      objectives: [
        "Choose a group of learners and identify where they get blocked.",
        "Build a learning tool and demo it under the same constraints.",
      ],
    },
  },
  {
    id: "open-innovation",
    name: "Open Innovation",
    district: "Open Innovation",
    description:
      "Some ideas don’t fit a category. Follow your curiosity and surprise us with a solution only your crew could imagine.",
    topics: "Experiment / Remix / Build",
    briefing: {
      title: "Go Off-Script",
      description:
        "Take the long way from the campus gate into Rourkela and look for a small problem people have learned to live with. Bring it back to your crew and show what a better version could look like.",
      objectives: [
        "Find an overlooked problem and name who runs into it.",
        "Build the smallest demo that shows your idea working.",
      ],
    },
  },
] as const;

const steps = [
  { title: "Pick a direction", description: "Choose a track, or combine a few." },
  { title: "Make it yours", description: "Start with a problem you care about." },
  { title: "Build. Test. Repeat.", description: "Show the idea working, not just talking." },
] as const;

/** The menu's TRACKS scene: the mission grid and the Tracks artwork, scrolling inside its own overlay (the document under the menu is locked). */
export function Tracks({ onClose, onRegister }: { onClose: () => void; onRegister: () => void }) {
  return (
    <div className={styles.overlay} role="region" aria-label="HACKNITR 8.0 Tracks">
    <div className={styles.overlayBack}>
      <button type="button" className="back" aria-label="Main menu" onClick={onClose}>← <kbd>ESC</kbd></button>
    </div>
    <div className={styles.page}>
      <div className={styles.scenery} aria-hidden="true">
        <div className={styles.sceneViewport}>
          <div className={styles.sceneFocus}>
            <div className={styles.sceneArt}>
              <div className={styles.palmCanopies} />
              <div className={styles.wallTrees} />
              <span className={styles.cloud} />
              <span className={styles.cloud} />
            </div>
            <div className={styles.flock}>
              <span className={styles.bird} />
              <span className={styles.bird} />
              <span className={styles.bird} />
              <span className={styles.bird} />
            </div>
          </div>
        </div>
      </div>
      <section className={styles.hero} aria-labelledby="tracks-heading">
        <div className={styles.container}>
          <TracksIntro>
            <p className={styles.label}>Six tracks</p>
            <h1 id="tracks-heading">Choose your<br />mission.</h1>
            <p className={styles.introCopy}>
              Pick the problem that keeps you curious and build something worth staying up for.
            </p>
            <a className={styles.explore} href="#mission-select">
              See the tracks <span aria-hidden="true">↓</span>
            </a>
          </TracksIntro>
        </div>
      </section>

      <TracksMotion className={styles.field}>
        <div className={styles.container}>
          <MissionSelect missions={tracks} onRegister={onRegister} />

          <section
            className={styles.callout}
            aria-labelledby="open-innovation-heading"
            data-track-motion="callout"
          >
            <div>
              <h2 id="open-innovation-heading">Doesn&apos;t fit a track? <span className={styles.nowrap}>Go off-script.</span></h2>
            </div>
            {/* Already on that address, the browser sends no hashchange, so the slideshow would ignore a second click. */}
            <a className={styles.action} href="#open-innovation" onClick={() => {
              if (window.location.hash === "#open-innovation") window.dispatchEvent(new HashChangeEvent("hashchange"));
            }}>
              Open Innovation <span aria-hidden="true">→</span>
            </a>
          </section>

          <section className={styles.howTo} aria-labelledby="how-to-play">
            <h2 id="how-to-play" className={styles.label}>How to play</h2>
            <ol className={styles.steps}>
              {steps.map((step, index) => (
                <li key={step.title}>
                  <span className={styles.stepNumber} aria-hidden="true">0{index + 1}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </TracksMotion>
    </div>
    </div>
  );
}
