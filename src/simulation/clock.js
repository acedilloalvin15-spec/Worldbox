export const DAY_TICKS = 1200;

// tick 0 starts at dawn. light: 0 = midnight, 1 = noon.
export function dayInfo(tick, frac = 0) {
  const t = tick + frac + 300;
  const phase = (t % DAY_TICKS) / DAY_TICKS;
  const light = .5 + .5 * Math.sin(2 * Math.PI * (phase - .25));
  const day = Math.floor(t / DAY_TICKS) + 1;
  let label = 'Day', icon = '☀️';
  if (light < .18) { label = 'Night'; icon = '🌙'; }
  else if (light < .6) { label = phase < .5 ? 'Dawn' : 'Dusk'; icon = phase < .5 ? '🌅' : '🌇'; }
  return { day, phase, light, label, icon };
}
