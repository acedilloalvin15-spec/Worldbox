// Composes every game sprite from the character-grid art in spritedata.js.
// Pure (no DOM): the same code runs in the browser and in Node for previews and tests.
import { newRaster, blit, outline, buildSheet, shade, hexRgb } from './bitmap.js';
import * as D from './spritedata.js';
import { rng } from './pixel.js';
import { ART } from './artdata.js';

export const OUT = '#1b1420';
export const FRAMES = 4;
// [cell width, cell height, row where the feet end]
export const SIZES = {
  human: [14, 14, 13], elf: [14, 14, 13], dwarf: [14, 14, 13], orc: [14, 14, 13],
  sheep: [15, 9, 9], rabbit: [14, 10, 9], chicken: [14, 10, 9],
  fox: [18, 9, 9], wolf: [19, 9, 9], bear: [23, 12, 11], bee: [10, 9, 8], unicorn: [20, 12, 12], dragon: [30, 16, 16]
};
// Creatures with PNG art (src/assets/creatures) use that art's own size and scale.
for (const [type, a] of Object.entries(ART)) SIZES[type] = [a.w, a.h, a.h];
export const creatureRenderScale = type => ART[type] ? ART[type].scale : type === 'bee' ? .5 : Math.min(1, 13 / SIZES[type][0], 7 / SIZES[type][1]);
export const RACES = ['human', 'elf', 'dwarf', 'orc'];

const STAND_LEGS = ['..pp..pp..', '..bb..bb..'];
const CLOTH = {
  human: { c: '#4f7fb0', C: '#3a5f87' }, elf: { c: '#35a88d', C: '#176c68' },
  dwarf: { c: '#a43e3b', C: '#702b30' }, orc: { c: '#6b4a2e', C: '#4a3320' }
};
const humanoidPal = race => ({ ...D.COMMON, G: '#8a6d1c', ...CLOTH[race], ...D.HUMANOID[race].pal });

function humanoidSheet(race) {
  const p = humanoidPal(race), legs = [D.LEGS[0], STAND_LEGS, D.LEGS[1], STAND_LEGS];
  return buildSheet(14, 14, legs.map(l => [[D.HUMANOID[race].top, p, 2, 1], [l, p, 2, 11]]), OUT);
}
const gearSheet = (rows, race, color) => buildSheet(14, 14, Array.from({ length: FRAMES }, () => [[rows, humanoidPal(race), 0, 0]]), color);

function animalSheet(A, w, bodyH, legsH) {
  const frames = [A.legsA, A.legsB, A.legsA, A.legsB].map(l => [[A.body, A.pal, 0, 0], [l, A.pal, 0, bodyH]]);
  return buildSheet(w, bodyH + legsH, frames, OUT);
}

function dragonSheet() {
  const A = D.DRAGON, frames = [
    [[A.wingUp, A.pal, 3, 0], [A.body, A.pal, 0, 0]],
    [[A.wingDown, A.pal, 3, 2], [A.body, A.pal, 0, 0]],
    [[A.wingUp, A.pal, 3, 1], [A.body, A.pal, 0, 0]],
    [[A.wingDown, A.pal, 3, 2], [A.body, A.pal, 0, 0]]
  ];
  return buildSheet(30, 16, frames, '#2a0a08');
}

export function buildCreatureSheets() {
  const sheets = {}, gear = {};
  for (const race of RACES) {
    sheets[race] = humanoidSheet(race);
    gear[race] = { weapon: {}, armor: {} };
    for (const lv of [1, 2]) gear[race].weapon[lv] = gearSheet(D.WEAPON[lv], race, OUT);
    for (const lv of [1, 2, 3]) gear[race].armor[lv] = gearSheet(D.ARMOR[lv], race, '#20262b');
  }
  sheets.sheep = animalSheet(D.SHEEP, 15, 7, 2);
  sheets.rabbit = animalSheet(D.RABBIT, 14, 8, 2);
  sheets.chicken = animalSheet(D.CHICKEN, 14, 8, 2);
  sheets.fox = animalSheet(D.FOX, 18, 7, 2);
  sheets.wolf = animalSheet(D.WOLF, 19, 7, 2);
  sheets.bear = animalSheet(D.BEAR, 23, 10, 2);
  sheets.bee = animalSheet(D.BEE, 10, 7, 2);
  sheets.unicorn = animalSheet(D.UNICORN, 20, 9, 3);
  sheets.dragon = dragonSheet();
  return { sheets, gear };
}

// Buildings: roofs take the kingdom colour so territory is readable at a glance.
export function buildStructure(type, race, color) {
  const rows = D.STRUCTS[type], pal = { ...D.STRUCT_PAL[race] };
  if (color) { pal.r = color; pal.R = shade(color, .7); }
  return buildSheet(Math.max(...rows.map(r => r.length)), rows.length, [[[rows, pal, 0, 0]]], OUT);
}

const FLAG_FRAMES = [
  ['wcccc.', 'wcccc.', 'wccc..', 'w.....', 'w.....', 'w.....', 'w.....', 'w.....'],
  ['wccc..', 'wcccc.', 'wcccc.', 'w.....', 'w.....', 'w.....', 'w.....', 'w.....'],
  ['wcc...', 'wccc..', 'wcccc.', 'wccc..', 'w.....', 'w.....', 'w.....', 'w.....']
];
export function buildFlag(color) {
  const pal = { w: '#e8e0d0', c: color };
  return buildSheet(6, 8, FLAG_FRAMES.map(r => [[r, pal, 0, 0]]), OUT);
}
export const LOGS = { pal: { b: '#7a4f2a', B: '#4a2e18' }, rows: ['.bbbbbbb.', 'bBbbbbbBb'] };
export const HALO = { pal: { y: '#ffe680' }, rows: ['.yyyy.', 'y....y', '.yyyy.'] };
export const FISH = { pal: { o: '#ffb347', O: '#e8791f', e: '#1a1a1a', w: '#ffffff' }, rows: ['...OO..', 'OoooooO', 'oooooeo', 'OOooOoo'.slice(0, 7)] };

const one = (o, out) => buildSheet(Math.max(...o.rows.map(r => r.length)), o.rows.length, [[[o.rows, o.pal, 0, 0]]], out);
export const buildTrees = () => D.TREES.map(t => one(t, '#12331c'));
export const buildPeaks = () => D.PEAKS.map(t => one(t, null));
export const buildBushes = () => D.BUSH.map(t => one(t, '#1e3a20'));
export const buildFlames = () => D.FLAMES.map(t => one(t, null));
export const buildShadow = () => one(D.SHADOW, null);
export const buildLogs = () => one(LOGS, OUT);
export const buildHalo = () => one(HALO, null);
export const buildFish = () => one(FISH, null);

// Ground tiles: flat colour plus hand-scattered pixels, like classic top-down tilesets.
const TILE = {
  0: ['#286b7b', '#225d6d', '#3c8490'], 1: ['#55ae9f', '#3e978d', '#75c6ab'], 2: ['#dfc36c', '#c5a94e', '#f0d98f'],
  3: ['#c79a32', '#aa8128', '#e0b644'], 4: ['#5d7130', '#485b27', '#788a3d'], 5: ['#77736b', '#5b584f', '#9a9587'],
  6: ['#51402b', '#382c21', '#6d5436'], 9: ['#bfe8f5', '#9fd3e6', '#d9f4fc']
};
export function buildTile(type, variant) {
  const t = type === 8 ? 1 : type === 7 ? 3 : type, [base, dark, light] = TILE[t] || TILE[3];
  const r = newRaster(16, 16), g = rng(variant * 977 + t * 131 + 7), [br, bg, bb] = hexRgb(base);
  for (let i = 0; i < 256; i++) { r.d[i * 4] = br; r.d[i * 4 + 1] = bg; r.d[i * 4 + 2] = bb; r.d[i * 4 + 3] = 255; }
  const dots = (col, n) => { const [cr, cg, cb] = hexRgb(col); for (let k = 0; k < n; k++) { const i = ((g() * 16 | 0) * 16 + (g() * 16 | 0)) * 4; r.d[i] = cr; r.d[i + 1] = cg; r.d[i + 2] = cb; } };
  dots(dark, 14); dots(light, 10);
  if (t === 3) for (let k = 0; k < 4; k++) { const x = 1 + (g() * 12 | 0), y = g() * 12 | 0; blit(r, ['.y.', 'yy.'], { y: '#f0cf58' }, x, y); }
  if (t === 6 && g() < .6) blit(r, ['e'], { e: '#d9541e' }, g() * 15 | 0, g() * 15 | 0);
  if (t === 9) blit(r, ['ccccc', '....c', '....cccc'], { c: '#eefcff' }, 2 + (g() * 6 | 0), 2 + (g() * 6 | 0));
  if (t === 4) blit(r, ['..ddddd..', '.ddddddd.', '..ddddd..'], { d: '#485b27' }, 4, 9);   // shaded ground under trees
  return r;
}
