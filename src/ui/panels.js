import { STATS, TRAITS } from '../simulation/creatures.js';
import { portrait } from './sprites.js';
import { territoryRadius } from '../simulation/territory.js';

const cap = s => s[0].toUpperCase() + s.slice(1);
const bar = (cls, pct) => `<div class="bar ${cls}"><div style="width:${Math.max(0, Math.min(100, pct))}%"></div></div>`;
const chip = (cls, text) => `<span class="chip ${cls}">${text}</span>`;
const NEXT_STAGE = {
  camp: 'Next: 3 residents, 12 wood, and room to place 2 shelters',
  shelters: 'Next: 5 residents, 3 shelters, 24 wood, and room for 2 homes',
  settlement: 'Next: 9 residents, 3 homes, 1 farm, 22 stone, and room for a stone hall',
  town: 'Next: 18 residents, 6 homes, 2 farms, 1 tower, technology 2, 90 food, 35 wood, 35 stone, and room for a market + tower',
  city: 'Next: 30 residents, technology 4, 1 market, 2 stone halls, 150 food, 65 wood, 90 stone, and room for a castle'
};

export function renderInspector({ selection, civs }) {
  if (selection?.kind === 'creature') {
    const c = selection.ref, st = STATS[c.type];
    const traitChips = (c.traits || []).map(t => chip('blue', TRAITS[t] || t)).join('');
    const chips = [c.plague && chip('green', 'Plague'), c.curse && chip('purple', 'Cursed'), c.blessed && chip('gold', 'Blessed'), c.frozen > 0 && chip('blue', 'Frozen'), c.hunger > 70 && chip('orange', 'Starving'), c.weapons > 0 && chip('', `Weapon ${c.weapons}`), c.armor > 0 && chip('', `Armor ${c.armor}`)].filter(Boolean).join('');
    return `<div class="panel"><div class="who"><img class="portrait" src="${portrait(c.type)}" alt=""><div><h3>${c.name || cap(c.type)}</h3><p>${cap(c.type)}, attack ${c.attack}, defense ${c.defense}${c.kills ? `, ${c.kills} kill${c.kills > 1 ? 's' : ''}` : ''}</p></div></div>
      <p>Health ${Math.max(0, Math.round(c.hp))} / ${c.maxHp}</p>${bar('hp', c.hp / c.maxHp * 100)}
      <p>Hunger ${Math.round(c.hunger)}%</p>${bar('hunger', c.hunger)}
      <p>Age ${Math.round(c.age)} of ${Math.round(st.maxAge * (c.blessed ? 1.4 : 1))}</p>${bar('age', c.age / (st.maxAge * (c.blessed ? 1.4 : 1)) * 100)}
      <div class="chips">${traitChips}${chips || chip('green', 'Healthy')}</div></div>`;
  }
  if (selection?.kind === 'settlement') {
    const s = selection.ref, count = t => s.structures.filter(b => b.type === t).length;
    const enemies = s.atWarWith.map(id => civs.find(c => c.id === id)?.name).filter(Boolean);
    const friends = (s.allies || []).map(id => civs.find(c => c.id === id)?.name).filter(Boolean);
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
      <p>Buildings: ${count('shelter')} shelters, ${count('home')} homes, ${count('stone_hall')} halls, ${count('tower')} towers, ${count('farm')} farms, ${count('market')} markets, ${count('castle')} castles</p>
      <p><b>Development:</b> ${NEXT_STAGE[s.stage] || 'Final stage reached: Kingdom'}</p>
      ${realmLine}${friends.length ? `<p class="good">Allied with ${friends.join(', ')}</p>` : ''}
      ${enemies.length ? `<p class="bad">At war with ${enemies.join(', ')}</p>` : ''}
      <p>Focus</p><div class="seg">${prio('food')}${prio('balanced')}${prio('military')}</div></div>`;
  }
  return `<div class="panel"><h3>World observer</h3><p>Pick Inspect, then click a creature or settlement to follow its story.</p></div>`;
}

export function renderHistory(history) {
  return `<div class="panel hist"><h3>World history</h3><div class="history">${history.slice(0, 80).map(e => `<div class="${e.tone}"><b>${e.tick}</b> ${e.text}</div>`).join('') || '<div>The world is quiet.</div>'}</div></div>`;
}
