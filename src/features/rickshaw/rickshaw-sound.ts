// The auto's two short horn blasts, synthesised on the spot: no audio files, no autoplay.
// It only ever runs from a tap, so the browser's gesture rules are happy.

import { audio } from "@/lib/audio";

/** The classic two-beep auto horn. Quiet enough to sit under everything else. */
export function playRickshawHorn() {
  const ac = audio();
  if (!ac) return;
  const at = ac.currentTime;

  // Two beeps, the second a touch higher: a tiny "peep-peep".
  [0, 0.16].forEach((delay, index) => {
    const start = at + delay;
    const end = start + 0.1;
    const bus = ac.createGain();
    bus.gain.setValueAtTime(0.0001, start);
    bus.gain.exponentialRampToValueAtTime(index ? 0.034 : 0.042, start + 0.012);
    bus.gain.setValueAtTime(index ? 0.034 : 0.042, end - 0.025);
    bus.gain.exponentialRampToValueAtTime(0.0001, end);
    bus.connect(ac.destination);

    [660, 880].forEach((freq, voice) => {
      const osc = ac.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq + index * 20, start);
      osc.frequency.setValueAtTime(freq + index * 20, end - 0.02);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94 + index * 20, end);
      const mix = ac.createGain();
      mix.gain.value = voice ? 0.45 : 0.7;
      osc.connect(mix).connect(bus);
      osc.start(start);
      osc.stop(end + 0.01);
    });
  });
}
