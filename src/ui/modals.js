import { portrait } from './sprites.js';

const TOUCH_GUIDE = `<section class="touch-guide" aria-label="Quick phone controls">
  <h2>Quick controls</h2>
  <div class="touch-guide-grid">
    <div class="touch-guide-item"><b>Move</b><span>Drag the map with Inspect selected.</span></div>
    <div class="touch-guide-item"><b>Zoom</b><span>Pinch with two fingers.</span></div>
    <div class="touch-guide-item"><b>Use powers</b><span>Choose a tab and power, then tap or drag the world.</span></div>
    <div class="touch-guide-item"><b>Start a kingdom</b><span>Spawn three Humans close together; they'll scout a site.</span></div>
    <div class="touch-guide-item"><b>More tools</b><span>Brush changes size; Speed changes time. More opens Help or New world.</span></div>
  </div>
</section>`;

export function showStartModal({ hasSave, onNew, onContinue, onHelp }) {
  const cast = ['human', 'elf', 'dwarf', 'orc', 'bee', 'sheep', 'rabbit', 'chicken', 'fox', 'wolf', 'bear', 'unicorn', 'dragon'].map(t => `<img src="${portrait(t)}" alt="${t}">`).join('');
  document.querySelector('#app').innerHTML = `<div class="modal"><div class="modal-card"><h1>Worldforge</h1><div class="cast">${cast}</div>
    <p>Build a living world on your phone. Shape islands, grow kingdoms, guide creatures, and unleash the powers of nature.</p>
    ${TOUCH_GUIDE}
    <div class="row"><button class="btn" id="new">Create world</button>${hasSave ? '<button class="btn secondary" id="continue">Continue</button>' : ''}<button class="btn secondary" id="help">How to play</button></div></div></div>`;
  document.querySelector('#new').onclick = () => { if (hasSave && !confirm('Start a new world? Your saved world will be replaced.')) return; onNew(); };
  const c = document.querySelector('#continue'); if (c) c.onclick = onContinue;
  document.querySelector('#help').onclick = onHelp;
}

// Opens on top of whatever is showing (the old version deleted the start menu underneath).
export function showHelpModal() {
  if (document.querySelector('#helpModal')) return;
  const close = () => { document.querySelector('#helpModal')?.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="helpModal" style="z-index:50"><div class="modal-card"><h1>Controls</h1>${TOUCH_GUIDE}
    <p><b>Painting:</b> choose a power from the bottom dock, then tap or drag on the world. Brush powers paint while you drag. Tap the Brush button above the map to cycle brush sizes from 1 to 14.<br><br>
    <b>Phone camera:</b> drag with Inspect selected to pan and pinch with two fingers to zoom. Tap Speed to cycle simulation speed. Open More for this guide and New world.<br><br>
    <b>Kingdoms:</b> every settlement is a kingdom with its own banner colour. Its land is tinted on the map; roofs and flags use the same colour. Population appears beside the kingdom name. Neighbours may swear alliances (dotted lines), allies join each other's wars, a beaten kingdom can be conquered into its enemy's realm, and subjects sometimes rebel. Orcs start fights more often.<br><br>
    <b>Food:</b> berries, fish (eaten from the shore), forests and sheep feed the intelligent races. Sheep, rabbits, chickens and unicorns graze; foxes hunt rabbits and chickens, while bears hunt small animals and eat berries.<br><br>
    <b>Creature minds:</b> hunger, danger, injury and illness shape each creature's mood and current action. Inspect a creature to see how it feels and what it is doing.<br><br>
    <b>Kingdom life:</b> settlers take jobs gathering food, cutting timber, mining stone, building homes, guarding and crafting. Supplies are carried back to town; surplus wealth and technology unlock workshops and stronger cement homes.<br><br>
    <b>Diplomacy:</b> inspect a kingdom, choose Befriend, Alliance or Spread Rumors in the Kingdoms tab, then tap another kingdom. Whispers raise tension and can break alliances or lead to war. Every kingdom in an alliance is pulled into its wars automatically.<br><br>
    <b>Military:</b> food and wood make weapons; stone makes armor and towers. Strong neighbours may go to war.<br><br>
    <b>Audio credit:</b> <a href="https://commons.wikimedia.org/wiki/File:Booming_Thunder_2023-10-09_2-07-34_am.ogg" target="_blank" rel="noopener noreferrer">Recorded thunder by KTerPalmers (CC BY-SA 4.0)</a>.<br><br>
    <b>Night:</b> the world darkens at night; campfires and flames keep glowing.</p>
    <button class="btn" id="closeHelp">Close</button></div></div>`);
  document.querySelector('#closeHelp').onclick = close;
  document.querySelector('#helpModal').onclick = e => { if (e.target.id === 'helpModal') close(); };
  document.addEventListener('keydown', onKey);
}

let toastTimer = 0;
export function showToast(text) {
  let t = document.querySelector('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = text; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}
