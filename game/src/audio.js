// Tiny WebAudio synth: every sound is generated, no audio files, no network.
// Sounds only start after a user gesture (browser policy); M mutes.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  draw() { tone(520, 0.09, 'triangle', 0.05, 760); },
  play() { tone(340, 0.12, 'triangle', 0.1, 520); tone(680, 0.1, 'sine', 0.06, null, 0.05); },
  hit() { tone(160, 0.18, 'sawtooth', 0.1, 70); },
  pierce() { tone(980, 0.16, 'square', 0.05, 240); },
  shield() { tone(440, 0.16, 'sine', 0.09, 660); },
  heal() { tone(523, 0.22, 'sine', 0.08); tone(784, 0.26, 'sine', 0.08, null, 0.09); },
  resonance() { tone(659, 0.2, 'triangle', 0.1); tone(988, 0.3, 'triangle', 0.1, null, 0.08); },
  denied() { tone(180, 0.12, 'square', 0.05, 140); },
  turn() { tone(392, 0.14, 'triangle', 0.07, 587); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.1, null, i * 0.15)); },
};
