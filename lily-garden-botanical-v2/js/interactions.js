/* ==========================================================
   Garden interactions, HUD, surprises & Easter eggs
   ========================================================== */
import { CONFIG } from './config.js';
import { $, escapeHtml, toast, openModal, petalShower } from './utils.js';
import { progress, GAME_IDS } from './progress.js';

const BUTTERFLY_LINES = [
  'A butterfly circles you twice, then drifts away smiling.',
  'The butterfly landed on a lily you love.',
  '🦋 “Hello!” it seems to say.',
  'It flutters off, leaving a trail of pollen.',
];

export function createGardenHooks() {
  const ctx = { garden: null, onHeartsComplete: null, onGlade: null };
  let moonClicks = 0;

  ctx.hooks = {
    onPetal(id) {
      if (progress.add('petals', id)) {
        const n = progress.count('petals'), t = progress.totals.petals;
        toast(`🌸 ${CONFIG.garden?.petalMessage || 'Petals collected'}: ${n} / ${t}`);
        if (n === t) setTimeout(() => openModal({ title: 'Every petal, gathered', html: `<p>You collected all ${t} glowing petals. Somewhere, a whole lily just bloomed for you.</p>`, ornament: '🌸' }), 900);
      }
    },
    onHeart(id) {
      if (progress.add('hearts', id)) {
        const n = progress.count('hearts'), t = progress.totals.hearts;
        toast(`♥ Hidden heart found: ${n} / ${t}`);
        if (n >= t) { progress.add('games', 'hearts'); ctx.onHeartsComplete?.(); }
      }
    },
    onLily(i) {
      progress.add('lilies', i);
      const m = (CONFIG.garden?.lilyMessages || [])[i] || {};
      openModal({ title: m.title || 'A lily whispers…', html: `<p class="eyebrow">A lily whispers…</p><p>${escapeHtml(m.message || '')}</p>`, ornament: '✿' });
    },
    onNote(i) {
      progress.add('notes', i);
      const n = (CONFIG.story?.hiddenNotes || [])[i] || {};
      openModal({ title: n.title || 'A folded note', html: `<div class="note-paper"><p>${escapeHtml(n.text || '')}</p></div><p class="tiny muted">Found ${escapeHtml(n.place || 'in the garden')}.</p>`, ornament: '✉' });
    },
    onLantern(i) {
      const fresh = progress.add('lanterns', i);
      const w = CONFIG.surprises?.lanternWhispers || [];
      toast('🏮 ' + (w[i % Math.max(1, w.length)] || 'Lit, just for you.'), 2800);
      if (fresh && progress.count('lanterns') >= progress.totals.lanterns && progress.add('secrets', 'lanterns')) {
        setTimeout(() => { ctx.garden?.celebrate('soft'); toast('✦ Every lantern is lit. The path will always find its way home.', 4500); }, 1200);
      }
    },
    onGolden() {
      progress.add('secrets', 'golden');
      const s = CONFIG.garden?.specialLily || {};
      ctx.garden?.celebrate('soft');
      openModal({ title: s.title || 'The Golden Lily', html: `<p>${escapeHtml(s.message || '')}</p>`, ornament: '✦' });
    },
    onCapsule() { openTimeCapsule(); },
    onGlade() {
      progress.add('secrets', 'glade');
      const s = CONFIG.story?.secretScene || {};
      openModal({ title: s.title || 'The Secret Glade', html: `<p>${escapeHtml(s.message || '')}</p>`, ornament: '✦' });
    },
    onMoon() {
      moonClicks++;
      if (moonClicks === 3) { moonClicks = 0; progress.add('secrets', 'moon'); petalShower(30, ['#e8ecff', '#fff6d8', '#c9d4ff']); openModal({ title: '☾', html: `<p>${escapeHtml(CONFIG.surprises?.moonEasterEgg || '')}</p>`, ornament: '☾' }); }
      else toast(moonClicks === 1 ? 'The moon is listening…' : 'Once more…', 1600);
    },
    onButterfly() { toast(BUTTERFLY_LINES[Math.floor(Math.random() * BUTTERFLY_LINES.length)], 2600); },
    onHover(label, x, y) {
      const h = $('#hover-label');
      if (!label) { h.classList.remove('show'); return; }
      h.textContent = label; h.style.left = x + 'px'; h.style.top = y + 'px';
      h.classList.add('show');
    },
  };
  return ctx;
}

/* ---------- Time capsule ---------- */
export function openTimeCapsule() {
  const T = CONFIG.surprises?.timeCapsule || {};
  progress.add('secrets', 'capsule');
  const open = T.openDate ? new Date(T.openDate + 'T00:00:00') : null;
  const now = new Date();
  const sealed = T.lockUntilOpenDate && open && now < open;
  if (sealed) {
    const days = Math.ceil((open - now) / 86400000);
    openModal({
      title: T.title || 'Time Capsule',
      html: `<p>This capsule is sealed until <strong>${open.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</strong>.</p><p class="capsule-count">${days} day${days === 1 ? '' : 's'} to go</p><p class="muted">Come back then. It will be waiting right here among the lilies.</p>`,
      ornament: '⌛',
    });
  } else {
    openModal({ title: T.title || 'Time Capsule', html: `<div class="note-paper"><p>${escapeHtml(T.letter || '')}</p></div>`, ornament: '⌛' });
  }
}

/* ---------- HUD (petal / heart counters + bloom ring) ---------- */
export function initHud({ onReplay, openJournal } = {}) {
  const ring = $('#bloom-ring');
  const C = 2 * Math.PI * 15;
  const update = (kind) => {
    $('#petal-count').textContent = progress.count('petals');
    $('#heart-count').textContent = progress.count('hearts');
    ring.style.strokeDashoffset = (C * (1 - progress.percent())).toFixed(2);
    if (kind === 'petals' || kind === 'hearts') {
      const chip = $(kind === 'petals' ? '#petal-count' : '#heart-count').closest('.chip-item');
      chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump');
    }
  };
  progress.on(update);
  update();
  $('#progress-btn').addEventListener('click', () => openProgressPanel({ onReplay, openJournal }));
}

export function openProgressPanel({ onReplay, openJournal } = {}) {
  const t = progress.totals, s = progress.state;
  const row = (label, done, total) => `<li class="${done >= total ? 'done' : ''}"><span>${label}</span><b>${Math.min(done, total)} / ${total}</b></li>`;
  const gameNames = { petals: 'Falling Petals', hearts: 'Hidden Hearts', memory: 'Memory Match', butterfly: 'Butterfly Trail', flowers: 'Flower Garden', puzzle: 'Photo Puzzle', maze: 'Lily Maze' };
  const html = `
    <p>Your garden is <strong>${Math.round(progress.percent() * 100)}%</strong> in bloom.</p>
    <ul class="progress-list">
      ${row('🌸 Glowing petals', s.petals.length, t.petals)}
      ${row('♥ Hidden hearts', s.hearts.length, t.hearts)}
      ${row('✿ Whispering lilies', s.lilies.length, t.lilies)}
      ${t.notes ? row('✉ Hidden notes', s.notes.length, t.notes) : ''}
      ${row('✦ Games finished', s.games.length, t.games)}
      ${row('✧ The Golden Lily', +s.secrets.includes('golden'), 1)}
      ${row('⌛ The time capsule', +s.secrets.includes('capsule'), 1)}
    </ul>
    <p class="tiny muted">Games: ${GAME_IDS.map(g => (s.games.includes(g) ? '✓ ' : '○ ') + gameNames[g]).join(' · ')}</p>
    <p class="tiny muted">Hint: the golden lily and something sealed in glass wait at the end of the garden path. Notes hide by the bench, under the old tree and beside a lantern.</p>`;
  openModal({
    title: 'Your Garden', html, ornament: '❀',
    actions: [
      { label: '📖 Journal', primary: true, onClick: () => openJournal?.() },
      { label: '↺ Replay from the start', onClick: () => onReplay?.() },
      { label: 'Reset progress', onClick: () => openModal({ title: 'Start fresh?', html: '<p>This clears collected petals, hearts, notes, journal pages and game progress on this device. (Replay keeps them.)</p>', actions: [{ label: 'Yes, reset', primary: true, onClick: () => { progress.reset(); location.reload(); } }, { label: 'Cancel' }] }) },
    ],
  });
}

/* ---------- Secret surprise after all games ---------- */
export function checkSecretSurprise(garden, onGlade) {
  if (!progress.allGamesDone() || progress.has('secrets', 'secret-bloom')) return false;
  progress.add('secrets', 'secret-bloom');
  const S = CONFIG.games?.secretSurprise || {};
  setTimeout(() => {
    garden?.celebrate('big');
    petalShower(80, ['#f6d58e', '#fff3c4', '#ffd6e2', '#ffffff']);
    openModal({
      title: S.title || 'The Secret Bloom', html: `<p>${escapeHtml(S.message || '')}</p><p class="tiny muted">Something new has opened behind the arch…</p>`, ornament: '✦',
      actions: [{ label: '✦ Follow the light', primary: true, onClick: () => onGlade?.() }, { label: 'Later' }],
    });
  }, 1400);
  return true;
}

/* ---------- Easter eggs ---------- */
export function initEasterEggs(garden) {
  const name = (CONFIG.site?.recipientName || '').toLowerCase().replace(/[^a-z]/g, '');
  let typed = '';
  addEventListener('keydown', e => {
    if (!name || e.target.closest?.('input, textarea, [contenteditable="true"]') || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-name.length);
    if (typed === name) {
      typed = '';
      progress.add('secrets', 'name');
      garden?.petalBurst?.(0.6);
      petalShower(50);
      toast(CONFIG.surprises?.nameEasterEgg || '🌸', 4000);
    }
  });
  let logoClicks = 0, logoTimer = 0;
  $('#logo-btn').addEventListener('click', () => {
    logoClicks++;
    clearTimeout(logoTimer);
    logoTimer = setTimeout(() => (logoClicks = 0), 1500);
    if (logoClicks >= 5) {
      logoClicks = 0;
      progress.add('secrets', 'logo');
      garden?.celebrate('soft');
      petalShower(60);
      toast(CONFIG.surprises?.logoEasterEgg || '✿', 4200);
    }
  });
}

/* ---------- Explore banner (used by hearts & butterfly games) ---------- */
let bannerExit = null;
export function showExploreBanner(text, { onHint, onExit } = {}) {
  const b = $('#explore-banner');
  $('#explore-text').textContent = text;
  $('#explore-hint').hidden = !onHint;
  $('#explore-hint').onclick = onHint || null;
  bannerExit = onExit;
  $('#explore-exit').onclick = () => hideExploreBanner(true);
  b.hidden = false;
}
export function updateExploreBanner(text) { $('#explore-text').textContent = text; }
export function hideExploreBanner(callExit = false) {
  $('#explore-banner').hidden = true;
  const fn = bannerExit; bannerExit = null;
  if (callExit) fn?.();
}
export const exploreActive = () => !$('#explore-banner').hidden;
