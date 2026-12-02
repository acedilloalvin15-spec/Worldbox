import { TILE_SIZE as TS, TERRAIN as T, tileAt } from '../simulation/world.js';
import { mk, hash2 } from './pixel.js';
import { rasterToCanvas } from './bitmap.js';
import * as B from './spritebuild.js';

const toCanvas = r => rasterToCanvas(r, mk);
const VARIANTS = 4, base = {};
for (const t of Object.values(T)) { base[t] = []; for (let v = 0; v < VARIANTS; v++) base[t].push(toCanvas(B.buildTile(t, v))); }
const trees = B.buildTrees().map(toCanvas), peaks = B.buildPeaks().map(toCanvas), bushes = B.buildBushes().map(toCanvas);
const flames = B.buildFlames().map(toCanvas), fish = toCanvas(B.buildFish());
const TREE_SCALE = 1.5, MOUNTAIN_SCALE = 2;
const terrainCache = { canvas: null, overlay: null, world: null, frame: -1, x0: -1, y0: -1, x1: -1, y1: -1 };

export function drawFlame(ctx, x, y, time, seed = 0) {
  const f = flames[(Math.floor(time / 90) + seed) % flames.length];
  ctx.drawImage(f, Math.round(x), Math.round(y));
}

const landish = t => t !== T.DEEP_WATER && t !== T.WATER && t !== T.FISH;

function drawTile(ctx, w, x, y) {
  const t = w.tiles[y * w.width + x], px = x * TS, py = y * TS;
  ctx.drawImage((base[t] || base[T.GRASS])[hash2(x, y) & 3], px, py);
}

function drawWater(ctx, w, x, y, px, py, time) {
  const t = w.tiles[y * w.width + x];
  if (t !== T.DEEP_WATER && t !== T.WATER && t !== T.FISH) return;
  const h = hash2(x * 3 + 1, y * 5 + 2);
  if ((h & 3) === 0) {
    ctx.globalAlpha = .2 + .18 * Math.sin(time * .002 + (h >>> 8) % 7);
    ctx.fillStyle = '#fff'; ctx.fillRect(px + (h >>> 4) % 11, py + (h >>> 10) % 13, 3, 1); ctx.globalAlpha = 1;
  }
  if (t === T.DEEP_WATER) return;
  const m = (landish(tileAt(w, x, y - 1)) ? 1 : 0) | (landish(tileAt(w, x + 1, y)) ? 2 : 0) | (landish(tileAt(w, x, y + 1)) ? 4 : 0) | (landish(tileAt(w, x - 1, y)) ? 8 : 0);
  if (!m) return;
  ctx.globalAlpha = .45 + .2 * Math.sin(time * .003 + x + y); ctx.fillStyle = '#eaf8ff';
  if (m & 1) ctx.fillRect(px, py, TS, 1);
  if (m & 2) ctx.fillRect(px + TS - 1, py, 1, TS);
  if (m & 4) ctx.fillRect(px, py + TS - 1, TS, 1);
  if (m & 8) ctx.fillRect(px, py, 1, TS);
  ctx.globalAlpha = 1;
}

function redrawTerrain(w, dirty) {
  const layer = terrainCache.canvas.getContext('2d');
  if (dirty.length > w.tiles.length / 3) {
    layer.clearRect(0, 0, terrainCache.canvas.width, terrainCache.canvas.height);
    for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) drawTile(layer, w, x, y);
  } else {
    for (const i of new Set(dirty)) {
      const x = i % w.width, y = Math.floor(i / w.width), px = x * TS, py = y * TS;
      layer.clearRect(px, py, TS, TS);
      drawTile(layer, w, x, y);
    }
  }
}

export function drawTerrain(ctx, w, x0, y0, x1, y1, time) {
  const dirty = Array.isArray(w.terrainDirty) ? w.terrainDirty : [];
  const dimensionsChanged = !terrainCache.canvas || terrainCache.canvas.width !== w.width * TS || terrainCache.canvas.height !== w.height * TS;
  const newWorld = terrainCache.world !== w;
  let overlayDirty = dimensionsChanged || newWorld || dirty.length > 0;

  if (dimensionsChanged || newWorld) {
    terrainCache.canvas = document.createElement('canvas');
    terrainCache.canvas.width = w.width * TS;
    terrainCache.canvas.height = w.height * TS;
    terrainCache.world = w;
    terrainCache.frame = -1;
    const layer = terrainCache.canvas.getContext('2d');
    for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) drawTile(layer, w, x, y);
    if (dirty.length) dirty.length = 0;
  } else if (dirty.length) {
    redrawTerrain(w, dirty);
    dirty.length = 0;
  }

  const frame = Math.floor(time / 200);
  const boundsChanged = x0 !== terrainCache.x0 || y0 !== terrainCache.y0 || x1 !== terrainCache.x1 || y1 !== terrainCache.y1;
  if (!terrainCache.overlay || terrainCache.overlay.width !== (x1 - x0) * TS || terrainCache.overlay.height !== (y1 - y0) * TS) {
    terrainCache.overlay = document.createElement('canvas');
    terrainCache.overlay.width = (x1 - x0) * TS;
    terrainCache.overlay.height = (y1 - y0) * TS;
    overlayDirty = true;
  }
  if (frame !== terrainCache.frame || boundsChanged || overlayDirty) {
    const layer = terrainCache.overlay.getContext('2d');
    const width = terrainCache.overlay.width, height = terrainCache.overlay.height;
    layer.clearRect(0, 0, width, height);
    layer.imageSmoothingEnabled = false;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) drawWater(layer, w, x, y, (x - x0) * TS, (y - y0) * TS, time);
    terrainCache.frame = frame;
    terrainCache.x0 = x0; terrainCache.y0 = y0; terrainCache.x1 = x1; terrainCache.y1 = y1;
  }

  ctx.imageSmoothingEnabled = false;
  const sx = x0 * TS, sy = y0 * TS, sw = (x1 - x0) * TS, sh = (y1 - y0) * TS;
  ctx.drawImage(terrainCache.canvas, sx, sy, sw, sh, sx, sy, sw, sh);
  ctx.drawImage(terrainCache.overlay, 0, 0, sw, sh, sx, sy, sw, sh);
}

// Tall tiles are drawn row by row so creatures can walk in front of / behind them.
export function drawObjectsRow(ctx, w, y, x0, x1, time, zoom = 1) {
  const detailed = TS * zoom >= 14;
  for (let x = x0; x < x1; x++) {
    const t = w.tiles[y * w.width + x];
    if (t !== T.FOREST && t !== T.MOUNTAIN && t !== T.BERRY && t !== T.FISH) continue;
    const h = hash2(x, y), px = x * TS, py = y * TS;
    if (t === T.FOREST) {
      if (!detailed && (h & 1)) continue;
      const a = trees[h & 1], bsp = trees[(h >> 1) & 1];
      if (detailed && ((h >> 3) & 1)) {
        const bw = Math.round(bsp.width * TREE_SCALE), bh = Math.round(bsp.height * TREE_SCALE);
        ctx.drawImage(bsp, px + (TS - bw) / 2 - 3, py + TS - bh - 4, bw, bh);
      }
      const tw = Math.round(a.width * TREE_SCALE), th = Math.round(a.height * TREE_SCALE);
      ctx.drawImage(a, px + (TS - tw) / 2, py + TS - th, tw, th);
    } else if (t === T.MOUNTAIN) {
      if (!detailed && (h & 1)) continue;
      const p = peaks[h % peaks.length], pw = Math.round(p.width * MOUNTAIN_SCALE), ph = Math.round(p.height * MOUNTAIN_SCALE);
      ctx.drawImage(p, px + (TS - pw) / 2, py + TS - ph, pw, ph);
    } else if (t === T.BERRY) {
      if (!detailed) continue;
      const b = bushes[h % bushes.length]; ctx.drawImage(b, px + 3, py + TS - b.height - 3);
    } else {                                                   // a fish circling in the water, with ripples
      const a = time * .0018 + (h & 255), fx = Math.round(px + 5 + Math.cos(a) * 3), fy = Math.round(py + 6 + Math.sin(a) * 2), dir = Math.sin(a) > 0;
      const r = 4 + Math.round(Math.sin(time * .004 + h));
      ctx.globalAlpha = .4; ctx.fillStyle = '#fff';
      ctx.fillRect(px + 8 - r, py + 8, 1, 1); ctx.fillRect(px + 8 + r, py + 8, 1, 1); ctx.fillRect(px + 8, py + 8 - (r >> 1), 1, 1); ctx.fillRect(px + 8, py + 8 + (r >> 1), 1, 1);
      ctx.globalAlpha = 1;
      if (dir) { ctx.save(); ctx.translate(fx + fish.width, fy); ctx.scale(-1, 1); ctx.drawImage(fish, 0, 0); ctx.restore(); } else ctx.drawImage(fish, fx, fy);
    }
  }
}

export function drawFire(ctx, w, x0, y0, x1, y1, time) {
  for (const key of w.fire) {
    const i = key.indexOf(','), x = +key.slice(0, i), y = +key.slice(i + 1);
    if (x < x0 - 1 || x > x1 || y < y0 - 1 || y > y1 + 1) continue;
    ctx.fillStyle = 'rgba(255,90,20,.2)'; ctx.fillRect(x * TS, y * TS, TS, TS);
    const f = flames[0]; drawFlame(ctx, x * TS + (TS - f.width) / 2, y * TS + TS - f.height, time, (x * 7 + y * 3) & 3);
  }
}
