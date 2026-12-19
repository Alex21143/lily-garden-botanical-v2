/* ==========================================================
   MAIN: boots the whole experience
   ========================================================== */
import { configWarnings, parseDate } from './config-validate.js';   // ← must stay first: cleans up config.js
import { CONFIG } from './config.js';
import { $, $$, cfg, toast, enableButtonFx, prefersReducedMotion, openModal, escapeHtml, wait } from './utils.js';
import { progress } from './progress.js';
import { music, initMusicUI } from './music.js';
import { initNavigation } from './navigation.js';
import { initGallery } from './gallery.js';
import { initTimeline, onTimelineEnter } from './memories.js';
import { initLetter, playLetter } from './letter.js';
import { initFinale } from './finale.js';
import { initGames } from './games/index.js';
import { initStory, openJournal } from './story.js';
import { createGardenHooks, initHud, initEasterEggs, checkSecretSurprise, hideExploreBanner, exploreActive } from './interactions.js';
import { createFallbackGarden } from './fallback-garden.js';

const reduce = prefersReducedMotion();
const params = new URLSearchParams(location.search);        // optional: ?quality=low|medium|high, ?no3d
const safe = (label, fn) => { try { return fn(); } catch (e) { console.error(`[Lily Garden] ${label} failed:`, e); } };

/* ---------- personal touches ---------- */
export function daysTogetherText() {
  const d = parseDate(CONFIG.relationship?.startDate);
  if (!d) return '';
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const n = Math.max(0, Math.round((today - d) / 86400000));
  return `${n.toLocaleString()} ${CONFIG.relationship?.label || 'days together'}`;
}
function dedicationToday() {
  const D = CONFIG.dedication || {};
  if (!D.date) return null;
  const now = new Date();
  const mmdd = String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const ymd = now.getFullYear() + '-' + mmdd;
  const forced = params.get('dedication') === '1';           // preview any day with ?dedication=1
  return (forced || D.date === mmdd || D.date === ymd) ? D : null;
}

/* ---------- apply config to the page ---------- */
function applyConfig() {
  document.title = `${cfg('site.title')} · for ${cfg('site.recipientName')}`;
  $$('[data-cfg]').forEach(n => { const v = cfg(n.dataset.cfg); if (v !== '' && typeof v !== 'object') n.textContent = v; });
  $('#welcome-title').textContent = cfg('site.recipientName');
  $('#garden-intro').textContent = cfg('garden.intro');
  const c = CONFIG.colors || {}, root = document.documentElement.style;
  const ok = v => typeof v === 'string' && CSS.supports('color', v);
  [['accent', '--accent'], ['accentDeep', '--accent-deep'], ['gold', '--gold'], ['text', '--text'], ['glassTint', '--glass-tint']].forEach(([k, v]) => {
    if (c[k] === undefined) return;
    if (ok(c[k])) root.setProperty(v, c[k]); else configWarnings.push(`colors.${k}: "${c[k]}" is not a colour. Using the default.`);
  });
  if (reduce) document.body.classList.add('reduce-motion');
  const days = daysTogetherText();
  if (days) { $('#day-counter').textContent = days; $('#day-counter').hidden = false; }
}

/* Setup notes: only shown while you work locally, never to visitors */
function showConfigNotes() {
  const local = ['localhost', '127.0.0.1', ''].includes(location.hostname) || location.hostname.endsWith('.local');
  if (!configWarnings.length || !local) return;
  const b = $('#config-notes');
  b.textContent = `⚠ ${configWarnings.length} setup note${configWarnings.length === 1 ? '' : 's'}`;
  b.hidden = false;
  b.addEventListener('click', () => openModal({
    title: 'Setup notes', ornament: '⚙',
    html: `<p class="tiny muted">Only you can see this (it appears when running locally). Fix these in <code>js/config.js</code>. Everything else keeps working.</p><ul class="progress-list">${configWarnings.map(w => `<li><span>${escapeHtml(w)}</span></li>`).join('')}</ul>`,
  }));
}

function setLoader(p) { const b = $('#loader-progress'); if (b) b.style.width = Math.round(p * 100) + '%'; }

async function boot() {
  applyConfig();
  enableButtonFx();
  safe('music', initMusicUI);
  safe('gallery', initGallery);
  safe('timeline', initTimeline);
  safe('letter', initLetter);
  setLoader(0.05);

  /* ---------- 3D garden (or painted fallback), behind a switchable proxy ---------- */
  const gctx = createGardenHooks();
  let impl = null;
  const garden = new Proxy({}, {
    get: (_, k) => { const v = impl?.[k]; return typeof v === 'function' ? v.bind(impl) : v; },
  });
  const moods = CONFIG.environment?.moods || {};
  const switchToPainted = () => {
    const section = impl?.section, mood = impl?.mood;
    safe('dispose 3D', () => impl?.dispose?.());
    document.body.classList.add('no-webgl');
    impl = createFallbackGarden(CONFIG, { ...gctx.hooks, onMood: m => music.setScene(m) });
    impl.applyProgress(progress.state);
    impl.setMood(mood || 'golden', true);
    impl.setSection(section || 'garden');
    toast('The 3D garden needed a rest on this device, so here is the painted garden. Everything else keeps working.', 6000);
  };
  const hooks = {
    ...gctx.hooks,
    reduceMotion: reduce,
    quality: params.get('quality'),
    preserveDrawingBuffer: params.has('capture'),
    onMood: m => music.setScene(m),
    onContextLost: () => setTimeout(switchToPainted, 50),
  };
  try {
    const { webglAvailable, initGarden } = await import('./garden3d.js');
    if (webglAvailable() && !params.has('no3d')) impl = await initGarden($('#garden-canvas'), CONFIG, hooks, setLoader);
  } catch (e) {
    console.warn('[Lily Garden] 3D garden unavailable, using the painted garden instead.', e);
    impl = null;
  }
  if (!impl) { document.body.classList.add('no-webgl'); impl = createFallbackGarden(CONFIG, { ...gctx.hooks, onMood: hooks.onMood }); }
  gctx.garden = garden;
  progress.setTotals({ ...impl.totals, games: 7 });
  garden.applyProgress(progress.state);
  garden.setMood(moods.welcome || 'dawn', true);
  addEventListener('pagehide', () => safe('dispose', () => impl?.dispose?.()));

  /* ---------- navigation ---------- */
  let firstEntry = true;
  let finale = null;
  const nav = initNavigation({
    onChange(name, prev) {
      if (firstEntry) { garden.enterFrom(name); firstEntry = false; } else garden.setSection(name);
      garden.setMood(moods[name] || 'golden');
      if (name !== 'garden' && exploreActive()) hideExploreBanner(true);
      if (prev === 'letter') music.unduck();
      if (name === 'timeline') onTimelineEnter();
      if (name === 'letter') { playLetter(); progress.add('secrets', 'letter'); music.duck(0.65, 2); }
      if (name === 'question') finale?.reset();
      $('#hover-label').classList.remove('show');
    },
  });

  /* the secret glade: camera flies behind the arch */
  const openGlade = () => {
    progress.add('secrets', 'glade-open');
    if (nav.current !== 'garden') nav.go('garden');
    setTimeout(() => { garden.playSecretScene(); toast('✦ Follow the light behind the arch…', 4000); }, 400);
  };
  gctx.onGlade = openGlade;

  /* replay: back to the welcome screen, progress kept */
  const replay = () => {
    safe('finale exit', () => finale?.playing && finale.exit());
    hideExploreBanner(true);
    $('#topbar').hidden = true;
    garden.setSection('welcome', { instant: true });
    garden.setMood(moods.welcome || 'dawn', true);
    firstEntry = true;
    const w = $('#welcome');
    w.hidden = false; w.classList.remove('leaving');
    document.body.classList.remove('intro-play'); void w.offsetWidth; document.body.classList.add('intro-play');
    $$('.section').forEach(s => { s.classList.remove('active'); if ('inert' in s) s.inert = true; });
    nav.reset();
    setTimeout(() => $('#enter-btn').focus({ preventScroll: true }), 600);
  };

  const games = safe('games', () => initGames({ garden, nav, onGlade: openGlade }));
  finale = safe('finale', () => initFinale({ garden, nav, music, onReplay: replay, daysText: daysTogetherText }));
  safe('story', () => initStory({ onOpenGlade: openGlade }));
  safe('hud', () => initHud({ onReplay: replay, openJournal }));
  safe('easter eggs', () => initEasterEggs(garden));
  gctx.onHeartsComplete = () => {
    garden.celebrate('soft');
    setTimeout(() => openModal({ title: 'Every heart, found', html: `<p>${escapeHtml(CONFIG.games?.hearts?.winMessage || '')}</p>`, ornament: '♥' }), 800);
    checkSecretSurprise(garden, openGlade);
  };

  /* ---------- garden controls ---------- */
  $$('[data-walk]').forEach(b => b.addEventListener('click', () => garden.walk(+b.dataset.walk * 2.5)));
  addEventListener('keydown', e => {
    if (nav.current !== 'garden' || document.body.classList.contains('modal-open') || e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    const k = e.key;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') { garden.walk(-1.2); e.preventDefault(); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { garden.walk(1.2); e.preventDefault(); }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { garden.look(-0.12); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { garden.look(0.12); e.preventDefault(); }
  });
  $('#logo-btn').addEventListener('click', () => nav.go('garden'));

  /* ---------- reveal the welcome screen ---------- */
  setLoader(1);
  await wait(250);
  $('#loader').classList.add('done');
  document.body.classList.remove('is-loading');
  document.body.classList.add('intro-play');
  showConfigNotes();

  const ded = dedicationToday();
  if (ded) {
    $('#dedication-title').textContent = ded.title || '';
    $('#dedication-text').textContent = ded.message || '';
    setTimeout(() => { $('#dedication').hidden = false; }, 1600);
    $('#dedication-close').addEventListener('click', () => { $('#dedication').hidden = true; });
  }

  const enter = withSound => {
    $('#welcome').classList.add('leaving');
    $('#topbar').hidden = false;
    $('#dedication').hidden = true;
    music.start({ withSound });
    nav.enable();
    setTimeout(() => { if ($('#welcome').classList.contains('leaving')) $('#welcome').hidden = true; }, 1600);
    if (impl.kind === '2d' && !sessionStorage.getItem('lg-2d-note')) {
      try { sessionStorage.setItem('lg-2d-note', '1'); } catch { }
      toast('Your device can\'t show the 3D garden, so here is a painted one instead. Everything else works.', 6000);
    }
  };
  $('#enter-btn').addEventListener('click', () => enter(true));
  $('#enter-quiet-btn').addEventListener('click', () => enter(false));

  // handy for debugging in the browser console: LilyGarden.progress.state
  window.LilyGarden = { garden, nav, progress, games, music, finale, config: CONFIG, configWarnings, replay, openGlade, get impl() { return impl; } };
}

boot().catch(e => {
  console.error('[Lily Garden] Startup error:', e);
  const l = $('#loader');
  if (l) l.querySelector('.loader-text').textContent = 'Something went wrong while planting the garden. Open the browser console (F12) for details.';
});
