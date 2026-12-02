import { TERRAIN as T, tileAt, isWalkable } from './world.js';
import { randomInt, chance, pickRandom } from '../utils/random.js';
import { RACES, STATS, createCreature, countTypes } from './creatures.js';
import { pushEffect, logEvent } from './events.js';
import { territoryRadius } from './territory.js';

export const RACE_COLORS = { human: '#ffd479', elf: '#7ef0b0', dwarf: '#e0a36a', orc: '#8fd36a' };
// Every kingdom gets its own banner colour: it tints roofs, flags and borders.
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
export const STAGES = ['camp', 'shelters', 'settlement', 'town', 'city'];
const POP_CAP = { camp: 8, shelters: 12, settlement: 20, town: 32, city: 48 };
const BUILD_TARGETS = {
  camp: {},
  shelters: { shelter: 3 },
  settlement: { shelter: 2, home: 4 },
  town: { shelter: 2, home: 7, stone_hall: 1, tower: 2, workshop: 1 },
  city: { shelter: 2, home: 7, stone_hall: 2, tower: 3, workshop: 2, masonry_home: 8 }
};
const BUILD_COST = {
  shelter: { wood: 8 },
  home: { wood: 12 },
  stone_hall: { wood: 10, stone: 18 },
  tower: { stone: 14 },
  workshop: { wood: 20, stone: 24 },
  masonry_home: { wood: 16, stone: 32 }
};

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
    population: 2, food: 60, wood: 0, stone: 0, wealth: 0, goods: 0, crafted: 0,
    technology: 1, research: 0, craftProgress: 0, military: 0,
    stage: 'camp', structures: [], project: null, priority: 'balanced', atWarWith: [], allies: [], relations: {}, empty: 0
  };
  s.kingdom = s.id;                                  // realm id: conquered settlements adopt their conqueror's
  return s;
}

function canReachSite(w, from, x, y) {
  const dx = x - from.x, dy = y - from.y, steps = Math.ceil(Math.hypot(dx, dy) * 2);
  for (let i = 1; i <= steps; i++) {
    const tx = Math.round(from.x + dx * i / steps), ty = Math.round(from.y + dy * i / steps);
    if (!isWalkable(tileAt(w, tx, ty))) return false;
  }
  return true;
}

export function findSettlementSite(w, origin, civs) {
  let best = null, bestScore = -Infinity;
  const radius = 8, x0 = Math.max(1, Math.floor(origin.x) - radius), x1 = Math.min(w.width - 2, Math.ceil(origin.x) + radius);
  const y0 = Math.max(1, Math.floor(origin.y) - radius), y1 = Math.min(w.height - 2, Math.ceil(origin.y) + radius);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!isWalkable(tileAt(w, x, y)) || !canReachSite(w, origin, x, y)) continue;
    const distance = Math.hypot(x - origin.x, y - origin.y);
    if (distance > radius || civs.some(c => Math.hypot(c.x - x, c.y - y) < 20)) continue;
    let food = 0, forest = 0, stone = 0, open = 0, water = false, danger = 0;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      if (dx * dx + dy * dy > 16) continue;
      const tx = x + dx, ty = y + dy, tile = tileAt(w, tx, ty), range = Math.hypot(dx, dy);
      if (tile === T.BERRY || tile === T.FISH) food++;
      if (tile === T.FOREST) forest++;
      if (tile === T.MOUNTAIN) stone++;
      if (range <= 3 && isWalkable(tile)) open++;
      if (range <= 3 && (tile === T.WATER || tile === T.DEEP_WATER || tile === T.FISH)) water = true;
      if (w.fire?.has(`${tx},${ty}`)) danger++;
    }
    const ground = tileAt(w, x, y);
    const terrainScore = ground === T.GRASS ? 1.5 : ground === T.FOREST ? .8 : ground === T.BERRY ? .5 : ground === T.SAND ? .3 : -1;
    const score = terrainScore + Math.min(food, 8) * .7 + Math.min(forest, 8) * .3
      + Math.min(stone, 6) * .25 + Math.min(open, 30) * .1 + (water ? 2 : 0)
      - danger * 5 - distance * .3;
    if (score > bestScore) { bestScore = score; best = { x, y }; }
  }
  return best;
}

export function formSettlements(civs, cs, w, h) {
  if (w.tick % 10 !== 0) return;
  for (const race of RACES) {
    // only creatures that are not already living near a settlement can start a new one
    const far = cs.filter(c => c.race === race && !c.homeId && !civs.some(v => Math.hypot(v.x - c.x, v.y - c.y) < 20));
    if (far.length < 3 || civs.filter(v => v.race === race).length >= 5) continue;
    for (const c of far) {
      const group = far.filter(o => o === c || Math.hypot(o.x - c.x, o.y - c.y) < 9);
      const mates = group.filter(o => o !== c);
      const x = Math.round(c.x), y = Math.round(c.y);
      if (mates.length < 2 || !isWalkable(tileAt(w, x, y))) continue;
      if (civs.some(v => Math.hypot(v.x - x, v.y - y) < 12)) continue;
      let site = group.find(o => o.settlementTarget)?.settlementTarget;
      if (!site || !isWalkable(tileAt(w, site.x, site.y)) || civs.some(v => Math.hypot(v.x - site.x, v.y - site.y) < 20)) {
        site = findSettlementSite(w, c, civs);
      }
      if (!site) continue;
      for (const founder of group) founder.settlementTarget = site;
      if (group.filter(founder => Math.hypot(founder.x - site.x, founder.y - site.y) < 1.7).length < 3) continue;

      const s = createSettlement(race, site.x, site.y, civs);
      civs.push(s);
      for (const founder of far) {
        if (founder.race === race && Math.hypot(founder.x - s.x, founder.y - s.y) < 18) {
          founder.homeId = s.id;
          founder.settlementTarget = null;
        }
      }
      logEvent(h, w, `${s.name} was founded by ${PLURAL[race]}.`, 'good');
      break;
    }
  }
}

function relationBetween(a, b) {
  a.relations ||= {}; b.relations ||= {};
  const r = a.relations[b.id] || b.relations[a.id] || {
    trust: a.race === b.race ? 30 : 10,
    tension: 0,
    rumors: 0
  };
  a.relations[b.id] = r;
  b.relations[a.id] = r;
  return r;
}

export function formAlliance(civs, aId, bId, w, h) {
  const a = civs.find(c => c.id === aId), b = civs.find(c => c.id === bId);
  if (!a || !b || a === b || (a.kingdom ?? a.id) === (b.kingdom ?? b.id) || (a.atWarWith || []).includes(b.id)) return false;
  if ((a.allies || []).includes(b.id)) return false;
  const relation = relationBetween(a, b);
  relation.trust = 100; relation.tension = 0;
  a.allies ||= []; b.allies ||= [];
  a.allies.push(b.id); b.allies.push(a.id);
  logEvent(h, w, `${a.name} and ${b.name} formed an alliance.`, 'good');
  return true;
}

export function befriendKingdoms(civs, aId, bId, w, h) {
  const a = civs.find(c => c.id === aId), b = civs.find(c => c.id === bId);
  if (!a || !b || a === b || (a.kingdom ?? a.id) === (b.kingdom ?? b.id)
      || (a.atWarWith || []).includes(b.id)) return false;
  const relation = relationBetween(a, b);
  relation.trust = Math.min(100, relation.trust + 40);
  relation.tension = Math.max(0, relation.tension - 20);
  logEvent(h, w, `${a.name} and ${b.name} exchanged gifts and became friends.`, 'good');
  return true;
}

export function spreadRumors(civs, aId, bId, w, h) {
  const a = civs.find(c => c.id === aId), b = civs.find(c => c.id === bId);
  if (!a || !b || a === b || (a.kingdom ?? a.id) === (b.kingdom ?? b.id)) return false;
  const relation = relationBetween(a, b);
  relation.rumors = Math.min(99, (relation.rumors || 0) + 1);
  relation.tension = Math.min(100, (relation.tension || 0) + 28);
  relation.trust = Math.max(0, (relation.trust || 0) - 16);
  logEvent(h, w, `Whispers spread between ${a.name} and ${b.name}; mistrust is growing.`, 'warn');
  return true;
}

const countOf = (civ, type) => civ.structures.filter(s => s.type === type).length;

function add(civ, w, type) {
  for (let i = 0; i < 24; i++) {
    const x = civ.x + randomInt(-5, 5), y = civ.y + randomInt(-5, 5);
    if (!isWalkable(tileAt(w, x, y))) continue;
    if (Math.hypot(x - civ.x, y - civ.y) < 1.8) continue;
    if (civ.structures.some(s => Math.hypot(s.x - x, s.y - y) < 2.2)) continue;
    civ.structures.push({ type, x, y });
    return true;
  }
  return false;
}

const STAGE_PROJECTS = {
  camp: { type: 'shelter', stage: 'shelters', population: 3, cost: { wood: 8 }, text: 'built its first shelters.' },
  shelters: { type: 'home', stage: 'settlement', population: 6, cost: { wood: 16 }, text: 'grew into a settlement.' },
  settlement: { type: 'stone_hall', stage: 'town', population: 10, cost: { wood: 12, stone: 24 }, text: 'raised a stone hall and became a town.' },
  town: { type: 'masonry_home', stage: 'city', population: 16, wealth: 80, technology: 3, cost: { wood: 28, stone: 55, wealth: 80 }, text: 'prospered into a city with cement homes.' }
};

function canPay(civ, cost) {
  return (cost.food || 0) <= civ.food && (cost.wood || 0) <= civ.wood
    && (cost.stone || 0) <= civ.stone && (cost.wealth || 0) <= civ.wealth;
}

function pay(civ, cost) {
  civ.food -= cost.food || 0;
  civ.wood -= cost.wood || 0;
  civ.stone -= cost.stone || 0;
  civ.wealth -= cost.wealth || 0;
}

function maybeStartProject(civ, w) {
  if (civ.project) return;
  const stage = STAGE_PROJECTS[civ.stage];
  if (stage && civ.population >= stage.population && civ.technology >= (stage.technology || 1)
      && civ.wealth >= (stage.wealth || 0) && canPay(civ, stage.cost)) {
    pay(civ, stage.cost);
    civ.project = { type: stage.type, nextStage: stage.stage, text: stage.text, progress: 0 };
    return;
  }
  for (const [type, target] of Object.entries(BUILD_TARGETS[civ.stage] || {})) {
    const cost = BUILD_COST[type];
    if (countOf(civ, type) >= target || !canPay(civ, cost)) continue;
    pay(civ, cost);
    civ.project = { type, nextStage: null, progress: 0 };
    return;
  }
}

function assignJobs(civ, members) {
  const roles = [];
  const add = (job, count) => { for (let i = 0; i < count; i++) roles.push(job); };
  const population = members.length;
  const foragers = Math.max(1, Math.ceil(population * (civ.priority === 'food' ? .4 : .3)));
  const woodcutters = Math.max(1, Math.floor(population * .25));
  const miners = ['settlement', 'town', 'city'].includes(civ.stage) && population >= 6 ? Math.max(1, Math.floor(population * .12)) : 0;
  const builders = civ.project ? Math.max(1, Math.floor(population * .12)) : 0;
  const crafters = civ.structures.some(s => s.type === 'workshop') ? Math.max(1, Math.floor(population * .12)) : 0;
  add('builder', builders);
  add('crafter', crafters);
  add('forager', foragers);
  add('woodcutter', woodcutters);
  add('miner', miners);
  while (roles.length < population) {
    roles.push(civ.food < 100 ? 'forager' : civ.wood < 60 ? 'woodcutter' : 'guard');
  }
  members.sort((a, b) => a.id - b.id).forEach((c, i) => {
    const nextJob = roles[i] || 'guard';
    if (c.job !== nextJob) { c.job = nextJob; c.workTarget = null; c.workTicks = 0; }
    c.homeId = civ.id;
  });
  civ.jobs = roles.slice(0, population).reduce((jobs, job) => {
    jobs[job] = (jobs[job] || 0) + 1;
    return jobs;
  }, {});
}

function updateProject(civ, members, w, effects, h) {
  if (!civ.project) return;
  const builders = members.filter(c => c.job === 'builder' && Math.hypot(c.x - civ.x, c.y - civ.y) < 3).length;
  if (builders) civ.project.progress = Math.min(1, (civ.project.progress || 0) + builders * .008);
  if (civ.project.progress < 1) return;
  if (!add(civ, w, civ.project.type)) return;
  const project = civ.project, building = civ.structures[civ.structures.length - 1];
  pushEffect(effects, 'build', building.x, building.y, 14);
  if (project.nextStage) {
    civ.stage = project.nextStage;
    logEvent(h, w, `${civ.name} ${project.text}`, 'good');
  } else {
    const labels = { shelter: 'a shelter', home: 'a wooden home', stone_hall: 'a stone hall', tower: 'a watchtower', workshop: 'a workshop', masonry_home: 'a cement home' };
    logEvent(h, w, `${civ.name} built ${labels[project.type] || 'a building'}.`, 'good');
  }
  civ.project = null;
}

function craftAtWorkshop(civ, members, w, h) {
  const workshops = civ.structures.filter(s => s.type === 'workshop');
  if (!workshops.length) return;
  const workers = members.filter(c => c.job === 'crafter' && workshops.some(s => Math.hypot(c.x - s.x, c.y - s.y) < 2));
  if (!workers.length) return;
  civ.craftProgress = (civ.craftProgress || 0) + workers.length * .025;
  if (civ.craftProgress < 1 || civ.wood < 4 || civ.stone < 3) return;
  civ.craftProgress = 0;
  civ.wood -= 4; civ.stone -= 3;
  civ.goods = (civ.goods || 0) + 1;
  civ.crafted = (civ.crafted || 0) + 1;
  const crafter = members.find(c => c.weapons < 3) || members.find(c => c.armor < 3);
  if (crafter?.weapons < 3) { crafter.weapons++; crafter.attack += 2; }
  else if (crafter) { crafter.armor++; crafter.defense++; }
  civ.wealth = Math.min(9999, civ.wealth + 2);
  if (civ.crafted === 1 || civ.crafted % 5 === 0) logEvent(h, w, `${civ.name} crafted tools and equipment at its workshop.`, 'good');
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

export function updateCivilizations(w, civs, cs, effects, h) {
  const totals = countTypes(cs);
  for (const c of cs) {
    if (!c.race) continue;
    const home = civs.find(v => v.id === c.homeId && v.race === c.race)
      || civs.find(v => v.race === c.race && Math.hypot(v.x - c.x, v.y - c.y) < 18);
    c.homeId = home?.id ?? null;
  }

  for (const civ of civs) {
    civ.food ??= 60; civ.wood ??= 0; civ.stone ??= 0; civ.wealth ??= 0;
    civ.goods ??= 0; civ.crafted ??= 0; civ.research ??= 0; civ.craftProgress ??= 0;
    const members = cs.filter(c => c.race === civ.race && c.homeId === civ.id);
    civ.population = members.length;
    civ.empty = members.length ? 0 : (civ.empty || 0) + 1;
    civ.food = Math.max(0, Math.min(300, civ.food - civ.population * .012));
    if (civ.food === 0 && members.length && chance(.006)) pickRandom(members).hp -= 2;

    const cap = POP_CAP[civ.stage] || 8;
    if (civ.food > 80 && members.length >= 2 && members.length < cap && (totals[civ.race] || 0) < STATS[civ.race].cap && chance(.02)) {
      const p = pickRandom(members);
      const child = createCreature(civ.race, p.x, p.y);
      child.homeId = civ.id;
      cs.push(child);
      totals[civ.race] = (totals[civ.race] || 0) + 1;
      civ.food -= 25;
      logEvent(h, w, `${civ.name} welcomed a new ${civ.race}.`, 'good');
    }

    maybeStartProject(civ, w);
    assignJobs(civ, members);
    updateProject(civ, members, w, effects, h);
    craftAtWorkshop(civ, members, w, h);

    civ.wealth = Math.min(9999, civ.wealth + civ.population * .006
      + Math.max(0, civ.food - 60) * .004 + civ.goods * .002);
    if (civ.technology < 7 && civ.goods > 0 && civ.food > 60 && civ.wood >= 5 && civ.stone >= 5) {
      civ.research += .0005 * (1 + civ.wealth / 40);
      if (civ.research >= 1) {
        civ.research -= 1;
        civ.technology++;
        civ.wealth = Math.max(0, civ.wealth - civ.technology * 8);
        logEvent(h, w, `${civ.name} advanced technology to level ${civ.technology}.`, 'good');
      }
    }

    const militaryBias = civ.priority === 'military' ? 1.6 : 1;
    if (civ.food >= 90 && civ.wood >= 12 && civ.stage !== 'camp' && civ.military < 12 && chance(.004 * militaryBias)) {
      civ.wood -= 8; civ.military = Math.min(15, civ.military + 1);
      logEvent(h, w, `${civ.name} trained its guard.`, 'warn');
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

function allianceBloc(root, civs) {
  const found = new Set([root.id]), queue = [root];
  while (queue.length) {
    const current = queue.shift();
    for (const id of current.allies || []) {
      const ally = civs.find(c => c.id === id);
      if (ally && !found.has(ally.id)) { found.add(ally.id); queue.push(ally); }
    }
  }
  return civs.filter(c => found.has(c.id));
}

function declareBlocWar(a, b, civs, w, h) {
  const attackers = allianceBloc(a, civs), defenders = allianceBloc(b, civs);
  if (attackers.some(c => defenders.includes(c))) return;
  let joined = false;
  for (const attacker of attackers) for (const defender of defenders) {
    if (sameRealm(attacker, defender)) continue;
    attacker.atWarWith ||= []; defender.atWarWith ||= [];
    if (!attacker.atWarWith.includes(defender.id)) { attacker.atWarWith.push(defender.id); joined = true; }
    if (!defender.atWarWith.includes(attacker.id)) { defender.atWarWith.push(attacker.id); joined = true; }
  }
  if (!joined) return;
  logEvent(h, w, `${a.name} declared war on ${b.name}. Their alliances were drawn into the conflict.`, 'bad');
  for (const ally of [...attackers, ...defenders]) {
    if (ally !== a && ally !== b) logEvent(h, w, `${ally.name} joined the war through its alliance.`, 'bad');
  }
}

function reinforceAllianceWars(civs, w, h) {
  for (const civ of civs) for (const enemyId of civ.atWarWith || []) {
    const enemy = civs.find(c => c.id === enemyId);
    if (enemy && civ.id < enemy.id) declareBlocWar(civ, enemy, civs, w, h);
  }
}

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
  reinforceAllianceWars(civs, w, h);
  for (let i = 0; i < civs.length; i++) for (let j = i + 1; j < civs.length; j++) {
    const a = civs[i], b = civs[j];
    if (sameRealm(a, b)) continue;
    const d = Math.hypot(a.x - b.x, a.y - b.y), reach = territoryRadius(a) + territoryRadius(b) + 6;
    const atWar = a.atWarWith.includes(b.id);

    if (!atWar) {
      const relation = relationBetween(a, b);
      const compatible = (a.race === 'orc') === (b.race === 'orc');
      if (d < reach + 8 && chance(.04)) {
        if (compatible) {
          relation.trust = Math.min(100, relation.trust + 8);
          relation.tension = Math.max(0, relation.tension - 2);
          if (chance(.2)) logEvent(h, w, `${a.name} and ${b.name} exchanged friendly envoys.`, 'good');
        } else {
          relation.rumors = Math.min(99, relation.rumors + 1);
          relation.tension = Math.min(100, relation.tension + 9);
          relation.trust = Math.max(0, relation.trust - 2);
          if (w.tick - (relation.lastWhisper || -1000) >= 100) {
            relation.lastWhisper = w.tick;
            logEvent(h, w, `Whispers from ${a.name} stirred suspicion in ${b.name}.`, 'warn');
          }
        }
      }
      if (allied(a, b)) {
        if (relation.tension >= 70) {
          unlink(a, b, 'allies');
          logEvent(h, w, `Rumors broke the alliance between ${a.name} and ${b.name}.`, 'warn');
        } else continue;
      }
      if (d < reach + 6 && a.allies.length < 3 && b.allies.length < 3 && compatible
          && relation.trust >= 45 && chance(.01)) {
        formAlliance(civs, a.id, b.id, w, h);
        continue;
      }
      const orcs = (a.race === 'orc' ? 2.5 : 1) * (b.race === 'orc' ? 2.5 : 1);
      const bias = (a.priority === 'military' ? 2 : 1) * (b.priority === 'military' ? 2 : 1) * orcs;
      const hostility = relation.tension >= 70 ? .015 + (relation.tension - 70) * .001 : .002;
      if (d < reach && a.military >= 3 && b.military >= 3 && (a.race !== b.race || relation.tension >= 70)
          && chance(hostility * bias)) {
        declareBlocWar(a, b, civs, w, h);
      }
      continue;
    }
    if (!chance(.3)) continue;
    const win = power(a) > power(b) ? a : b, lose = win === a ? b : a;
    const casualties = (civ, n) => cs.filter(c => c.race === civ.race
      && (c.homeId === civ.id || (!c.homeId && Math.hypot(c.x - civ.x, c.y - civ.y) < 18)))
      .sort(() => Math.random() - .5).slice(0, n).forEach(c => { c.hp = 0; });
    casualties(lose, randomInt(1, 3));
    if (chance(.5)) casualties(win, 1);
    lose.military = Math.max(0, lose.military - 1);
    win.military = Math.min(15, win.military + 1);
    pushEffect(effects, 'battle', (a.x + b.x) / 2, (a.y + b.y) / 2, 20);
    pushEffect(effects, 'battle', lose.x, lose.y, 20);
    logEvent(h, w, `${win.name} defeated ${lose.name} in battle.`, 'warn');
    if (lose.military === 0 && win.military >= 6 && lose.population <= 6 && chance(.25)) { annex(win, lose, civs, w, h); continue; }
    if (lose.military === 0 || chance(.05)) {
      unlink(a, b, 'atWarWith');
      logEvent(h, w, `${a.name} and ${b.name} made peace.`, 'good');
    }
  }
  reinforceAllianceWars(civs, w, h);
}
