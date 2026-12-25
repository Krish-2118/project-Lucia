"use client";

import { Arrow } from "@/components/ui/Arrow";
import { useBackClosesPopup } from "@/components/ui/useBackClosesPopup";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { siteConfig } from "@/config/site";
import { mailboxes, organisers, socials, venue } from "@/content/contact";
import { playBuzz, playChime, playTap } from "./phone-sound";
import "./contact-phone.css";

// The menu's CONTACT scene: a phone slides up into view (an in-game phone, our own design) with live widgets and
// small apps holding the contact details from src/content/contact.ts. Apps open as modal screens inside the phone,
// so Esc closes the app first (MainMenu ignores Esc while an aria-modal dialog is open) and the scene second.

type App = "calls" | "mail" | "map";

const svg = (d: ReactNode) => <svg viewBox="0 0 24 24" aria-hidden="true">{d}</svg>;
const icons: Record<string, ReactNode> = {
  calls: svg(<path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />),
  mail: svg(<path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1.4 2 7.6 5.6L19.6 7H4.4zM20 8.4l-8 5.9-8-5.9V17h16V8.4z" />),
  map: svg(<path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5A2.5 2.5 0 1 0 12 11.5 2.5 2.5 0 0 0 12 6.5z" />),
  web: svg(<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm6.9 9a7 7 0 0 0-3.1-5 13 13 0 0 1 1.3 5h1.8zM12 4.1c-.8 1-1.8 3.3-2 6.9h4c-.2-3.6-1.2-5.9-2-6.9zM8.2 6a7 7 0 0 0-3.1 5h1.8a13 13 0 0 1 1.3-5zM5.1 13a7 7 0 0 0 3.1 5 13 13 0 0 1-1.3-5H5.1zM10 13c.2 3.6 1.2 5.9 2 6.9.8-1 1.8-3.3 2-6.9h-4zm5.8 5a7 7 0 0 0 3.1-5h-1.8a13 13 0 0 1-1.3 5z" />),
  instagram: svg(<path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.3-3.3a1 1 0 1 1 0 2 1 1 0 0 1 0-2z" />),
  x: svg(<path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" />),
  linkedin: svg(<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3V9.5zm6.5 0h3.8v1.6h.06c.53-1 1.84-2.06 3.8-2.06 4.05 0 4.8 2.67 4.8 6.13V21h-4v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.7V21h-4V9.5z" />),
};

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const hhmm = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
const initials = (name: string) => name.split(" ").map((w) => w[0]).slice(0, 2).join("");

function StatusBar({ now }: { now: Date }) {
  return (
    <div className="ph-status" aria-hidden="true">
      <span>{hhmm(now)}</span>
      <span className="ph-carrier">HACKNITR</span>
      <span className="ph-signal"><i /><i /><i /><i /></span>
      <span className="ph-battery"><i /></span>
    </div>
  );
}

function AppScreen({ title, onHome, children }: { title: string; onHome: () => void; children: ReactNode }) {
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    back.current?.focus({ preventScroll: true }); // the screen is still sliding in: a scroll to it would rewind the intro behind the page
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onHome(); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [onHome]);
  return (
    <section className="ph-app" role="dialog" aria-modal="true" aria-label={title}>
      <header className="ph-app-head">
        <button ref={back} className="ph-app-back" onClick={onHome}>‹ Home</button>
        <h3>{title}</h3>
      </header>
      <div className="ph-app-body">{children}</div>
    </section>
  );
}

export function ContactPhone({ onClose }: { onClose: () => void }) {
  const now = useNow();
  const [app, setApp] = useState<App | null>(null);
  const [toast, setToast] = useState(true);
  useEffect(() => {
    // Sounds land with their animations (contact-phone.css): the buzz at 1.6s, the notification at 1.7s.
    const ids = [setTimeout(playBuzz, 1600), setTimeout(playChime, 1750), setTimeout(() => setToast(false), 5200)];
    return () => ids.forEach(clearTimeout);
  }, []);
  const stand = useRef<HTMLDivElement>(null);
  // The phone tilts a few degrees toward the pointer, like it's held in a hand. Written straight to CSS vars: no re-render per move.
  const tilt = (e: PointerEvent) => {
    if (!stand.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    stand.current.style.setProperty("--tx", String((e.clientX / innerWidth - 0.5) * 2));
    stand.current.style.setProperty("--ty", String((e.clientY / innerHeight - 0.5) * 2));
  };
  const home = useCallback(() => { playTap(); setApp(null); }, []); // stable: AppScreen focuses its back button only when it opens
  const open = (next: App) => { playTap(); setApp(next); };
  useBackClosesPopup(!!app, home);
  const links = socials.filter((s) => s.href);

  return (
    <section className="scene contact" onPointerMove={tilt}>
      <button className="back" aria-label="Main menu" onClick={onClose}><Arrow direction="left" /> <kbd>ESC</kbd></button>
      <div className="ct-copy">
        <p className="eyebrow">HACKNITR 8.0 • NIT ROURKELA</p>
        <h2>CONTACT</h2>
        <p className="ct-lead">Your phone&apos;s ringing. Everything you need to reach the crew is on it.</p>
      </div>

      <div className="ph-stand" ref={stand}>
      <div className="ph" role="group" aria-label="Phone with HACKNITR contact details">
        <i className="ph-key is-action" aria-hidden="true" /><i className="ph-key is-volup" aria-hidden="true" /><i className="ph-key is-voldown" aria-hidden="true" /><i className="ph-key is-power" aria-hidden="true" />
        <div className="ph-screen">
          <span className="ph-island" aria-hidden="true"><i /></span>
          <StatusBar now={now} />
          <p className={`ph-toast${toast ? "" : " is-gone"}`} role="status">
            <span className="ph-toast-icon" aria-hidden="true">H</span>
            <span><b>HACKNITR <small>now</small></b>Need us? We&apos;re one tap away.</span>
          </p>

          <div className="ph-home" inert={app ? true : undefined}>
            <div className="ph-widget ph-clock">
              <b>{hhmm(now)}</b>
              <span>{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</span>
              <small>Rourkela, Odisha</small>
            </div>
            <button className="ph-widget ph-mapw" onClick={() => open("map")}>
              <span className="ph-mapw-art" aria-hidden="true"><i /></span>
              <b>{venue.name}</b>
              <small>Venue</small>
            </button>
            <div className="ph-widget ph-cal">
              <small>{now.toLocaleDateString("en-IN", { weekday: "long" })}</small>
              <b>{now.getDate()}</b>
              <span><i aria-hidden="true" />HACKNITR 8.0</span>
              <span className="ph-cal-sub">{siteConfig.dates.label}</span>
            </div>

            <ul className="ph-grid" aria-label="Socials">
              {links.map((s) => (
                <li key={s.id}>
                  <a className={`ph-icon is-${s.id}`} href={s.href} target="_blank" rel="noreferrer">
                    <span>{icons[s.id]}</span>{s.label}
                  </a>
                </li>
              ))}
            </ul>

            <nav className="ph-dock" aria-label="Apps">
              <button className="ph-icon is-calls" onClick={() => open("calls")}><span>{icons.calls}</span>Calls</button>
              <button className="ph-icon is-mail" onClick={() => open("mail")}><span>{icons.mail}</span>Mail</button>
              <button className="ph-icon is-map" onClick={() => open("map")}><span>{icons.map}</span>Maps</button>
            </nav>
          </div>

          {app === "calls" && (
            <AppScreen title="Contacts" onHome={home}>
              <ul className="ph-list">
                {organisers.map((o) => (
                  <li key={o.name}>
                    <span className="ph-avatar" aria-hidden="true">{initials(o.name)}</span>
                    <span className="ph-who"><b>{o.name}</b><small>{o.phone}</small></span>
                    <a className="ph-dial" href={`tel:${o.phone.replace(/\s/g, "")}`} aria-label={`Call ${o.name}, ${o.phone}`}>{icons.calls}</a>
                  </li>
                ))}
              </ul>
            </AppScreen>
          )}
          {app === "mail" && (
            <AppScreen title="Mail" onHome={home}>
              <ul className="ph-list">
                {mailboxes.map((m) => (
                  <li key={m.address}>
                    <span className="ph-avatar is-mail" aria-hidden="true">{icons.mail}</span>
                    <a className="ph-who" href={`mailto:${m.address}`}><b>{m.label}</b><small>{m.address}</small></a>
                  </li>
                ))}
              </ul>
            </AppScreen>
          )}
          {app === "map" && (
            <AppScreen title="Maps" onHome={home}>
              <div className="ph-bigmap" aria-hidden="true"><i /></div>
              <p className="ph-place"><b>{venue.name}</b>{venue.address}</p>
              <a className="ph-cta" href={venue.maps} target="_blank" rel="noreferrer">Get directions <Arrow direction="up-right" /></a>
            </AppScreen>
          )}

          <button className="ph-homebar" aria-label="Home" onClick={home} />
        </div>
      </div>
      </div>
    </section>
  );
}
