// Visual effects carry maxLife so the renderer can animate them smoothly (0..1 progress).
export function pushEffect(effects, type, x, y, life = 16, extra = {}) {
  const e = { type, x, y, life, maxLife: life, seed: Math.random() * 1000, ...extra };
  effects.push(e);
  return e;
}

// Newest first. (The old code pushed to the end but displayed the first 80 entries,
// and trimmed from the end, so the log froze on the oldest events.)
export function logEvent(history, world, text, tone = 'good') {
  history.unshift({ tick: world.tick, text, tone });
  if (history.length > 160) history.length = 160;
}
