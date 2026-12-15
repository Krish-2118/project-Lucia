"use client";

import { useEffect, useRef, useState } from "react";
import { LivingScene } from "@/components/scene/LivingScene";
import { EventMap } from "@/features/event-map/EventMap";
import { Timeline } from "@/features/timeline/Timeline";
import { GalleryExperience } from "@/features/gallery/components/GalleryExperience";
import { SponsorsPage } from "@/features/sponsors/pages/SponsorsPage";
import { About } from "@/features/about/About";
import { ContactPhone } from "@/features/contact/ContactPhone";
import { Tracks } from "@/features/tracks/Tracks";
import { CoconutPalm } from "@/features/coconut/CoconutPalm";
import { CoconutPuzzle } from "@/features/coconut/CoconutPuzzle";
import { RickshawEgg } from "@/features/rickshaw/RickshawEgg";
import { BugReport } from "@/features/rickshaw/BugReport";
import { Xori } from "@/features/xori/Xori";
import { unlock } from "@/features/hunt/hunt";
import type { Opened } from "@/features/hunt/types";
import { menuDetails, menuItems } from "@/content/menu";
import "./main-menu.css";

// The palm on the right hides the coconut easter egg (src/features/coconut); the auto hides the rickshaw one (src/features/rickshaw).
// On phones the coconut lands on the auto's roof: roof is that element, handed from the auto to the palm.
function CityBackdrop({ onLetter, onReport }: { onLetter: (from: DOMRect) => Promise<boolean>; onReport: (from: DOMRect) => Promise<boolean> }) {
  const [roof, setRoof] = useState<HTMLDivElement | null>(null);
  return (
    <div className="backdrop" aria-hidden="true">
      <LivingScene variant="backdrop" slots={{
        "palm-right": (img, box) => <CoconutPalm img={img} box={box} roof={roof} onOpen={onLetter} />,
        rickshaw: (img, box) => <RickshawEgg img={img} box={box} roofRef={setRoof} onOpen={onReport} />,
      }} />
    </div>
  );
}

function MenuList({ active, onSelect, onActivate }: { active: number; onSelect: (i: number) => void; onActivate: (item: string) => void }) {
  return (
    <nav className="menu" aria-label="Main menu">
      {menuItems.map((item, i) => (
        <button key={item} className={`menu-item ${active === i ? "selected" : ""}`} onMouseEnter={() => onSelect(i)} onFocus={() => onSelect(i)}
          onClick={() => { onSelect(i); onActivate(item); }} aria-current={active === i ? "true" : undefined}>
          <span className="selector" /><span className="menu-label">{item}</span>
        </button>
      ))}
    </nav>
  );
}

function InfoScene({ title, onClose }: { title: string; onClose: () => void }) {
  const [heading, body] = menuDetails[title];
  return (
    <section className="scene info-scene">
      <button className="back" aria-label="Main menu" onClick={onClose}>← <kbd>ESC</kbd></button>
      <p className="eyebrow">HACKNITR • NIT ROURKELA</p>
      <h2>{title}</h2>
      <article className="info-card"><h3>{heading}</h3><p>{body}</p></article>
    </section>
  );
}

// Every menu scene opens with the pause-map transition (menu blurs, dip to black, scene zooms in).
// Only the easter eggs skip it: they fly in from where they were clicked.
const dramatic = (s: string) => !!s && s !== "coconut" && s !== "bug";
// Full-page scenes that get the film look (.postfx in main-menu.css): grain, vignette and a light colour grade.
const graded = new Set(["about", "sponsors", "tracks"]);
const sceneOf: Record<string, string> = { "EVENT MAP": "map", TIMELINE: "timeline", TRACKS: "tracks", GALLERY: "gallery", SPONSORS: "sponsors", "ABOUT HACKNITR": "about", CONTACT: "contact" };

export function MainMenu() {
  const [active, setActive] = useState(0), [scene, setScene] = useState("");
  const [veil, setVeil] = useState(false), [leaving, setLeaving] = useState(false), [egg, setEgg] = useState<Opened | null>(null), [letterFrom, setLetterFrom] = useState<DOMRect | null>(null), [reportFrom, setReportFrom] = useState<DOMRect | null>(null), fade = useRef<ReturnType<typeof setTimeout> | 0>(0);
  // Pause-map transition: menu desaturates and blurs, dips to black, then the next scene fades up (and the reverse on close).
  const fadeTo = (next: string) => {
    if (fade.current) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setScene(next); setLeaving(dramatic(next)); return; }
    setLeaving(true); setVeil(true);
    fade.current = setTimeout(() => { fade.current = 0; setScene(next); setVeil(false); setLeaving(dramatic(next)); }, 850);
  };
  useEffect(() => () => { if (fade.current) clearTimeout(fade.current); }, []);
  // While a scene is open the page under it must not scroll: the intro is scroll-driven, so it would rewind to the landing.
  useEffect(() => {
    if (!scene) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = ""; };
  }, [scene]);
  // The intro is scroll-driven: picked before it has landed, its HACKNITR wordmark floats over the scene. Scroll it home first.
  const go = (target: string) => {
    const open = () => fadeTo(sceneOf[target] ?? target), end = document.documentElement.scrollHeight - innerHeight;
    if (scrollY >= end - 1) return open();
    scrollTo({ top: end, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    const t0 = performance.now(); // give up waiting after 1.5s (e.g. the user scrolls against it); opening anyway still beats a dead click
    const wait = () => (scrollY >= end - 1 || performance.now() - t0 > 1500 ? open() : requestAnimationFrame(wait));
    requestAnimationFrame(wait);
  };
  const close = () => setScene("");
  const back = () => fadeTo("");
  // An egg on the menu was clicked: once it is unlocked (signed in), its scene opens. False = it stays sealed, or another scene is opening.
  const openEgg = async (id: "coconut" | "rickshaw") => {
    const busy = () => !!fade.current || !!document.querySelector(".scene-layer");
    const opened = busy() ? null : await unlock(id);
    if (!opened || busy()) return false;
    setEgg(opened);
    return true;
  };
  // The coconut's letter was clicked: open the puzzle, flying in from where the letter floated.
  const openLetter = async (from: DOMRect) => {
    if (!(await openEgg("coconut"))) return false;
    setLetterFrom(from); setScene("coconut");
    return true;
  };
  // The rickshaw's passenger was clicked: open the bug report, flying in from where they sit.
  const openReport = async (from: DOMRect) => {
    if (!(await openEgg("rickshaw"))) return false;
    setReportFrom(from); setScene("bug");
    return true;
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!document.querySelector(".opening.done") || scene === "map" || fade.current) return; // menu keys only once the intro has landed; the map handles its own keys
      if (e.key === "Escape") {
        if (document.querySelector('[role="dialog"][aria-modal="true"], dialog:modal')) return;
        if (scene) { if (dramatic(scene)) fadeTo(""); else close(); }
      }
      if (!scene && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + menuItems.length) % menuItems.length); }
      if (!scene && e.key === "Enter") { e.preventDefault(); go(menuItems[active]); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  return (
    <main className={`game${leaving ? " leaving" : ""}${scene && dramatic(scene) && !veil ? " covered" : ""}`}>
      <CityBackdrop onLetter={openLetter} onReport={openReport} />
      <header className="brand">
        <p>WELCOME TO</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- the intro reads this element's box and fades it in; next/image would wrap it */}
        <h1><img className="brand-logo" src="/intro/brand-hacknitr.svg?v=2" width="694" height="175" alt="HackNITR" /></h1>
        <small>NATIONAL INSTITUTE OF TECHNOLOGY ROURKELA</small>
        {/* the 8th edition as a full eight-star level */}
        <p className="brand-stars" role="img" aria-label="Edition 8">{"★".repeat(8)}</p>
      </header>
      <div className="edition">DEFINITIVE<br />HACKATHON EXPERIENCE</div>
      <div className="location">ROURKELA <span>•</span> ODISHA</div>
      <MenuList active={active} onSelect={setActive} onActivate={go} />
      <button className="register-pill" onClick={() => go("REGISTER NOW")}>REGISTER <span>↗</span></button>
      <Xori />
      <footer><span>© HACKNITR</span><span>BUILD YOUR OWN WAY</span><span>↑ ↓ SELECT &nbsp; ENTER CONFIRM</span></footer>
      {scene && (
        <div className={`scene-layer${dramatic(scene) ? " zoom" : ""}${dramatic(scene) && veil ? " closing" : ""}`} key={scene}>
          {scene === "map" ? <EventMap onClose={back} /> : scene === "gallery" ? <GalleryExperience onClose={back} /> : scene === "sponsors" ? <SponsorsPage onClose={back} /> : scene === "timeline" ? <Timeline onClose={back} />
            : scene === "about" ? <About onClose={back} onOpen={go} />
            : scene === "contact" ? <ContactPhone onClose={back} />
            : scene === "tracks" ? <Tracks onClose={back} onRegister={() => go("REGISTER NOW")} />
            : scene === "coconut" && egg ? <CoconutPuzzle egg={egg} from={letterFrom} onClose={close} /> : scene === "bug" && egg ? <BugReport egg={egg} from={reportFrom} onClose={close} /> : <InfoScene title={scene} onClose={back} />}
          {graded.has(scene) && <div className="postfx" aria-hidden="true" />}
        </div>
      )}
      <div className={`veil${veil ? " on" : ""}`} aria-hidden="true" />
    </main>
  );
}
