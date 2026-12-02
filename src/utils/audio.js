import thunderUrl from '../assets/thunder.ogg';

let ctx = null, muted = false, last = 0;
let thunderAudio = null, lastThunder = -Infinity, thunderStopTimer = 0;
const ensure = () => {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};
export const unlockAudio = () => ensure();
export const setMuted = v => { muted = v; if (v) thunderAudio?.pause(); };
export const isMuted = () => muted;

function playThunder() {
  if (muted || performance.now() - lastThunder < 6000) return null;
  lastThunder = performance.now();
  thunderAudio ??= new Audio(thunderUrl);
  thunderAudio.volume = .45;
  thunderAudio.pause();
  thunderAudio.currentTime = 0;
  const playback = thunderAudio.play();
  clearTimeout(thunderStopTimer);
  thunderStopTimer = setTimeout(() => { thunderAudio.pause(); thunderAudio.currentTime = 0; }, 5200);
  return playback;
}

export function tone({ frequency = 440, duration = .15, type = 'sine', volume = .08, slide = 0 }) {
  if (muted) return;
  const now = performance.now();
  if (now - last < 40) return; // avoid a wall of overlapping beeps at high sim speed
  last = now;
  try {
    const c = ensure(), o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(frequency, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, frequency + slide), c.currentTime + duration);
    g.gain.setValueAtTime(volume, c.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, c.currentTime + duration);
    o.connect(g).connect(c.destination);
    o.start(); o.stop(c.currentTime + duration);
  } catch (e) {}
}

export const sfx = {
  select: () => tone({ frequency: 620, duration: .08, type: 'triangle' }),
  spawn: () => tone({ frequency: 520, duration: .12, type: 'triangle', slide: 180 }),
  magic: () => tone({ frequency: 760, duration: .22, slide: 420 }),
  disaster: () => tone({ frequency: 130, duration: .35, type: 'sawtooth', volume: .12, slide: -70 }),
  thunder: playThunder,
  battle: () => tone({ frequency: 220, duration: .18, type: 'square', volume: .09, slide: -90 }),
  build: () => tone({ frequency: 360, duration: .12, type: 'triangle', slide: 120 }),
  save: () => tone({ frequency: 880, duration: .1, type: 'sine', slide: 200 })
};
