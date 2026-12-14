"use client";

import { useEffect, useRef, useState } from "react";
import { LivingScene } from "@/components/scene/LivingScene";
import { EventMap } from "@/features/event-map/EventMap";
import { Timeline } from "@/features/timeline/Timeline";
import { GalleryExperience } from "@/features/gallery/components/GalleryExperience";
import { SponsorsPage } from "@/features/sponsors/pages/SponsorsPage";
import { About } from "@/features/about/About";
import { CoconutPalm } from "@/features/coconut/CoconutPalm";
import { CoconutPuzzle } from "@/features/coconut/CoconutPuzzle";
import { RickshawEgg } from "@/features/rickshaw/RickshawEgg";
import { BugReport } from "@/features/rickshaw/BugReport";
import { coconutPuzzles } from "@/content/coconut-puzzles";
import { menuDetails, menuItems } from "@/content/menu";
import { tips } from "@/content/tips";
import "./main-menu.css";

// The palm on the right hides the coconut easter egg (src/features/coconut); the auto hides the rickshaw one (src/features/rickshaw).
// On phones the coconut lands on the auto's roof: roof is that element, handed from the auto to the palm.
function CityBackdrop({ onLetter, onReport }: { onLetter: (from: DOMRect) => boolean; onReport: (from: DOMRect) => boolean }) {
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
      <button className="back" onClick={onClose}>← MAIN MENU <kbd>ESC</kbd></button>
      <p className="eyebrow">HACKNITR • NIT ROURKELA</p>
      <h2>{title}</h2>
      <article className="info-card"><h3>{heading}</h3><p>{body}</p></article>
    </section>
  );
}

function LoadingScreen({ tip }: { tip: string }) {
  return (
    <div className="loading">
      <p className="eyebrow">HACKNITR PRESENTS</p>
      <h2>ROURKELA<br />IS WAITING.</h2>
      <p className="tip">{tip}</p>
      <div className="progress"><i /></div>
    </div>
  );
}

// Scenes that open with the pause-map transition (menu blurs, dip to black, scene zooms in) instead of the loading tip.
const dramatic = (s: string) => s === "map" || s === "timeline";

export function MainMenu() {
  const [active, setActive] = useState(0), [scene, setScene] = useState(""), [loading, setLoading] = useState(false), [tip, setTip] = useState("");
  const [veil, setVeil] = useState(false), [leaving, setLeaving] = useState(false), [puzzle, setPuzzle] = useState(0), [letterFrom, setLetterFrom] = useState<DOMRect | null>(null), [reportFrom, setReportFrom] = useState<DOMRect | null>(null), fade = useRef<ReturnType<typeof setTimeout> | 0>(0);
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
  const go = (target: string) => {
    if (target === "EVENT MAP") return fadeTo("map");
    if (target === "TIMELINE") return fadeTo("timeline");
    const selected =
      target === "GALLERY" ? "gallery" : target === "SPONSORS" ? "sponsors" : target === "ABOUT HACKNITR" ? "about" : target;
    setTip(tips[Math.floor(Math.random() * tips.length)]); setLoading(true);
    requestAnimationFrame(() => requestAnimationFrame(() => { setScene(selected); setLoading(false); }));
  };
  const close = () => setScene("");
  // The coconut's letter was clicked: open a random puzzle, flying in from where the letter floated.
  const openLetter = (from: DOMRect) => {
    if (scene || loading || fade.current) return false;
    setPuzzle(Math.floor(Math.random() * coconutPuzzles.length)); setLetterFrom(from); setScene("coconut");
    return true;
  };
  // The rickshaw's passenger was clicked: open the bug report, flying in from where they sit.
  const openReport = (from: DOMRect) => {
    if (scene || loading || fade.current) return false;
    setReportFrom(from); setScene("bug");
    return true;
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!document.querySelector(".opening.done") || scene === "map" || fade.current) return; // menu keys only once the intro has landed; the map handles its own keys
      if (e.key === "Escape") {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
        if (scene) { if (dramatic(scene)) fadeTo(""); else close(); }
      }
      if (!scene && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + menuItems.length) % menuItems.length); }
      if (!scene && e.key === "Enter") { e.preventDefault(); go(menuItems[active]); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  return (
    <main className={`game${leaving ? " leaving" : ""}`}>
      <CityBackdrop onLetter={openLetter} onReport={openReport} />
      <header className="brand">
        <p>WELCOME TO</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- the intro reads this element's box and fades it in; next/image would wrap it */}
        <h1><img className="brand-logo" src="/intro/brand-hacknitr.svg?v=2" width="694" height="175" alt="HackNITR" /></h1>
        <small>NATIONAL INSTITUTE OF TECHNOLOGY ROURKELA</small>
      </header>
      <div className="edition">DEFINITIVE<br />HACKATHON EXPERIENCE</div>
      <div className="location">ROURKELA <span>•</span> ODISHA</div>
      <MenuList active={active} onSelect={setActive} onActivate={go} />
      <button className="register-pill" onClick={() => go("REGISTER NOW")}>REGISTER <span>↗</span></button>
      <footer><span>© HACKNITR</span><span>BUILD YOUR OWN WAY</span><span>↑ ↓ SELECT &nbsp; ENTER CONFIRM</span></footer>
      {scene && (
        <div className={`scene-layer${dramatic(scene) && veil ? " closing" : ""}`} key={scene}>
          {scene === "map" ? <EventMap onClose={() => fadeTo("")} /> : scene === "gallery" ? <GalleryExperience onClose={close} /> : scene === "sponsors" ? <SponsorsPage onClose={close} /> : scene === "timeline" ? <Timeline onClose={() => fadeTo("")} />
            : scene === "about" ? <About onClose={close} />
            : scene === "coconut" ? <CoconutPuzzle index={puzzle} from={letterFrom} onClose={close} /> : scene === "bug" ? <BugReport from={reportFrom} onClose={close} /> : <InfoScene title={scene} onClose={close} />}
        </div>
      )}
      {loading && <LoadingScreen tip={tip} />}
      <div className={`veil${veil ? " on" : ""}`} aria-hidden="true" />
    </main>
  );
}
