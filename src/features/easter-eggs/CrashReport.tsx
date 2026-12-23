"use client";

import { useEffect, useRef, useState } from "react";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { ClaimPoint } from "@/features/hunt/ClaimPoint";
import { useHunt } from "@/features/hunt/hunt";
import { useLetterOpening } from "@/components/ui/useLetterOpening";
import "./crash-report.css";

const PAPER = "#f3e8cf";
const INK = "#1f1420";
const PINK = "#a3153f";

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(" ");
  let line = "";
  let cursor = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cursor);
      line = word;
      cursor += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cursor);
  return cursor + lineHeight;
}

/** Draws the clipping to a PNG so the player can keep the front page. */
function downloadClipping(date: string, incident: number) {
  const W = 1000;
  const H = 1280;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Torn paper shape.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, H);
  for (let x = W; x >= 0; x -= 22) {
    ctx.lineTo(x, H - 6 - Math.abs(Math.sin(x * 0.061)) * 12);
  }
  ctx.closePath();
  ctx.clip();

  // Paper and fibres.
  const paper = ctx.createLinearGradient(0, 0, W, H);
  paper.addColorStop(0, "#fbf4e3");
  paper.addColorStop(0.55, PAPER);
  paper.addColorStop(1, "#e7d7b6");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 850; i += 1) {
    ctx.fillStyle = `rgba(70,48,32,${Math.random() * 0.055})`;
    ctx.fillRect(Math.random() * W, Math.random() * H, 1.6, 1.6);
  }
  ctx.strokeStyle = "rgba(31,20,32,.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  ctx.textBaseline = "top";
  ctx.fillStyle = INK;
  ctx.font = "700 19px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("VOL. VIII · NO. 08", 62, 58);
  ctx.textAlign = "center";
  ctx.fillText(date, W / 2, 58);
  ctx.textAlign = "right";
  ctx.fillStyle = PINK;
  ctx.fillText(`INCIDENT #${String(incident).padStart(2, "0")} · SPECIAL EDITION`, W - 62, 58);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(62, 90);
  ctx.lineTo(W - 62, 90);
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.font = "700 58px Georgia, serif";
  ctx.fillText("THE VICE CITY HERALD", W / 2, 112);
  ctx.fillStyle = "#5a4358";
  ctx.font = "italic 17px Georgia, serif";
  ctx.fillText("ALL THE NEON THAT'S FIT TO PRINT", W / 2, 182);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(62, 216);
  ctx.lineTo(W - 62, 216);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(62, 230);
  ctx.lineTo(W - 62, 230);
  ctx.stroke();

  // Headline.
  ctx.fillStyle = INK;
  ctx.font = "700 50px Georgia, serif";
  let y = wrapText(ctx, "CHOPPER DOWN OVER SPONSOR SKYLINE", W / 2, 254, W - 140, 54);

  // Deck.
  y += 14;
  ctx.fillStyle = "#45324a";
  ctx.font = "italic 23px Georgia, serif";
  y = wrapText(
    ctx,
    "Witnesses describe a lone aircraft circling the sponsor district before a sudden plunge. The VCPD have not commented.",
    W / 2,
    y,
    W - 190,
    31,
  );

  // Photo: sky, moon, skyline, smoke, helicopter, halftone dots.
  const px = 68;
  const py = y + 20;
  const pw = W - 136;
  const ph = 390;
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, py, 0, py + ph);
  sky.addColorStop(0, "#4a246b");
  sky.addColorStop(1, "#150a24");
  ctx.fillStyle = sky;
  ctx.fillRect(px, py, pw, ph);
  const glow = ctx.createLinearGradient(0, py + ph - 190, 0, py + ph);
  glow.addColorStop(0, "rgba(201,74,122,0)");
  glow.addColorStop(1, "rgba(224,101,143,.5)");
  ctx.fillStyle = glow;
  ctx.fillRect(px, py + ph - 190, pw, 190);
  ctx.fillStyle = "rgba(255,217,138,.55)";
  ctx.beginPath();
  ctx.arc(px + pw - 110, py + 74, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0d0618";
  ctx.beginPath();
  ctx.moveTo(px, py + ph);
  ctx.lineTo(px, py + ph - 74);
  const towers = [
    [0, 74], [46, 26], [80, 54], [122, 12], [160, 70], [200, 40], [240, 88],
    [286, 26], [326, 60], [366, 18], [404, 78], [446, 44], [486, 66], [530, 30],
    [572, 84], [614, 52], [656, 22], [696, 64], [738, 38], [778, 76], [820, 34],
  ];
  for (const [tx, th] of towers) {
    ctx.lineTo(px + tx, py + ph - 74 + (74 - th));
    ctx.lineTo(px + tx + 34, py + ph - 74 + (74 - th));
  }
  ctx.lineTo(px + pw, py + ph - 90);
  ctx.lineTo(px + pw, py + ph);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(255,158,196,.35)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Smoke trail.
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = `rgba(240,226,201,${0.2 - i * 0.02})`;
    ctx.beginPath();
    ctx.arc(px + 344 + i * 30, py + 172 + i * 22, 12 + i * 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Falling helicopter silhouette.
  ctx.save();
  ctx.translate(px + pw * 0.56, py + ph * 0.4);
  ctx.rotate(0.6);
  ctx.fillStyle = "#07040d";
  ctx.beginPath();
  ctx.ellipse(0, 0, 58, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(46, -7);
  ctx.lineTo(134, -28);
  ctx.lineTo(142, -20);
  ctx.lineTo(54, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-90, -34, 180, 6);
  ctx.fillRect(-3, -34, 6, 26);
  ctx.strokeStyle = "#07040d";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-28, 30);
  ctx.lineTo(34, 30);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-18, 20);
  ctx.lineTo(-18, 30);
  ctx.moveTo(24, 20);
  ctx.lineTo(24, 30);
  ctx.stroke();
  ctx.restore();

  // Halftone dots.
  ctx.fillStyle = "rgba(255,241,218,.12)";
  for (let dy = py; dy < py + ph; dy += 7) {
    for (let dx = px; dx < px + pw; dx += 7) {
      ctx.fillRect(dx, dy, 1.3, 1.3);
    }
  }
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);

  // BUSTED stamp.
  ctx.save();
  ctx.translate(px + pw - 186, py + 96);
  ctx.rotate(-0.2);
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, 148, 62);
  ctx.fillStyle = PINK;
  ctx.font = "700 43px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BUSTED", 74, 33);
  ctx.restore();

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillStyle = "#5a4358";
  ctx.font = "700 15px Georgia, serif";
  ctx.fillText("ARCHIVE / THE SKYLINE, 18:42 — NO SURVIVORS (THE PILOT WAS A PNG)", px, py + ph + 14);

  y = py + ph + 48;
  ctx.fillStyle = INK;
  ctx.font = "20px Georgia, serif";
  y = wrapText(
    ctx,
    "The crash briefly sent the wanted level to maximum before the helicopter reset itself for another pass. Organizers remind visitors that the skyline is a rendering and no actual aircraft were harmed.",
    px,
    y,
    pw,
    28,
  );

  // Wanted strip.
  y += 12;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, y);
  ctx.lineTo(W - px, y);
  ctx.stroke();
  y += 14;
  ctx.fillStyle = PINK;
  ctx.font = "700 32px Georgia, serif";
  ctx.fillText("★★★★★", px, y);
  ctx.fillStyle = INK;
  ctx.font = "700 17px Georgia, serif";
  ctx.fillText("WANTED LEVEL: MAXIMUM", px + 236, y + 9);

  // Pull quote.
  ctx.fillStyle = "#5a4358";
  ctx.font = "italic 24px Georgia, serif";
  wrapText(
    ctx,
    "\"The skyline is a rendering. The wanted stars are real.\" — city desk",
    px,
    y + 58,
    pw,
    32,
  );

  // Footer.
  ctx.strokeStyle = "rgba(31,20,32,.4)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px, H - 92);
  ctx.lineTo(W - px, H - 92);
  ctx.stroke();
  ctx.fillStyle = "#5a4358";
  ctx.font = "700 14px Georgia, serif";
  ctx.fillText("HACKNITR 8.0", px, H - 72);
  ctx.textAlign = "center";
  ctx.fillText("ROURKELA · ODISHA · EST. 1986", W / 2, H - 72);
  ctx.textAlign = "right";
  ctx.fillText(`INCIDENT #${String(incident).padStart(2, "0")}`, W - px, H - 72);
  // Barcode.
  ctx.fillStyle = INK;
  for (let x = W / 2 - 58; x < W / 2 + 58; x += 4) {
    ctx.fillRect(x, H - 58, 1.6, 14);
  }

  const link = document.createElement("a");
  link.download = "vice-city-herald-hacknitr-8.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}

/**
 * The front page after the chopper goes down: a torn clipping with a PNG download.
 * It arrives in the coconut egg's envelope, which flies out of the wreck (`from`) and opens; its note grows into the page.
 */
export function CrashReport({ incident, from, onClose }: { incident: number; from: DOMRect | null; onClose: () => void }) {
  const sheet = useRef<HTMLElement>(null);
  const { stage, envelope } = useLetterOpening(from, sheet);
  const ready = stage === "done";
  const close = useRef(onClose);
  const dialog = useRef<HTMLDivElement>(null);
  useFocusTrap(dialog);
  const [saved, setSaved] = useState(false);
  const claimed = !!useHunt().me?.found.includes("helicopter");
  const date = new Date()
    .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    .toUpperCase();

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    sheet.current?.focus({ preventScroll: true });
  }, [ready]);

  useEffect(() => {
    // The page closes itself after a 14s read, which starts once it is out of the envelope and its point is claimed.
    const timer = ready && claimed ? window.setTimeout(() => close.current(), 14_000) : 0;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
    };
    window.addEventListener("keydown", onKey);
    // Anyone using the page keeps it: it only closes by itself if nobody touches it.
    const box = dialog.current;
    const keep = () => window.clearTimeout(timer);
    const used = ["keydown", "pointerdown", "wheel"] as const;
    used.forEach((type) => box?.addEventListener(type, keep, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      used.forEach((type) => box?.removeEventListener(type, keep));
    };
  }, [ready, claimed]);

  return (
    <div
      className="crash-report"
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-labelledby="crash-report-headline"
      data-stage={stage}
      data-letter={from ? "" : undefined}
    >
      <div className="crash-report-backdrop" aria-hidden="true" />
      <div className="crash-report-flash" aria-hidden="true" />
      {envelope}

      <div className="crash-report-paper">
        <span className="crash-report-tape crash-report-tape--l" aria-hidden="true" />
        <span className="crash-report-tape crash-report-tape--r" aria-hidden="true" />

        <article className="crash-report-sheet" ref={sheet} tabIndex={-1}>
          <header className="crash-report-meta">
          <span>VOL. VIII · NO. 08</span>
          <span>INCIDENT #{String(incident).padStart(2, "0")}</span>
          <span>{date}</span>
        </header>

        <h2 className="crash-report-masthead">THE VICE CITY HERALD</h2>
        <p className="crash-report-tagline">All the neon that&apos;s fit to print</p>

        <h3 className="crash-report-headline" id="crash-report-headline">
          Chopper down over sponsor skyline
        </h3>
        <p className="crash-report-deck">
          Witnesses describe a lone aircraft circling the sponsor district before a sudden plunge.
          The VCPD have not commented.
        </p>

        <figure className="crash-report-figure">
          <div className="crash-report-photo">
            <svg viewBox="0 0 600 300" role="img" aria-label="Halftone photo of a helicopter falling over the skyline">
              <defs>
                <linearGradient id="crash-sky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#4a246b" />
                  <stop offset="1" stopColor="#150a24" />
                </linearGradient>
                <linearGradient id="crash-glow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#c94a7a" stopOpacity="0" />
                  <stop offset="1" stopColor="#e0658f" stopOpacity=".55" />
                </linearGradient>
              </defs>
              <rect width="600" height="300" fill="url(#crash-sky)" />
              <rect y="150" width="600" height="150" fill="url(#crash-glow)" />
              <circle cx="486" cy="64" r="38" fill="#ffd98a" opacity=".55" />
              <path
                d="M0 300V226h46v-26h34v40h30v-58h38v30h36v-44h30v54h46v-22h40v38h34v-62h30v70h38v-34h44v30h30v-25h36v53h34v-40h44v40z"
                fill="#0d0618"
              />
              <path
                d="M0 300V226h46v-26h34v40h30v-58h38v30h36v-44h30v54h46v-22h40v38h34v-62h30v70h38v-34h44v30h30v-25h36v53h34v-40h44v40"
                fill="none"
                stroke="#ff9ec4"
                strokeOpacity=".35"
                strokeWidth="1.2"
              />
              <g fill="#ffd27a" opacity=".55">
                <rect x="74" y="242" width="4" height="7" />
                <rect x="86" y="256" width="4" height="6" />
                <rect x="136" y="230" width="4" height="7" />
                <rect x="150" y="248" width="4" height="6" />
                <rect x="204" y="262" width="4" height="7" />
                <rect x="240" y="238" width="4" height="6" />
                <rect x="286" y="250" width="4" height="7" />
                <rect x="326" y="228" width="4" height="6" />
                <rect x="340" y="246" width="4" height="7" />
                <rect x="404" y="258" width="4" height="6" />
                <rect x="446" y="232" width="4" height="7" />
                <rect x="486" y="252" width="4" height="6" />
                <rect x="530" y="226" width="4" height="7" />
                <rect x="572" y="242" width="4" height="6" />
              </g>
              <g fill="#f2e7d2" opacity=".26">
                <circle cx="330" cy="178" r="10" />
                <circle cx="356" cy="196" r="15" />
                <circle cx="386" cy="216" r="21" />
                <circle cx="420" cy="238" r="28" />
              </g>
              <g transform="translate(300 118) rotate(34)" fill="#07040d" stroke="#ff9ec4" strokeOpacity=".32" strokeWidth="1.4">
                <ellipse cx="0" cy="0" rx="58" ry="23" />
                <path d="M46-7 134-28l8 8-88 30z" />
                <rect x="-90" y="-34" width="180" height="6" />
                <rect x="-3" y="-34" width="6" height="26" />
                <path d="M-28 30h62" stroke="#07040d" strokeWidth="5" strokeLinecap="round" />
                <path d="M-18 20v10M24 20v10" stroke="#07040d" strokeWidth="3" />
              </g>
            </svg>
          </div>
          <span className="crash-report-stamp" aria-hidden="true">BUSTED</span>
          <figcaption>Archive / the skyline, 18:42 — no survivors (the pilot was a PNG)</figcaption>
        </figure>

        <p className="crash-report-body">
          The crash briefly sent the wanted level to maximum before the helicopter reset itself
          for another pass. Organizers remind visitors that the skyline is a rendering and no
          actual aircraft were harmed.
        </p>

        <div className="crash-report-wanted">
          <span aria-hidden="true">★★★★★</span>
          <span>Wanted level: maximum</span>
        </div>

        <ClaimPoint egg="helicopter" className="crash-report-claim" />

        <div className="crash-report-actions">
          <button type="button" onClick={() => { downloadClipping(date, incident); setSaved(true); }}>
            {saved ? "SAVED ✓" : "SAVE CLIPPING"}
          </button>
          <button type="button" className="crash-report-dismiss" onClick={() => close.current()}>
            BACK TO THE CITY
          </button>
        </div>

        <footer className="crash-report-foot">
          <span>HACKNITR 8.0</span>
          <span className="crash-report-barcode" aria-hidden="true" />
          <span>Rourkela · Odisha</span>
        </footer>
        </article>
      </div>
    </div>
  );
}
