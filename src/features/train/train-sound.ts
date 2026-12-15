// The metro's two sounds, synthesised on the spot: no audio files, no autoplay.
// Both run only from a click, so the browser's gesture rules are happy.

import { audio } from "@/lib/audio";

/** A short, low three-tone horn. Quiet enough to sit under everything else. */
export function playTrainHorn() {
  const ac = audio();
  if (!ac) return;
  const at = ac.currentTime;
  const bus = ac.createGain();
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1300, at);
  filter.Q.setValueAtTime(0.7, at);

  bus.gain.setValueAtTime(0.0001, at);
  bus.gain.exponentialRampToValueAtTime(0.055, at + 0.04);
  bus.gain.setValueAtTime(0.055, at + 0.55);
  bus.gain.exponentialRampToValueAtTime(0.0001, at + 0.95);
  bus.connect(filter).connect(ac.destination);

  // G, B-flat and D: a minor chord, because train horns are not polite.
  [196, 233.08, 311.13].forEach((freq, index) => {
    const osc = ac.createOscillator();
    osc.type = index === 2 ? "triangle" : "sawtooth";
    osc.frequency.setValueAtTime(freq, at);
    osc.detune.setValueAtTime(index === 0 ? -6 : index === 1 ? 5 : 0, at);
    const mix = ac.createGain();
    mix.gain.value = index === 2 ? 0.35 : 0.5;
    osc.connect(mix).connect(bus);
    osc.start(at);
    osc.stop(at + 1);
  });
}

/** The briefcase hitting the platform: a short filtered thump, not a musical note. */
export function playCaseThud() {
  const ac = audio();
  if (!ac) return;
  const at = ac.currentTime;
  const length = Math.max(1, Math.floor(ac.sampleRate * 0.14));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
  }
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(240, at);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.16, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
  source.connect(filter).connect(gain).connect(ac.destination);
  source.start(at);
}
