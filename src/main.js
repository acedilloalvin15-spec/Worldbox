import { createWorld, expandWorld, WORLD_WIDTH, WORLD_HEIGHT, TILE_SIZE as TS } from './simulation/world.js';
import { spawnGroup, updateCreatures, syncCreatureIds } from './simulation/creatures.js';
import { applyPower, updateEffects } from './simulation/effects.js';
import { updateWorld } from './simulation/engine.js';
import { createWeather } from './simulation/weather.js';
import { syncSettlementIds, befriendKingdoms, formAlliance, spreadRumors } from './simulation/civilizations.js';
import { logEvent } from './simulation/events.js';
import { POWERS } from './data/powers.js';
import { renderWorld } from './ui/canvas.js';
import { buildSidebar, updateSidebar, buildHud, updateHud, resetHudCache } from './ui/hud.js';
import { renderInspector, renderHistory } from './ui/panels.js';
import { showStartModal, showHelpModal, showToast } from './ui/modals.js';
import { saveGame, loadGame, clearSave, hasSave } from './utils/storage.js';
import { sfx, setMuted, unlockAudio } from './utils/audio.js';
import { clamp } from './utils/random.js';

const app = document.querySelector('#app');
const TICK = 100, MAX_STEPS = 30, AUTOSAVE_MS = 20000;
const WORLD_W = WORLD_WIDTH * TS, WORLD_H = WORLD_HEIGHT * TS;
const initialSpeed = () => .5;
const isPhoneViewport = () => window.matchMedia('(max-width:760px)').matches || /iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent);

let world, creatures = [], effects = [], civs = [], weather, history = [];
let power = 'inspect', brush = 3, speed = initialSpeed(), paused = false, muted = false, borders = true;
let camera = { x: 0, y: 0, zoom: 1 }, selection = null, cursor = null;
let rafId = 0, lastTime = 0, acc = 0, lastPanel = 0, lastHud = 0, lastSave = 0;
let view = { w: 800, h: 600 }, canvas, resizeObs = null;
let panning = null, painting = false, lastPaint = 0, spaceDown = false, inputBound = false;
let mobilePan = false;
let pendingInspect = null;
const activePointers = new Map();
let pinch = null;
const keys = new Set();
let lastInspector = '', lastHistory = '';

const $ = s => document.querySelector(s);
const powerDef = () => POWERS.find(p => p.id === power);

// ---------- world lifecycle ----------
function startNewWorld() {
  unlockAudio();
  world = createWorld(); creatures = []; effects = []; civs = []; weather = createWeather(); history = [];
  speed = initialSpeed(); paused = false; power = 'inspect'; selection = null;
  for (let i = 0; i < 6; i++) spawnGroup(creatures, world, 'sheep', 4);
  for (let i = 0; i < 2; i++) spawnGroup(creatures, world, 'wolf', 3);
  for (let i = 0; i < 2; i++) spawnGroup(creatures, world, 'rabbit', 5);
  for (let i = 0; i < 2; i++) spawnGroup(creatures, world, 'chicken', 3);
  spawnGroup(creatures, world, 'fox', 2);
  spawnGroup(creatures, world, 'bear', 2);
  spawnGroup(creatures, world, 'bee', 2);
  logEvent(history, world, 'A new world has been created.', 'good');
  persist(); beginSession();
}

function offsetWorldResidents(offsetX, offsetY) {
  for (const c of creatures) {
    c.x += offsetX; c.y += offsetY;
    if (Number.isFinite(c.px)) c.px += offsetX;
    if (Number.isFinite(c.py)) c.py += offsetY;
    c.tx = c.ty = c.food = c.workTarget = null;
  }
  for (const civ of civs) {
    civ.x += offsetX; civ.y += offsetY;
    for (const structure of civ.structures || []) {
      structure.x += offsetX; structure.y += offsetY;
    }
  }
  if (Number.isFinite(weather?.tx)) weather.tx += offsetX;
  if (Number.isFinite(weather?.ty)) weather.ty += offsetY;
}

function reduceSavedBeePopulation() {
  let retained = 0;
  const before = creatures.length;
  creatures = creatures.filter(c => c.type !== 'bee' || retained++ < 2);
  return before - creatures.length;
}

function continueWorld() {
  unlockAudio();
  const s = loadGame();
  if (!s) { showToast('Could not read the saved world. Starting a new one.'); return startNewWorld(); }
  const expanded = expandWorld(s.world);
  world = expanded.world; creatures = s.creatures; effects = []; civs = s.civilizations || []; weather = s.weather || createWeather(); history = s.history || [];
  const removedBees = reduceSavedBeePopulation();
  const worldExpanded = Boolean(expanded.offsetX || expanded.offsetY);
  if (worldExpanded) {
    offsetWorldResidents(expanded.offsetX, expanded.offsetY);
  }
  syncCreatureIds(creatures); syncSettlementIds(civs);
  if ((worldExpanded || removedBees) && !persist()) showToast('World updated, but the changes could not be saved.');
  else if (removedBees) showToast('Reduced saved bee population to two.');
  speed = initialSpeed(); paused = false; power = 'inspect'; selection = null;
  beginSession();
}

const persist = () => saveGame({ world, creatures, civilizations: civs, weather, history });
function manualSave() { showToast(persist() ? 'World saved' : 'Could not save: browser storage is unavailable'); sfx.save(); }
function playThunder() {
  const playback = sfx.thunder();
  playback?.catch(() => showToast('Thunder audio could not be played.'));
}

function onNewWorld() {
  if (confirm('Create a new world? Current progress will be replaced.')) { clearSave(); startNewWorld(); }
}

// ---------- DOM + loop ----------
function beginSession() {
  cancelAnimationFrame(rafId); resizeObs?.disconnect(); resetHudCache(); lastInspector = lastHistory = '';
  app.innerHTML = `<div class="topbar"><div class="brand"><span class="logo"></span><h1>Worldforge</h1></div><div id="badges" class="badges"></div>
    <button class="journal-toggle" id="journalToggle" title="World history and selected details" aria-label="Toggle world journal">Log</button></div>
    <div class="layout"><main class="center"><canvas id="world" class="world"></canvas><div class="controls" id="controls"></div>
      <aside id="rightbar" class="rightbar"><div id="inspector"></div><div id="history" class="histwrap" style="flex:1;min-height:0;display:flex;flex-direction:column"></div></aside>
    </main><aside id="sidebar" class="sidebar"></aside></div>`;
  buildSidebar(POWERS, { onSelect: setPower, onNewWorld, onHelp: showHelpModal });
  buildHud({ onSpeedCycle: cycleSpeed, onBrushCycle: cycleBrush, onPause: togglePause, onMute: toggleMute, onSave: manualSave, onFit: fitCamera, onBorders: toggleBorders, onPan: toggleMobilePan });
  $('#journalToggle').onclick = () => $('#rightbar').classList.toggle('open');
  canvas = $('#world');
  resizeObs = new ResizeObserver(resizeCanvas); resizeObs.observe($('.center')); resizeCanvas();
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', () => { cursor = null; });
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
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
  camera.zoom = clamp(Math.min(view.w / WORLD_W, view.h / WORLD_H) * .98, minZoom(), 2);
  camera.x = WORLD_W / 2 - view.w / camera.zoom / 2; camera.y = WORLD_H / 2 - view.h / camera.zoom / 2; clampCamera();
}
function zoomAt(mx, my, factor) {
  const wx = mx / camera.zoom + camera.x, wy = my / camera.zoom + camera.y;
  camera.zoom = clamp(camera.zoom * factor, minZoom(), 3.5);
  camera.x = wx - mx / camera.zoom; camera.y = wy - my / camera.zoom; clampCamera();
}
function zoomBy(factor) { zoomAt(view.w / 2, view.h / 2, factor); }
function toWorld(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / camera.zoom + camera.x, y: (e.clientY - r.top) / camera.zoom + camera.y };
}

// ---------- controls ----------
function setPower(id) {
  power = id;
  if (id !== 'inspect' && !['befriend', 'alliance', 'gossip'].includes(id)) selection = null;
  updateSidebar(POWERS, power); refreshUi(true); sfx.select();
}
function setBrush(v) { brush = clamp(v, 1, 14); refreshHud(); }
function setSpeed(v) { speed = v; paused = false; refreshHud(); sfx.select(); }
function cycleSpeed() {
  const speeds = [.5, 1, 3, 8], index = speeds.indexOf(speed);
  setSpeed(speeds[(index + 1) % speeds.length]);
}
function cycleBrush() {
  setBrush(brush >= 14 ? 1 : brush + 1);
  sfx.select();
}
function toggleBorders() { borders = !borders; refreshHud(); }
function togglePause() { paused = !paused; refreshHud(); }
function toggleMute() { muted = !muted; setMuted(muted); refreshHud(); }
function toggleMobilePan() { mobilePan = !mobilePan; if (mobilePan) setPower('inspect'); refreshHud(); showToast(mobilePan ? 'Drag to pan the world' : 'Touch tools enabled'); }
function onPriority(p) {
  if (selection?.kind !== 'settlement') return;
  selection.ref.priority = p;
  logEvent(history, world, `${selection.ref.name} will focus on ${p}.`, 'warn'); refreshUi(true); sfx.select();
}

function pickAt(e) {
  const p = toWorld(e), px = p.x / TS, py = p.y / TS;
  let near = null, bd = 99;
  for (const s of civs) {
    const d = Math.min(Math.hypot(px - s.x - .5, py - s.y - .5), ...s.structures.map(b => Math.hypot(px - b.x - .5, py - b.y - .2) * 1.5));
    if (d < bd) { bd = d; near = s; }
  }
  if (near && bd < 1.3) return { kind: 'settlement', ref: near };
  let best = null, creatureDistance = 1.6;
  for (const c of creatures) {
    const d = Math.hypot(px - (c.x + .5), py - (c.y - .1));
    if (d < creatureDistance + (c.type === 'dragon' ? .8 : 0)) { creatureDistance = d; best = c; }
  }
  if (best) return { kind: 'creature', ref: best };
  return near && bd < 3 ? { kind: 'settlement', ref: near } : null;
}

function settlementAt(x, y) {
  let nearest = null, distance = Infinity;
  for (const civ of civs) {
    const d = Math.min(Math.hypot(x - civ.x - .5, y - civ.y - .5), ...civ.structures.map(b => Math.hypot(x - b.x - .5, y - b.y - .2) * 1.5));
    if (d < distance) { nearest = civ; distance = d; }
  }
  return distance < 3 ? nearest : null;
}

function paintAt(e, first) {
  const p = toWorld(e), tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS), before = effects.length;
  if (power === 'befriend' || power === 'alliance' || power === 'gossip') {
    const source = selection?.kind === 'settlement' ? selection.ref : null;
    const target = settlementAt(tx, ty);
    if (!source) {
      showToast('Inspect a kingdom first, then choose a relationship power.');
      setPower('inspect');
      return;
    }
    if (!target || target === source) { showToast('Tap another kingdom to form the relationship.'); return; }
    const changed = power === 'befriend' ? befriendKingdoms(civs, source.id, target.id, world, history)
      : power === 'alliance' ? formAlliance(civs, source.id, target.id, world, history)
        : spreadRumors(civs, source.id, target.id, world, history);
    if (!changed) { showToast('That relationship cannot be changed right now.'); return; }
    if (!persist()) showToast('Relationship changed, but could not be saved.');
    selection = { kind: 'settlement', ref: target };
    setPower('inspect');
    sfx.magic();
    return;
  }
  applyPower(world, creatures, effects, power, tx, ty, brush, civs, weather, history, !first);
  for (let i = before; i < effects.length; i++) effects[i].sounded = true;   // player effects already have their own sound
  if (first) {
    if (power === 'lightning') playThunder();
    else if (['meteor', 'earthquake', 'fireball', 'plague'].includes(power)) sfx.disaster();
    else if (['heal', 'bless', 'curse', 'freeze', 'teleport', 'summon_dragon', 'summon_unicorn'].includes(power)) sfx.magic();
    else sfx.spawn();
  }
}

function onDown(e) {
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (e.pointerType === 'touch') canvas.setPointerCapture(e.pointerId);
  if (activePointers.size === 2) {
    const pts = [...activePointers.values()];
    const cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
    pinch = {
      distance: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
      zoom: camera.zoom,
      wx: cx,
      wy: cy
    };
    painting = false; panning = null; pendingInspect = null;
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
    return;
  }
  if (e.pointerType === 'touch' && mobilePan) {
    panning = { x: e.clientX, y: e.clientY, cx: camera.x, cy: camera.y };
    canvas.setPointerCapture(e.pointerId); e.preventDefault(); return;
  }
  if (e.pointerType === 'touch' && power === 'inspect') {
    pendingInspect = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: camera.x, cy: camera.y };
    canvas.setPointerCapture(e.pointerId); e.preventDefault(); return;
  }
  if (e.button === 1 || e.button === 2 || spaceDown) {
    panning = { x: e.clientX, y: e.clientY, cx: camera.x, cy: camera.y }; canvas.setPointerCapture(e.pointerId); e.preventDefault(); return;
  }
  if (e.button !== 0) return;
  if (power === 'inspect') {
    selection = pickAt(e);
    if (selection) $('#rightbar').classList.add('open');
    refreshUi(true); sfx.select(); return;
  }
  canvas.setPointerCapture(e.pointerId);
  paintAt(e, true);
  if (powerDef()?.brush) { painting = true; lastPaint = performance.now(); }
}
function onMove(e) {
  if (activePointers.has(e.pointerId)) activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size >= 2) {
    pendingInspect = null;
    const pts = [...activePointers.values()];
    const cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
    const distance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (!pinch) pinch = { distance: distance || 1, zoom: camera.zoom, wx: cx, wy: cy };
    const r = canvas.getBoundingClientRect();
    const mx = cx - r.left, my = cy - r.top;
    const wx = mx / camera.zoom + camera.x, wy = my / camera.zoom + camera.y;
    camera.zoom = clamp(pinch.zoom * (distance / (pinch.distance || 1)), minZoom(), 3.5);
    camera.x = wx - mx / camera.zoom; camera.y = wy - my / camera.zoom; clampCamera();
    cursor = null;
    return;
  }
  if (pendingInspect?.id === e.pointerId && Math.hypot(e.clientX - pendingInspect.x, e.clientY - pendingInspect.y) >= 8) {
    panning = { x: pendingInspect.x, y: pendingInspect.y, cx: pendingInspect.cx, cy: pendingInspect.cy };
    pendingInspect = null;
  }
  if (panning) {
    camera.x = panning.cx - (e.clientX - panning.x) / camera.zoom; camera.y = panning.cy - (e.clientY - panning.y) / camera.zoom; clampCamera(); cursor = null; return;
  }
  const p = toWorld(e), def = powerDef();
  cursor = power === 'inspect' ? null : { x: Math.floor(p.x / TS), y: Math.floor(p.y / TS), r: def?.brush ? brush : 0 };
  if (painting && performance.now() - lastPaint > 60) { lastPaint = performance.now(); paintAt(e, false); }
}
function onUp(e) {
  if (e && pendingInspect?.id === e.pointerId) {
    if (e.type !== 'pointercancel') {
      selection = pickAt(e);
      if (selection) $('#rightbar').classList.add('open');
      refreshUi(true); sfx.select();
    }
    pendingInspect = null;
  }
  if (e?.pointerId != null) activePointers.delete(e.pointerId);
  else activePointers.clear();
  if (activePointers.size < 2) pinch = null;
  if (painting) persist(); painting = false; panning = null;
}
function onWheel(e) {
  e.preventDefault();
  const r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
  zoomAt(mx, my, e.deltaY < 0 ? 1.12 : 1 / 1.12);
}
function bindGlobalInput() {
  if (inputBound) return; inputBound = true;                       // listeners used to be re-added on every new world
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('blur', () => { keys.clear(); spaceDown = false; onUp(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && world) persist(); });
  window.addEventListener('beforeunload', () => { if (world) persist(); });
  window.addEventListener('keydown', e => {
    if (!world || document.querySelector('#helpModal') || /INPUT|TEXTAREA/.test(e.target.tagName) && e.code !== 'Escape') return;
    if (e.code === 'Space') { e.preventDefault(); spaceDown = true; return; }
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { keys.add(k); e.preventDefault(); return; }
    if (k === 'p') togglePause();
    else if (k === 'f') fitCamera();
    else if (k === 'm') toggleMute();
    else if (k === 'b') toggleBorders();
    else if (k === '+' || k === '=') zoomBy(1.2);
    else if (k === '-' || k === '_') zoomBy(1 / 1.2);
    else if (k >= '1' && k <= '4') setSpeed([.5, 1, 3, 8][Number(k) - 1]);
    else if (k === '[') setBrush(brush - 1);
    else if (k === ']') setBrush(brush + 1);
    else if (k === 'escape') setPower('inspect');
  });
  window.addEventListener('keyup', e => { if (e.code === 'Space') spaceDown = false; keys.delete(e.key.toLowerCase()); });
}

// ---------- UI refresh ----------
const refreshHud = () => updateHud({ world, creatures, speed, brush, paused, civs, weather, muted, borders, mobilePan });
function refreshUi(force = false) {
  updateSidebar(POWERS, power);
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

const EFFECT_SFX = { battle: sfx.battle, build: sfx.build, lightning: playThunder, meteor: sfx.disaster, earthquake: sfx.disaster, tornado: sfx.disaster };
function stepSim() {
  updateWorld(world);
  updateCreatures(world, creatures, effects, history, civs);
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
  if (now - lastPanel > 400) { lastPanel = now; refreshUi(); }
  else if (now - lastHud > 150) { lastHud = now; refreshHud(); }
  if (now - lastSave > AUTOSAVE_MS) { lastSave = now; persist(); }
}

function boot() {
  app.innerHTML = '';
  if (!isPhoneViewport()) {
    app.innerHTML = `<main class="phone-only-message"><div class="phone-only-card"><h1>Worldforge is phone-only</h1><p>Open this game on a phone to play with its touch controls and mobile layout.</p></div></main>`;
    return;
  }
  showStartModal({ hasSave: hasSave(), onNew: startNewWorld, onContinue: continueWorld, onHelp: showHelpModal });
}
boot();
