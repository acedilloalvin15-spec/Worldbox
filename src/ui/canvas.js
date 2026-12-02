import { TILE_SIZE as TS } from '../simulation/world.js';
import { dayInfo } from '../simulation/clock.js';
import { getTerritory } from '../simulation/territory.js';
import { drawCreature, drawStructure, drawSettlementBase, drawSettlementFire, creaturePos } from './sprites.js';
import { drawTerrain, drawObjectsRow, drawFire } from './tiles.js';
import { drawEffects, shakeOffset, flashAmount, drawWeather } from './fxdraw.js';
import { pxEllipse, pxRing, pxLine } from './pixfx.js';

const rgbaCache = new Map();
const territoryLayer = { canvas: null, world: null, key: '', tick: -Infinity };
function kcolor(hex, a) {
  const k = hex + a; let v = rgbaCache.get(k);
  if (!v) { v = `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`; rgbaCache.set(k, v); }
  return v;
}

// Political map: tint each kingdom's land and draw a crisp border where claims end.
function drawTerritory(ctx, world, civs, x0, y0, x1, y1) {
  const W = world.width, H = world.height;
  const key = civs.map(c => [c.id, c.stage, c.kingdom ?? c.id, c.x, c.y, c.color].join(':')).join('|');
  if (!territoryLayer.canvas || territoryLayer.world !== world || territoryLayer.canvas.width !== W * TS || territoryLayer.canvas.height !== H * TS) {
    territoryLayer.canvas = document.createElement('canvas');
    territoryLayer.canvas.width = W * TS;
    territoryLayer.canvas.height = H * TS;
    territoryLayer.world = world;
    territoryLayer.key = '';
  }
  if (territoryLayer.key !== key || world.tick - territoryLayer.tick >= 15) {
    const layer = territoryLayer.canvas.getContext('2d'), own = getTerritory(world, civs);
    const color = new Map(civs.map(c => [c.kingdom ?? c.id, c.color]));
    layer.clearRect(0, 0, territoryLayer.canvas.width, territoryLayer.canvas.height);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const id = own[y * W + x]; if (!id) continue;
      const col = color.get(id); if (!col) continue;
      const px = x * TS, py = y * TS;
      layer.fillStyle = kcolor(col, .2); layer.fillRect(px, py, TS, TS);
      layer.fillStyle = kcolor(col, .95);
      if (y === 0 || own[(y - 1) * W + x] !== id) layer.fillRect(px, py, TS, 1);
      if (y === H - 1 || own[(y + 1) * W + x] !== id) layer.fillRect(px, py + TS - 1, TS, 1);
      if (x === 0 || own[y * W + x - 1] !== id) layer.fillRect(px, py, 1, TS);
      if (x === W - 1 || own[y * W + x + 1] !== id) layer.fillRect(px + TS - 1, py, 1, TS);
    }
    territoryLayer.key = key; territoryLayer.tick = world.tick;
  }
  const sx = x0 * TS, sy = y0 * TS, sw = (x1 - x0) * TS, sh = (y1 - y0) * TS;
  ctx.drawImage(territoryLayer.canvas, sx, sy, sw, sh, sx, sy, sw, sh);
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

  // bucket creatures and buildings by the row their feet are on, so they interleave correctly with trees and peaks
  const rows = new Map(), put = (row, item) => { const l = rows.get(row); if (l) l.push(item); else rows.set(row, [item]); };
  for (const civ of civs) {
    if (civ.x < x0 - 6 || civ.x > x1 + 6 || civ.y < y0 - 8 || civ.y > y1 + 8) continue;
    put(civ.y, { k: 'core', civ, sort: (civ.y + .5) * TS });
    for (const st of civ.structures) put(st.y, { k: 'build', st, civ, sort: (st.y + .9) * TS });
  }
  for (const c of creatures) {
    if (c.x < x0 - 4 || c.x > x1 + 4 || c.y < y0 - 4 || c.y > y1 + 4) continue;
    const p = creaturePos(c, alpha);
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
      const label = `${civ.atWarWith.length ? 'At war: ' : ''}${civ.name} · ${civ.population || 0}`, lx = (civ.x + .5) * TS, ly = civ.y * TS - 30;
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

