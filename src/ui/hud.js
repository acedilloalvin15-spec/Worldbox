import { countTypes } from '../simulation/creatures.js';
import { dayInfo } from '../simulation/clock.js';
import { portrait } from './sprites.js';
import { blit, newRaster, rasterToCanvas } from './bitmap.js';
import { buildFish, buildFlames, buildHalo, buildPeaks, buildTile } from './spritebuild.js';
import { mk } from './pixel.js';
import { iconUrl, TOOL_ICON } from './icons.js';

const CREATURE_ICONS = new Set(['human', 'elf', 'dwarf', 'orc', 'sheep', 'rabbit', 'chicken', 'fox', 'wolf', 'bear', 'bee', 'dragon', 'unicorn']);
const TILE_ICONS = { land: 3, water: 1, forest: 4, mountain: 5, sand: 2, berry_bush: 7 };
const toolIconCache = new Map();

function toolIcon(power) {
  if (toolIconCache.has(power.id)) return toolIconCache.get(power.id);
  const type = power.id.replace(/^summon_/, '');
  const sprite = CREATURE_ICONS.has(type) ? portrait(type) : '';
  let src = sprite || (TOOL_ICON[power.id] ? iconUrl(TOOL_ICON[power.id]) : '');
  if (!src && power.id === 'fish') src = rasterToCanvas(buildFish(), mk).toDataURL();
  if (!src && TILE_ICONS[power.id] !== undefined) src = rasterToCanvas(buildTile(TILE_ICONS[power.id], 1), mk).toDataURL();
  if (!src && ['fire', 'fireball'].includes(power.id)) src = rasterToCanvas(buildFlames()[0], mk).toDataURL();
  if (!src && ['heal', 'bless'].includes(power.id)) src = rasterToCanvas(buildHalo(), mk).toDataURL();
  if (!src && ['earthquake', 'meteor'].includes(power.id)) src = rasterToCanvas(buildPeaks()[0], mk).toDataURL();
  if (!src && DIPLOMACY_ART[power.id]) {
    const art = DIPLOMACY_ART[power.id];
    src = rasterToCanvas(blit(newRaster(12, 12), art.rows, art.palette), mk).toDataURL();
  }
  if (!src) {
    const canvas = mk(12, 12), ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffe19a';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText((power.label || '?')[0].toUpperCase(), 6, 6);
    src = canvas.toDataURL();
  }
  toolIconCache.set(power.id, src);
  return src;
}

const CATEGORIES = [
  { id: 'Terrain', label: 'Terrain', powers: ['Food', 'Terrain'] },
  { id: 'Life', label: 'Life', powers: ['Life', 'Fantasy'] },
  { id: 'Kingdoms', label: 'Kingdoms', powers: ['Tools', 'Diplomacy'] },
  { id: 'Powers', label: 'Powers', powers: ['Divine', 'Magic', 'Weather'] },
  { id: 'Destruction', label: 'Destruction', powers: ['Disasters'] }
];
const CATEGORY_ART = {
  Terrain: { rows: ['.....OO.....', '....OSOO....', '...OSMMOO...', '..OSMMMMOO..', '.OSMMMMMMOO.', 'OSSSSSMMMMOO', 'OGGGGGGGGGGO', 'OGgGgGGgGGGO', 'OGGGGGGGGGGO', '.OGGGGGGGGO.', '..OOOOOOOO..', '............'], palette: { O: '#392a27', S: '#d9f3ff', M: '#858a91', G: '#73ad49', g: '#4d8439' } },
  Life: { rows: ['...OP..PO...', '...OP..PO...', '...OP..PO...', '..OOFFFFOO..', '.OFFFFFFFFO.', '.OFFKFFKFFO.', '.OFFKFFKFFO.', '.OFFFFFFFFO.', '..OFFPPFO...', '...OOFFOO...', '....OOOO....', '............'], palette: { O: '#392a27', F: '#f6d9c8', P: '#e989a4', K: '#241a20' } },
  Kingdoms: { rows: ['............', '...O....O...', '...OG..GO...', '..OOGGGGOO..', '.OOGGGGGGOO.', 'OOGGGGGGGGOO', 'OGOOOOOOOOOG', 'OGYYYYYYYGGO', 'OGYYYYYYYGGO', 'OGOOOOOOOOOG', '.OOOOOOOOOO.', '............'], palette: { O: '#392a27', G: '#9b5b28', Y: '#f2c65d' } },
  Powers: { rows: ['.....YY.....', '....YYYY....', '..O.YYYY.O..', '...OYYYYO...', '....OYYO....', 'OOOOOYYOOOOO', 'OYYYYYYYYYYO', 'OOOOOYYOOOOO', '....OYYO....', '...OYYYYO...', '..O.YYYY.O..', '.....YY.....'], palette: { O: '#9c5e29', Y: '#ffe477' } },
  Destruction: { rows: ['.....O......', '....OFO.....', '....OFFO....', '...OFFFO....', '...OFFFO....', '..OFFYFFO...', '..OFFYYFFO..', '.OFFYYYFFO..', '.OFFYYYFFO..', '.OFFYYYFFO..', '..OOOOOOOO..', '............'], palette: { O: '#54252a', F: '#f26a38', Y: '#ffd45c' } },
  More: { rows: ['............', '............', '..YY....YY..', '..YY....YY..', '............', '....YYYY....', '....YYYY....', '............', '..YY....YY..', '..YY....YY..', '............', '............'], palette: { Y: '#ffe19a' } }
};
const DIPLOMACY_ART = {
  befriend: { rows: ['............', '..GG....GG..', '.GGGG..GGGG.', '.GGGGGGGGGG.', '..GGGGGGGG..', '...GGGGGG...', '....GGGG....', '.....GG.....', '............', '............', '............', '............'], palette: { G: '#77d79c' } },
  alliance: { rows: ['............', '..GGG..GGG..', '.G...GG...G.', '.G...GG...G.', '.G...GG...G.', '..GGG..GGG..', '...GG..GG...', '....G..G.....', '....GGGG.....', '.....GG......', '............', '............'], palette: { G: '#79c5ef' } },
  gossip: { rows: ['............', '..YYYYYY....', '.Y......Y...', '.Y..Y...Y...', '.Y......Y...', '..YYYYYY....', '....Y.......', '.....Y......', '............', '............', '............', '............'], palette: { Y: '#f1c96b' } }
};
const categoryIconCache = new Map();
let activeCat = 'Kingdoms', lastSelected = null, powerList = [];

function categoryIcon(id) {
  if (!categoryIconCache.has(id)) {
    const art = CATEGORY_ART[id];
    const raster = blit(newRaster(12, 12), art.rows, art.palette);
    categoryIconCache.set(id, rasterToCanvas(raster, mk).toDataURL());
  }
  return categoryIconCache.get(id);
}

const categoryForPower = power => CATEGORIES.find(group => group.ids?.includes(power.id))?.id
  ?? CATEGORIES.find(group => group.powers.includes(power.category))?.id ?? 'Kingdoms';

// Built once. Category tabs (like WorldBox's bottom bar) keep the tool list short instead of one long scroll.
// Handlers use event delegation, so updating state never destroys a button mid-click.
export function buildSidebar(powers, h) {
  powerList = powers;
  const el = document.querySelector('#sidebar');
  el.innerHTML = `<div class="dock-head">
      <div class="cat-tabs" id="catTabs">${CATEGORIES.map(c => `<button class="cat" data-cat="${c.id}" title="${c.label}" aria-label="${c.label}"><img class="category-icon" src="${categoryIcon(c.id)}" alt=""><span class="name">${c.label}</span></button>`).join('')}<button class="cat more-tab" id="moreTab" title="More" aria-label="More" aria-haspopup="menu" aria-expanded="false"><img class="category-icon" src="${categoryIcon('More')}" alt=""><span class="name">More</span></button></div>
      <div class="more-menu" id="moreMenu" role="menu" aria-label="More options">
        <button class="more-action" id="newWorld" data-menu-action="new" role="menuitem">New world</button>
        <button class="more-action" id="help" data-menu-action="help" role="menuitem">Help</button>
      </div>
    </div>
    <div class="power-card" id="powerCard"></div>
    <div class="tool-grid" id="toolGrid"></div>`;
  lastSelected = null;
  el.onclick = e => {
    const b = e.target.closest('[data-power]');
    if (b) { el.querySelector('#moreMenu').classList.remove('open'); return h.onSelect(b.dataset.power); }
    if (e.target.closest('#moreTab')) {
      const menu = el.querySelector('#moreMenu'), open = menu.classList.toggle('open');
      e.target.closest('#moreTab').setAttribute('aria-expanded', String(open));
      return;
    }
    const action = e.target.closest('[data-menu-action]');
    if (action) {
      el.querySelector('#moreMenu').classList.remove('open');
      el.querySelector('#moreTab').setAttribute('aria-expanded', 'false');
      if (action.dataset.menuAction === 'new') return h.onNewWorld();
      if (action.dataset.menuAction === 'help') return h.onHelp();
    }
    const c = e.target.closest('[data-cat]');
    if (c) {
      el.querySelector('#moreMenu').classList.remove('open');
      el.querySelector('#moreTab').setAttribute('aria-expanded', 'false');
      activeCat = c.dataset.cat; renderGrid(lastSelected); return;
    }
  };
}

function renderGrid(selected) {
  const el = document.querySelector('#sidebar'); if (!el) return;
  const category = CATEGORIES.find(c => c.id === activeCat);
  el.querySelector('#toolGrid').innerHTML = powerList.filter(p =>
    category?.ids?.includes(p.id) || (category?.powers.includes(p.category) && !category.exclude?.includes(p.id))
  ).map(p =>
    `<button class="tool ${p.id === selected ? 'active' : ''}" data-power="${p.id}" title="${p.label}: ${p.description}" aria-label="${p.label}"><img class="tool-icon" src="${toolIcon(p)}" alt=""><span class="name">${p.label}</span></button>`).join('');
  el.querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('active', b.dataset.cat === activeCat));
}

export function updateSidebar(powers, selected) {
  const el = document.querySelector('#sidebar'); if (!el) return;
  const p = powers.find(x => x.id === selected);
  if (selected !== lastSelected) {                      // jump to the tab of a power picked by hotkey, then rebuild the grid
    lastSelected = selected;
    if (p) activeCat = categoryForPower(p);
    renderGrid(selected);
    if (p) el.querySelector('#powerCard').innerHTML = `<img class="power-icon" src="${toolIcon(p)}" alt=""><div><b>${p.label}</b><small>${p.description} ${p.brush ? 'Hold and drag to paint.' : p.id === 'inspect' ? '' : 'Click to use.'}</small></div>`;
  } else el.querySelectorAll('[data-power]').forEach(b => b.classList.toggle('active', b.dataset.power === selected));
}

export function buildHud(h) {
  document.querySelector('#controls').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'speed') h.onSpeedCycle();
    else if (b.id === 'brushSize') h.onBrushCycle();
    else if (b.id === 'pause') h.onPause();
    else if (b.id === 'mute') h.onMute();
    else if (b.id === 'save') h.onSave();
    else if (b.id === 'fit') h.onFit();
    else if (b.id === 'borders') h.onBorders();
    else if (b.id === 'pan') h.onPan();
  };
}

const cache = { badges: '', controls: '' };
export function resetHudCache() { cache.badges = ''; cache.controls = ''; }

export function updateHud({ world, creatures, speed, brush, paused, civs, weather, muted, borders = true, mobilePan = false }) {
  const n = countTypes(creatures), day = dayInfo(world.tick), military = civs.reduce((s, c) => s + c.military, 0);
  const people = ['human', 'elf', 'dwarf', 'orc'].reduce((sum, type) => sum + (n[type] || 0), 0);
  const total = Object.values(n).reduce((sum, count) => sum + count, 0);
  const weatherName = (weather?.type ?? 'clear').replace(/^\w/, c => c.toUpperCase());
  const dayText = day.label === 'Day' ? `Day ${day.day}` : `${day.label} ${day.day}`;
  const badges = `<div class="badge" title="${day.label}">${dayText}</div><div class="badge" title="People">People ${people}</div><div class="badge" title="Kingdoms">Kingdoms ${civs.length}</div><div class="badge" title="Creatures">Creatures ${total}</div><div class="badge" title="Military strength">Military ${military}</div><div class="badge" title="Weather">Weather ${weatherName}</div><div class="badge" title="Fires burning">Fires ${world.fire.size}</div>`;
  if (badges !== cache.badges) { document.querySelector('#badges').innerHTML = badges; cache.badges = badges; }
  const controls = `<button class="control speed-control" id="speed" title="Cycle simulation speed" aria-label="Cycle simulation speed">Speed ${speed}x</button><button class="control ${paused ? 'active' : ''}" id="pause" aria-pressed="${paused}">${paused ? 'Resume' : 'Pause'}</button><button class="control ${mobilePan ? 'active' : ''}" id="pan" aria-pressed="${mobilePan}">Pan</button><button class="control brush-size-control" id="brushSize" title="Cycle brush size" aria-label="Brush size ${brush}">Brush ${brush}</button><button class="control ${muted ? 'active' : ''}" id="mute">${muted ? 'Muted' : 'Sound'}</button><button class="control ${borders ? 'active' : ''}" id="borders" title="Toggle kingdom borders (B)">Borders</button><button class="control" id="save">Save</button><button class="control" id="fit">Fit</button>`;
  if (controls !== cache.controls) { document.querySelector('#controls').innerHTML = controls; cache.controls = controls; }
}
