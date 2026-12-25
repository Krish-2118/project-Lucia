/* eslint-disable @next/next/no-img-element -- decorative CSS-animated layers; next/image's wrapper and lazy loading would fight the layout and animation */
import { Fragment, type CSSProperties, type ReactElement, type ReactNode } from "react";
import art from "@/content/scene-art.json";
import * as layout from "@/content/scene-layout";
import { CDN, LAYER } from "@/lib/cdn";
import "./living-scene.css";

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const { W, H, train } = layout;
const pct = (v: number, of: number) => `${(100 * v) / of}%`;
const dir = `${CDN}/${LAYER}/intro/layers/`; // Cloudinary: same URLs as cdn() gives the loader, so its preload is reused

// Train and track share one scale (scripts/cut-layers.mjs), so the rail sits under the wheels at any train.width.
const k = train.width / art.train[0];
const trackTop = train.track.bottom - art.track[1] * k;
const trainH = art.train[1] * k, win = train.window, winW = win.right - win.left, railY = trackTop + 4;

// A slot wraps one named layer: it gets the layer's image (sized to fill its box) and the box itself, and renders both (see CoconutPalm).
export type LayerSlot = (img: ReactElement<{ src: string }>, box: CSSProperties) => ReactNode;

// Its pictures are decoration (empty alt); what slots and children add may be real buttons, so the scene is not aria-hidden.
// The scene stacked from the layers in src/content/scene-layout.ts, plus the moving train and birds, all in % of the 2560x1440 art box.
export function LivingScene({ variant, slots, children }: { variant: "scene" | "backdrop"; slots?: Record<string, LayerSlot>; children?: ReactNode }) {
  const { items, birds } = layout[variant];
  return (
    <div className="living">
      <div className="living-art">
        {items.map((item, i) => {
          if (item === "track") {
            return <img key={i} className="living-layer" src={`${dir}track`} alt="" width={art.track[0]} height={art.track[1]}
              style={{ left: pct(train.track.left, W), bottom: pct(H - train.track.bottom, H), height: pct(art.track[1] * k, H) }} />;
          }
          if (item === "train") {
            // window: the train only shows between win.left and win.right (put win.left behind the temple)
            return (
              <div key={i} className="living-track" style={{ left: pct(win.left, W), width: pct(winW, W), top: pct(railY - trainH - 10, H), height: pct(trainH + 10, H) }}>
                <div className="living-train" style={{ width: pct(train.width, winW), "--from": "-101%", "--to": pct(winW + 10, train.width), "--rest": pct(Math.min(winW - train.width, 900), train.width) } as Vars}>
                  <img src={`${dir}train`} alt="" width={art.train[0]} height={art.train[1]} />
                </div>
              </div>
            );
          }
          if (item === "birds") {
            return birds.map(([sprite, top, width, dur, phase], j) => (
              <div key={`${i}-${j}`} className="living-bird"
                style={{ top: pct(top, H), "--dur": `${dur}s`, "--delay": `${-dur * phase}s`, "--start": `${phase * 120 - 10}%`, "--bob": `${(dur / 13).toFixed(2)}s`, "--flap": `${(1.6 + (j % 3) * 0.35).toFixed(2)}s` } as Vars}>
                <span className="living-bob" style={{ width: pct(width, W) }}>
                  <img src={`${dir}bird-${sprite}`} alt="" width={160} height={120} />
                </span>
              </div>
            ));
          }
          const size = art[item.name as keyof typeof art];
          if (!size) throw new Error(`scene-layout: no image assets/intro/layers/${item.name}`);
          const [nw, nh] = size;
          const slot = slots?.[item.name];
          if (slot) {
            // the box needs both sides, so the missing one follows the image's aspect ratio
            const w = item.w ?? (item.h! * nw) / nh, h = item.h ?? (item.w! * nh) / nw;
            const img = <img className="living-fill" src={`${dir}${item.name}`} alt="" width={nw} height={nh} style={{ transform: item.flip ? "scaleX(-1)" : undefined }} />;
            return <Fragment key={i}>{slot(img, { left: pct(item.left, W), bottom: pct(H - item.bottom, H), width: pct(w, W), height: pct(h, H), opacity: item.opacity })}</Fragment>;
          }
          return (
            <img key={i} className="living-layer" src={`${dir}${item.name}`} alt="" width={nw} height={nh}
              style={{
                left: pct(item.left, W), bottom: pct(H - item.bottom, H),
                width: item.w ? pct(item.w, W) : "auto", height: item.h ? pct(item.h, H) : "auto",
                opacity: item.opacity, transform: item.flip ? "scaleX(-1)" : undefined,
              }} />
          );
        })}
        {children}
      </div>
      <div className="living-grain" />
    </div>
  );
}
