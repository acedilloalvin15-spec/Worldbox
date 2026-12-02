import { STATS, TRAITS } from '../simulation/creatures.js';
import { portrait } from './sprites.js';
import { territoryRadius } from '../simulation/territory.js';
import { iconUrl, TRAIT_ICON } from './icons.js';

const cap = s => s[0].toUpperCase() + s.slice(1);
const bar = (cls, pct) => `<div class="bar ${cls}"><div style="width:${Math.max(0, Math.min(100, pct))}%"></div></div>`;
const chip = (cls, text, icon = '') => `<span class="chip ${cls}">${icon ? `<img class="chip-icon" src="${icon}" alt="">` : ''}${text}</span>`;
const FEELINGS = {
  calm: 'Calm', confident: 'Confident', curious: 'Curious',
  happy: 'Happy', joyful: 'Joyful', hungry: 'Hungry',
  desperate: 'Desperate', afraid: 'Afraid', sick: 'Sick',
  uneasy: 'Uneasy', focused: 'Focused', angry: 'Angry',
  relieved: 'Relieved', compassionate: 'Compassionate'
};

export function renderInspector({ selection, civs }) {
  if (selection?.kind === 'creature') {
    const c = selection.ref, st = STATS[c.type];
    const home = civs.find(s => s.id === c.homeId);
    const jobs = { forager: 'Forager', woodcutter: 'Woodcutter', miner: 'Miner', builder: 'Builder', crafter: 'Crafter', guard: 'Guard' };
    const moodLabel = FEELINGS[c.mood] || FEELINGS.calm;
    const action = cap((c.action || (c.moving ? 'exploring' : 'resting')).replaceAll('_', ' '));
    const traitChips = (c.traits || []).map(t => chip('blue', TRAITS[t] || t, iconUrl(TRAIT_ICON[t]))).join('');
    const chips = [c.plague && chip('green', 'Plague'), c.curse && chip('purple', 'Cursed'), c.blessed && chip('gold', 'Blessed'), c.frozen > 0 && chip('blue', 'Frozen'), c.hunger > 70 && chip('orange', 'Starving'), c.weapons > 0 && chip('', `Weapon ${c.weapons}`), c.armor > 0 && chip('', `Armor ${c.armor}`)].filter(Boolean).join('');
    return `<div class="panel"><div class="who"><img class="portrait" src="${portrait(c.type)}" alt=""><div><h3>${c.name || cap(c.type)}</h3><p>${cap(c.type)}, attack ${c.attack}, defense ${c.defense}${c.kills ? `, ${c.kills} kill${c.kills > 1 ? 's' : ''}` : ''}</p></div></div>
      <div class="mind-state mood-${c.mood || 'calm'}"><div><b>Feeling ${moodLabel}</b><small>${action}</small></div></div>
      ${home && c.job ? `<p>${jobs[c.job] || 'Resident'} of ${home.name}${c.carried && (c.carried.food || c.carried.wood || c.carried.stone) ? ` · carrying food ${c.carried.food}, wood ${c.carried.wood}, stone ${c.carried.stone}` : ''}</p>` : ''}
      <p>Health ${Math.max(0, Math.round(c.hp))} / ${c.maxHp}</p>${bar('hp', c.hp / c.maxHp * 100)}
      <p>Hunger ${Math.round(c.hunger)}%</p>${bar('hunger', c.hunger)}
      <p>Age ${Math.round(c.age)} of ${Math.round(st.maxAge * (c.blessed ? 1.4 : 1))}</p>${bar('age', c.age / (st.maxAge * (c.blessed ? 1.4 : 1)) * 100)}
      <div class="chips">${traitChips}${chips || chip('green', 'Healthy')}</div></div>`;
  }
  if (selection?.kind === 'settlement') {
    const s = selection.ref, count = t => s.structures.filter(b => b.type === t).length;
    const enemies = s.atWarWith.map(id => civs.find(c => c.id === id)?.name).filter(Boolean);
    const friends = (s.allies || []).map(id => civs.find(c => c.id === id)?.name).filter(Boolean);
    const relations = civs.filter(c => c !== s && s.relations?.[c.id])
      .sort((a, b) => (s.relations[b.id].tension || 0) - (s.relations[a.id].tension || 0))
      .slice(0, 3)
      .map(c => `${c.name} (trust ${Math.round(s.relations[c.id].trust || 0)}, tension ${Math.round(s.relations[c.id].tension || 0)}, whispers ${s.relations[c.id].rumors || 0})`);
    const capital = civs.find(c => c.id === s.kingdom), vassals = civs.filter(c => c !== s && c.kingdom === s.id).length;
    const realmLine = capital && capital !== s ? `<p>Part of the realm of ${capital.name}</p>` : vassals ? `<p>Capital of a realm with ${vassals} other settlement${vassals > 1 ? 's' : ''}</p>` : '';
    const prio = p => `<button class="btn secondary ${s.priority === p ? 'on' : ''}" data-priority="${p}">${cap(p)}</button>`;
    return `<div class="panel"><div class="who"><img class="portrait" src="${portrait(s.race)}" alt=""><div><h3 style="color:${s.color}">${s.name}</h3><p>${cap(s.race)} kingdom, ${s.stage}</p></div></div>
      <p>Ruled by ${s.ruler || 'unknown'}</p>
      <p>Population ${s.population}, territory radius ${territoryRadius(s)}</p>
      <p>Food ${Math.round(s.food)}</p>${bar("food", s.food / 3)}
      <p>Wood ${Math.round(s.wood)}</p>${bar("wood", s.wood / 2)}
      <p>Stone ${Math.round(s.stone)}</p>${bar("stone", s.stone / 2)}
      <p>Technology ${s.technology} of 7, military ${s.military}</p>
      <p>Wealth ${Math.floor(s.wealth || 0)}, crafted goods ${s.goods || 0}</p>
      <p>Workers: ${Object.entries(s.jobs || {}).map(([job, n]) => `${n} ${job === 'woodcutter' ? 'woodcutters' : job === 'forager' ? 'foragers' : job === 'miner' ? 'miners' : job === 'builder' ? 'builders' : job === 'crafter' ? 'crafters' : 'guards'}`).join(', ') || 'organizing'}</p>
      ${s.project ? `<p>Building ${s.project.type.replaceAll('_', ' ')}: ${Math.floor(s.project.progress * 100)}%</p>` : ''}
      <p>Buildings: ${count('shelter')} shelters, ${count('home')} wooden homes, ${count('masonry_home')} cement homes, ${count('workshop')} workshops, ${count('stone_hall')} halls, ${count('tower')} towers</p>
      ${realmLine}${friends.length ? `<p class="good">Allied with ${friends.join(', ')}</p>` : ''}
      ${enemies.length ? `<p class="bad">At war with ${enemies.join(', ')}</p>` : ''}
      ${relations.length ? `<p>Relations: ${relations.join('; ')}</p>` : ''}
      <p>Focus</p><div class="seg">${prio('food')}${prio('balanced')}${prio('military')}</div></div>`;
  }
  return `<div class="panel"><h3>World observer</h3><p>Pick Inspect, then click a creature or settlement to follow its story.</p></div>`;
}

export function renderHistory(history) {
  return `<div class="panel hist"><h3>World history</h3><div class="history">${history.slice(0, 80).map(e => `<div class="${e.tone}"><b>${e.tick}</b> ${e.text}</div>`).join('') || '<div>The world is quiet.</div>'}</div></div>`;
}
