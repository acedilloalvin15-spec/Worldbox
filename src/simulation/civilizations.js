import { TERRAIN as T, tileAt, isWalkable } from './world.js';
import { randomInt, chance, pickRandom } from '../utils/random.js';
import { RACES, STATS, createCreature, countTypes } from './creatures.js';
import { pushEffect, logEvent } from './events.js';
import { territoryRadius } from './territory.js';

export const RACE_COLORS = { human: '#ffd479', elf: '#7ef0b0', dwarf: '#e0a36a', orc: '#8fd36a' };
// Every kingdom gets its own banner colour: it tints roofs, flags, borders and the minimap.
export const KINGDOM_COLORS = ['#e5484d', '#3e8ef7', '#46c37b', '#f5a623', '#b36bff', '#2ec4b6', '#ff7eb6', '#c9d65a', '#ff8a4c', '#8fa3ff', '#e8e8e8', '#b5683a'];
const RULERS = {
  human: ['King', ['Aldric', 'Edmund', 'Hadrian', 'Osric', 'Wulfric']], elf: ['High Elder', ['Faelar', 'Ilyana', 'Thalion', 'Eryndor', 'Sylvara']],
  dwarf: ['Thane', ['Durin', 'Bofur', 'Thorgrim', 'Balin', 'Hilda']], orc: ['Warlord', ['Grommash', 'Urzog', 'Mogdul', 'Skarg', 'Zulkha']]
};
const NAMES = {
  human: [['Ash', 'Stone', 'River', 'Oak', 'Briar', 'Hollow', 'Mill', 'Crow'], ['ford', 'haven', 'stead', 'wick', 'mere', 'bridge']],
  orc:   [['Grosh', 'Mog', 'Urg', 'Krag', 'Zug', 'Gor'], ['mak', 'dar', 'gash', 'nar', 'thok', 'bash']],
  elf:   [['Elar', 'Sil', 'Lor', 'Thal', 'Aer', 'Nym', 'Fae'], ['wen', 'ion', 'dale', 'mir', 'orel', 'thil']],
  dwarf: [['Khaz', 'Bor', 'Dun', 'Grim', 'Thrain', 'Kor', 'Brum'], ['gard', 'heim', 'delve', 'hold', 'forge', 'deep']]
};
const PLURAL = { human: 'humans', elf: 'elves', dwarf: 'dwarves', orc: 'orcs' };
export const STAGES = ['camp', 'shelters', 'settlement', 'town', 'city', 'kingdom'];
const POP_CAP = { camp: 8, shelters: 12, settlement: 20, town: 32, city: 48, kingdom: 72 };
const BUILD_TARGETS = { camp: {}, shelters: { shelter: 3 }, settlement: { shelter: 3, home: 4, farm: 1 }, town: { shelter: 3, home: 7, stone_hall: 1, tower: 2, farm: 2, market: 1 }, city: { shelter: 3, home: 12, stone_hall: 2, tower: 4, farm: 5, market: 2 }, kingdom: { shelter: 4, home: 18, stone_hall: 3, tower: 6, farm: 7, market: 3, castle: 1 } };
const BUILD_COST = { shelter: { wood: 8 }, home: { wood: 12 }, stone_hall: { wood: 10, stone: 18 }, tower: { stone: 14 }, farm: { wood: 10 }, market: { wood: 18, stone: 8 }, castle: { wood: 35, stone: 65 } };

let nid = 1;
export const syncSettlementIds = civs => { nid = civs.reduce((m, c) => Math.max(m, c.id | 0), 0) + 1; };

function uniqueName(race, civs) {
  const [a, b] = NAMES[race];
  for (let i = 0; i < 12; i++) { const n = pickRandom(a) + pickRandom(b); if (!civs.some(c => c.name === n)) return n; }
  return `${race[0].toUpperCase()}${race.slice(1)} Settlement`;
}

function pickKingdomColor(civs) {
  const used = new Set(civs.map(c => c.color));
  return KINGDOM_COLORS.find(k => !used.has(k)) || KINGDOM_COLORS[nid % KINGDOM_COLORS.length];
}

export function createSettlement(race, x, y, civs = []) {
  const s = {
    id: nid++, race, color: pickKingdomColor(civs), name: uniqueName(race, civs), x, y,
    ruler: `${RULERS[race][0]} ${pickRandom(RULERS[race][1])}`,
    population: 2, food: 60, wood: 0, stone: 0, technology: 1, techProgress: 0, military: 0,
    stage: 'camp', structures: [], priority: 'balanced', atWarWith: [], allies: [], empty: 0, warWeariness: 0, prosperity: 0
  };
  s.kingdom = s.id;                                  // realm id: conquered settlements adopt their conqueror's
  return s;
}

export function formSettlements(civs, cs, w, h) {
  if (w.tick % 10 !== 0) return;
  for (const race of RACES) {
    // only creatures that are not already living near a settlement can start a new one
    const far = cs.filter(c => c.race === race && !civs.some(v => Math.hypot(v.x - c.x, v.y - c.y) < 20));
    if (far.length < 3 || civs.filter(v => v.race === race).length >= 5) continue;
    for (const c of far) {
      const mates = far.filter(o => o !== c && Math.hypot(o.x - c.x, o.y - c.y) < 9);
      const x = Math.round(c.x), y = Math.round(c.y);
      if (mates.length < 2 || !isWalkable(tileAt(w, x, y))) continue;
      if (civs.some(v => Math.hypot(v.x - x, v.y - y) < 12)) continue;
      const s = createSettlement(race, x, y, civs);
      civs.push(s);
      logEvent(h, w, `${s.name} was founded by ${PLURAL[race]}.`, 'good');
      break;
    }
  }
}

const countOf = (civ, type) => civ.structures.filter(s => s.type === type).length;

// Find valid building locations before mutating the settlement. Stage changes use this
// transactional placement so a failed placement can never award a free development tier.
function findBuildingSpots(civ, w, count, reserved = []) {
  const candidates = [];
  for (let radius = 2; radius <= 10; radius++) {
    for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) {
      if (Math.max(Math.abs(x), Math.abs(y)) !== radius) continue;
      const px = civ.x + x, py = civ.y + y;
      if (!isWalkable(tileAt(w, px, py))) continue;
      if (civ.structures.some(s => Math.hypot(s.x - px, s.y - py) < 2.2)) continue;
      if (reserved.some(s => Math.hypot(s.x - px, s.y - py) < 2.2)) continue;
      candidates.push({ x: px, y: py });
    }
    if (candidates.length >= count) break;
  }
  return candidates.slice(0, count);
}

function addMany(civ, w, types) {
  const spots = findBuildingSpots(civ, w, types.length);
  if (spots.length !== types.length) return false;
  civ.structures.push(...types.map((type, i) => ({ type, ...spots[i] })));
  return true;
}

function add(civ, w, type) { return addMany(civ, w, [type]); }

function maybeBuild(civ, w, effects, h) {
  if (!chance(.03)) return;
  const targets = BUILD_TARGETS[civ.stage] || {};
  for (const type of Object.keys(targets)) {
    const cost = BUILD_COST[type];
    if (countOf(civ, type) >= targets[type]) continue;
    if ((cost.wood || 0) > civ.wood || (cost.stone || 0) > civ.stone) continue;
    if (!add(civ, w, type)) continue;
    civ.wood -= cost.wood || 0; civ.stone -= cost.stone || 0;
    const s = civ.structures[civ.structures.length - 1];
    pushEffect(effects, 'build', s.x, s.y, 14);
    if (type === 'stone_hall' || type === 'tower') logEvent(h, w, `${civ.name} built a ${type === 'tower' ? 'watchtower' : 'stone hall'}.`, 'good');
    return;
  }
}

export function destroyStructures(civs, cx, cy, r, w, h) {
  let total = 0;
  for (const civ of civs) {
    const before = civ.structures.length;
    civ.structures = civ.structures.filter(s => Math.hypot(s.x - cx, s.y - cy) > r);
    const lost = before - civ.structures.length;
    if (lost) { total += lost; if (h) logEvent(h, w, `${civ.name} lost ${lost} building${lost > 1 ? 's' : ''}.`, 'bad'); }
  }
  return total;
}

// Assign stable civilian jobs and let people visibly travel between their homes and workplaces.
function updateCitizenRoutines(civ, members, civs, w) {
  const jobs = ['farmer', 'farmer', 'woodcutter', 'miner', 'builder', 'merchant', 'guard'];
  members.sort((a, b) => a.id - b.id).forEach((c, i) => {
    c.profession = c.profession || jobs[i % jobs.length];
    c.soldier = i >= Math.max(2, Math.floor(members.length * .72)) && civ.military > 0;
    if (c.soldier) c.profession = 'guard';
    const wanted = c.soldier ? (civ.atWarWith.length ? civs.find(o => civ.atWarWith.includes(o.id)) : null) : civ.structures.find(st =>
      (c.profession === 'farmer' && st.type === 'farm') || (c.profession === 'merchant' && st.type === 'market') ||
      (c.profession === 'guard' && st.type === 'tower') || (c.profession === 'builder' && ['home','stone_hall','castle'].includes(st.type))
    );
    if (wanted && w.tick % 3 === c.id % 3) {
      const dx = wanted.x - c.x, dy = wanted.y - c.y, d = Math.hypot(dx, dy);
      if (d > 1.2) { const nx = c.x + dx / d * .055, ny = c.y + dy / d * .055;
        if (isWalkable(tileAt(w, Math.round(nx), Math.round(ny)))) { c.x = nx; c.y = ny; c.moving = true; c.facing = dx >= 0 ? 1 : -1; }
      }
    }
  });
}
export function updateCivilizations(w, civs, cs, effects, h) {
  const totals = countTypes(cs);
  for (const civ of civs) {
    const members = cs.filter(c => c.race === civ.race && Math.hypot(c.x - civ.x, c.y - civ.y) < 18);
    civ.population = members.length;
    civ.empty = members.length ? 0 : (civ.empty || 0) + 1;

    let food = 0, wood = 0, stone = 0;
    for (let y = civ.y - 6; y <= civ.y + 6; y++) for (let x = civ.x - 6; x <= civ.x + 6; x++) {
      const t = tileAt(w, x, y);
      if (t === T.BERRY) food++;
      if (t === T.FISH) food += .7;
      if (t === T.FOREST) wood += .55;
      if (t === T.MOUNTAIN) stone += .65;
    }
    const fb = civ.priority === 'food' ? 1.5 : .8, mb = civ.priority === 'military' ? 1.6 : .8;
    // Farms turn nearby fertile land into a dependable food supply; markets improve the
    // settlement's ability to turn surplus into useful building materials.
    const farms = countOf(civ, 'farm'), markets = countOf(civ, 'market');
    civ.food = Math.min(300, civ.food + food * fb * .09 + farms * .34 - civ.population * .07);
    civ.wood = Math.min(200, civ.wood + wood * .09 + markets * .035);
    civ.stone = Math.min(200, civ.stone + stone * .09 + markets * .02);
    if (civ.food < 0) { civ.food = 0; if (chance(.1) && members.length) pickRandom(members).hp -= 10; }

    const cap = POP_CAP[civ.stage] || 8;
    if (civ.food > 80 && members.length >= 2 && members.length < cap && (totals[civ.race] || 0) < STATS[civ.race].cap && chance(.02)) {
      const p = pickRandom(members);
      cs.push(createCreature(civ.race, p.x, p.y));
      totals[civ.race] = (totals[civ.race] || 0) + 1;
      civ.food -= 25;
      logEvent(h, w, `${civ.name} welcomed a new ${civ.race}.`, 'good');
    }

    const advance = (stage, text) => { civ.stage = stage; logEvent(h, w, `${civ.name} ${text}`, 'good'); };
    // Stage gates require both population and completed infrastructure; this prevents
    // a kingdom from skipping its intended settlement development.
    if (civ.stage === 'camp' && members.length >= 3 && civ.wood >= 12) {
      if (addMany(civ, w, ['shelter', 'shelter'])) { civ.wood -= 10; advance('shelters', 'built its first shelters.'); }
    }
    else if (civ.stage === 'shelters' && members.length >= 5 && countOf(civ, 'shelter') >= 3 && civ.wood >= 24) {
      if (addMany(civ, w, ['home', 'home'])) { civ.wood -= 18; advance('settlement', 'grew into a settlement.'); }
    }
    else if (civ.stage === 'settlement' && members.length >= 9 && countOf(civ, 'home') >= 3 && countOf(civ, 'farm') >= 1 && civ.stone >= 22) {
      if (addMany(civ, w, ['stone_hall'])) { civ.stone -= 18; advance('town', 'became a town with a stone hall.'); }
    }
    else if (civ.stage === 'town' && members.length >= 18 && countOf(civ, 'home') >= 6 && countOf(civ, 'farm') >= 2 && countOf(civ, 'tower') >= 1 && civ.technology >= 2 && civ.food >= 90 && civ.wood >= 35 && civ.stone >= 35) {
      if (addMany(civ, w, ['market', 'tower'])) { civ.food -= 25; civ.wood -= 20; civ.stone -= 20; advance('city', 'developed into a city.'); }
    }
    else if (civ.stage === 'city' && members.length >= 30 && civ.technology >= 4 && countOf(civ, 'market') >= 1 && countOf(civ, 'stone_hall') >= 2 && civ.food >= 150 && civ.wood >= 65 && civ.stone >= 90) {
      if (addMany(civ, w, ['castle'])) { civ.food -= 60; civ.wood -= 35; civ.stone -= 65; advance('kingdom', 'established a mighty kingdom.'); }
    }
    civ.prosperity = Math.max(0, Math.min(100, civ.prosperity + (civ.food > 100 && civ.population > 8 ? .02 : -.01)));
    if (civ.food > 110 && civ.wood > 30 && civ.stone > 25 && civ.technology < 7) {
      civ.techProgress = (civ.techProgress || 0) + .002 + civ.prosperity / 50000;
      if (civ.techProgress >= 1) { civ.techProgress = 0; civ.technology++; logEvent(h, w, `${civ.name} advanced its technology to level ${civ.technology}.`, 'good'); }
    }
    updateCitizenRoutines(civ, members, civs, w);
    maybeBuild(civ, w, effects, h);

    const pickSoldiers = n => members.slice().sort(() => Math.random() - .5).slice(0, n);
    if (civ.food >= 90 && civ.wood >= 15 && civ.stage !== 'camp' && civ.military < 12 && chance(.02 * mb)) {
      civ.wood -= 10; civ.military = Math.min(15, civ.military + 1);
      for (const m of pickSoldiers(3)) if (m.weapons < 5) { m.weapons++; m.attack++; }
      logEvent(h, w, `${civ.name} trained warriors.`, 'warn');
    }
    if (civ.stone >= 30 && civ.military >= 3 && civ.military < 12 && chance(.015 * mb)) {
      civ.stone -= 20; civ.military = Math.min(15, civ.military + 1);
      for (const m of pickSoldiers(4)) if (m.armor < 5) { m.armor++; m.defense++; }
      logEvent(h, w, `${civ.name} forged armor.`, 'good');
    }
    // buildings caught in a fire may be lost
    for (let i = civ.structures.length - 1; i >= 0; i--) {
      const s = civ.structures[i];
      if (w.fire.has(`${s.x},${s.y}`) && chance(.1)) { civ.structures.splice(i, 1); logEvent(h, w, `${civ.name} lost a building to fire.`, 'bad'); }
    }
    civ.military = Math.min(civ.military, Math.ceil(civ.population * .8) + 1);
    if (civ.empty > 150) civ.dead = true;
  }
  for (let i = civs.length - 1; i >= 0; i--) {
    if (civs[i].dead) {
      const dead = civs[i], heirs = civs.filter(o => o !== dead && o.kingdom === dead.id);
      if (heirs.length) for (const o of heirs) o.kingdom = heirs[0].id;
      logEvent(h, w, `${dead.name} has fallen.`, 'bad');
      civs.splice(i, 1);
    }
  }
}

const power = civ => civ.military * Math.sqrt(Math.max(1, civ.population)) + civ.technology * 2 + Math.random() * 4;

const realm = civ => civ.kingdom ?? civ.id;
const sameRealm = (a, b) => realm(a) === realm(b);
const allied = (a, b) => (a.allies || []).includes(b.id);
const unlink = (a, b, key) => { a[key] = a[key].filter(id => id !== b.id); b[key] = b[key].filter(id => id !== a.id); };

function annex(win, lose, civs, w, h) {
  const oldRealm = realm(lose), newRealm = realm(win);
  for (const o of civs) if (realm(o) === oldRealm) { o.kingdom = newRealm; o.color = win.color; }
  for (const o of civs) { unlink(o, lose, 'atWarWith'); unlink(o, lose, 'allies'); }
  lose.atWarWith = []; lose.allies = [];
  logEvent(h, w, `${lose.name} was conquered and joined the realm of ${win.name}.`, 'bad');
}

function rebellions(civs, w, h) {
  for (const s of civs) {
    const capital = civs.find(o => o.id === realm(s));
    if (!capital || capital === s) continue;                              // only subjects can rebel
    const unrest = (s.population >= 6 ? 1 : .3) * (capital.military < 4 ? 2.5 : 1);
    if (!chance(.0006 * unrest)) continue;
    s.kingdom = s.id; s.color = pickKingdomColor(civs.filter(o => o !== s));
    for (const o of civs) if (o !== s && realm(o) === s.id) o.kingdom = s.id;
    s.atWarWith.push(capital.id); capital.atWarWith.push(s.id);
    logEvent(h, w, `${s.name} rebelled against ${capital.name} and declared independence!`, 'bad');
  }
}

export function resolveWars(w, civs, cs, effects, h) {
  if (w.tick % 5 !== 0) return;
  rebellions(civs, w, h);
  const alive = new Set(civs.map(c => c.id));
  for (const c of civs) {
    c.allies = [...new Set(c.allies || [])].filter(id => alive.has(id));
    c.atWarWith = [...new Set(c.atWarWith)].filter(id => alive.has(id));
  }
  // Allied neighbouring settlements exchange surplus resources every in-game month.
  if (w.tick % 30 === 0) {
    for (let i = 0; i < civs.length; i++) for (let j = i + 1; j < civs.length; j++) {
      const a = civs[i], b = civs[j];
      if (!allied(a, b) || Math.hypot(a.x - b.x, a.y - b.y) > territoryRadius(a) + territoryRadius(b) + 10) continue;
      let traded = false;
      if (a.food > 100 && b.food < 65) { a.food -= 8; b.food += 8; traded = true; }
      else if (b.food > 100 && a.food < 65) { b.food -= 8; a.food += 8; traded = true; }
      if (a.wood > 45 && b.wood < 20) { a.wood -= 5; b.wood += 5; traded = true; }
      else if (b.wood > 45 && a.wood < 20) { b.wood -= 5; a.wood += 5; traded = true; }
      if (traded) logEvent(h, w, `${a.name} and ${b.name} exchanged supplies under their alliance.`, 'good');
    }
  }
  for (let i = 0; i < civs.length; i++) for (let j = i + 1; j < civs.length; j++) {
    const a = civs[i], b = civs[j];
    if (sameRealm(a, b)) continue;
    const d = Math.hypot(a.x - b.x, a.y - b.y), reach = territoryRadius(a) + territoryRadius(b) + 6;
    const atWar = a.atWarWith.includes(b.id);

    if (!atWar) {
      if (allied(a, b)) { if (chance(.002)) { unlink(a, b, 'allies'); logEvent(h, w, `The alliance between ${a.name} and ${b.name} ended.`, 'warn'); } continue; }
      // friendly neighbours may swear an alliance (orcs only trust other orcs)
      if (d < reach + 6 && a.allies.length < 2 && b.allies.length < 2 && (a.race === 'orc') === (b.race === 'orc') && chance(.004)) {
        a.allies.push(b.id); b.allies.push(a.id);
        logEvent(h, w, `${a.name} and ${b.name} formed an alliance.`, 'good');
        continue;
      }
      if (a.race === b.race) continue;
      const orcs = (a.race === 'orc' ? 2.5 : 1) * (b.race === 'orc' ? 2.5 : 1);
      const bias = (a.priority === 'military' ? 2 : 1) * (b.priority === 'military' ? 2 : 1) * orcs;
      if (d < reach && a.military >= 3 && b.military >= 3 && chance(.006 * bias)) {
        a.atWarWith.push(b.id); b.atWarWith.push(a.id);
        logEvent(h, w, `${a.name} declared war on ${b.name}. Their borders clash.`, 'bad');
        for (const [side, foe] of [[a, b], [b, a]]) for (const id of side.allies) {   // allies are dragged in
          const ally = civs.find(o => o.id === id);
          if (ally && !sameRealm(ally, foe) && !allied(ally, foe) && !ally.atWarWith.includes(foe.id) && ally.race !== foe.race && chance(.6)) {
            ally.atWarWith.push(foe.id); foe.atWarWith.push(ally.id);
            logEvent(h, w, `${ally.name} joined the war to defend ${side.name}.`, 'bad');
          }
        }
      }
      continue;
    }
    if (!chance(.3)) continue;
    const win = power(a) > power(b) ? a : b, lose = win === a ? b : a;
    const casualties = (civ, n) => cs.filter(c => c.race === civ.race && Math.hypot(c.x - civ.x, c.y - civ.y) < 18)
      .sort((x, y) => Number(!!y.soldier) - Number(!!x.soldier) || Math.random() - .5)
      .slice(0, n).forEach(c => { c.hp = 0; });
    casualties(lose, randomInt(1, 3));
    if (chance(.5)) casualties(win, 1);
    lose.military = Math.max(0, lose.military - 1);
    win.military = Math.min(15, win.military + 1);
    // Sustained campaigns consume supplies; exhausted kingdoms are more likely to seek peace.
    a.food = Math.max(0, a.food - 5); b.food = Math.max(0, b.food - 5);
    a.warWeariness = Math.min(100, (a.warWeariness || 0) + 8);
    b.warWeariness = Math.min(100, (b.warWeariness || 0) + 8);
    pushEffect(effects, 'battle', (a.x + b.x) / 2, (a.y + b.y) / 2, 20);
    pushEffect(effects, 'battle', lose.x, lose.y, 20);
    logEvent(h, w, `${win.name} defeated ${lose.name} in battle.`, 'warn');
    if (lose.military === 0 && win.military >= 6 && lose.population <= 6 && chance(.25)) { annex(win, lose, civs, w, h); continue; }
    if (lose.military === 0 || (Math.max(a.warWeariness || 0, b.warWeariness || 0) >= 48 && chance(.22)) || chance(.025)) {
      unlink(a, b, 'atWarWith'); a.warWeariness = Math.max(0, (a.warWeariness || 0) - 35); b.warWeariness = Math.max(0, (b.warWeariness || 0) - 35);
      logEvent(h, w, `${a.name} and ${b.name} made peace after a costly campaign.`, 'good');
    }
  }
}
