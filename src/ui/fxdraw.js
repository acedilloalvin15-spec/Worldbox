import { TILE_SIZE as TS } from '../simulation/world.js';
import { pxLine, pxRing, pxEllipse, pxGlow, pxStamp, rgba } from './pixfx.js';

const TAU = Math.PI * 2;
const rnd = (s, i) => { const v = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
// 0..1 progress of an effect, smoothed by the fraction of the current tick
const prog = (e, a) => Math.min(1, Math.max(0, (e.maxLife - e.life + a) / e.maxLife));

// thick polyline centred on its points
function path(c, pts, w) { const o = w >> 1; for (let i = 1; i < pts.length; i++) pxLine(c, pts[i - 1][0] - o, pts[i - 1][1] - o, pts[i][0] - o, pts[i][1] - o, w); }
// drifting specks inside a disc, rising by `rise`
function motes(c, e, p, x, y, r, n, color, rise, size = 2) {
  for (let i = 0; i < n; i++) {
    const a = rnd(e.seed, i) * TAU, d = Math.sqrt(rnd(e.seed, i + 40)) * r, t = (p * 1.4 + rnd(e.seed, i + 80)) % 1;
    c.fillStyle = color(1 - Math.abs(t * 2 - 1));
    c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * .7 - t * rise), size, size);
  }
}
const ring = (c, x, y, r, rgb, a, w = 1) => { c.fillStyle = rgba(rgb, a); pxRing(c, x, y, r, w); };

const METEOR = { rows: ['..ooo..', '.oyyyo.', 'oywwwyo', 'oywwwyo', 'oywwwyo', '.oyyyo.', '..ooo..'], pal: { o: '#ff7a1f', y: '#ffb83a', w: '#fff3b0' } };

const FX = {
  lightning(c, e, p, x, y, time) {
    const a = (1 - p) * (.75 + .25 * Math.sin(time * .06)), top = y - 320, pts = [[x + 16, top]];
    for (let i = 1; i <= 14; i++) { const t = i / 14; pts.push([x + (rnd(e.seed, i) - .5) * 34 * (1 - t), top + (y - top) * t]); }
    pts.push([x, y]);
    c.fillStyle = rgba('255,230,120', .4 * a); path(c, pts, 5);
    c.fillStyle = rgba('255,255,255', a); path(c, pts, 2);
    pxGlow(c, x, y, TS * 3, '255,240,160', .8 * a);
  },
  meteor(c, e, p, x, y) {
    const r = (e.r || 8) * TS;
    if (p < .15) {
      const t = p / .15, sx = x - 220, sy = y - 420, mx = sx + (x - sx) * t, my = sy + (y - sy) * t;
      c.fillStyle = rgba('255,150,50', .6); path(c, [[mx - (x - sx) * .3, my - (y - sy) * .3], [mx, my]], 5);
      c.fillStyle = rgba('255,215,120', .8); path(c, [[mx - (x - sx) * .15, my - (y - sy) * .15], [mx, my]], 3);
      pxStamp(c, METEOR.rows, METEOR.pal, mx - 3, my - 3); return;
    }
    const t = (p - .15) / .85, ease = 1 - Math.pow(1 - t, 3);
    pxGlow(c, x, y, r * (.6 + ease * .6), '255,120,40', .9 * (1 - t));
    ring(c, x, y, r * ease, '255,205,130', .95 * (1 - t), t < .5 ? 3 : 2);
    for (let i = 0; i < 26; i++) {
      const a = rnd(e.seed, i) * TAU, d = r * ease * (.4 + rnd(e.seed, i + 50) * .8);
      c.fillStyle = rgba(`255,${120 + ((rnd(e.seed, i + 9) * 100) | 0)},40`, 1 - t);
      c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d - t * 24), 3, 3);
    }
  },
  fireball(c, e, p, x, y) {
    const r = (e.r || 4) * TS, ease = 1 - Math.pow(1 - p, 3);
    pxGlow(c, x, y, r * (.5 + ease), '255,130,40', .95 * (1 - p)); pxGlow(c, x, y, r * .5 * (1 - p) + 6, '255,240,170', 1 - p);
    ring(c, x, y, r * ease, '255,190,100', 1 - p, 2);
  },
  earthquake(c, e, p, x, y) {
    const r = (e.r || 6) * TS, a = 1 - p;
    c.fillStyle = rgba('35,22,14', a);
    for (let k = 0; k < 9; k++) {
      const ang = rnd(e.seed, k) * TAU, len = r * (.6 + rnd(e.seed, k + 20) * .6) * Math.min(1, p * 3 + .2), pts = [[x, y]];
      for (let s = 1; s <= 7; s++) { const d = len * s / 7, j = (rnd(e.seed, k * 9 + s) - .5) * 12; pts.push([x + Math.cos(ang) * d - Math.sin(ang) * j, y + Math.sin(ang) * d + Math.cos(ang) * j]); }
      path(c, pts, 2);
    }
    ring(c, x, y, r * p, '150,120,90', .6 * a, 2);
    motes(c, e, p, x, y, r, 18, t => rgba('180,150,110', t * .8), 18, 3);
  },
  tornado(c, e, p, x, y, time) {
    const fade = Math.min(1, e.life / 5), base = y + 6;
    pxGlow(c, x, base, 40, '40,30,20', .35 * fade);
    for (let i = 0; i < 14; i++) {
      const t = i / 13, yy = base - t * 96, w = 5 + t * 30, sx = Math.sin(time * .006 + t * 5) * (4 + t * 8);
      c.fillStyle = rgba(`${200 - i * 3},${215 - i * 2},230`, (.7 - t * .25) * fade); pxEllipse(c, x + sx, yy, w, w * .28, 2);
    }
    c.fillStyle = rgba('110,90,60', .95 * fade);
    for (let i = 0; i < 10; i++) { const a = time * .008 + i * .63, t = (i * .097 + time * .0004) % 1, w = 8 + t * 34; c.fillRect(Math.round(x + Math.cos(a) * w + Math.sin(time * .006 + t * 5) * 6), Math.round(base - t * 90 + Math.sin(a) * 4), 2, 2); }
  },
  weather(c, e, p, x, y) {
    const col = { rain: '90,170,255', storm: '170,150,255', snow: '220,240,255', heatwave: '255,150,60', tornado: '200,210,220' }[e.weather] || '255,255,255';
    ring(c, x, y, TS * (1 + p * 6), col, 1 - p, 2); pxGlow(c, x, y, TS * 4, col, .5 * (1 - p));
  },
  battle(c, e, p, x, y, time) {
    const a = Math.sin(Math.min(1, p) * Math.PI), cy = y - 8 - p * 10;
    ring(c, x, y, 10 + p * 24, '255,92,122', .7 * (1 - p), 1);
    for (const s of [-1, 1]) {
      c.fillStyle = rgba('232,238,242', a); pxLine(c, x - 9 * s, cy - 9, x + 9 * s, cy + 9, 2);
      c.fillStyle = rgba('202,163,58', a); pxLine(c, x + 4 * s, cy + 4, x + 9 * s, cy + 9, 3);
    }
    for (let i = 0; i < 10; i++) { const an = time * .008 + i * .63; c.fillStyle = rgba(`255,${100 + i * 12},90`, a); c.fillRect(Math.round(x + Math.cos(an) * (14 + p * 10)), Math.round(y + Math.sin(an) * (10 + p * 8)), 2, 2); }
  },
  heal(c, e, p, x, y) { const r = (e.r || 4) * TS; pxGlow(c, x, y, r, '90,240,160', .45 * (1 - p)); ring(c, x, y, r * Math.min(1, p * 2 + .2), '126,240,176', 1 - p, 1); motes(c, e, p, x, y, r, 18, t => rgba('160,255,200', t), 26, 2); },
  bless(c, e, p, x, y) { const r = (e.r || 4) * TS; pxGlow(c, x, y, r, '255,220,110', .5 * (1 - p)); ring(c, x, y, r, '255,224,128', 1 - p, 1); motes(c, e, p, x, y, r, 22, t => rgba('255,236,150', t), 30, 2); },
  curse(c, e, p, x, y) { const r = (e.r || 4) * TS; pxGlow(c, x, y, r, '120,40,170', .55 * (1 - p)); ring(c, x, y, r * (1 - p * .4), '170,80,220', 1 - p, 1); motes(c, e, p, x, y, r, 18, t => rgba('190,100,240', t), -16, 2); },
  freeze(c, e, p, x, y) {
    const r = (e.r || 4) * TS; pxGlow(c, x, y, r, '170,225,255', .5 * (1 - p)); ring(c, x, y, r * Math.min(1, p * 3), '220,245,255', 1 - p, 2);
    c.fillStyle = rgba('235,250,255', 1 - p);
    for (let i = 0; i < 12; i++) { const a = rnd(e.seed, i) * TAU, d = r * (.2 + rnd(e.seed, i + 30) * .8) * Math.min(1, p * 3), px = Math.round(x + Math.cos(a) * d), py = Math.round(y + Math.sin(a) * d); c.fillRect(px, py - 3, 1, 7); c.fillRect(px - 3, py, 7, 1); }
  },
  teleport(c, e, p, x, y) { const r = (e.r || 4) * TS; for (let i = 0; i < 3; i++) ring(c, x, y, r * ((p + i / 3) % 1), '190,120,255', 1 - (p + i / 3) % 1, 1); motes(c, e, p, x, y, r, 18, t => rgba('220,170,255', t), 10, 2); },
  dragon(c, e, p, x, y) { const ease = 1 - Math.pow(1 - p, 3); pxGlow(c, x, y, TS * 6 * ease, '255,90,40', .8 * (1 - p)); ring(c, x, y, TS * 7 * ease, '255,150,70', 1 - p, 3); motes(c, e, p, x, y, TS * 5, 24, t => rgba('255,140,50', t), 40, 3); },
  unicorn(c, e, p, x, y) {
    ['255,122,168', '255,209,102', '126,240,176', '110,198,255'].forEach((col, i) => ring(c, x, y, TS * (1 + p * 4) + i * 2, col, 1 - p, 1));
    motes(c, e, p, x, y, TS * 4, 20, t => rgba('255,245,190', t), 30, 2);
  },
  plague(c, e, p, x, y) { const r = (e.r || 4) * TS; pxGlow(c, x, y, r, '110,200,70', .45 * (1 - p)); motes(c, e, p, x, y, r, 20, t => rgba('130,230,90', t * .9), 18, 2); },
  spawn(c, e, p, x, y) { ring(c, x, y, 4 + p * 16, '255,255,255', 1 - p, 1); motes(c, e, p, x, y, 14, 8, t => rgba('255,255,220', t), 18, 2); },
  build(c, e, p, x, y) { pxGlow(c, x, y, 14 + p * 10, '255,220,150', .5 * (1 - p)); motes(c, e, p, x, y + 6, 14, 10, t => rgba('230,210,170', t), 14, 2); },
  hit(c, e, p, x, y) { c.fillStyle = rgba('255,255,255', 1 - p); for (let i = 0; i < 4; i++) { const a = rnd(e.seed, i) * TAU; c.fillRect(Math.round(x + Math.cos(a) * (3 + p * 8)), Math.round(y - 8 + Math.sin(a) * (3 + p * 8)), 2, 2); } },
  death(c, e, p, x, y) { c.fillStyle = rgba('235,240,255', .75 * (1 - p)); const sy = Math.round(y - 6 - p * 18); c.fillRect(Math.round(x) - 1, sy, 3, 3); c.fillRect(Math.round(x), sy - 1, 1, 5); },
  breath(c, e, p, x, y) {
    const fx = (e.fx + .5) * TS, fy = (e.fy + .5) * TS - 6;
    for (let i = 0; i < 9; i++) { const t = i / 8, jx = (rnd(e.seed, i) - .5) * 6; pxGlow(c, fx + (x - fx) * t + jx, fy + (y - fy) * t + jx, 5 + t * 5, '255,150,50', .95 * (1 - p)); }
  }
};

export function drawEffects(ctx, effects, alpha, time) {
  for (const e of effects) {
    const fn = FX[e.type]; if (!fn) continue;
    ctx.save();
    ctx.globalCompositeOperation = ['lightning', 'meteor', 'fireball', 'dragon', 'breath'].includes(e.type) ? 'lighter' : 'source-over';
    fn(ctx, e, prog(e, alpha), (e.x + .5) * TS, (e.y + .5) * TS, time);
    ctx.restore();
  }
}

export function shakeOffset(effects, alpha, time) {
  let a = 0;
  for (const e of effects) if (e.type === 'earthquake' || e.type === 'meteor') { const p = prog(e, alpha); a = Math.max(a, (e.type === 'earthquake' ? 5 : 7) * (1 - p) * (1 - p)); }
  return a > .2 ? { x: Math.round(Math.sin(time * .09) * a), y: Math.round(Math.cos(time * .11) * a) } : { x: 0, y: 0 };
}
export function flashAmount(effects, alpha) {
  let f = 0;
  for (const e of effects) if (e.type === 'lightning' || e.type === 'meteor') { const p = prog(e, alpha); if (p < .25) f = Math.max(f, (1 - p / .25) * (e.type === 'meteor' ? .5 : .35)); }
  return f;
}

// Screen-space weather in canvas pixels. Rain is 1px streaks, snow is square flakes.
export function drawWeather(ctx, w, h, weather, time, k = 1) {
  const type = weather?.type; if (!type || type === 'clear') return;
  const I = weather.intensity || 1, K = Math.max(1, Math.round(k));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (type === 'rain' || type === 'storm') {
    ctx.fillStyle = type === 'storm' ? 'rgba(10,18,40,.32)' : 'rgba(20,40,70,.16)'; ctx.fillRect(0, 0, w, h);
    const n = Math.round((type === 'storm' ? 220 : 120) * (.6 + I * .4));
    ctx.fillStyle = 'rgba(180,215,255,.6)';
    for (let i = 0; i < n; i++) {
      const sp = .7 + rnd(7, i) * .6, x = (((rnd(3, i) * w * 1.3 - time * .1 * sp) % (w * 1.3)) + w * 1.3) % (w * 1.3) - w * .15, y = (rnd(5, i) * h + time * .9 * sp * k) % h;
      for (let s = 0; s < 4; s++) ctx.fillRect(Math.round(x - s * K), Math.round(y + s * 3 * K), K, 3 * K);   // stepped diagonal streak
    }
  } else if (type === 'snow') {
    ctx.fillStyle = 'rgba(190,215,240,.12)'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 90 + I * 40; i++) { const x = (rnd(3, i) * w + Math.sin(time * .001 + i) * 18 * k) % w, y = (rnd(5, i) * h + time * .05 * (.5 + rnd(9, i)) * k) % h, s = Math.round((1 + rnd(11, i) * 2) * K); ctx.fillRect(Math.round(x), Math.round(y), s, s); }
  } else if (type === 'heatwave') {
    ctx.fillStyle = `rgba(255,140,40,${.08 + .04 * Math.sin(time * .002)})`; ctx.fillRect(0, 0, w, h);
  } else if (type === 'tornado') {
    ctx.fillStyle = 'rgba(70,80,90,.14)'; ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}
