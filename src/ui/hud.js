import { countTypes } from '../simulation/creatures.js';
import { dayInfo } from '../simulation/clock.js';
import { SPECIES } from '../data/creatures/species.js';

const WEATHER_ICON = { clear: '☀️', rain: '🌧️', storm: '⛈️', snow: '🌨️', heatwave: '🥵', tornado: '🌪️' };

const CAT_ICON = { Tools: '🔍', Life: '👪', Food: '🍎', Terrain: '🏔️', Disasters: '☄️', Divine: '😇', Magic: '🔮', Fantasy: '🐉', Weather: '⛅' };
let activeCat = 'Tools', lastSelected = null, powerList = [];

// Built once. Category tabs (like WorldBox's bottom bar) keep the tool list short instead of one long scroll.
// Handlers use event delegation, so updating state never destroys a button mid-click.
export function buildSidebar(powers, h) {
  powerList = powers;
  const el = document.querySelector('#sidebar'), cats = [...new Set(powers.map(p => p.category))];
  el.innerHTML = `<div class="dock-head">
      <div class="cat-tabs" id="catTabs">${cats.map(c => `<button class="cat" data-cat="${c}" title="${c}" aria-label="${c}"><span class="icon">${CAT_ICON[c] || '•'}</span><span class="name">${c}</span></button>`).join('')}</div>
      <div class="dock-tools">
        <label class="brush-control" for="brush"><span>Brush</span><input id="brush" type="range" min="1" max="14" aria-label="Brush size"><span class="badge" id="brushLabel"></span></label>
        <div class="row-btns"><button class="dock-action" id="newWorld" title="New world" aria-label="New world">🌍</button><button class="dock-action" id="help" title="Help" aria-label="Help">?</button></div>
      </div>
    </div>
    <div class="power-card" id="powerCard"></div>
    <div class="tool-grid" id="toolGrid"></div>`;
  lastSelected = null;
  el.onclick = e => {
    const b = e.target.closest('[data-power]');
    if (b) return h.onSelect(b.dataset.power);
    const c = e.target.closest('[data-cat]');
    if (c) { activeCat = c.dataset.cat; renderGrid(lastSelected); return; }
    if (e.target.closest('#newWorld')) return h.onNewWorld();
    if (e.target.closest('#help')) h.onHelp();
  };
  el.querySelector('#brush').oninput = e => h.onBrush(Number(e.target.value));
}

function renderGrid(selected) {
  const el = document.querySelector('#sidebar'); if (!el) return;
  el.querySelector('#toolGrid').innerHTML = powerList.filter(p => p.category === activeCat).map(p =>
    `<button class="tool ${p.id === selected ? 'active' : ''}" data-power="${p.id}" title="${p.label}: ${p.description}" aria-label="${p.label}"><span class="icon">${p.icon}</span><span class="name">${p.label}</span></button>`).join('');
  el.querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('active', b.dataset.cat === activeCat));
}

export function updateSidebar(powers, selected, brush) {
  const el = document.querySelector('#sidebar'); if (!el) return;
  const p = powers.find(x => x.id === selected);
  if (selected !== lastSelected) {                      // jump to the tab of a power picked by hotkey, then rebuild the grid
    lastSelected = selected;
    if (p) activeCat = p.category;
    renderGrid(selected);
    if (p) el.querySelector('#powerCard').innerHTML = `<span class="icon">${p.icon}</span><div><b>${p.label}</b><small>${p.description} ${p.brush ? 'Hold and drag to paint.' : p.id === 'inspect' ? '' : 'Click to use.'}</small></div>`;
  } else el.querySelectorAll('[data-power]').forEach(b => b.classList.toggle('active', b.dataset.power === selected));
  const r = el.querySelector('#brush'); if (r && Number(r.value) !== brush) r.value = brush;
  el.querySelector('#brushLabel').textContent = brush;
}

export function buildHud(h) {
  document.querySelector('#controls').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.speed) h.onSpeed(Number(b.dataset.speed));
    else if (b.id === 'pause') h.onPause();
    else if (b.id === 'mute') h.onMute();
    else if (b.id === 'save') h.onSave();
    else if (b.id === 'fit') h.onFit();
    else if (b.id === 'borders') h.onBorders();
  };
}

const cache = { badges: '', controls: '' };
export function resetHudCache() { cache.badges = ''; cache.controls = ''; }

export function updateHud({ world, creatures, speed, paused, civs, weather, muted, borders = true }) {
  const n = countTypes(creatures), day = dayInfo(world.tick), military = civs.reduce((s, c) => s + c.military, 0);
  const baseTypes = new Set(['human', 'elf', 'dwarf', 'orc', 'sheep', 'wolf']);
  const extraCreatures = Object.entries(SPECIES)
    .filter(([type]) => !baseTypes.has(type) && n[type])
    .map(([type, species]) => `<div class="badge" title="${species.label}">${species.icon} ${n[type]}</div>`)
    .join('');
  const badges = `<div class="badge" title="Time of day">${day.icon} Day ${day.day}, ${day.label.toLowerCase()}</div><div class="badge" title="Humans">🧍 ${n.human || 0}</div><div class="badge" title="Elves">🧝 ${n.elf || 0}</div><div class="badge" title="Dwarves">🧔 ${n.dwarf || 0}</div><div class="badge" title="Orcs">👹 ${n.orc || 0}</div><div class="badge" title="Sheep">🐑 ${n.sheep || 0}</div><div class="badge" title="Wolves">🐺 ${n.wolf || 0}</div>${extraCreatures}<div class="badge" title="Settlements">🏘️ ${civs.length}</div><div class="badge" title="Military strength">⚔️ ${military}</div><div class="badge" title="Weather">${WEATHER_ICON[weather?.type] ?? '☀️'} ${weather?.type ?? 'clear'}</div><div class="badge" title="Fires burning">🔥 ${world.fire.size}</div>`;
  if (badges !== cache.badges) { document.querySelector('#badges').innerHTML = badges; cache.badges = badges; }
  const sp = v => `<button class="control ${speed === v ? 'active' : ''}" data-speed="${v}" aria-pressed="${speed === v}">${v}x</button>`;
  const controls = `${sp(.5)}${sp(1)}${sp(3)}${sp(8)}<button class="control ${paused ? 'active' : ''}" id="pause">${paused ? 'Resume' : 'Pause'}</button><button class="control ${muted ? 'active' : ''}" id="mute">${muted ? 'Sound off' : 'Sound on'}</button><button class="control ${borders ? 'active' : ''}" id="borders" title="Toggle kingdom borders (B)">Borders</button><button class="control" id="save">Save</button><button class="control" id="fit">Fit view</button>`;
  if (controls !== cache.controls) { document.querySelector('#controls').innerHTML = controls; cache.controls = controls; }
}
