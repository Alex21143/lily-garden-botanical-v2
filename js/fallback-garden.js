/* ==========================================================
   Painted 2D garden, used ONLY when WebGL is unavailable
   (or if the 3D garden loses its graphics context on a low-memory device).
   Offers the same API as garden3d.js so every game and story beat works.
   ========================================================== */
import { $, el, petalShower } from './utils.js';

const MOOD_BG = {
  dawn:     'radial-gradient(ellipse 60% 40% at 30% 20%, rgba(255,214,190,.9), transparent 70%), linear-gradient(180deg,#8a9bd0 0%,#f2c1b8 45%,#a88c9a 62%,#3f5a43 63%,#24372a 100%)',
  morning:  'radial-gradient(ellipse 50% 35% at 70% 12%, rgba(255,255,230,.95), transparent 70%), linear-gradient(180deg,#5d93dc 0%,#cfe2f0 58%,#6f9d5a 62%,#3b5a2e 100%)',
  golden:   'radial-gradient(ellipse 60% 40% at 70% 30%, rgba(255,214,160,.9), transparent 70%), linear-gradient(180deg,#6c86c0 0%,#ffc888 55%,#b5916c 62%,#4a5a32 63%,#2b3a22 100%)',
  sunset:   'radial-gradient(ellipse 60% 30% at 60% 58%, rgba(255,150,100,.9), transparent 70%), linear-gradient(180deg,#3b3d78 0%,#ff8d68 56%,#9d5f78 62%,#3b3a2c 63%,#1f2619 100%)',
  twilight: 'linear-gradient(180deg,#1e2250 0%,#6c4a80 45%,#b0678f 60%,#2c2836 63%,#151a16 100%)',
  night:    'radial-gradient(circle at 75% 20%, rgba(230,235,255,.95) 0 3%, rgba(160,180,255,.25) 4%, transparent 12%), linear-gradient(180deg,#060a20 0%,#223064 60%,#121830 63%,#0b0f18 100%)',
};
const ALIAS = { day: 'morning', dusk: 'twilight' };

function lilySVG(color = '#fff', size = 60) {
  const petals = [0, 60, 120, 180, 240, 300].map(a => `<ellipse rx="9" ry="26" transform="rotate(${a}) translate(0 -22)" fill="${color}" stroke="rgba(0,0,0,.08)"/>`).join('');
  return `<svg width="${size}" height="${size * 2.4}" viewBox="-40 -40 80 190" aria-hidden="true"><path d="M0 0 C 4 50, -6 100, 0 150" stroke="#3f6b2c" stroke-width="3" fill="none"/><path d="M0 90 q -22 -10 -30 -30" stroke="#4f7f35" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M0 110 q 22 -10 28 -34" stroke="#4f7f35" stroke-width="5" fill="none" stroke-linecap="round"/>${petals}<circle r="6" fill="#f6d58e"/></svg>`;
}

export function createFallbackGarden(CONFIG, hooks = {}) {
  const bg = $('#fallback-bg'), play = $('#fallback-play');
  bg.innerHTML = ''; play.innerHTML = '';
  const palette = (CONFIG.environment?.lilyVarieties || []).map(v => v.base);
  const cols = palette.length ? palette : ['#fff', '#f8c3d4', '#ffcfa6'];
  for (let i = 0; i < 40; i++) {
    const d = el('div', { class: 'fb-lily', html: lilySVG(cols[i % cols.length], 30 + Math.random() * 50) });
    d.style.left = (Math.random() * 100) + '%';
    d.style.bottom = (-Math.random() * 6) + '%';
    d.style.animationDelay = (-Math.random() * 6) + 's';
    d.style.opacity = 0.75 + Math.random() * 0.25;
    bg.append(d);
  }

  const mk = (cls, label, x, y, onClick) => {
    const b = el('button', { class: 'fb-item ' + cls, type: 'button', 'aria-label': label, title: label });
    b.style.left = x + '%'; b.style.top = y + '%';
    b.addEventListener('click', onClick);
    play.append(b);
    return b;
  };
  const petals = [], hearts = [], lilies = [], notes = [], lanterns = [];
  const nLilies = (CONFIG.garden?.lilyMessages || []).length;
  const nNotes = Math.min(3, (CONFIG.story?.hiddenNotes || []).length);
  for (let i = 0; i < 15; i++) petals.push(mk('fb-petal', 'Collect this petal', 6 + (i * 37) % 88, 22 + (i * 23) % 50, () => { petals[i].hidden = true; hooks.onPetal?.(i); }));
  for (let i = 0; i < 7; i++) hearts.push(mk('fb-heart', 'Hidden heart', 4 + (i * 53) % 90, 62 + (i * 17) % 28, () => { hearts[i].hidden = true; hooks.onHeart?.(i); }));
  for (let i = 0; i < nLilies; i++) lilies.push(mk('fb-msg', 'A lily with something to say', 10 + (i * 71) % 80, 48 + (i * 13) % 22, () => { lilies[i].classList.add('read'); hooks.onLily?.(i); }));
  for (let i = 0; i < nNotes; i++) notes.push(mk('fb-note', 'A folded note', 18 + i * 31, 84 - (i % 2) * 6, () => { notes[i].classList.add('read'); hooks.onNote?.(i); }));
  for (let i = 0; i < 6; i++) lanterns.push(mk('fb-lantern', 'A lantern', 8 + i * 17, 56 + (i % 2) * 4, () => { lanterns[i].classList.add('lit'); hooks.onLantern?.(i); }));
  mk('fb-golden', 'The Golden Lily', 50, 54, () => hooks.onGolden?.());
  mk('fb-capsule', 'A time capsule', 86, 80, () => hooks.onCapsule?.());
  const gladeBtn = mk('fb-glade', 'The secret glade', 50, 34, () => hooks.onGlade?.());
  gladeBtn.hidden = true;
  const moonBtn = mk('fb-moon', 'The moon', 72, 14, () => hooks.onMoon?.());

  let section = 'welcome', trail = null, gladeOpen = false, mood = 'dawn';
  const gold = el('button', { class: 'fb-gold', type: 'button', 'aria-label': 'Catch the golden butterfly', html: '<span></span><span></span>' });
  gold.hidden = true; play.append(gold);
  gold.addEventListener('click', () => {
    if (!trail) return;
    trail.caught++; trail.onCatch?.(trail.caught);
    if (trail.caught >= trail.count) { const d = trail.onDone; trail = null; gold.hidden = true; petalShower(30); d?.(); }
    else moveGold();
  });
  const moveGold = () => { gold.style.left = (10 + Math.random() * 75) + '%'; gold.style.top = (20 + Math.random() * 55) + '%'; };
  const sync = () => {
    play.classList.toggle('show', section === 'garden' || section === 'secret');
    moonBtn.hidden = mood !== 'night';
    play.classList.toggle('night', mood === 'night' || mood === 'twilight');
  };
  const revealGlade = () => { gladeOpen = true; gladeBtn.hidden = false; };

  return {
    kind: '2d',
    quality: 'painted',
    setMood(name, _instant) { mood = ALIAS[name] || name; bg.style.background = MOOD_BG[mood] || MOOD_BG.golden; document.body.dataset.mood = mood; sync(); hooks.onMood?.(mood); },
    get mood() { return mood; },
    get section() { return section; },
    setSection(name) { section = name; sync(); },
    enterFrom(name) { section = name; sync(); },
    walk() {}, look() {},
    highlightHearts() { hearts.forEach(h => { h.classList.add('glow'); setTimeout(() => h.classList.remove('glow'), 4000); }); },
    heartsLeft: () => hearts.filter(h => !h.hidden).length,
    applyProgress(pr) {
      pr.petals.forEach(i => petals[i] && (petals[i].hidden = true));
      pr.hearts.forEach(i => hearts[i] && (hearts[i].hidden = true));
      pr.lilies.forEach(i => lilies[i]?.classList.add('read'));
      (pr.notes || []).forEach(i => notes[i]?.classList.add('read'));
      (pr.lanterns || []).forEach(i => lanterns[i]?.classList.add('lit'));
      if ((pr.secrets || []).includes('glade')) revealGlade();
    },
    resetCollectibles() { [...petals, ...hearts].forEach(b => (b.hidden = false)); lilies.forEach(l => l.classList.remove('read')); },
    totals: { petals: 15, hearts: 7, lilies: nLilies, notes: nNotes, lanterns: 6 },
    startButterflyTrail({ count = 6, onCatch, onDone } = {}) { trail = { count, caught: 0, onCatch, onDone }; gold.hidden = false; moveGold(); },
    stopButterflyTrail() { trail = null; gold.hidden = true; },
    celebrate(kind) { petalShower(kind === 'big' ? 70 : 30); },
    petalBurst() { petalShower(40); },
    startEnding() { section = 'ending'; sync(); bg.classList.add('ending-glow'); lanterns.forEach(l => l.classList.add('lit')); },
    stopEnding() { bg.classList.remove('ending-glow'); },
    playSecretScene() { revealGlade(); section = 'secret'; sync(); gladeBtn.classList.add('pulse'); petalShower(30); },
    revealGlade,
    get gladeOpen() { return gladeOpen; },
    pause() {}, resume() {}, dispose() {},
    get running() { return false; },
  };
}
