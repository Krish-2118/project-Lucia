// The Contact phone's sounds, synthesised on the spot and kept quiet: a low double buzz as it lands, a soft two-note chime
// with the notification, and a faint tap when an app opens or closes. Each is timed to its CSS animation in contact-phone.css.
import { audio } from "@/lib/audio";

/** Two short low hums, like a phone vibrating on a table (matches ph-buzz: two 0.32s cycles). */
export function playBuzz() {
  const ac = audio();
  if (!ac) return;
  [0, 0.32].forEach((delay) => {
    const start = ac.currentTime + delay, end = start + 0.22;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.05, start + 0.02);
    gain.gain.setValueAtTime(0.05, end - 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    const filter = ac.createBiquadFilter(); // only the low rumble of the sawtooth survives
    filter.type = "lowpass";
    filter.frequency.value = 260;
    const osc = ac.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 140;
    osc.connect(filter).connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(end + 0.01);
  });
}

/** A soft rising two-note chime for the notification banner. */
export function playChime() {
  const ac = audio();
  if (!ac) return;
  [[1046.5, 0], [1568, 0.11]].forEach(([freq, delay]) => {
    const start = ac.currentTime + delay;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.035, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.6);
    const osc = ac.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + 0.62);
  });
}

/** A barely-there tap for opening and closing apps. */
export function playTap() {
  const ac = audio();
  if (!ac) return;
  const start = ac.currentTime;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.025, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1800, start);
  osc.frequency.exponentialRampToValueAtTime(900, start + 0.05);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + 0.06);
}
