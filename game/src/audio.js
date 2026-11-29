// audio.js — tiny WebAudio synth for placement clicks, snaps, splashes and
// the win fanfare. No audio files, no network. Starts on first user gesture.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function blip(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t = ac.currentTime;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  place() { blip(520, 0.07, 'triangle', 0.1); },
  pin() { blip(760, 0.06, 'square', 0.06); },
  snap() { blip(180, 0.16, 'sawtooth', 0.14, -120); blip(90, 0.2, 'triangle', 0.12, -40); },
  splash() { blip(300, 0.25, 'sine', 0.1, -180); },
  erase() { blip(240, 0.08, 'square', 0.06, -80); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'triangle', 0.12), i * 110));
  },
};
