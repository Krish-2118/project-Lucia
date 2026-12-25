"use client";

import { Arrow } from "@/components/ui/Arrow";
import { useBackClosesPopup } from "@/components/ui/useBackClosesPopup";
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { WantedPopup } from "@/features/easter-eggs/WantedPopup";
import { WantedStars } from "@/features/easter-eggs/WantedStars";
import { CrashReport } from "@/features/easter-eggs/CrashReport";
import { FloatingLetter } from "@/components/ui/FloatingLetter";
import { unlock } from "@/features/hunt/hunt";
import { addStar, resetStars, setWanted, useWantedStars } from "@/features/easter-eggs/wanted";
import { HACKNITR_NAV, SPONSORS, TIER_METADATA, getSponsorsByTier } from "../data/sponsors";
import { HackNitrHeader } from "../components/city/HackNitrHeader";
import { AnimatedClouds } from "../components/city/AnimatedClouds";
import { AnimatedBirds } from "../components/city/AnimatedBirds";
import { AnimatedHelicopter } from "../components/city/AnimatedHelicopter";
import { CityWindowsOverlay } from "../components/city/CityWindowsOverlay";
import { AnimatedWaterfront } from "../components/city/AnimatedWaterfront";
import { AnimatedPalms } from "../components/city/AnimatedPalms";
import { CityBillboard, SponsorArtwork } from "../components/city/CityBillboard";
import "../styles/viceCitySunset.css";

export interface SponsorsPageProps {
  /** Provided when launched from MainMenu overlay; omitted on standalone /sponsors route */
  onClose?: () => void;
}

export const SponsorsPage: React.FC<SponsorsPageProps> = ({ onClose }) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);

  // When rendered inside MainMenu's overlay, lock underlying document scroll
  // so scrolling the Sponsors city never rewinds the Home Intro timeline.
  useEffect(() => {
    if (!onClose) return;
    const htmlEl = document.documentElement;
    if (document.querySelector(".opening:not(.done)")) {
      window.scrollTo({ top: htmlEl.scrollHeight, behavior: "instant" });
    }

    const prevOverflowY = htmlEl.style.overflowY;
    htmlEl.style.setProperty("overflow-y", "hidden");

    return () => {
      htmlEl.style.setProperty("overflow-y", prevOverflowY);
      // Back to the intro's end, wherever that is now: a resize moves it.
      window.scrollTo({ top: htmlEl.scrollHeight, behavior: "instant" });
    };
  }, [onClose]);

  const { scrollYProgress } = useScroll({
    container: onClose ? scrollContainerRef : undefined,
    target: heroRef,
    offset: ["start start", "end start"],
  });

  // Multi-depth scroll parallax: clouds slowest, skyline subtle, foreground palms faster
  const cloudsY = useTransform(scrollYProgress, [0, 1], ["0%", "10%"]);
  const skylineY = useTransform(scrollYProgress, [0, 1], ["0%", "4%"]);
  const palmsY = useTransform(scrollYProgress, [0, 1], ["0%", "-7%"]);
  const heroTitleY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);

  // Hidden wanted level: first tap damages the helicopter, second sends it down.
  const stars = useWantedStars();
  const [busted, setBusted] = useState(false);
  const [heliHits, setHeliHits] = useState(0);
  const heliHitsRef = useRef(0);
  const [crashed, setCrashed] = useState(false);
  const [gone, setGone] = useState(false);
  const [report, setReport] = useState<{ from: DOMRect } | null>(null);
  // Where the Herald's letter floats over the wreck, in skyline-stage pixels, until it is clicked.
  const [letter, setLetter] = useState<{ x: number; y: number } | null>(null);
  const [crashCount, setCrashCount] = useState(0);
  useBackClosesPopup(!!report, () => setReport(null));
  const regrowTimer = useRef<ReturnType<typeof setTimeout> | 0>(0);
  const reportTimer = useRef<ReturnType<typeof setTimeout> | 0>(0);
  useEffect(
    () => () => {
      if (regrowTimer.current) clearTimeout(regrowTimer.current);
      if (reportTimer.current) clearTimeout(reportTimer.current);
    },
    [],
  );
  // Leaving or reloading mid-crash loses the popup that would clear the five stars, so clear them here.
  useEffect(() => {
    if (!busted) return;
    window.addEventListener("pagehide", resetStars); // a reload or closed tab skips React's cleanup
    return () => {
      window.removeEventListener("pagehide", resetStars);
      resetStars();
    };
  }, [busted]);
  const hitHelicopter = () => {
    if (heliHitsRef.current >= 2) return;
    heliHitsRef.current += 1;
    const hits = heliHitsRef.current;
    setHeliHits(hits);
    if (hits === 1) {
      addStar();
      return;
    }
    // Second hit: five stars immediately, then the scripted crash (AnimatedHelicopter).
    setWanted(5);
    setBusted(true);
    setCrashCount((count) => count + 1);
    setCrashed(true);
  };

  // Exactly the coconut on the menu (CoconutPalm): 300ms after the wreck comes to rest the letter springs
  // up out of it and floats, the wreck staying put underneath. Clicking the letter opens the Herald and the
  // wreck shrinks away; the helicopter comes back 1400ms later, hidden behind the page.
  const wreckSettled = (wreck: DOMRect) => {
    const stage = heroRef.current?.getBoundingClientRect();
    if (reportTimer.current) clearTimeout(reportTimer.current);
    reportTimer.current = setTimeout(() => {
      reportTimer.current = 0;
      if (!stage) return;
      // The letter's spring-up (letter-emerge) starts 34% of its width left of it and 215% of its height
      // below, so put it where that start lands on the wreck, as the coconut's lands on the cracked halves.
      const w = Math.min(56, Math.max(38, innerWidth * 0.036));
      setLetter({
        x: wreck.left + wreck.width / 2 - stage.left + 0.34 * w,
        y: wreck.top + wreck.height / 2 - stage.top - 2.15 * w * (84 / 120),
      });
    }, 300);
  };

  const openLetter = async (from: DOMRect) => {
    if (!(await unlock("helicopter"))) return; // the letter stays over the wreck
    setLetter(null);
    setReport({ from });
    setGone(true);
    if (regrowTimer.current) clearTimeout(regrowTimer.current);
    regrowTimer.current = setTimeout(() => {
      regrowTimer.current = 0;
      setCrashed(false);
      setGone(false);
      setHeliHits(0);
      heliHitsRef.current = 0;
    }, 1400);
  };

  const content = (
    <div className={`vc-app ${onClose ? "vc-app--overlay" : "vc-app--route"}`}>
      <HackNitrHeader onClose={onClose} />
      {!busted && <WantedStars stars={stars} />}

      <main>
        {/* ================================================================
            FULL-SCALE ANIMATED VICE CITY SUNSET SKYLINE (EXACT REFERENCE)
            ================================================================ */}
        <section
          id="city-skyline"
          ref={heroRef}
          className="vc-skyline-stage"
          aria-labelledby="our-sponsors-title"
        >
          {/* Layer 0 + 1: Slow parallax sunset clouds */}
          <motion.div className="vc-layer-sky" style={{ y: cloudsY }}>
            <AnimatedClouds />
          </motion.div>

          {/* Layer 2: Independent flying helicopter & curved-flight bird flocks */}
          <AnimatedBirds />
          <AnimatedHelicopter onHit={hitHelicopter} onSettle={wreckSettled} hits={heliHits} crashed={crashed} gone={gone} />
          {letter && (
            <FloatingLetter
              style={{ left: letter.x, top: letter.y, width: "clamp(38px, 3.6vw, 56px)", zIndex: 20 }}
              onOpen={openLetter}
            />
          )}

          {/* Layer 4 & 5: Cleaned cityscape plate + window lights + 22 sponsor billboards */}
          <motion.div className="vc-layer-city" style={{ y: skylineY }}>
            <Image
              src="/sponsors/vice-city-plate.jpg"
              alt="HackNITR 8.0 Vice City sunset skyline covered with sponsor billboards"
              width={1024}
              height={576}
              priority
              className="vc-city-plate"
            />
            <CityWindowsOverlay />

            <div className="vc-billboards-canvas">
              {SPONSORS.map((sponsor, idx) => (
                <CityBillboard
                  key={sponsor.id}
                  sponsor={sponsor}
                  flickerDelay={`${(idx * 0.45) % 6}s`}
                />
              ))}
            </div>

            {/* Layer 6: Shimmering waterfront reflections */}
            <AnimatedWaterfront />
          </motion.div>

          {/* Layer 7: Foreground palm leaves moving faster on scroll */}
          <motion.div className="vc-layer-palms" style={{ y: palmsY }}>
            <AnimatedPalms />
          </motion.div>

          {/* Layer 8: Reference Center Typography ("OUR SPONSORS") */}
          <motion.div className="vc-hero-heading-wrap" style={{ y: heroTitleY }}>
            <span className="vc-hero-kicker">OUR</span>
            <h1 id="our-sponsors-title" className="vc-hero-main">
              SPONSORS
            </h1>
            <div className="vc-hero-brush" aria-hidden="true" />
            <p className="vc-hero-sub">POWERING INNOVATION. TOGETHER.</p>
          </motion.div>

          {/* Subtle scroll prompt */}
          <a href="#tier-title" className="vc-scroll-cue">
            <span>MEET THE SPONSORS</span>
            <Arrow direction="down" className="vc-scroll-chev" />
          </a>
        </section>

        {/* ================================================================
            EXPLORABLE SPONSOR DISTRICTS (SCROLL REVEAL BY TIER)
            ================================================================ */}
        <div className="vc-districts-flow">
          {TIER_METADATA.map((tierMeta) => {
            const tierSponsors = getSponsorsByTier(tierMeta.id);
            if (tierSponsors.length === 0) return null;

            return (
              <section
                key={tierMeta.id}
                id={`tier-${tierMeta.id}`}
                className={`vc-tier-section vc-tier-section--${tierMeta.id}`}
                aria-labelledby={`heading-${tierMeta.id}`}
              >
                <motion.header
                  className="vc-tier-header"
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  <h2 id={`heading-${tierMeta.id}`} className="vc-tier-title">
                    {tierMeta.title}
                  </h2>
                </motion.header>

                <div className={`vc-tier-billboards vc-tier-billboards--${tierMeta.id}`}>
                  {tierSponsors.map((sponsor, idx) => {
                    const hasUrl = Boolean(sponsor.websiteUrl);
                    const CardTag = hasUrl ? motion.a : motion.div;
                    return (
                      <CardTag
                        key={sponsor.id}
                        {...(hasUrl
                          ? {
                              href: sponsor.websiteUrl,
                              target: "_blank",
                              rel: "noopener noreferrer",
                            }
                          : {})}
                        className={`vc-showcase-billboard vc-showcase-billboard--${tierMeta.id}`}
                        initial={{ opacity: 0, y: 28 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{
                          duration: 0.55,
                          delay: idx * 0.06,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        <div className="vc-showcase-palm-art" aria-hidden="true" />
                        <div className="vc-showcase-logo-wrap">
                          <SponsorArtwork sponsor={sponsor} variant="showcase" />
                        </div>

                        <div className="vc-showcase-bottom">
                          <span className="vc-showcase-name">{sponsor.name}</span>
                          {hasUrl && <span className="vc-showcase-visit">VISIT <Arrow direction="up-right" /></span>}
                        </div>
                      </CardTag>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* Final Become a Sponsor Banner */}
          <section id="become-sponsor" className="vc-partner-cta-section">
            <motion.div
              className="vc-partner-marquee"
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            >
              <h2 className="vc-cta-heading">PUT YOUR BRAND ON THE SKYLINE</h2>
              <p className="vc-cta-copy">
                Join the organizations backing 1,000+ builders at HackNITR 8.0.
              </p>
              <div className="vc-cta-row">
                <a
                  href={`mailto:${HACKNITR_NAV.contactEmail}?subject=HackNITR%208.0%20Sponsorship`}
                  className="vc-cta-primary"
                >
                  PARTNER WITH US <Arrow />
                </a>
                <a href="#city-skyline" className="vc-cta-secondary">
                  BACK TO SKYLINE <Arrow direction="up" />
                </a>
              </div>
            </motion.div>
          </section>
        </div>
      </main>
      {busted && (
        <WantedPopup
          onDone={() => {
            // Only the stars: the wreck stays until its letter is opened (openLetter).
            setBusted(false);
            resetStars();
          }}
        />
      )}
      {report && <CrashReport incident={crashCount} from={report.from} onClose={() => setReport(null)} />}
    </div>
  );

  if (onClose) {
    return (
      <div
        ref={scrollContainerRef}
        className="vc-overlay-scroll"
        role="region"
        aria-label="HackNITR 8.0 Sponsors City"
      >
        {content}
      </div>
    );
  }

  return content;
};
