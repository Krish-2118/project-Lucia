"use client";

import { useBackClosesPopup } from "@/components/ui/useBackClosesPopup";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type AnimationEvent, type CSSProperties, type ReactNode, type Ref } from "react";
import { cdn } from "@/lib/cdn";
import styles from "./tracks.module.css";

const slideDuration = 7000;
const turnDuration = 720;

type Mission = {
  id: string;
  name: string;
  district: string;
  description: string;
  topics: string;
  briefing: {
    title: string;
    description: string;
    objectives: readonly string[];
  };
};

function subscribeToDistrictLinks(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

function subscribeToMotionPreference(update: () => void) {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  preference.addEventListener("change", update);
  return () => preference.removeEventListener("change", update);
}

function subscribeToPageVisibility(update: () => void) {
  document.addEventListener("visibilitychange", update);
  return () => document.removeEventListener("visibilitychange", update);
}

function districtNumber(index: number) {
  return String(index + 1).padStart(2, "0");
}

function MissionArtwork({ mission }: { mission: Mission }) {
  return (
    <Image
      src={cdn(`/tracks/${mission.id}-sunset.webp`, "f_avif,q_auto,c_limit,w_1600")} // one file per track for the cover and the photos: a third of the original's weight
      alt=""
      width={2172}
      height={724}
      loading="eager"
      unoptimized
    />
  );
}

function MagazineCover({ mission, index, cameraRef, onPanEnd }: {
  mission: Mission;
  index: number;
  cameraRef?: Ref<HTMLDivElement>;
  onPanEnd?: (event: AnimationEvent<HTMLDivElement>) => void;
}) {
  return (
    <figure className={styles.magazineCover} data-district={mission.id}>
      <div className={styles.slideLandscape} ref={cameraRef} onAnimationEnd={onPanEnd}>
        <MissionArtwork mission={mission} />
      </div>
      <figcaption className={styles.briefingCaption}>
        <span>Track {districtNumber(index)}</span>
        <strong>{mission.name}</strong>
      </figcaption>
    </figure>
  );
}

function MagazineArticle({ mission, children }: { mission: Mission; children: ReactNode }) {
  return (
    <div className={styles.magazineArticle}>
      <h3>{mission.briefing.title}</h3>
      <p className={styles.description}>{mission.description}</p>
      <div className={styles.magazinePhotos} aria-hidden="true">
        <span><MissionArtwork mission={mission} /></span>
        <span><MissionArtwork mission={mission} /></span>
        <span><MissionArtwork mission={mission} /></span>
      </div>
      <p className={styles.topics}>{mission.topics}</p>
      <div className={styles.slideActions}>{children}</div>
    </div>
  );
}

/** Selects a track and opens its briefing before the registration step. */
export function MissionSelect({
  missions,
  onRegister,
}: {
  missions: readonly Mission[];
  onRegister: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [stampImpact, setStampImpact] = useState(false);
  const [pageDirection, setPageDirection] = useState<-1 | 1>(1);
  const [districtChoice, setDistrictChoice] = useState<string | null>(null);
  const [playbackOverride, setPlaybackOverride] = useState<boolean | null>(null);
  const [stageVisible, setStageVisible] = useState(false);
  const [slideHasKeyboardFocus, setSlideHasKeyboardFocus] = useState(false);
  const [finishedPanId, setFinishedPanId] = useState<string | null>(null);
  const [pageAnnouncement, setPageAnnouncement] = useState("");
  const [pageTurn, setPageTurn] = useState<{ from: number; direction: -1 | 1; exitFrame: string } | null>(null);
  const linkedDistrict = useSyncExternalStore(
    subscribeToDistrictLinks,
    () => window.location.hash.slice(1),
    () => "",
  );
  const reducedMotion = useSyncExternalStore(
    subscribeToMotionPreference,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const pageVisible = useSyncExternalStore(
    subscribeToPageVisibility,
    () => !document.hidden,
    () => true,
  );
  const stage = useRef<HTMLDivElement>(null);
  const activeCamera = useRef<HTMLDivElement>(null);
  const briefing = useRef<HTMLDialogElement>(null);
  const queuedTrack = useRef<{ index: number; direction: -1 | 1 } | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const registration = useRef<HTMLButtonElement>(null);
  const activeIsSelected = activeMission !== null && activeMission.id === selectedId;
  const briefingIndex = activeMission ? missions.indexOf(activeMission) : -1;
  const slideIndex = Math.max(0, missions.findIndex((mission) => mission.id === (districtChoice ?? linkedDistrict)));
  const playing = playbackOverride ?? !reducedMotion;
  const cameraPlaying = playing && stageVisible && pageVisible && !slideHasKeyboardFocus && !activeMission && !pageTurn;

  const changeTrack = useCallback((index: number, direction: -1 | 1, announce = false) => {
    const mission = missions[index];
    if (!mission || index === slideIndex) return;
    const camera = activeCamera.current;
    const exitFrame = camera ? window.getComputedStyle(camera).transform : "none";
    camera?.style.setProperty("--camera-exit", exitFrame);
    setFinishedPanId(null);
    setPageTurn(stageVisible && !reducedMotion ? { from: slideIndex, direction, exitFrame } : null);
    setDistrictChoice(mission.id);
    setPageAnnouncement(announce ? `Track ${index + 1} of ${missions.length}. ${mission.name}.` : "");
  }, [missions, reducedMotion, slideIndex, stageVisible]);

  const finishPageTurn = useCallback(() => {
    const next = queuedTrack.current;
    queuedTrack.current = null;
    if (next && next.index !== slideIndex) {
      changeTrack(next.index, next.direction, true);
    } else {
      setPageTurn(null);
    }
  }, [changeTrack, slideIndex]);

  useEffect(() => subscribeToDistrictLinks(() => {
    queuedTrack.current = null;
    setPageTurn(null);
    setFinishedPanId(null);
    setPageAnnouncement("");
    setDistrictChoice(null);
  }), []);

  // Leaving Tracks takes its #link off the address, so it opens from the first track next time.
  useEffect(() => () => {
    const id = window.location.hash.slice(1);
    if (id === "mission-select" || missions.some((mission) => mission.id === id)) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
  }, [missions]);

  useEffect(() => {
    if (!stage.current || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      setStageVisible(entry.intersectionRatio >= .1);
    }, { threshold: .1 });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!cameraPlaying || missions.length < 2) return;
    if (!reducedMotion && finishedPanId !== missions[slideIndex].id) return;

    const timer = window.setTimeout(() => {
      changeTrack((slideIndex + 1) % missions.length, 1);
    }, reducedMotion ? slideDuration : 0);
    return () => window.clearTimeout(timer);
  }, [cameraPlaying, changeTrack, finishedPanId, missions, reducedMotion, slideIndex]);

  useEffect(() => {
    if (!pageTurn) return;
    const timer = window.setTimeout(finishPageTurn, reducedMotion ? 0 : turnDuration + 120);
    return () => window.clearTimeout(timer);
  }, [finishPageTurn, pageTurn, reducedMotion]);

  useEffect(() => {
    const dialog = briefing.current;

    if (activeMission && dialog && !dialog.open) {
      dialog.showModal();
      title.current?.focus({ preventScroll: true });
    }
  }, [activeMission]);

  useEffect(() => {
    if (selectedId) registration.current?.focus();
  }, [selectedId]);

  useBackClosesPopup(!!activeMission, () => briefing.current?.close());

  function openBriefing(mission: Mission, trigger: HTMLButtonElement) {
    opener.current = trigger;
    setStampImpact(false);
    setPageDirection(1);
    setActiveMission(mission);
  }

  function confirmMission(mission: Mission) {
    setStampImpact(true);
    setSelectedId(mission.id);
    chooseDistrict(mission.id);
  }

  function finishClosing() {
    setActiveMission(null);
    const trigger = opener.current;
    const fallback = document.getElementById(missions[slideIndex]?.id ?? "mission-select");
    (trigger?.closest("[inert]") ? fallback : trigger)?.focus({ preventScroll: true });
  }

  function turnPage(direction: -1 | 1) {
    const nextMission = missions[(briefingIndex + direction + missions.length) % missions.length];
    if (!nextMission) return;
    setStampImpact(false);
    setPageDirection(direction);
    setActiveMission(nextMission);
  }

  function chooseDistrict(districtId: string) {
    const index = missions.findIndex((mission) => mission.id === districtId);
    requestPage(index, index > slideIndex ? 1 : -1);
  }

  function requestPage(index: number, direction: -1 | 1) {
    if (pageTurn) {
      queuedTrack.current = index === slideIndex ? null : { index, direction };
      return;
    }
    changeTrack(index, direction, true);
  }

  return (
    <section aria-labelledby="mission-select" aria-roledescription="carousel">
      <div className={styles.boardHeader} data-track-motion="board">
        <div className={styles.boardHeading}>
          <h2 id="mission-select" className={styles.boardTitle} tabIndex={-1}>Mission select</h2>
          <button
            className={styles.playback}
            type="button"
            onClick={() => setPlaybackOverride(!playing)}
          >
            <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
            {playing ? "Pause slides" : "Play slides"}
          </button>
        </div>
        <div role="group" aria-label="Choose a track">
          <ul className={styles.districts}>
            {missions.map((mission, index) => (
              <li key={mission.id}>
                <button
                  type="button"
                  id={mission.id}
                  className={styles.districtButton}
                  aria-label={`${districtNumber(index)} ${mission.name}`}
                  aria-controls={`mission-slide-${mission.id}`}
                  aria-pressed={slideIndex === index}
                  onClick={() => chooseDistrict(mission.id)}
                >
                  <span className={styles.districtNumber} aria-hidden="true">{districtNumber(index)}</span>
                  <span>{mission.district}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="sr-only" role="status">{pageAnnouncement || (!playing ? missions[slideIndex]?.name : "")}</p>
      <div
        className={styles.slideStage}
        id="mission-spread"
        ref={stage}
        data-camera-playing={cameraPlaying || undefined}
        data-turning={pageTurn?.direction}
        style={{
          "--slide-duration": `${slideDuration}ms`,
          "--turn-duration": `${turnDuration}ms`,
        } as CSSProperties}
      >
        {missions.map((mission, index) => {
          const isActive = index === slideIndex;
          const isSelected = selectedId === mission.id;
          const selectionLabel = `${mission.id}-selection`;

          return (
            <article
              className={styles.slide}
              key={mission.id}
              id={`mission-slide-${mission.id}`}
              aria-label={`${mission.name}, ${index + 1} of ${missions.length}`}
              aria-roledescription="slide"
              aria-hidden={!isActive}
              inert={!isActive || Boolean(pageTurn)}
              data-active={isActive || undefined}
              data-departing={index === pageTurn?.from || undefined}
              data-selected={isSelected ? "true" : undefined}
              data-district={mission.id}
            >
              <MagazineCover
                mission={mission}
                index={index}
                cameraRef={isActive ? activeCamera : undefined}
                onPanEnd={(event) => {
                  if (!isActive || event.target !== event.currentTarget) return;
                  event.currentTarget.style.removeProperty("--camera-exit");
                  setFinishedPanId(mission.id);
                }}
              />
              <MagazineArticle mission={mission}>
                  <button
                    type="button"
                    className={styles.action}
                    aria-haspopup="dialog"
                    aria-label={`View briefing for ${mission.name}`}
                    aria-describedby={isSelected ? selectionLabel : undefined}
                    onFocus={(event) => setSlideHasKeyboardFocus(event.currentTarget.matches(":focus-visible"))}
                    onBlur={() => setSlideHasKeyboardFocus(false)}
                    onClick={(event) => openBriefing(mission, event.currentTarget)}
                  >
                    View briefing <span aria-hidden="true">→</span>
                  </button>
                  {isSelected && (
                    <span className={styles.selectedMark} id={selectionLabel}>Selected mission</span>
                  )}
              </MagazineArticle>
            </article>
          );
        })}
        {pageTurn && (
          <div
            className={styles.turningSheet}
            data-direction={pageTurn.direction}
            key={`${pageTurn.from}-${slideIndex}`}
            aria-hidden="true"
            style={{ "--turn-exit-frame": pageTurn.exitFrame } as CSSProperties}
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget) finishPageTurn();
            }}
          >
            <div className={styles.turnFront}>
              {pageTurn.direction === 1 ? (
                <MagazineArticle mission={missions[pageTurn.from]}>
                  <span className={styles.action}>View briefing <span>→</span></span>
                </MagazineArticle>
              ) : (
                <MagazineCover mission={missions[pageTurn.from]} index={pageTurn.from} />
              )}
            </div>
            <div className={styles.turnBack}>
              {pageTurn.direction === 1 ? (
                <MagazineCover mission={missions[slideIndex]} index={slideIndex} />
              ) : (
                <MagazineArticle mission={missions[slideIndex]}>
                  <span className={styles.action}>View briefing <span>→</span></span>
                </MagazineArticle>
              )}
            </div>
          </div>
        )}
      </div>
      {missions.length > 1 && (
        <div
          className={styles.magazineControls}
          role="group"
          aria-label="Magazine pages"
          onFocus={(event) => setSlideHasKeyboardFocus(event.target.matches(":focus-visible"))}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setSlideHasKeyboardFocus(false);
          }}
        >
          <button
            type="button"
            aria-controls="mission-spread"
            onClick={() => requestPage((slideIndex - 1 + missions.length) % missions.length, -1)}
          >
            <span aria-hidden="true">←</span> Previous page
          </button>
          <button
            type="button"
            aria-controls="mission-spread"
            onClick={() => requestPage((slideIndex + 1) % missions.length, 1)}
          >
            Next page <span aria-hidden="true">→</span>
          </button>
        </div>
      )}

      <dialog
        className={styles.briefing}
        id="mission-magazine"
        ref={briefing}
        aria-labelledby="mission-briefing-title"
        onClose={finishClosing}
      >
        {activeMission && (
          <div className={styles.briefingSpread} data-page-direction={pageDirection}>
            <button
              type="button"
              className={styles.briefingClose}
              onClick={() => briefing.current?.close()}
            >
              Close <span aria-hidden="true">×</span>
            </button>
            <figure className={styles.briefingArt} data-district={activeMission.id} key={activeMission.id}>
              <MissionArtwork mission={activeMission} />
              <figcaption className={styles.briefingCaption}>
                <span>Track {districtNumber(briefingIndex)}</span>
                <strong>{activeMission.name}</strong>
              </figcaption>
            </figure>
            <div className={styles.briefingPaper}>
              <div className={styles.briefingPager} role="group" aria-label="Browse tracks">
                <button type="button" onClick={() => turnPage(-1)}>
                  <span aria-hidden="true">←</span> Previous page
                </button>
                <span role="status">
                  <span aria-hidden="true">{districtNumber(briefingIndex)} / {String(missions.length).padStart(2, "0")}</span>
                  <span className="sr-only">Track {briefingIndex + 1} of {missions.length}. {activeMission.name}.</span>
                </span>
                <button type="button" onClick={() => turnPage(1)}>
                  Next page <span aria-hidden="true">→</span>
                </button>
              </div>
              <div className={styles.briefingBody} key={activeMission.id}>
                <h2 id="mission-briefing-title" ref={title} tabIndex={-1}>
                  {activeMission.briefing.title}
                </h2>
                <p>{activeMission.briefing.description}</p>
                <div className={styles.briefingPhotos} aria-hidden="true">
                  <MissionArtwork mission={activeMission} />
                  <MissionArtwork mission={activeMission} />
                </div>
                <div className={styles.objectives}>
                  <h3>Suggested objectives</h3>
                  <ol>
                    {activeMission.briefing.objectives.map((objective) => (
                      <li key={objective}>{objective}</li>
                    ))}
                  </ol>
                </div>
                <p className={styles.briefingNote}>Official challenge briefs are coming soon.</p>
                <div className={styles.briefingActions}>
                  <div className={styles.briefingStatus} role="status">
                    {activeIsSelected && (
                      <span className={styles.missionStamp} data-impact={stampImpact || undefined}>
                        Mission selected
                      </span>
                    )}
                  </div>
                  {activeIsSelected ? (
                    <button type="button" className={styles.action} onClick={() => { briefing.current?.close(); onRegister(); }} ref={registration}>
                      Continue to registration <span aria-hidden="true">→</span>
                    </button>
                  ) : (
                    <button type="button" className={styles.action} onClick={() => confirmMission(activeMission)}>
                      Select mission <span aria-hidden="true">→</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
