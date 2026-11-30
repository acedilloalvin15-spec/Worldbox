// Pixel-exact drawing helpers for effects. Everything is built from 1px (or small integer) rectangles,
// so circles, lines and glows stay crisp and dithered like the sprites, never anti-aliased.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const TAU = Math.PI * 2;
const rgba = (rgb, a) => `rgba(${rgb},${Math.max(0, Math.min(1, a)).toFixed(2)})`;
export { rgba };

// Bresenham line, w pixels thick
export function pxLine(c, x0, y0, x1, y1, w = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, guard = 4000;
  for (;;) {
    c.fillRect(x0, y0, w, w);
    if ((x0 === x1 && y0 === y1) || --guard < 0) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// Midpoint circle outline. `dash` > 0 skips alternating runs (marching-ants look).
export function pxRing(c, cx, cy, r, w = 1, dash = 0, phase = 0) {
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
  if (r < 1) { c.fillRect(cx, cy, w, w); return; }
  let x = r, y = 0, err = 1 - r, n = phase;
  while (x >= y) {
    if (!dash || ((n >> dash) & 1) === 0) {
      c.fillRect(cx + x, cy + y, w, w); c.fillRect(cx - x, cy + y, w, w); c.fillRect(cx + x, cy - y, w, w); c.fillRect(cx - x, cy - y, w, w);
      c.fillRect(cx + y, cy + x, w, w); c.fillRect(cx - y, cy + x, w, w); c.fillRect(cx + y, cy - x, w, w); c.fillRect(cx - y, cy - x, w, w);
    }
    y++; n++;
    if (err < 0) err += 2 * y + 1; else { x--; err += 2 * (y - x) + 1; }
  }
}

// Ellipse outline from integer samples (used for tornado rings and selection marks)
export function pxEllipse(c, cx, cy, rx, ry, w = 1, dash = 0, phase = 0) {
  const steps = Math.max(8, Math.ceil(TAU * Math.max(rx, ry) * 1.6));
  for (let i = 0; i < steps; i++) {
    if (dash && (((i + phase) >> dash) & 1)) continue;
    const a = i / steps * TAU;
    c.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), w, w);
  }
}

// Soft glow without gradients: an ordered-dither disc that fades toward the edge.
export function pxGlow(c, cx, cy, r, rgb, strength) {
  if (strength <= 0 || r < 1) return;
  const step = r > 60 ? 4 : r > 22 ? 2 : 1, col = rgba(rgb, Math.min(1, .35 + strength * .6));
  c.fillStyle = col;
  for (let y = -r; y <= r; y += step) for (let x = -r; x <= r; x += step) {
    const d = Math.hypot(x, y); if (d > r) continue;
    const gx = Math.round((cx + x) / step), gy = Math.round((cy + y) / step);
    if ((1 - d / r) * strength * 1.25 > BAYER[(gy & 3) * 4 + (gx & 3)] / 16) c.fillRect(Math.round(cx + x), Math.round(cy + y), step, step);
  }
}

// Solid pixel disc (hand-sized dots, spark heads)
export function pxDisc(c, cx, cy, r) {
  cx = Math.round(cx); cy = Math.round(cy);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .5) c.fillRect(cx + x, cy + y, 1, 1);
}

// Stamp a character grid (same idea as the sprite grids) at integer pixel positions.
export function pxStamp(c, rows, pal, x, y) {
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const k = row[i]; if (k === '.') continue; c.fillStyle = pal[k]; c.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); } });
}
