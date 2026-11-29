// Draws the pixel sprites built in spritebuild.js (which come from the character grids in spritedata.js).
import { TILE_SIZE as TS } from '../simulation/world.js';
import { mk } from './pixel.js';
import { rasterToCanvas } from './bitmap.js';
import * as B from './spritebuild.js';
import { drawFlame } from './tiles.js';
import { pxGlow } from './pixfx.js';
import { SPECIES } from '../data/creatures/species.js';

const FRAME_MS = 130;
export const SIZES = B.SIZES;
const toCanvas = r => rasterToCanvas(r, mk);
const built = B.buildCreatureSheets();
const sheets = {}, gear = {}, structs = new Map(), flags = new Map(), portraits = {};
for (const [t, r] of Object.entries(built.sheets)) sheets[t] = toCanvas(r);
for (const [race, g] of Object.entries(built.gear)) {
  gear[race] = { weapon: {}, armor: {} };
  for (const lv of Object.keys(g.weapon)) gear[race].weapon[lv] = toCanvas(g.weapon[lv]);
  for (const lv of Object.keys(g.armor)) gear[race].armor[lv] = toCanvas(g.armor[lv]);
}
const shadow = toCanvas(B.buildShadow()), halo = toCanvas(B.buildHalo()), logs = toCanvas(B.buildLogs());
const tmp = mk(40, 24);

export function portrait(type) {
  if (portraits[type] !== undefined) return portraits[type];
  const s = sheets[type]; if (!s) return '';
  const [w, h] = SIZES[type], c = mk(w, h);
  c.getContext('2d').drawImage(s, w, 0, w, h, 0, 0, w, h);
  return (portraits[type] = c.toDataURL());
}

const rnd = (s, i) => { const v = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };

function blit(ctx, img, sx, w, h, dx, dy, flip, tint, scale = 1) {
  let src = img, sxx = sx;
  if (tint) {                                         // recolour only the sprite's own pixels
    const t = tmp.getContext('2d'); t.clearRect(0, 0, tmp.width, tmp.height);
    t.drawImage(img, sx, 0, w, h, 0, 0, w, h);
    t.globalCompositeOperation = 'source-atop'; t.fillStyle = tint; t.fillRect(0, 0, w, h); t.globalCompositeOperation = 'source-over';
    src = tmp; sxx = 0;
  }
  ctx.save();
  const dw = Math.round(w * scale), dh = Math.round(h * scale);
  if (flip) { ctx.translate(dx + dw, dy); ctx.scale(-1, 1); } else ctx.translate(dx, dy);
  ctx.drawImage(src, sxx, 0, w, h, 0, 0, dw, dh);
  ctx.restore();
}

export function creaturePos(c, alpha) {
  const ix = c.px === undefined ? c.x : c.px + (c.x - c.px) * alpha, iy = c.py === undefined ? c.y : c.py + (c.y - c.py) * alpha;
  return { x: (ix + .5) * TS, feet: (iy + .5) * TS + 5 };
}

export function drawCreature(ctx, c, time, alpha) {
  const sh = sheets[c.type]; if (!sh) return;
  const [w, h, foot] = SIZES[c.type], p = creaturePos(c, alpha), id = c.id | 0;
  const walking = c.moving && c.frozen <= 0;
  const frame = walking ? Math.floor(time / FRAME_MS + id) % B.FRAMES : 1;
  const breathe = 0;
  const fly = c.type === 'dragon' ? -9 + Math.sin(time * .004 + id) * 2 : 0;
  const scale = c.isBoss ? 1.5 : c.legendary ? 1.2 : 1;
  const dw = Math.round(w * scale), dh = Math.round(h * scale);
  const dx = Math.round(p.x - dw / 2), dy = Math.round(p.feet - foot * scale + fly + breathe), flip = (c.facing || 1) < 0;
  ctx.imageSmoothingEnabled = false;

  ctx.globalAlpha = .3; ctx.drawImage(shadow, Math.round(p.x - w * scale * .4), Math.round(p.feet - 2), Math.round(w * scale * .8), 3); ctx.globalAlpha = 1;
  const conditionTint = c.frozen > 0 ? 'rgba(150,220,255,.55)' : c.curse ? 'rgba(120,40,160,.4)' : c.plague ? 'rgba(110,255,120,.3)' : c.blessed ? 'rgba(255,230,120,.2)' : null;
  const color = SPECIES[c.type]?.tint;
  const match = color?.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  const speciesTint = match ? `rgba(${parseInt(match[1], 16)},${parseInt(match[2], 16)},${parseInt(match[3], 16)},.38)` : null;
  if (c.isBoss || c.legendary) pxGlow(ctx, p.x, dy + dh * .55, c.isBoss ? 32 : 24, c.isBoss ? '255,174,70' : '245,224,129', .45);
  blit(ctx, sh, frame * w, w, h, dx, dy, flip, conditionTint || speciesTint, scale);
  if (c.race && gear[c.race]) {
    const g = gear[c.race];
    if (c.armor > 0) blit(ctx, g.armor[Math.min(3, c.armor)], frame * w, w, h, dx, dy, flip, null, scale);
    if (c.weapons > 0) blit(ctx, g.weapon[c.weapons >= 3 ? 2 : 1], frame * w, w, h, dx, dy, flip, null, scale);
  }
  if (c.blessed) ctx.drawImage(halo, Math.round(p.x - 3), dy - 4 + Math.round(Math.sin(time * .005)));
  if (c.plague) for (let i = 0; i < 3; i++) { const t = (time * .0006 + i / 3) % 1; ctx.fillStyle = `rgba(130,255,130,${1 - t})`; ctx.fillRect(Math.round(p.x - 4 + i * 3), Math.round(dy + 3 - t * 10), 1, 1); }
  if (c.curse) { ctx.fillStyle = 'rgba(180,90,230,.9)'; ctx.fillRect(Math.round(p.x + Math.sin(time * .006) * 4), dy - 3, 1, 1); ctx.fillRect(Math.round(p.x - Math.sin(time * .006) * 4), dy - 5, 1, 1); }
  if (c.type === 'unicorn') for (let i = 0; i < 3; i++) {
    const t = (time * .0009 + i / 3) % 1, sx = Math.round(p.x - 10 + rnd(id, i) * 20), sy = Math.round(dy + 2 + rnd(id, i + 9) * 10);
    ctx.fillStyle = `rgba(255,240,170,${Math.sin(t * Math.PI)})`; ctx.fillRect(sx, sy - 1, 1, 3); ctx.fillRect(sx - 1, sy, 3, 1);
  }
  if (c.hp < c.maxHp) {
    const bw = Math.max(10, Math.round(w * scale * .7)), bx = Math.round(p.x - bw / 2), by = dy - 4, r = Math.max(0, c.hp / c.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 3);
    ctx.fillStyle = r > .5 ? '#7ef0b0' : r > .25 ? '#ffd166' : '#ff6b6b'; ctx.fillRect(bx, by, Math.round(bw * r), 1);
  }
}

// Buildings are recoloured per kingdom, so each realm is easy to spot.
function structCanvas(type, race, color) {
  const key = `${type}:${race}:${color}`;
  if (!structs.has(key)) structs.set(key, toCanvas(B.buildStructure(type, race, color)));
  return structs.get(key);
}
export function drawStructure(ctx, s, civ, time) {
  const img = structCanvas(s.type, civ.race, civ.color), w = img.width, h = img.height;
  const x = Math.round((s.x + .5) * TS - w / 2), y = Math.round((s.y + .9) * TS - h);
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = .28; ctx.drawImage(shadow, x, y + h - 2, w, 3); ctx.globalAlpha = 1;
  ctx.drawImage(img, x, y);
  if (s.type === 'home' || s.type === 'stone_hall') {            // chimney smoke
    const cx = x + (s.type === 'home' ? 10 : 14), cy = y + 1;
    for (let i = 0; i < 3; i++) {
      const t = (time * .0004 + i / 3 + (s.x * 7 + s.y) * .13) % 1;
      ctx.fillStyle = `rgba(225,225,230,${.55 * (1 - t)})`; const sz = t > .5 ? 2 : 1;
      ctx.fillRect(Math.round(cx + Math.sin(t * 5) * 1.5 + t * 3), Math.round(cy - t * 12), sz, sz);
    }
  }
}

export function drawSettlementBase(ctx, civ, time) {
  if (!flags.has(civ.color)) flags.set(civ.color, toCanvas(B.buildFlag(civ.color)));
  const x = Math.round((civ.x + .5) * TS), y = Math.round((civ.y + .5) * TS + 4);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(logs, x - 4, y - 1);
  ctx.drawImage(flags.get(civ.color), 6 * Math.floor(time / 240 % 3), 0, 6, 8, x + 6, y - 14, 6, 8);
}

export function drawSettlementFire(ctx, civ, time, night) {
  const x = Math.round((civ.x + .5) * TS), y = Math.round((civ.y + .5) * TS + 4);
  if (night > .05) {
    pxGlow(ctx, x, y - 4, 44, '255,170,70', .75 * night);   // dithered, no gradient
  }
  drawFlame(ctx, x - 5, y - 8, time, civ.id & 3);
}
