import { TILE_SIZE as TS, colorFor } from '../simulation/world.js';
import { dayInfo } from '../simulation/clock.js';
import { getTerritory } from '../simulation/territory.js';
import { drawCreature, drawStructure, drawSettlementBase, drawSettlementFire, creaturePos } from './sprites.js';
import { drawTerrain, drawObjectsRow, drawFire } from './tiles.js';
import { drawEffects, shakeOffset, flashAmount, drawWeather } from './fxdraw.js';
import { mk } from './pixel.js';
import { pxEllipse, pxRing, pxLine } from './pixfx.js';

const rgbaCache = new Map();
function kcolor(hex, a) {
  const k = hex + a; let v = rgbaCache.get(k);
  if (!v) { v = `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`; rgbaCache.set(k, v); }
  return v;
}

// Political map: tint each kingdom's land and draw a crisp border where claims end.
function drawTerritory(ctx, world, civs, x0, y0, x1, y1) {
  const own = getTerritory(world, civs), W = world.width, color = new Map(civs.map(c => [c.kingdom ?? c.id, c.color]));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const id = own[y * W + x]; if (!id) continue;
    const col = color.get(id); if (!col) continue;
    const px = x * TS, py = y * TS;
    ctx.fillStyle = kcolor(col, .2); ctx.fillRect(px, py, TS, TS);
    ctx.fillStyle = kcolor(col, .95);
    if (y === 0 || own[(y - 1) * W + x] !== id) ctx.fillRect(px, py, TS, 1);
    if (y === world.height - 1 || own[(y + 1) * W + x] !== id) ctx.fillRect(px, py + TS - 1, TS, 1);
    if (x === 0 || own[y * W + x - 1] !== id) ctx.fillRect(px, py, 1, TS);
    if (x === W - 1 || own[y * W + x + 1] !== id) ctx.fillRect(px + TS - 1, py, 1, TS);
  }
}

// Small animated war parties make active campaigns visible on the world map.
// Combat resolution remains simulation-driven in civilizations.js; these sprites are its visual layer.
function drawWarParties(ctx, civs, time, x0, y0, x1, y1) {
  const byId = new Map(civs.map(c => [c.id, c]));
  for (const a of civs) for (const id of a.atWarWith || []) {
    const b = byId.get(id); if (!b || b.id < a.id) continue;
    const ax = (a.x + .5) * TS, ay = (a.y + .5) * TS;
    const bx = (b.x + .5) * TS, by = (b.y + .5) * TS;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    if (mx / TS < x0 - 4 || mx / TS > x1 + 4 || my / TS < y0 - 4 || my / TS > y1 + 4) continue;
    const dx = bx - ax, dy = by - ay, len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len, ny = dx / len;
    const phase = (time * .00022) % 1;
    for (let side = 0; side < 2; side++) {
      const startX = side ? bx : ax, startY = side ? by : ay;
      const direction = side ? -1 : 1;
      const advance = side ? 1 - phase : phase;
      for (let i = 0; i < 4; i++) {
        const spread = (i - 1.5) * 5;
        const x = startX + dx * direction * advance * .38 + nx * spread;
        const y = startY + dy * direction * advance * .38 + ny * spread;
        ctx.fillStyle = '#101820'; ctx.fillRect(Math.round(x - 2), Math.round(y + 1), 5, 2);
        ctx.fillStyle = side ? b.color : a.color; ctx.fillRect(Math.round(x - 2), Math.round(y - 4), 5, 5);
        ctx.fillStyle = '#f4d7a1'; ctx.fillRect(Math.round(x - 1), Math.round(y - 7), 3, 3);
        ctx.fillStyle = '#d9e2e8'; ctx.fillRect(Math.round(x + (side ? -4 : 3)), Math.round(y - 8), 1, 7);
      }
    }
    const pulse = .45 + .35 * Math.sin(time * .012);
    ctx.fillStyle = `rgba(255,220,130,${pulse.toFixed(2)})`;
    ctx.fillRect(Math.round(mx - 2), Math.round(my - 2), 4, 4);
    ctx.fillStyle = '#fff1c2'; ctx.fillRect(Math.round(mx - 1), Math.round(my - 5), 2, 2);
  }
}

// Dotted lines tie allied capitals together.
function drawAlliances(ctx, civs, time) {
  const byId = new Map(civs.map(c => [c.id, c]));
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  for (const a of civs) for (const id of a.allies || []) {
    const b = byId.get(id); if (!b || b.id < a.id) continue;
    const x0 = (a.x + .5) * TS, y0 = (a.y + .5) * TS, x1 = (b.x + .5) * TS, y1 = (b.y + .5) * TS, n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 5)), off = (time * .008) % 1;
    for (let i = 0; i < n; i++) { const t = (i + off) / n; ctx.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), 2, 2); }   // marching dots
  }
}

export function renderWorld(canvas, s) {
  const { world, creatures, effects, civs, weather, camera, time, alpha, cursor, selection, showBorders = true } = s;
  const ctx = canvas.getContext('2d'), dpr = canvas._dpr || 1, z = camera.zoom, vw = canvas.width / dpr, vh = canvas.height / dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#070e15'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const sh = shakeOffset(effects, alpha, time);
  const setWorld = () => ctx.setTransform(dpr * z, 0, 0, dpr * z, -(camera.x + sh.x) * z * dpr, -(camera.y + sh.y) * z * dpr);
  setWorld(); ctx.imageSmoothingEnabled = false;

  const x0 = Math.max(0, Math.floor(camera.x / TS) - 1), y0 = Math.max(0, Math.floor(camera.y / TS) - 1);
  const x1 = Math.min(world.width, Math.ceil((camera.x + vw / z) / TS) + 1), y1 = Math.min(world.height, Math.ceil((camera.y + vh / z) / TS) + 1);
  drawTerrain(ctx, world, x0, y0, x1, y1, time);
  if (showBorders && civs.length) { drawTerritory(ctx, world, civs, x0, y0, x1, y1); drawAlliances(ctx, civs, time); }
  if (civs.length) drawWarParties(ctx, civs, time, x0, y0, x1, y1);

  // bucket creatures and buildings by the row their feet are on, so they interleave correctly with trees and peaks
  const rows = new Map(), put = (row, item) => { const l = rows.get(row); if (l) l.push(item); else rows.set(row, [item]); };
  for (const civ of civs) {
    if (civ.x < x0 - 6 || civ.x > x1 + 6 || civ.y < y0 - 8 || civ.y > y1 + 8) continue;
    put(civ.y, { k: 'core', civ, sort: (civ.y + .5) * TS });
    for (const st of civ.structures) put(st.y, { k: 'build', st, civ, sort: (st.y + .9) * TS });
  }
  for (const c of creatures) {
    const p = creaturePos(c, alpha), tx = p.x / TS;
    if (tx < x0 - 3 || tx > x1 + 3) continue;
    put(Math.floor(p.feet / TS), { k: 'crit', c, sort: p.feet });
  }
  const last = Math.min(world.height - 1, y1 + 2);
  for (let y = Math.max(0, y0 - 2); y <= last; y++) {
    drawObjectsRow(ctx, world, y, x0, x1, time, z);
    const items = rows.get(y); if (!items) continue;
    items.sort((a, b) => a.sort - b.sort);
    for (const it of items) {
      if (it.k === 'core') drawSettlementBase(ctx, it.civ, time);
      else if (it.k === 'build') drawStructure(ctx, it.st, it.civ, time);
      else drawCreature(ctx, it.c, time, alpha);
    }
  }

  // day/night: darken the whole view, then redraw light sources on top
  const day = dayInfo(world.tick, alpha), night = Math.max(0, 1 - day.light * 1.6);
  if (night > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(10,18,56,${(.5 * night).toFixed(3)})`; ctx.fillRect(0, 0, canvas.width, canvas.height);
    setWorld();
  } else if (day.light < .6) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(255,150,70,.07)'; ctx.fillRect(0, 0, canvas.width, canvas.height); setWorld();
  }
  drawFire(ctx, world, x0, y0, x1, y1, time);
  for (const civ of civs) drawSettlementFire(ctx, civ, time, night);
  drawEffects(ctx, effects, alpha, time);

  if (selection?.ref) {
    const r = selection.ref, isC = selection.kind === 'creature', p = isC ? creaturePos(r, alpha) : { x: (r.x + .5) * TS, feet: (r.y + .5) * TS + 6 };
    ctx.fillStyle = '#5fd0ff'; pxEllipse(ctx, p.x, p.feet - 1, isC ? 9 : 18, isC ? 4 : 7, 1, 1, Math.floor(time * .012));
  }
  if (z >= .45) {
    ctx.font = `bold ${Math.round(11 / Math.min(z, 1.4))}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const civ of civs) {
      if (civ.x < x0 - 4 || civ.x > x1 + 4 || civ.y < y0 - 4 || civ.y > y1 + 4) continue;
      const label = (civ.atWarWith.length ? '⚔ ' : '') + civ.name, lx = (civ.x + .5) * TS, ly = civ.y * TS - 30;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,14,20,.85)'; ctx.strokeText(label, lx, ly); ctx.fillStyle = civ.color; ctx.fillText(label, lx, ly);
    }
  }
  if (cursor) {
    ctx.fillStyle = 'rgba(95,208,255,.9)';
    if (cursor.r > 0) pxRing(ctx, (cursor.x + .5) * TS, (cursor.y + .5) * TS, (cursor.r + .5) * TS, 1, 2, Math.floor(time * .01));
    else { const x = cursor.x * TS, y = cursor.y * TS; ctx.fillRect(x, y, TS, 1); ctx.fillRect(x, y + TS - 1, TS, 1); ctx.fillRect(x, y, 1, TS); ctx.fillRect(x + TS - 1, y, 1, TS); ctx.fillStyle = 'rgba(95,208,255,.12)'; ctx.fillRect(x + 1, y + 1, TS - 2, TS - 2); }
  }
  drawWeather(ctx, canvas.width, canvas.height, weather, time, dpr);
  const flash = flashAmount(effects, alpha);
  if (flash > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,255,255,${flash.toFixed(3)})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
}

// ---- minimap: tile layer is cached and refreshed every few ticks, not every frame ----
const mm = { canvas: null, tick: -999, world: null };
const rgb = {};
const toRgb2 = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toRgb = t => rgb[t] || (rgb[t] = (h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)])(colorFor(t)));

export function renderMinimap(mini, world, civs, camera, viewW, viewH, showBorders = true) {
  const bkey = showBorders ? 1 : 0;
  if (!mm.canvas || mm.world !== world) { mm.canvas = mk(world.width, world.height); mm.tick = -999; mm.world = world; }
  if (mm.borders !== bkey) { mm.borders = bkey; mm.tick = -999; }
  if (Math.abs(world.tick - mm.tick) >= 12) {
    const g = mm.canvas.getContext('2d'), img = g.createImageData(world.width, world.height), d = img.data;
    for (let i = 0; i < world.tiles.length; i++) { const c = toRgb(world.tiles[i]); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
    if (showBorders && civs.length) {                                    // blend kingdom colours into the map
      const own = getTerritory(world, civs), col = new Map(civs.map(c => [c.kingdom ?? c.id, toRgb2(c.color)]));
      for (let i = 0; i < own.length; i++) { const c = own[i] && col.get(own[i]); if (c) { d[i * 4] = d[i * 4] * .55 + c[0] * .45; d[i * 4 + 1] = d[i * 4 + 1] * .55 + c[1] * .45; d[i * 4 + 2] = d[i * 4 + 2] * .55 + c[2] * .45; } }
    }
    for (const key of world.fire) { const [x, y] = key.split(',').map(Number), i = (y * world.width + x) * 4; if (i >= 0 && i < d.length) { d[i] = 255; d[i + 1] = 110; d[i + 2] = 30; } }
    g.putImageData(img, 0, 0); mm.tick = world.tick;
  }
  const ctx = mini.getContext('2d'), sx = mini.width / (world.width * TS), sy = mini.height / (world.height * TS);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(mm.canvas, 0, 0, mini.width, mini.height);
  for (const civ of civs) { const x = (civ.x + .5) * TS * sx, y = (civ.y + .5) * TS * sy; ctx.fillStyle = '#0b1219'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = civ.color; ctx.fillRect(x - 2, y - 2, 4, 4); }
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
  ctx.strokeRect(camera.x * sx, camera.y * sy, Math.min(viewW / camera.zoom * sx, mini.width), Math.min(viewH / camera.zoom * sy, mini.height));
}
