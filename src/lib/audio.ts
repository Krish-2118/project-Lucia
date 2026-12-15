// One shared AudioContext for the site's small synthesised sounds (no audio files, no autoplay: every sound starts from a click).
let context: AudioContext | null = null;

/** The running context, or null where audio is unavailable or blocked. Sound is a garnish: failures stay silent. */
export function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const Ctor =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!context || context.state === "closed") context = new Ctor();
    if (context.state === "suspended") void context.resume();
    return context;
  } catch {
    return null;
  }
}
