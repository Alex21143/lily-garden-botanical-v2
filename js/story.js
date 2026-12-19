/* ==========================================================
   The Secret Garden story
   Every discovery in the garden unlocks a page in the Journal.
   Pages are written in config.js → story, garden, games.
   Progress is saved in this browser (see progress.js).
   ========================================================== */
import { CONFIG } from './config.js';
import { $, el, escapeHtml, openModal } from './utils.js';
import { progress, GAME_IDS } from './progress.js';

const S = CONFIG.story || {};
const GAME_NAMES = { petals: 'Catch the Falling Petals', hearts: 'Find Hidden Hearts', memory: 'Memory Match', butterfly: 'Butterfly Trail', flowers: 'The Flower Garden', puzzle: 'Photo Puzzle', maze: 'Lily Garden Maze' };

/** Every page of the journal, grouped in chapters. */
function chapters() {
  const st = progress.state;
  const lilyMsgs = CONFIG.garden?.lilyMessages || [];
  const notesCfg = S.hiddenNotes || [];
  const t = progress.totals;
  return [
    { title: 'I · Petals on the wind', pages: (S.petalMilestones || []).map(m => ({
      id: `petals-${m.at}`, title: m.title, text: m.text, open: st.petals.length >= m.at,
      hint: `Collect ${m.at} glowing petals (${Math.min(st.petals.length, m.at)} / ${m.at}).` })) },
    { title: 'II · What the lilies remember', pages: lilyMsgs.slice(0, t.lilies).map((m, i) => ({
      id: `lily-${i}`, title: m.title, text: m.message, open: st.lilies.includes(i),
      hint: 'A glowing lily along the path is waiting to be clicked.' })) },
    { title: 'III · Hidden hearts', pages: (S.heartFragments || []).slice(0, t.hearts).map((txt, k) => ({
      id: `heart-${k}`, title: `Heart ${k + 1}`, text: txt, open: st.hearts.length > k,
      hint: 'Hearts hide low among the flowers.' })) },
    { title: 'IV · Notes and secret places', pages: [
      ...notesCfg.slice(0, t.notes).map((n, i) => ({ id: `note-${i}`, title: n.title, text: n.text, open: st.notes.includes(i), hint: `A folded note waits ${n.place || 'somewhere in the garden'}.` })),
      { id: 'golden', title: CONFIG.garden?.specialLily?.title || 'The Golden Lily', text: CONFIG.garden?.specialLily?.message || '', open: st.secrets.includes('golden'), hint: 'Follow the path all the way to the arch.' },
      { id: 'capsule', title: 'The time capsule', text: 'You found the time capsule beside the arch. Open it again whenever you like.', open: st.secrets.includes('capsule'), hint: 'Something glows in a glass jar near the arch.' },
    ] },
    { title: 'V · Games', pages: GAME_IDS.map(g => ({
      id: `game-${g}`, title: GAME_NAMES[g], text: (S.gameFragments || {})[g] || 'Completed.', open: st.games.includes(g),
      hint: `Finish “${GAME_NAMES[g]}” in Games.` })) },
    { title: 'Epilogue · The Secret Glade', pages: [{
      id: 'glade', title: S.secretScene?.title || 'The Secret Glade', text: S.secretScene?.message || '', open: st.secrets.includes('glade'),
      hint: 'Finish all seven games to find the way behind the arch.' }] },
  ];
}
const allPages = () => chapters().flatMap(c => c.pages);

let ui = {};
export function initStory({ onOpenGlade } = {}) {
  ui.onOpenGlade = onOpenGlade;
  // anything already unlocked before this version (older saves) counts as seen
  const known = new Set(progress.state.pages);
  if (!known.size) allPages().filter(p => p.open).forEach(p => progress.state.pages.push(p.id));
  progress.on(kind => { if (kind !== 'pages') checkNewPages(); });
  $('#journal-btn').addEventListener('click', openJournal);
  $('#discovery-open').addEventListener('click', () => { hideDiscovery(); openJournal(); });
  updateDot();
}

function checkNewPages() {
  const fresh = allPages().filter(p => p.open && !progress.state.pages.includes(p.id));
  if (!fresh.length) return;
  fresh.forEach(p => progress.add('pages', p.id));
  const p = fresh[fresh.length - 1];
  showDiscovery(p);
  ui.unread = true;
  updateDot();
}
function updateDot() { $('#journal-dot').hidden = !ui.unread; }

let discTimer = 0;
function showDiscovery(p) {
  const d = $('#discovery');
  $('#discovery-title').textContent = p.title;
  $('#discovery-text').textContent = p.text.length > 120 ? p.text.slice(0, 117) + '…' : p.text;
  d.hidden = false;
  d.classList.remove('show'); void d.offsetWidth; d.classList.add('show');
  clearTimeout(discTimer);
  discTimer = setTimeout(hideDiscovery, 7000);
}
function hideDiscovery() { const d = $('#discovery'); d.classList.remove('show'); setTimeout(() => { if (!d.classList.contains('show')) d.hidden = true; }, 400); }

export function openJournal() {
  ui.unread = false; updateDot();
  const chs = chapters();
  const pages = chs.flatMap(c => c.pages);
  const found = pages.filter(p => p.open).length;
  const wrap = el('div', { class: 'journal' }, [
    el('div', { class: 'journal-progress' }, [
      el('span', { text: `${found} of ${pages.length} pages found` }),
      el('div', { class: 'mini-bar', 'aria-hidden': 'true' }, [el('i', { style: { width: (found / pages.length * 100) + '%' } })]),
    ]),
  ]);
  chs.forEach(ch => {
    if (!ch.pages.length) return;
    const n = ch.pages.filter(p => p.open).length;
    const sec = el('section', { class: 'journal-chapter' }, [el('h4', {}, [ch.title, el('span', { class: 'tiny muted', text: ` ${n}/${ch.pages.length}` })])]);
    ch.pages.forEach(p => {
      sec.append(p.open
        ? el('article', { class: 'journal-page' }, [el('h5', { text: p.title }), el('p', { text: p.text })])
        : el('article', { class: 'journal-page locked', 'aria-label': 'A page still hidden' }, [el('h5', { text: '· · ·' }), el('p', { class: 'muted', text: p.hint })]));
    });
    wrap.append(sec);
  });
  const actions = [{ label: 'Close', primary: true }];
  if (progress.has('secrets', 'glade') || progress.allGamesDone()) actions.unshift({ label: '✦ Visit the secret glade', onClick: () => ui.onOpenGlade?.() });
  openModal({ title: S.journalTitle || 'The Garden Journal', node: wrap, ornament: '📖', actions, wide: true });
}
