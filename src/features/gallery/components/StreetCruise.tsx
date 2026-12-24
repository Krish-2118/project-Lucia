"use client";

import { flushSync } from "react-dom";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { CameraLightbox } from "@/features/gallery/components/CameraLightbox";
import { GalleryCard } from "@/features/gallery/components/GalleryCard";
import { GalleryHud } from "@/features/gallery/components/GalleryHud";
import { SunriseMessage } from "@/features/gallery/components/SunriseMessage";
import { setNoteBack, unlock } from "@/features/hunt/hunt";
import { LetterButton } from "@/components/ui/letter/LetterButton";
import { galleryItems } from "@/content/galleryItems";
import "@/features/gallery/gallery.css";
import {
  clamp01,
  useScrollProgress,
  type StreetCruiseFrame,
} from "@/features/gallery/hooks/useScrollProgress";
import {
  initRiverfrontAssets,
  type RiverfrontAssets,
} from "@/features/gallery/lib/riverfrontAssets";
import { drawRiverfrontScene, getDawnSun } from "@/features/gallery/lib/riverfrontCanvas";

const REDUCED_MOTION_PROGRESS = 0.35;
// The track (.gal-track in gallery.css, 1040vh) scrolls through the photos in its first 620vh, then on past the last photo into the
// sunrise easter egg:
//   MOON_VH  the last photo drifts away, and the moon rises from behind the bridge, shines over it and sets behind it again;
//   DAWN_VH  the dawn, and the new sun rises from behind the bridge and turns out to be a letter.
// CARDS_END is the share of the scroll that the photos use.
const CARDS_VH = 620;
const MOON_VH = 220;
const DAWN_VH = 200;
const NIGHT_VH = MOON_VH + DAWN_VH;
const CARDS_END = (CARDS_VH - 100) / (CARDS_VH + NIGHT_VH - 100);
// The letter appears once the sun is up (dawn), and sinks back if you scroll back up (a little lower, so it doesn't flicker at the edge).
const SUN_UP = 0.82;
const SUN_DOWN = 0.7;
const CARD_COUNT = galleryItems.length;
const CARD_FOCUS_START = 0.04;
const CARD_FOCUS_END = 0.96;
const CARD_STEP =
  CARD_COUNT > 1 ? (CARD_FOCUS_END - CARD_FOCUS_START) / (CARD_COUNT - 1) : 1;
const CARD_SPACING = 620;
const FOCAL_Z = 220;
const MAX_PARALLAX_DEG = 3;
// The canvas is a soft painting: drawn at full phone resolution (3x) it looks the same and costs several times as much. If frames still
// come in slower than SLOW_MS on average over SLOW_FRAMES, its resolution steps down, to MIN_DPR at the lowest.
const MAX_DPR = 2;
const MAX_DPR_PHONE = 1.5;
const MIN_DPR = 0.75;
const SLOW_MS = 24;
const SLOW_FRAMES = 40;
const COARSE_POINTER = "(max-width: 768px), (pointer: coarse)";
// The cards' colours follow the sky in this many steps (each step restyles every card).
const THEME_STEPS = 48;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Splits the track's progress into the photos' (cardP) and, past the last photo, the moon's and the dawn's (each 0..1). */
function splitProgress(frame: StreetCruiseFrame): { cardP: number; moon: number; dawn: number } {
  if (frame.reducedMotion) return { cardP: frame.smoothP, moon: 0, dawn: 0 };
  // The moon starts as soon as the last photo is in focus, not when the photos' stretch of the scroll ends.
  const lastFocusP = CARD_FOCUS_END * CARDS_END;
  const pastVh = (Math.max(0, frame.smoothP - lastFocusP) / (1 - CARDS_END)) * NIGHT_VH;
  return {
    cardP: Math.min(1, frame.smoothP / CARDS_END),
    moon: clamp01(pastVh / MOON_VH),
    dawn: clamp01((pastVh - MOON_VH) / DAWN_VH),
  };
}

function applyCardThemeVariables(el: HTMLDivElement, themeT: number): void {
  const t = clamp01(themeT);

  const bgR = Math.round(lerp(255, 32, t));
  const bgG = Math.round(lerp(248, 20, t));
  const bgB = Math.round(lerp(252, 84, t));
  const bgA = lerp(0.93, 0.88, t);

  const borderR = 255;
  const borderG = Math.round(lerp(255, 94, t));
  const borderB = Math.round(lerp(255, 156, t));
  const borderA = lerp(0.92, 0.56, t);

  const textR = Math.round(lerp(27, 255, t));
  const textG = Math.round(lerp(20, 255, t));
  const textB = Math.round(lerp(100, 255, t));

  const subR = Math.round(lerp(27, 226, t));
  const subG = Math.round(lerp(20, 232, t));
  const subB = Math.round(lerp(100, 255, t));
  const subA = lerp(0.74, 0.82, t);

  const badgeBgR = Math.round(lerp(27, 255, t));
  const badgeBgG = Math.round(lerp(20, 94, t));
  const badgeBgB = Math.round(lerp(100, 156, t));
  const badgeBgA = lerp(0.9, 0.24, t);

  const badgeTextR = 255;
  const badgeTextG = Math.round(lerp(255, 229, t));
  const badgeTextB = Math.round(lerp(255, 241, t));

  const indexR = Math.round(lerp(27, 255, t));
  const indexG = Math.round(lerp(20, 226, t));
  const indexB = Math.round(lerp(100, 138, t));
  const indexA = lerp(0.72, 0.94, t);

  el.style.setProperty(
    "--card-bg",
    `rgba(${bgR}, ${bgG}, ${bgB}, ${bgA.toFixed(3)})`,
  );
  el.style.setProperty(
    "--card-border",
    `rgba(${borderR}, ${borderG}, ${borderB}, ${borderA.toFixed(3)})`,
  );
  el.style.setProperty("--card-text", `rgb(${textR}, ${textG}, ${textB})`);
  el.style.setProperty(
    "--card-subtext",
    `rgba(${subR}, ${subG}, ${subB}, ${subA.toFixed(3)})`,
  );
  el.style.setProperty(
    "--card-badge-bg",
    `rgba(${badgeBgR}, ${badgeBgG}, ${badgeBgB}, ${badgeBgA.toFixed(3)})`,
  );
  el.style.setProperty(
    "--card-badge-text",
    `rgb(${badgeTextR}, ${badgeTextG}, ${badgeTextB})`,
  );
  el.style.setProperty(
    "--card-index-color",
    `rgba(${indexR}, ${indexG}, ${indexB}, ${indexA.toFixed(3)})`,
  );
}

export interface StreetCruiseProps {
  /** Scroll container when embedded inside MainMenu's overlay instead of window. */
  scrollContainerRef?: RefObject<HTMLElement | null>;
}

/**
 * HackNITR 8.0 Scroll-Driven 3D Street Cruise Gallery with a 60fps HTML5 `<canvas>`
 * Indian Riverfront background, CSS 3D card corridor, telemetry HUD, and Snapmatic lightbox.
 */
export function StreetCruise({ scrollContainerRef }: StreetCruiseProps = {}) {
  const trackRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasMetricRef = useRef({ width: 0, height: 0, dpr: 1 });
  const qualityRef = useRef({ dpr: 0, phone: false, lastTime: 0, slowMs: 0, frames: 0, skipped: false });
  const themeStepRef = useRef(-1);
  const cardStylesRef = useRef<string[]>([]);
  const assetsRef = useRef<RiverfrontAssets | null>(null);
  const lastFrameRef = useRef<StreetCruiseFrame | null>(null);
  const tunnelCameraRef = useRef<HTMLDivElement | null>(null);
  const reducedStripRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const activeIndexRef = useRef(0);
  const lightboxTriggerRef = useRef<HTMLButtonElement | null>(null);
  const sunriseRef = useRef<HTMLDivElement | null>(null);
  const sunUpRef = useRef(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [sunUp, setSunUp] = useState(false);
  const [sunriseFrom, setSunriseFrom] = useState<DOMRect | null>(null);
  const [sunriseOpen, setSunriseOpen] = useState(false);
  const closeSunrise = useCallback(() => {
    flushSync(() => setSunriseOpen(false));
    // The envelope was taken away while its letter was up: focus goes back to the new one.
    sunriseRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, []);
  // Back closes the letter, not the whole gallery.
  useEffect(() => {
    if (!sunriseOpen) return;
    setNoteBack(closeSunrise);
    return () => setNoteBack(null);
  }, [sunriseOpen, closeSunrise]);

  const setCardRef = useCallback(
    (index: number, el: HTMLDivElement | null) => {
      cardRefs.current[index] = el;
    },
    [],
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotionPreference = () => {
      setIsReducedMotion(mediaQuery.matches);
    };

    syncMotionPreference();
    mediaQuery.addEventListener("change", syncMotionPreference);
    return () => mediaQuery.removeEventListener("change", syncMotionPreference);
  }, []);

  const renderCanvas = useCallback((frame: StreetCruiseFrame) => {
    const viewportEl = viewportRef.current;
    const canvasEl = canvasRef.current;
    if (!viewportEl || !canvasEl) return;

    const quality = qualityRef.current;
    if (!quality.dpr) {
      quality.phone = window.matchMedia(COARSE_POINTER).matches;
      quality.dpr = Math.min(window.devicePixelRatio || 1, quality.phone ? MAX_DPR_PHONE : MAX_DPR);
    }
    const dpr = quality.dpr;
    // Layout size, not getBoundingClientRect: that one changes every frame while the scene zooms in or out, and each change would
    // reallocate the canvas and make the picture shake.
    const w = Math.max(1, viewportEl.clientWidth);
    const h = Math.max(1, viewportEl.clientHeight);
    const metric = canvasMetricRef.current;

    if (metric.width !== w || metric.height !== h || metric.dpr !== dpr) {
      metric.width = w;
      metric.height = h;
      metric.dpr = dpr;
      canvasEl.width = Math.round(w * dpr);
      canvasEl.height = Math.round(h * dpr);
    }

    const ctx = canvasEl.getContext("2d");
    if (!ctx) return;

    const { cardP, moon, dawn } = splitProgress(frame);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRiverfrontScene({
      ctx,
      width: w,
      height: h,
      smoothP: cardP,
      moon,
      dawn,
      absVel: frame.absVel,
      smoothMX: frame.smoothMX,
      smoothMY: frame.smoothMY,
      timeSec: frame.timeSec,
      reducedMotion: frame.reducedMotion,
      assets: assetsRef.current,
    });
  }, []);

  useEffect(() => {
    let active = true;
    initRiverfrontAssets()
      .then((assets) => {
        if (!active) return;
        assetsRef.current = assets;
        if (lastFrameRef.current) {
          renderCanvas(lastFrameRef.current);
        }
      })
      .catch(() => {
        // Sky, sun, and reflective river still render if an image fails to load
      });
    return () => {
      active = false;
    };
  }, [renderCanvas]);

  const handleFrame = useCallback(
    (frame: StreetCruiseFrame) => {
      const viewportEl = viewportRef.current;
      if (!viewportEl) return;

      lastFrameRef.current = frame;
      const { signedVel, smoothMX, smoothMY, reducedMotion } = frame;
      const { cardP: smoothP, moon, dawn } = splitProgress(frame);

      // 1. Render the HTML5 <canvas> riverfront world: every frame while scrolling. On phones, every other frame while it only idles.
      const quality = qualityRef.current;
      const now = performance.now();
      const frameMs = now - quality.lastTime;
      quality.lastTime = now;
      if (frameMs < 250) { // longer gaps are a hidden tab, not a slow phone
        quality.slowMs += frameMs;
        quality.frames += 1;
        if (quality.frames >= SLOW_FRAMES) {
          if (quality.slowMs / quality.frames > SLOW_MS && quality.dpr > MIN_DPR) quality.dpr = Math.max(MIN_DPR, quality.dpr * 0.75);
          quality.slowMs = 0;
          quality.frames = 0;
        }
      }
      const idle = quality.phone && !reducedMotion && Math.abs(signedVel) < 0.00002;
      quality.skipped = idle && !quality.skipped;
      if (!quality.skipped) renderCanvas(frame);

      // 1b. Sunrise easter egg: keep the letter on the rising sun, and show it once the sun is up
      const sunriseEl = sunriseRef.current;
      if (sunriseEl && !reducedMotion) {
        const width = viewportEl.clientWidth;
        const height = viewportEl.clientHeight;
        const sun = getDawnSun(width, height, dawn, smoothMX, assetsRef.current);
        // Scrolling on into the gallery's outro pushes the whole scene up: the letter then slides down out of the sun's glow so it stays in view.
        const containerEl = dawn > 0 ? scrollContainerRef?.current : null;
        const hiddenTop = containerEl
          ? Math.max(0, containerEl.getBoundingClientRect().top - viewportEl.getBoundingClientRect().top)
          : 0;
        const letterY = Math.max(sun.y, hiddenTop + Math.max(110, height * 0.22));
        // Still below the horizon: leave it parked off screen.
        if (dawn > 0) sunriseEl.style.left = `${sun.x.toFixed(1)}px`;
        sunriseEl.style.top = dawn > 0 ? `${letterY.toFixed(1)}px` : "120%";
        if (dawn > 0) sunriseEl.style.width = `${(sun.r * 1.15).toFixed(1)}px`;
        const up = sunUpRef.current ? dawn > SUN_DOWN : dawn > SUN_UP;
        if (up !== sunUpRef.current) {
          sunUpRef.current = up;
          setSunUp(up);
        }
      }

      // 2. Automatically morph frosted-glass cards from Pearl sunset -> Night indigo
      const themeStep = Math.round(smoothstep(0.32, 0.72, smoothP) * THEME_STEPS);
      if (themeStep !== themeStepRef.current) {
        themeStepRef.current = themeStep;
        applyCardThemeVariables(viewportEl, themeStep / THEME_STEPS);
      }

      if (reducedMotion) {
        return;
      }

      // 4. Camera mouse-look rotation (±3deg)
      if (tunnelCameraRef.current) {
        const camYaw = smoothMX * MAX_PARALLAX_DEG;
        const camPitch = -smoothMY * MAX_PARALLAX_DEG;
        tunnelCameraRef.current.style.transform = `rotateX(${camPitch.toFixed(2)}deg) rotateY(${camYaw.toFixed(2)}deg)`;
      }

      // 5. Track active card closest to focal plane
      const closestIndex = Math.min(
        CARD_COUNT - 1,
        Math.max(0, Math.round((smoothP - CARD_FOCUS_START) / CARD_STEP)),
      );
      if (closestIndex !== activeIndexRef.current) {
        activeIndexRef.current = closestIndex;
        setActiveIndex(closestIndex);
      }

      // 6. Position all 10 cards along the 3D Z-axis corridor
      const clampedVel = Math.max(-0.012, Math.min(0.012, signedVel));

      for (let i = 0; i < CARD_COUNT; i += 1) {
        const cardEl = cardRefs.current[i];
        if (!cardEl) continue;

        const focusP = CARD_FOCUS_START + i * CARD_STEP;
        const zPx = FOCAL_Z + ((smoothP - focusP) / CARD_STEP) * CARD_SPACING;

        const scale = 0.82 + 0.2 * smoothstep(-1860, 280, zPx);
        const fadeIn = smoothstep(-2200, -1080, zPx);
        const fadeOut =
          i === CARD_COUNT - 1
            ? 1 - smoothstep(480, 760, zPx)
            : 1 - smoothstep(290, 620, zPx);
        // past the last photo (once the moon starts to rise), it drifts away into the night
        const nightFade = i === CARD_COUNT - 1 ? 1 - smoothstep(0, 0.15, moon) : 1;
        const opacity = fadeIn * fadeOut * nightFade;

        const laneSign = i % 2 === 0 ? -1 : 1;
        const spreadPx =
          zPx > FOCAL_Z ? smoothstep(FOCAL_Z, 660, zPx) * 155 * laneSign : 0;
        const bankRollDeg = clampedVel * 580 * laneSign;
        const bankYawDeg = clampedVel * 360 * laneSign;

        // Written straight to transform (its CSS custom properties would restyle everything inside the card), and only when it changed.
        const visible = opacity >= 0.015;
        const transform = visible
          ? `translate3d(calc(-50% + var(--lane-sign) * var(--lane-offset) + ${spreadPx.toFixed(1)}px), calc(-50% + var(--lane-y)), ${zPx.toFixed(1)}px) ` +
            `scale(${scale.toFixed(4)}) rotateY(calc(var(--lane-sign) * var(--card-yaw) + ${bankYawDeg.toFixed(2)}deg)) rotateZ(${bankRollDeg.toFixed(2)}deg)`
          : "";
        const styleKey = visible ? `${transform}|${opacity.toFixed(3)}` : "hidden";
        if (cardStylesRef.current[i] === styleKey) continue;
        cardStylesRef.current[i] = styleKey;

        if (!visible) {
          cardEl.style.visibility = "hidden";
          cardEl.style.pointerEvents = "none";
          cardEl.style.willChange = "auto"; // hidden cards give their GPU memory back
          continue;
        }
        cardEl.style.transform = transform;
        cardEl.style.opacity = opacity.toFixed(3);
        cardEl.style.zIndex = String(Math.round(1000 + zPx));
        cardEl.style.willChange = "transform, opacity";
        cardEl.style.pointerEvents = opacity > 0.2 && zPx < 360 ? "auto" : "none";
        cardEl.style.visibility = "visible";
      }
    },
    [renderCanvas, scrollContainerRef],
  );

  useScrollProgress({
    trackRef,
    stickyRef: viewportRef,
    scrollContainerRef,
    damping: 0.08,
    reducedMotionProgress: REDUCED_MOTION_PROGRESS,
    onFrame: handleFrame,
  });

  const handleOpenCard = useCallback(
    (index: number, triggerEl: HTMLButtonElement) => {
      lightboxTriggerRef.current = triggerEl;
      setLightboxIndex(index);
    },
    [],
  );

  const handleCloseLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  const handleSelectWaypoint = useCallback(
    (index: number) => {
      if (isReducedMotion) {
        const cardEl = cardRefs.current[index];
        cardEl?.scrollIntoView({
          behavior: "auto",
          inline: "center",
          block: "nearest",
        });
        activeIndexRef.current = index;
        setActiveIndex(index);
        return;
      }

      const trackEl = trackRef.current;
      if (!trackEl) return;

      const focusP = CARD_FOCUS_START + index * CARD_STEP;
      const trackRect = trackEl.getBoundingClientRect();
      const containerEl = scrollContainerRef?.current;

      if (containerEl) {
        const containerRect = containerEl.getBoundingClientRect();
        const stickyHeight =
          viewportRef.current?.getBoundingClientRect().height ??
          containerRect.height;
        const scrollableDistance = Math.max(1, trackRect.height - stickyHeight);
        const trackTopInContainer =
          containerEl.scrollTop + (trackRect.top - containerRect.top);
        containerEl.scrollTo({
          top: trackTopInContainer + focusP * CARDS_END * scrollableDistance,
          behavior: "smooth",
        });
        return;
      }

      const stickyHeight =
        viewportRef.current?.getBoundingClientRect().height ??
        window.innerHeight;
      const scrollableDistance = Math.max(1, trackRect.height - stickyHeight);
      const trackTopDoc = window.scrollY + trackRect.top;

      window.scrollTo({
        top: trackTopDoc + focusP * CARDS_END * scrollableDistance,
        behavior: "smooth",
      });
    },
    [isReducedMotion, scrollContainerRef],
  );

  const handleReducedStripScroll = useCallback(() => {
    const stripEl = reducedStripRef.current;
    if (!stripEl) return;

    // There is no moonlit night to scroll through here: the sunrise letter comes once the last frame is reached.
    if (stripEl.scrollLeft + stripEl.clientWidth >= stripEl.scrollWidth - 8) setSunUp(true);

    const stripCenter = stripEl.scrollLeft + stripEl.clientWidth / 2;
    let closest = 0;
    let minDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < CARD_COUNT; i += 1) {
      const cardEl = cardRefs.current[i];
      if (!cardEl) continue;
      const cardCenter = cardEl.offsetLeft + cardEl.offsetWidth / 2;
      const dist = Math.abs(cardCenter - stripCenter);
      if (dist < minDistance) {
        minDistance = dist;
        closest = i;
      }
    }

    if (closest !== activeIndexRef.current) {
      activeIndexRef.current = closest;
      setActiveIndex(closest);
    }
  }, []);

  // On a very wide screen the reduced-motion strip has nothing to scroll: every frame is already in view.
  useEffect(() => {
    const strip = reducedStripRef.current;
    if (!isReducedMotion || !strip) return;
    const watch = new ResizeObserver(handleReducedStripScroll);
    watch.observe(strip);
    return () => watch.disconnect();
  }, [isReducedMotion, handleReducedStripScroll]);

  return (
    <section
      id="street-cruise"
      ref={trackRef}
      aria-label="Street Cruise 3D riverfront gallery"
      className={isReducedMotion ? "gal-track-reduced" : "gal-track"}
    >
      <div ref={viewportRef} className="gal-viewport">
        <canvas
          ref={canvasRef}
          className="gal-riverfront-canvas"
          aria-hidden="true"
        />

        {isReducedMotion ? (
          <div
            ref={reducedStripRef}
            className="gal-reduced-strip"
            onScroll={handleReducedStripScroll}
            role="region"
            aria-label="Gallery frames"
          >
            {galleryItems.map((item, index) => (
              <GalleryCard
                key={item.id}
                item={item}
                index={index}
                isActive={index === activeIndex}
                isReducedMotion={true}
                onOpen={handleOpenCard}
                setCardRef={setCardRef}
              />
            ))}
          </div>
        ) : (
          <div className="gal-tunnel-perspective">
            <div ref={tunnelCameraRef} className="gal-tunnel-camera">
              {galleryItems.map((item, index) => (
                <GalleryCard
                  key={item.id}
                  item={item}
                  index={index}
                  isActive={index === activeIndex}
                  isReducedMotion={false}
                  onOpen={handleOpenCard}
                  setCardRef={setCardRef}
                />
              ))}
            </div>
          </div>
        )}

        <GalleryHud
          total={CARD_COUNT}
          activeIndex={activeIndex}
          onSelectWaypoint={handleSelectWaypoint}
        />

        {/* Sunrise easter egg: placed on the rising sun every frame (handleFrame); the letter pops out of it once it is up. */}
        <div ref={sunriseRef} className="gal-sunrise" style={isReducedMotion ? { top: "14%", width: 96 } : undefined}>
          {sunUp && !sunriseOpen && (
            <LetterButton
              className="gal-sunrise-letter"
              label="Open the letter from the sunrise"
              onOpen={async (rect) => {
                if (!(await unlock("sunrise"))) return;
                setSunriseFrom(rect);
                setSunriseOpen(true);
              }}
            />
          )}
        </div>
      </div>

      <CameraLightbox
        items={galleryItems}
        activeIndex={lightboxIndex}
        returnFocusRef={lightboxTriggerRef}
        scrollContainerRef={scrollContainerRef}
        onClose={handleCloseLightbox}
        onChangeIndex={setLightboxIndex}
      />

      {sunriseOpen && (
        <SunriseMessage
          from={sunriseFrom}
          scrollContainerRef={scrollContainerRef}
          onClose={closeSunrise}
        />
      )}
    </section>
  );
}
