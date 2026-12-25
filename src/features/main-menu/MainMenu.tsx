"use client";

import { Arrow } from "@/components/ui/Arrow";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { LivingScene } from "@/components/scene/LivingScene";
import { CoconutPalm } from "@/features/coconut/CoconutPalm";
import { CoconutPuzzle } from "@/features/coconut/CoconutPuzzle";
import { RickshawEgg } from "@/features/rickshaw/RickshawEgg";
import { BugReport } from "@/features/rickshaw/BugReport";
import { Xori } from "@/features/xori/Xori";
import { cancelUnlock, unlock, useHunt } from "@/features/hunt/hunt";
import { LostCase } from "@/features/train/LostCase";
import type { Opened } from "@/features/hunt/types";
import { siteConfig, tracksAnnounced } from "@/config/site";
import { menuItems, menuPages } from "@/content/menu";
import "./main-menu.css";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { useBackClosesScene } from "./useBackClosesScene";
import { closeTopPopup, usePopupCount } from "@/components/ui/useBackClosesPopup";

// The palm on the right hides the coconut easter egg (src/features/coconut); the auto hides the rickshaw one (src/features/rickshaw).
// On phones the coconut lands on the auto's roof: roof is that element, handed from the auto to the palm.
function CityBackdrop({ onLetter, onReport }: { onLetter: (from: DOMRect) => Promise<boolean>; onReport: (from: DOMRect) => Promise<boolean> }) {
  const [roof, setRoof] = useState<HTMLDivElement | null>(null);
  return (
    <div className="backdrop">
      <LivingScene variant="backdrop" slots={{
        "palm-right": (img, box) => <CoconutPalm img={img} box={box} roof={roof} onOpen={onLetter} />,
        rickshaw: (img, box) => <RickshawEgg img={img} box={box} roofRef={setRoof} onOpen={onReport} />,
      }} />
    </div>
  );
}

// Whether the visitor is on one of the city's eggs with the keyboard.
const keysOnCity = () => !!document.querySelector(".backdrop :focus-visible");

function MenuList({ active, onSelect, onActivate }: { active: number; onSelect: (i: number) => void; onActivate: (item: string) => void }) {
  return (
    <nav className="menu" aria-label="Main menu">
      {menuItems.map((item, i) => {
        const props = {
          className: `menu-item ${active === i ? "selected" : ""}`, "aria-current": active === i ? "true" as const : undefined,
          onMouseEnter: () => onSelect(i), onFocus: () => onSelect(i),
        };
        const label = <><span className="selector" /><span className="menu-label">{item}</span></>;
        const open = () => { onSelect(i); onActivate(item); };
        const page = menuPages[item];
        // A real link where the section also has a page, so search engines find it and it can open in a new tab. A plain click opens the scene.
        return page
          ? <a key={item} {...props} href={page} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); open(); }}>{label}</a>
          : <button key={item} {...props} onClick={open}>{label}</button>;
      })}
    </nav>
  );
}

// Every menu scene opens with the pause-map transition (menu blurs, dip to black, scene zooms in).
// Only the easter eggs skip it: they fly in from where they were clicked.
const dramatic = (s: string) => !!s && s !== "coconut" && s !== "bug";
// Full-page scenes that get the film look (.postfx in main-menu.css): grain, vignette and a light colour grade.
const graded = new Set(["about", "sponsors", "tracks"]);
const sceneOf: Record<string, string> = { "EVENT MAP": "map", TIMELINE: "timeline", TRACKS: "tracks", GALLERY: "gallery", SPONSORS: "sponsors", "ABOUT HACKNITR": "about", CONTACT: "contact" };

// The big scenes are separate downloads, so the intro and menu start without them. They are fetched quietly once the page has settled,
// or when their menu item is pointed at; fadeTo waits for them behind the black veil. The easter eggs are built in.
type SceneView = ComponentType<{ onClose: () => void; onOpen: (target: string) => void; onRegister: () => void }>;
const loaders: Record<string, () => Promise<SceneView>> = {
  map: () => import("@/features/event-map/EventMap").then((m) => m.EventMap),
  timeline: () => import("@/features/timeline/Timeline").then((m) => m.Timeline),
  tracks: () => tracksAnnounced ? import("@/features/tracks/Tracks").then((m) => m.Tracks) : import("@/features/tracks/TracksSoon").then((m) => m.TracksSoon),
  gallery: () => import("@/features/gallery/components/GalleryExperience").then((m) => m.GalleryExperience),
  sponsors: () => import("@/features/sponsors/pages/SponsorsPage").then((m) => m.SponsorsPage),
  about: () => import("@/features/about/About").then((m) => m.About),
  contact: () => import("@/features/contact/ContactPhone").then((m) => m.ContactPhone),
};
const warm = (id: string | undefined) => { if (id) loaders[id]?.().catch(() => {}); }; // a failed warm-up is retried on open
const WARM_MS = 4000; // after the loader's 3s hold

const FADE_MS = 850; // the veil is fully black by then (main-menu.css)
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
// The gallery's canvas needs its pictures: get them ready once the screen is going black, so the palms and the bridge do not pop in later.
const BLACK_MS = 500, PREPARE_MAX_MS = 1500;
const prepare = async (id: string) => {
  if (id !== "gallery") return;
  await sleep(BLACK_MS);
  const ready = import("@/features/gallery/lib/riverfrontAssets").then((m) => m.initRiverfrontAssets()).catch(() => {}); // it also draws without them
  await Promise.race([ready, sleep(PREPARE_MAX_MS)]);
};
const nextPaint = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));

export function MainMenu() {
  const [active, setActive] = useState(0), [scene, setScene] = useState("");
  const [View, setView] = useState<SceneView | null>(null); // the open scene, if it is one of loaders
  const [veil, setVeil] = useState(false), [closing, setClosing] = useState(false), [leaving, setLeaving] = useState(false), [egg, setEgg] = useState<Opened | null>(null), [letterFrom, setLetterFrom] = useState<DOMRect | null>(null), [reportFrom, setReportFrom] = useState<DOMRect | null>(null), fading = useRef(false), mounted = useRef(false);
  // A page asked for and not yet up. request numbers each opening or closing, so that Back can cancel one half way.
  const [pending, setPending] = useState(false), request = useRef(0), heading = useRef("");
  // An egg asked for and not yet open (the sign-in card, or a slow answer), and that card, which a page can put up too.
  const [unlocking, setUnlocking] = useState(false), eggAsk = useRef(0), { gate, noteBack } = useHunt(), popups = usePopupCount();
  // Pause-map transition: menu desaturates and blurs, dips to black, then the next scene fades up (and the reverse on close).
  // The scene is built and painted while the screen is still black, so that work never drops frames of the zoom.
  const fadeTo = async (next: string) => {
    if (fading.current) return;
    fading.current = true;
    heading.current = next;
    const id = ++request.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still) { setLeaving(true); setVeil(true); setClosing(true); }
    const [Next] = await Promise.all([loaders[next]?.().catch(() => undefined) ?? null, still ? undefined : sleep(FADE_MS), still ? undefined : prepare(next)]);
    if (!mounted.current || id !== request.current) return;
    const target = Next === undefined ? scene : next; // the download failed (offline): stay where we were
    flushSync(() => { if (Next !== undefined) { setView(() => Next); setScene(next); } setPending(false); setClosing(false); });
    if (!still) await nextPaint();
    if (id !== request.current) return;
    fading.current = false;
    if (!mounted.current) return;
    setVeil(false); setLeaving(dramatic(target));
  };
  useEffect(() => {
    mounted.current = true;
    const timer = setTimeout(async () => {
      for (const load of Object.values(loaders)) { if (!mounted.current) return; await load().catch(() => {}); await sleep(150); }
    }, WARM_MS);
    return () => { mounted.current = false; clearTimeout(timer); };
  }, []);
  // While a scene is open the page under it must not scroll: the intro is scroll-driven, so it would rewind to the landing.
  useEffect(() => {
    if (!scene) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    // That stops the visitor, not the browser: focusing something that is still sliding in scrolls the page to it. Put it straight back.
    const hold = () => { const end = root.scrollHeight - innerHeight; if (scrollY < end - 1) scrollTo({ top: end, behavior: "instant" }); };
    addEventListener("scroll", hold);
    return () => { root.style.overflow = ""; removeEventListener("scroll", hold); };
  }, [scene]);
  // The intro is scroll-driven: picked before it has landed, its HACKNITR wordmark floats over the scene. Scroll it home first.
  // The coconut and bug-report puzzles leave the menu visible behind them, so keep Tab inside the puzzle.
  const puzzleLayer = useRef<HTMLDivElement>(null);
  useFocusTrap(puzzleLayer, scene === "coconut" || scene === "bug");
  const dropEgg = () => { eggAsk.current++; setUnlocking(false); cancelUnlock(); };
  const go = (target: string) => {
    if (target === "REGISTER NOW") { window.open(siteConfig.registration.url, "_blank", "noopener"); return; } // registration is on Unstop
    if (fading.current) return;
    if (unlocking) dropEgg(); // the visitor has moved on
    noteBack?.(); // from the intro's briefcase too
    setPending(true);
    const asked = request.current;
    const open = () => fadeTo(sceneOf[target] ?? target), end = document.documentElement.scrollHeight - innerHeight;
    if (scrollY >= end - 1) return open();
    scrollTo({ top: end, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    const t0 = performance.now(); // give up waiting after 1.5s (e.g. the user scrolls against it); opening anyway still beats a dead click
    const wait = () => (asked !== request.current ? 0 : scrollY >= end - 1 || performance.now() - t0 > 1500 ? open() : requestAnimationFrame(wait));
    requestAnimationFrame(wait);
  };
  const close = () => setScene("");
  // Where the reduced-motion briefcase (LostCase) was opened from, while its note is up.
  const [caseFrom, setCaseFrom] = useState<DOMRect | null>(null);
  const back = () => fadeTo("");
  // Back: close the open page, or cancel the one on its way. A close already running is left to finish.
  const onBack = () => {
    if (unlocking || gate) { dropEgg(); return; } // a page under the card stays open
    if (caseFrom) { setCaseFrom(null); return; }
    if (noteBack) { noteBack(); return; }
    if (closeTopPopup()) return;
    if (fading.current && !heading.current) return;
    if (fading.current || pending) {
      request.current++;
      fading.current = false;
      setPending(false); setVeil(false); setClosing(false); setLeaving(dramatic(scene));
    }
    if (dramatic(scene)) fadeTo(""); else close();
  };
  // A change in this list puts the entry back if Back has just used it and something is still open.
  useBackClosesScene([scene, pending && "pending", unlocking && "egg", gate && "card", caseFrom && "case", noteBack && "note", popups && `popup${popups}`].filter(Boolean).join(), onBack);
  // An egg on the menu was clicked: once it is unlocked (signed in), its scene opens. False = it stays sealed, or another scene is opening.
  const openEgg = async (id: "coconut" | "rickshaw" | "train") => {
    const busy = () => fading.current || !!document.querySelector(".scene-layer");
    if (busy() || unlocking) return false;
    noteBack?.(); // one unlock at a time: the intro's briefcase, left waiting, would block this one
    const mine = ++eggAsk.current;
    setUnlocking(true);
    const opened = await unlock(id);
    if (mine !== eggAsk.current) return false; // dropped meanwhile
    if (!opened || busy()) { setUnlocking(false); return false; }
    setEgg(opened); // the caller opens the scene and clears unlocking together, so the history entry stays
    return true;
  };
  // An egg in the city opened from the keyboard: once its puzzle closes, focus goes back there, so the visitor keeps their place.
  const focusBack = useRef("");
  useEffect(() => {
    if (scene || !focusBack.current) return;
    const spots = [...document.querySelectorAll<HTMLElement>(focusBack.current)];
    focusBack.current = "";
    spots.find((el) => el.checkVisibility())?.focus({ preventScroll: true });
  }, [scene]);
  // The coconut's letter was clicked: open the puzzle, flying in from where the letter floated.
  const openLetter = async (from: DOMRect) => {
    const byKeys = keysOnCity();
    if (!(await openEgg("coconut"))) return false;
    if (byKeys) focusBack.current = ".coco-hit";
    setLetterFrom(from); setScene("coconut"); setUnlocking(false);
    return true;
  };
  const openCase = async (from: DOMRect) => {
    if (!(await openEgg("train"))) return;
    setCaseFrom(from); setUnlocking(false);
  };
  // The rickshaw's passenger was clicked: open the bug report, flying in from where they sit.
  const openReport = async (from: DOMRect) => {
    const byKeys = keysOnCity();
    if (!(await openEgg("rickshaw"))) return false;
    if (byKeys) focusBack.current = ".rick-passenger, .rick-letter";
    setReportFrom(from); setScene("bug"); setUnlocking(false);
    return true;
  };
  // Whether a note or card was up when the key went down. Asked before any other listener runs: Escape may close the card first.
  const cardUp = useRef(false);
  useEffect(() => {
    const look = () => { cardUp.current = !!document.querySelector('[role="dialog"][aria-modal="true"], dialog:modal'); };
    addEventListener("keydown", look, true);
    return () => removeEventListener("keydown", look, true);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((!scene && !document.querySelector(".opening.done")) || scene === "map" || fading.current) return; // menu keys only once the intro has landed; the map handles its own keys
      if (cardUp.current) return; // a note or card on top has the keys
      if (e.key === "Escape") {
        if (scene) { if (dramatic(scene)) fadeTo(""); else close(); }
      }
      if (!scene && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + menuItems.length) % menuItems.length); }
      // A focused button other than a menu item (Register, say) keeps its own Enter: Enter then does what clicking it does.
      if (!scene && e.key === "Enter" && !(e.target as Element).closest("a, button:not(.menu-item)")) { e.preventDefault(); go(menuItems[active]); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  return (
    <main className={`game${leaving ? " leaving" : ""}${dramatic(scene) && !closing ? " covered" : ""}`}>
      <CityBackdrop onLetter={openLetter} onReport={openReport} />
      <header className="brand">
        <p>WELCOME TO</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- the intro reads this element's box and fades it in; next/image would wrap it */}
        <h1><img className="brand-logo" src="/intro/brand-hacknitr.svg?v=2" width="694" height="175" alt="HackNITR 8.0" /></h1>
        <small>NATIONAL INSTITUTE OF TECHNOLOGY ROURKELA</small>
        {/* the 8th edition as a full eight-star level */}
        <p className="brand-stars" role="img" aria-label="Edition 8">{"★".repeat(8)}</p>
      </header>
      <div className="edition">DEFINITIVE<br />HACKATHON EXPERIENCE</div>
      <div className="location">ROURKELA <span>•</span> ODISHA</div>
      <MenuList active={active} onSelect={(i) => { setActive(i); warm(sceneOf[menuItems[i]]); }} onActivate={go} />
      <a className="register-pill" href={siteConfig.registration.url} target="_blank" rel="noopener">REGISTER <Arrow direction="up-right" /><i className="pill-shine" aria-hidden="true" /></a>
      <Xori />
      <LostCase egg={caseFrom ? egg : null} from={caseFrom} onOpen={openCase} onClose={() => setCaseFrom(null)} />
      <footer><span>© HACKNITR <Link href="/privacy" prefetch={false}>PRIVACY</Link> <Link href="/terms" prefetch={false}>TERMS</Link></span><span>BUILD YOUR OWN WAY</span><span><Arrow direction="up" /> <Arrow direction="down" /> SELECT &nbsp; ENTER CONFIRM</span></footer>
      {scene && (
        <div ref={puzzleLayer} className={`scene-layer${!dramatic(scene) ? "" : closing ? " closing" : veil ? " staged" : " zoom"}`} key={scene}>
          {View && loaders[scene] ? <View onClose={back} onOpen={go} onRegister={() => go("REGISTER NOW")} />
            : scene === "coconut" && egg ? <CoconutPuzzle egg={egg} from={letterFrom} onClose={close} /> : scene === "bug" && egg ? <BugReport egg={egg} from={reportFrom} onClose={close} /> : null}
          {graded.has(scene) && <div className="postfx" aria-hidden="true" />}
        </div>
      )}
      <div className={`veil${veil ? " on" : ""}`} aria-hidden="true" />
    </main>
  );
}
