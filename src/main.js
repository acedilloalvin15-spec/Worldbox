import { createWorld, WORLD_WIDTH, WORLD_HEIGHT, TILE_SIZE as TS, TERRAIN as T, countNear } from './simulation/world.js';
import { spawnGroup, spawnCreature, updateCreatures, syncCreatureIds } from './simulation/creatures.js';
import { applyPower, updateEffects } from './simulation/effects.js';
import { updateWorld } from './simulation/engine.js';
import { createWeather } from './simulation/weather.js';
import { syncSettlementIds, formSettlements, updateCivilizations, resolveWars } from './simulation/civilizations.js';
import { logEvent } from './simulation/events.js';
import { POWERS } from './data/powers.js';
import { renderWorld, renderMinimap } from './ui/canvas.js';
import { buildSidebar, updateSidebar, buildHud, updateHud, resetHudCache } from './ui/hud.js';
import { renderInspector, renderHistory } from './ui/panels.js';
import { showStartModal, showHelpModal, showReferencesModal, showToast } from './ui/modals.js';
import { saveGame, loadGame, clearSave, hasSave, exportGame, importGame } from './utils/storage.js';
import { sfx, setMuted } from './utils/audio.js';
import { clamp } from './utils/random.js';

const app = document.querySelector('#app');
const TICK = 100, MAX_STEPS = 30, AUTOSAVE_MS = 20000;
const WORLD_W = WORLD_WIDTH * TS, WORLD_H = WORLD_HEIGHT * TS;

let world, creatures = [], effects = [], civs = [], weather, history = [];
let power = 'inspect', brush = 3, speed = 1, paused = false, muted = false, borders = true;
let camera = { x: 0, y: 0, zoom: 1 }, selection = null, cursor = null;
let rafId = 0, lastTime = 0, acc = 0, lastPanel = 0, lastHud = 0, lastSave = 0;
let view = { w: 800, h: 600 }, canvas, mini, resizeObs = null;
let panning = null, painting = false, lastPaint = 0, spaceDown = false, inputBound = false;
const activePointers = new Map(); let pinchState = null, touchTap = null;
const keys = new Set();
let lastInspector = '', lastHistory = '';

const $ = s => document.querySelector(s);
const powerDef = () => POWERS.find(p => p.id === power);

// ---------- world lifecycle ----------
function startNewWorld(settings = {}) {
  world = createWorld(settings); document.title = `${world.name} — WorldForge`; creatures = []; effects = []; civs = []; weather = createWeather(); history = [];
  speed = 1; paused = false; power = 'inspect'; selection = null;
  const nearTiles = (type, r) => (x, y) => countNear(world, x, y, r, type) > 0;
  for (let i = 0; i < 2; i++) spawnGroup(creatures, world, 'human', 5);
  for (let i = 0; i < 2; i++) spawnGroup(creatures, world, 'elf', 4, nearTiles(T.FOREST, 3));
  const hillFood = (x, y) => countNear(world, x, y, 4, T.MOUNTAIN) > 0 && countNear(world, x, y, 7, T.BERRY) + countNear(world, x, y, 7, T.FOREST) > 3;
  for (let i = 0; i < 2; i++) spawnGroup(creatures, world, 'dwarf', 4, hillFood);
  for (let i = 0; i < 2; i++) spawnGroup(creatures, world, 'orc', 4, hillFood);
  for (let i = 0; i < 6; i++) spawnGroup(creatures, world, 'sheep', 4);
  for (let i = 0; i < 2; i++) spawnGroup(creatures, world, 'wolf', 3);
  spawnGroup(creatures, world, 'fox', 2);
  spawnGroup(creatures, world, 'bear', 1, nearTiles(T.FOREST, 2));
  spawnGroup(creatures, world, 'turtle', 2);
  logEvent(history, world, 'A new world has been created.', 'good');
  persist(); beginSession();
}

function continueWorld() {
  const s = loadGame();
  if (!s) { showToast('Could not read the saved world. Starting a new one.'); return startNewWorld(); }
  world = s.world; creatures = s.creatures; effects = []; civs = s.civilizations || []; weather = s.weather || createWeather(); history = s.history || [];
  syncCreatureIds(creatures); syncSettlementIds(civs);
  speed = 1; paused = false; power = 'inspect'; selection = null;
  beginSession();
}

const persist = () => saveGame({ world, creatures, civilizations: civs, weather, history });
function manualSave() { showToast(persist() ? 'World saved' : 'Could not save: browser storage is unavailable'); sfx.save(); }
function exportWorldFile() {
  try {
    const blob = new Blob([exportGame({ world, creatures, civilizations: civs, weather, history })], { type: 'application/json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = `${(world.name || 'world').replace(/[^a-z0-9_-]+/gi, '-').toLowerCase()}.worldforge.json`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); showToast('World export downloaded');
  } catch { showToast('Could not export this world'); }
}
function importWorldFile(file) {
  if (!file) return;
  if (file.size > 50 * 1024 * 1024) { showToast('World file is too large (50 MB maximum)'); return; }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = importGame(String(reader.result || ''));
      if (!confirm(`Import “${data.world.name || 'Untitled World'}”? Your current world will be replaced.`)) return;
      world = data.world; creatures = data.creatures; effects = []; civs = data.civilizations || [];
      weather = data.weather || createWeather(); history = data.history || [];
      syncCreatureIds(creatures); syncSettlementIds(civs); speed = 1; paused = false; power = 'inspect'; selection = null;
      persist(); beginSession(); showToast('World imported successfully');
    } catch (error) { showToast(`Import failed: ${error.message}`); }
  };
  reader.onerror = () => showToast('Could not read the selected file');
  reader.readAsText(file);
}

function onNewWorld() { showWorldSetup({ replace: true }); }

function showWorldSetup({ replace = false } = {}) {
  const old = document.querySelector('#worldSetup'); if (old) old.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="worldSetup"><div class="modal-card setup-card"><div class="setup-head"><div><small>WORLD GENERATOR</small><h1>Create a world</h1></div><button class="icon-close" id="setupClose" aria-label="Close">×</button></div><p>Choose the shape of your new world. Every seed creates a different landscape.</p><label class="field-label" for="worldName">World name</label><input id="worldName" class="setup-input" maxlength="28" value="Evergreen Isles" placeholder="Name your world"><div class="field-label">World shape</div><div class="shape-grid"><button type="button" class="shape-choice active" data-shape="islands"><span>🏝️</span><b>Islands</b><small>One large island with smaller shores</small></button><button type="button" class="shape-choice" data-shape="continents"><span>🌎</span><b>Continents</b><small>Several large landmasses</small></button><button type="button" class="shape-choice" data-shape="archipelago"><span>🗺️</span><b>Archipelago</b><small>Scattered islands and channels</small></button><button type="button" class="shape-choice" data-shape="supercontinent"><span>🌄</span><b>Supercontinent</b><small>One huge connected landmass</small></button></div><label class="field-label" for="worldSeed">World seed <small>Leave blank for a random world</small></label><div class="seed-row"><input id="worldSeed" class="setup-input" inputmode="numeric" maxlength="8" placeholder="Random seed"><button class="btn secondary" id="randomSeed">🎲 Random</button></div><div class="setup-actions"><button class="btn secondary" id="setupCancel">Cancel</button><button class="btn" id="createWorldConfirm">✨ Generate world</button></div></div></div>`);
  let shape = 'islands';
  const close = () => document.querySelector('#worldSetup')?.remove();
  document.querySelectorAll('.shape-choice').forEach(b => b.onclick = () => { shape = b.dataset.shape; document.querySelectorAll('.shape-choice').forEach(x => x.classList.toggle('active', x === b)); });
  document.querySelector('#setupClose').onclick = close; document.querySelector('#setupCancel').onclick = close;
  document.querySelector('#worldSetup').onclick = e => { if (e.target.id === 'worldSetup') close(); };
  document.querySelector('#randomSeed').onclick = () => { document.querySelector('#worldSeed').value = String(Math.floor(Math.random()*90000000)+10000000); };
  document.querySelector('#createWorldConfirm').onclick = () => {
    const raw = document.querySelector('#worldSeed').value.trim(), seed = raw ? Number(raw) : undefined;
    if (raw && (!Number.isInteger(seed) || seed < 1)) { showToast('Enter a positive whole-number seed.'); return; }
    if (replace && !confirm('Create a new world? Your current world will be replaced.')) return;
    const name = document.querySelector('#worldName').value.trim() || 'Untitled World';
    close(); clearSave(); startNewWorld({ shape, seed, name });
  };
}

function showGameMenu() {
  if (document.querySelector('#gameMenuModal')) return;
  document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="gameMenuModal"><div class="modal-card menu-card"><div class="setup-head"><div><small>WORLDFORGE</small><h1>World menu</h1></div><button class="icon-close" id="menuClose">×</button></div><button class="menu-row" id="menuSave">💾 <span><b>Save world</b><small>Save your current progress</small></span></button><button class="menu-row" id="menuExport">📤 <span><b>Export world</b><small>Download a portable backup file</small></span></button><button class="menu-row" id="menuImport">📥 <span><b>Import world</b><small>Restore a WorldForge backup</small></span></button><input id="worldImportFile" type="file" accept=".json,.worldforge.json,application/json" hidden><button class="menu-row" id="menuNew">🌍 <span><b>Create new world</b><small>Generate a different map</small></span></button><button class="menu-row" id="menuHelp">📖 <span><b>How to play</b><small>Controls and game tips</small></span></button><button class="menu-row" id="menuReferences">📚 <span><b>References & historical context</b><small>Sources and simulation assumptions</small></span></button><button class="menu-row" id="menuPause">${paused ? '▶️' : '⏸️'} <span><b>${paused ? 'Resume simulation' : 'Pause simulation'}</b><small>Stop or continue world time</small></span></button><div class="menu-footer"><span>WorldForge · Offline sandbox</span><button class="btn secondary" id="menuBack">Close</button></div></div></div>`);
  const close = () => document.querySelector('#gameMenuModal')?.remove();
  document.querySelector('#menuClose').onclick = close; document.querySelector('#menuBack').onclick = close;
  document.querySelector('#gameMenuModal').onclick = e => { if (e.target.id === 'gameMenuModal') close(); };
  document.querySelector('#menuSave').onclick = () => { manualSave(); close(); };
  document.querySelector('#menuExport').onclick = () => { exportWorldFile(); close(); };
  document.querySelector('#menuImport').onclick = () => document.querySelector('#worldImportFile').click();
  document.querySelector('#worldImportFile').onchange = e => { const file = e.target.files?.[0]; close(); importWorldFile(file); };
  document.querySelector('#menuNew').onclick = () => { close(); onNewWorld(); };
  document.querySelector('#menuHelp').onclick = () => { close(); showHelpModal(); };
  document.querySelector('#menuReferences').onclick = () => { close(); showReferencesModal(); };
  document.querySelector('#menuPause').onclick = () => { togglePause(); close(); showGameMenu(); };
}

// ---------- DOM + loop ----------
function beginSession() {
  cancelAnimationFrame(rafId); resizeObs?.disconnect(); resetHudCache(); lastInspector = lastHistory = '';
  app.innerHTML = `<div class="topbar"><div class="brand"><span class="logo"></span><div class="brand-copy"><h1>WorldForge</h1><small id="worldLabel"></small></div></div><div id="badges" class="badges"></div>
    <button class="journal-toggle" id="journalToggle" title="World journal" aria-label="Toggle world journal">📜</button><button class="journal-toggle" id="gameMenu" title="World menu" aria-label="World menu">☰</button></div>
    <div class="layout"><main class="center"><canvas id="world" class="world"></canvas><div class="controls" id="controls"></div><canvas id="minimap" class="minimap" width="190" height="131"></canvas>
      <aside id="rightbar" class="rightbar"><div id="inspector"></div><div id="history" class="histwrap" style="flex:1;min-height:0;display:flex;flex-direction:column"></div></aside>
    </main><aside id="sidebar" class="sidebar"></aside></div>`;
  $('#worldLabel').textContent = `${world.name} · ${world.shape || 'islands'} · seed ${world.seed || '—'}`;
  buildSidebar(POWERS, { onSelect: setPower, onBrush: setBrush, onNewWorld, onHelp: showHelpModal });
  buildHud({ onSpeed: setSpeed, onPause: togglePause, onMute: toggleMute, onSave: manualSave, onFit: fitCamera, onBorders: toggleBorders });
  $('#journalToggle').onclick = () => $('#rightbar').classList.toggle('open');
  $('#gameMenu').onclick = showGameMenu;
  canvas = $('#world'); mini = $('#minimap');
  resizeObs = new ResizeObserver(resizeCanvas); resizeObs.observe($('.center')); resizeCanvas();
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', () => { if (!activePointers.size) cursor = null; });
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  mini.addEventListener('pointerdown', onMiniDown);
  mini.addEventListener('pointermove', e => { if (e.buttons & 1) onMiniDown(e); });
  $('#rightbar').addEventListener('click', e => { const b = e.target.closest('[data-priority]'); if (b) onPriority(b.dataset.priority); });
  bindGlobalInput();
  fitCamera(); refreshUi(true);
  lastTime = performance.now(); lastSave = lastTime; acc = 0;
  rafId = requestAnimationFrame(frame);
}

function resizeCanvas() {
  const box = $('.center'); if (!box || !canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight);
  canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr); canvas._dpr = dpr;
  view = { w, h }; clampCamera();
}

// camera is in world pixels (tile * TILE_SIZE); the old code mixed pixels and tiles
const minZoom = () => Math.max(.2, Math.min(view.w / WORLD_W, view.h / WORLD_H) * .98);
function clampCamera() {
  const vw = view.w / camera.zoom, vh = view.h / camera.zoom;
  camera.x = WORLD_W <= vw ? (WORLD_W - vw) / 2 : clamp(camera.x, 0, WORLD_W - vw);
  camera.y = WORLD_H <= vh ? (WORLD_H - vh) / 2 : clamp(camera.y, 0, WORLD_H - vh);
}
function fitCamera() {
  camera.zoom = clamp(Math.min(view.w / (WORLD_W * .62), view.h / (WORLD_H * .62)), minZoom(), 2);
  camera.x = WORLD_W / 2 - view.w / camera.zoom / 2; camera.y = WORLD_H / 2 - view.h / camera.zoom / 2; clampCamera();
}
function toWorld(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / camera.zoom + camera.x, y: (e.clientY - r.top) / camera.zoom + camera.y };
}

// ---------- controls ----------
function setPower(id) { power = id; if (id !== 'inspect') selection = null; updateSidebar(POWERS, power, brush); refreshUi(true); sfx.select(); }
function setBrush(v) { brush = clamp(v, 1, 14); updateSidebar(POWERS, power, brush); }
function setSpeed(v) { speed = v; paused = false; refreshHud(); sfx.select(); }
function toggleBorders() { borders = !borders; refreshHud(); }
function togglePause() { paused = !paused; refreshHud(); }
function toggleMute() { muted = !muted; setMuted(muted); refreshHud(); }
function onPriority(p) {
  if (selection?.kind !== 'settlement') return;
  selection.ref.priority = p;
  logEvent(history, world, `${selection.ref.name} will focus on ${p}.`, 'warn'); refreshUi(true); sfx.select();
}

function pickAt(e) {
  const p = toWorld(e), px = p.x / TS, py = p.y / TS;
  let best = null, bd = 1.6;
  for (const c of creatures) {
    const d = Math.hypot(px - (c.x + .5), py - (c.y - .1));
    if (d < bd + (c.type === 'dragon' ? .8 : 0)) { bd = d; best = c; }
  }
  if (best) return { kind: 'creature', ref: best };
  let near = null; bd = 99;
  for (const s of civs) {
    const d = Math.min(Math.hypot(px - s.x - .5, py - s.y - .5), ...s.structures.map(b => Math.hypot(px - b.x - .5, py - b.y - .2) * 1.5));
    if (d < 3 && d < bd) { bd = d; near = s; }
  }
  return near ? { kind: 'settlement', ref: near } : null;
}

function paintAt(e, first) {
  const p = toWorld(e), tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS), before = effects.length;
  applyPower(world, creatures, effects, power, tx, ty, brush, civs, weather, history, !first);
  for (let i = before; i < effects.length; i++) effects[i].sounded = true;   // player effects already have their own sound
  if (first) {
    if (['lightning', 'meteor', 'earthquake', 'fireball', 'plague'].includes(power)) sfx.disaster();
    else if (['heal', 'bless', 'curse', 'freeze', 'teleport', 'summon_dragon', 'summon_unicorn'].includes(power)) sfx.magic();
    else sfx.spawn();
  }
}

function pointerDistance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function pointerMidpoint(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
function onDown(e) {
  if (e.pointerType === 'touch') {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    if (activePointers.size === 2) {
      const [a, b] = [...activePointers.values()], mid = pointerMidpoint(a, b);
      pinchState = { distance: Math.max(1, pointerDistance(a, b)), zoom: camera.zoom, mid,
        worldX: (mid.x - canvas.getBoundingClientRect().left) / camera.zoom + camera.x,
        worldY: (mid.y - canvas.getBoundingClientRect().top) / camera.zoom + camera.y };
      painting = false; touchTap = null; panning = null; e.preventDefault(); return;
    }
    if (activePointers.size > 2) return;
    if (power === 'inspect') { touchTap = { x: e.clientX, y: e.clientY, moved: false }; return; }
  }
  if (e.button === 1 || e.button === 2 || spaceDown) {
    panning = { x: e.clientX, y: e.clientY, cx: camera.x, cy: camera.y }; canvas.setPointerCapture(e.pointerId); e.preventDefault(); return;
  }
  if (e.button !== 0) return;
  if (power === 'inspect') {
    if (e.pointerType === 'touch') return;
    selection = pickAt(e); refreshUi(true); sfx.select(); return;
  }
  canvas.setPointerCapture(e.pointerId); paintAt(e, true);
  if (powerDef()?.brush) { painting = true; lastPaint = performance.now(); }
}
function onMove(e) {
  if (e.pointerType === 'touch' && activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinchState && activePointers.size >= 2) {
      const [a, b] = [...activePointers.values()], mid = pointerMidpoint(a, b);
      const rect = canvas.getBoundingClientRect();
      camera.zoom = clamp(pinchState.zoom * pointerDistance(a, b) / pinchState.distance, minZoom(), 3.5);
      camera.x = pinchState.worldX - (mid.x - rect.left) / camera.zoom;
      camera.y = pinchState.worldY - (mid.y - rect.top) / camera.zoom;
      clampCamera(); e.preventDefault(); return;
    }
    if (touchTap && activePointers.size === 1) {
      const dx = e.clientX - touchTap.x, dy = e.clientY - touchTap.y;
      if (!touchTap.moved && Math.hypot(dx, dy) > 7) {
        touchTap.moved = true; panning = { x: touchTap.x, y: touchTap.y, cx: camera.x, cy: camera.y };
      }
    }
  }
  if (panning) {
    camera.x = panning.cx - (e.clientX - panning.x) / camera.zoom; camera.y = panning.cy - (e.clientY - panning.y) / camera.zoom; clampCamera(); cursor = null; return;
  }
  if (touchTap?.moved && power === 'inspect') return;
  const p = toWorld(e), def = powerDef();
  cursor = power === 'inspect' ? null : { x: Math.floor(p.x / TS), y: Math.floor(p.y / TS), r: def?.brush ? brush : 0 };
  if (painting && performance.now() - lastPaint > 60) { lastPaint = performance.now(); paintAt(e, false); }
}
function onUp(e) {
  if (e?.pointerType === 'touch' && activePointers.has(e.pointerId)) {
    activePointers.delete(e.pointerId);
    if (pinchState) { pinchState = null; touchTap = null; panning = null; }
    else if (touchTap) {
      if (!touchTap.moved && power === 'inspect') { selection = pickAt({ clientX: touchTap.x, clientY: touchTap.y }); refreshUi(true); sfx.select(); }
      touchTap = null;
    }
  }
  if (painting) persist(); painting = false; panning = null;
}
function onWheel(e) {
  e.preventDefault();
  const r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
  const wx = mx / camera.zoom + camera.x, wy = my / camera.zoom + camera.y;
  camera.zoom = clamp(camera.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), minZoom(), 3.5);
  camera.x = wx - mx / camera.zoom; camera.y = wy - my / camera.zoom; clampCamera();
}
function onMiniDown(e) {
  const r = mini.getBoundingClientRect();
  camera.x = (e.clientX - r.left) / r.width * WORLD_W - view.w / camera.zoom / 2;
  camera.y = (e.clientY - r.top) / r.height * WORLD_H - view.h / camera.zoom / 2; clampCamera();
}

function bindGlobalInput() {
  if (inputBound) return; inputBound = true;                       // listeners used to be re-added on every new world
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('blur', () => { keys.clear(); spaceDown = false; onUp(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && world) { persist(); paused = true; refreshHud(); } });
  window.addEventListener('beforeunload', () => { if (world) persist(); });
  window.addEventListener('keydown', e => {
    if (!world || document.querySelector('#helpModal') || /INPUT|TEXTAREA/.test(e.target.tagName) && e.code !== 'Escape') return;
    if (e.code === 'Space') { e.preventDefault(); spaceDown = true; return; }
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { keys.add(k); e.preventDefault(); return; }
    if (k === 'p') togglePause();
    else if (k === 'm') toggleMute();
    else if (k === 'b') toggleBorders();
    else if (k >= '1' && k <= '4') setSpeed([.5, 1, 3, 8][Number(k) - 1]);
    else if (k === '[') setBrush(brush - 1);
    else if (k === ']') setBrush(brush + 1);
    else if (k === 'escape') setPower('inspect');
  });
  window.addEventListener('keyup', e => { if (e.code === 'Space') spaceDown = false; keys.delete(e.key.toLowerCase()); });
}

// ---------- UI refresh ----------
const refreshHud = () => updateHud({ world, creatures, speed, paused, civs, weather, muted, borders });
function refreshUi(force = false) {
  updateSidebar(POWERS, power, brush);
  if (selection && (selection.kind === 'creature' ? !creatures.includes(selection.ref) : !civs.includes(selection.ref))) selection = null;
  const insp = renderInspector({ selection, civs }), hist = renderHistory(history);
  if (force || insp !== lastInspector) { $('#inspector').innerHTML = insp; lastInspector = insp; }
  if (force || hist !== lastHistory) {
    const old = $('#history .history')?.scrollTop || 0;
    $('#history').innerHTML = hist; lastHistory = hist;
    const h = $('#history .history'); if (h) h.scrollTop = old;
  }
  refreshHud();
}

const EFFECT_SFX = { battle: sfx.battle, build: sfx.build, lightning: sfx.disaster, meteor: sfx.disaster, earthquake: sfx.disaster, tornado: sfx.disaster };
function stepSim() {
  updateWorld(world);
  updateCreatures(world, creatures, effects, history);
  // Keep civilization simulation in the actual game loop. These systems previously
  // existed as modules but were not being advanced during normal gameplay.
  formSettlements(civs, creatures, world, history);
  updateCivilizations(world, civs, creatures, effects, history);
  resolveWars(world, civs, creatures, effects, history);
  updateEffects(world, creatures, effects, civs, weather, history);
}

function frame(now) {
  rafId = requestAnimationFrame(frame);
  const dt = Math.min(now - lastTime, 250); lastTime = now;      // a background tab used to build up a huge backlog and freeze on return
  if (keys.size) {
    const sp = 700 * dt / 1000 / camera.zoom;
    if (keys.has('a') || keys.has('arrowleft')) camera.x -= sp; if (keys.has('d') || keys.has('arrowright')) camera.x += sp;
    if (keys.has('w') || keys.has('arrowup')) camera.y -= sp; if (keys.has('s') || keys.has('arrowdown')) camera.y += sp;
    clampCamera();
  }
  if (!paused) {
    acc += dt * speed; let steps = 0;
    while (acc >= TICK && steps < MAX_STEPS) { stepSim(); acc -= TICK; steps++; }
    if (steps === MAX_STEPS) acc = 0;
    for (const e of effects) if (!e.sounded) { e.sounded = true; EFFECT_SFX[e.type]?.(); }
  }
  renderWorld(canvas, { world, creatures, effects, civs, weather, camera, time: now, alpha: paused ? 1 : Math.min(1, acc / TICK), cursor, selection, showBorders: borders });
  renderMinimap(mini, world, civs, camera, view.w, view.h, borders);
  if (now - lastPanel > 400) { lastPanel = now; refreshUi(); }
  else if (now - lastHud > 150) { lastHud = now; refreshHud(); }
  if (now - lastSave > AUTOSAVE_MS) { lastSave = now; persist(); }
}

function boot() {
  app.innerHTML = '';
  showStartModal({ hasSave: hasSave(), onNew: () => showWorldSetup(), onContinue: continueWorld, onHelp: showHelpModal });
}
boot();
