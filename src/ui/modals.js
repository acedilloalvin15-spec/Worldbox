import { portrait } from './sprites.js';

export function showStartModal({ hasSave, onNew, onContinue, onHelp }) {
  const cast = ['human', 'elf', 'dwarf', 'orc', 'sheep', 'wolf', 'fox', 'bear', 'turtle', 'unicorn', 'dragon'].map(t => `<img src="${portrait(t)}" alt="${t}">`).join('');
  document.querySelector('#app').innerHTML = `<div class="launch-screen"><div class="launch-stars"></div><div class="launch-card">
    <div class="launch-brand"><span class="launch-orb">✦</span><div><h1>WORLDFORGE</h1><small>CREATE · SHAPE · RULE</small></div></div>
    <div class="launch-map"><img src="/assets/world-preview.png" alt="Pixel-art fantasy world preview"><div class="map-caption"><span>✦</span> YOUR WORLD AWAITS <span>✦</span></div></div>
    <div class="launch-cast">${cast}</div>
    <p class="launch-copy">Create a living world. Raise civilizations, discover creatures, shape the land, and unleash the powers of a god.</p>
    <div class="launch-actions"><button class="launch-primary" id="new">＋ &nbsp; CREATE A WORLD</button>${hasSave ? '<button class="launch-secondary" id="continue">▶ &nbsp; CONTINUE WORLD</button>' : ''}<button class="launch-secondary" id="help">? &nbsp; HOW TO PLAY</button></div>
    <div class="launch-foot"><span>PIXEL SANDBOX SIMULATOR</span><span>v1.0 · OFFLINE WORLD</span></div>
  </div></div>`;
  document.querySelector('#new').onclick = () => { if (hasSave && !confirm('Start a new world? Your saved world will be replaced.')) return; onNew(); };
  const c = document.querySelector('#continue'); if (c) c.onclick = onContinue;
  document.querySelector('#help').onclick = onHelp;
}

export function showHelpModal() {
  if (document.querySelector('#helpModal')) return;
  const close = () => { document.querySelector('#helpModal')?.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="helpModal" style="z-index:50"><div class="modal-card"><h1>How to play</h1>
    <p><b>Shape the world:</b> choose a category in the bottom dock, select a tool, then tap or drag on the map. Use the brush slider to change the area affected.<br><br>
    <b>Explore:</b> drag with one finger or right mouse button to move around. Pinch or scroll to zoom. Tap the minimap to jump to another region.<br><br>
    <b>Simulation:</b> use the speed buttons to slow down or accelerate time. Pause whenever you want to build or inspect your world.<br><br>
    <b>Inspect:</b> select the inspection tool and tap a creature or settlement to view its details. Save your world before leaving.</p>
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
