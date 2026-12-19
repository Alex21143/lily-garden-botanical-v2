/* ==========================================================
   Music & ambient sound (v2)
   • Music starts ONLY after the visitor clicks Enter
   • Playlist with previous / next, smooth crossfades, track titles
   • A tiny audio visualizer in the sound panel
   • Generated nature sounds (no files): wind, birds by day,
     crickets and night insects after dusk, all following the time of day
   • Missing MP3s are skipped; if none exist, the site keeps working
   ========================================================== */
import { CONFIG } from './config.js';
import { $, store } from './utils.js';

const M = CONFIG.music || {};
const tracks = (M.tracks || []).map(t => (typeof t === 'string' ? { src: t, title: t.split('/').pop(), artist: '' } : t)).filter(t => t && t.src);
const finaleTrack = M.finaleTrack && M.finaleTrack.src ? M.finaleTrack : null;
const PREF_KEY = 'lily-garden-sound-v1';
const prefs = Object.assign({ volume: M.volume ?? 0.55, muted: false, ambient: M.ambientNature !== false }, store.get(PREF_KEY, {}));
const savePrefs = () => store.set(PREF_KEY, prefs);
const AMB = Object.assign({ wind: true, birds: true, insects: true }, M.ambience || {});

/* scene → ambience mix */
const SCENES = {
  dawn:     { wind: 0.45, birds: 1.0, insects: 0.0 },
  morning:  { wind: 0.55, birds: 1.2, insects: 0.0 },
  golden:   { wind: 0.7,  birds: 0.65, insects: 0.15 },
  sunset:   { wind: 0.6,  birds: 0.35, insects: 0.35 },
  twilight: { wind: 0.5,  birds: 0.08, insects: 0.85 },
  night:    { wind: 0.42, birds: 0.0,  insects: 1.0 },
};
let scene = SCENES.dawn;

/* ---------- state ---------- */
let ctx = null, master = null, musicBus = null, analyser = null, ambBus = null;
let windGain = null, birdGain = null, insectGain = null;
const decks = [];              // two <audio> elements for crossfading
let active = 0, order = tracks.map((_, i) => i), pos = 0;
const bad = new Set();
let started = false, wantPlaying = false, inFinale = false, xfading = false, duckLevel = 1;
let birdTimer = 0, insectTimer = 0, vizRaf = 0;

const status = msg => { const s = $('#music-status'); if (s) s.textContent = msg; };
const availableCount = () => tracks.length - [...bad].filter(i => i < tracks.length).length;
const targetVol = () => (prefs.muted ? 0 : prefs.volume) * duckLevel;
const current = () => (inFinale && finaleTrack ? finaleTrack : tracks[order[pos]]);

function updateUI() {
  const d = decks[active];
  const playing = !!(d && !d.paused && wantPlaying);
  const set = (sel, fn) => { const n = $(sel); if (n) fn(n); };
  set('#music-toggle', n => { n.textContent = playing ? 'Pause' : 'Play'; n.setAttribute('aria-label', playing ? 'Pause music' : 'Play music'); n.disabled = !availableCount(); });
  set('#track-prev', n => (n.disabled = availableCount() < 2));
  set('#track-next', n => (n.disabled = availableCount() < 2));
  set('#mute-toggle', n => { n.textContent = prefs.muted ? 'Unmute' : 'Mute'; n.setAttribute('aria-pressed', String(prefs.muted)); });
  set('#volume-slider', n => (n.value = Math.round(prefs.volume * 100)));
  set('#ambient-toggle', n => (n.checked = prefs.ambient));
  set('#sound-icon', n => { n.textContent = prefs.muted ? '🔇' : '♪'; n.classList.toggle('playing', playing && !prefs.muted); });
  const t = current();
  set('#track-title', n => (n.textContent = t && availableCount() ? t.title : 'No music yet'));
  set('#track-artist', n => (n.textContent = t && availableCount() ? (t.artist || '') : 'Add MP3s to assets/music/'));
}

/* ---------- audio graph ---------- */
function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain(); master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0;
    analyser = ctx.createAnalyser(); analyser.fftSize = 64; analyser.smoothingTimeConstant = 0.82;
    musicBus.connect(analyser); analyser.connect(master);
    ambBus = ctx.createGain(); ambBus.gain.value = 0; ambBus.connect(master);
  } catch (e) { console.info('[Lily Garden] Web Audio unavailable, using simple playback.', e); ctx = null; }
  return ctx;
}
function makeDeck() {
  const a = new Audio();
  a.preload = 'auto';
  a.crossOrigin = 'anonymous';
  a.volume = ctx ? 1 : 0;
  a.dataset.gain = '0';
  if (ctx) {
    try { const src = ctx.createMediaElementSource(a); a._gain = ctx.createGain(); a._gain.gain.value = 0; src.connect(a._gain).connect(musicBus); }
    catch { a._gain = null; }
  }
  a.addEventListener('error', () => onDeckError(a));
  a.addEventListener('timeupdate', () => maybeAutoAdvance(a));
  a.addEventListener('ended', () => { if (a === decks[active] && !xfading) next(true); });
  a.addEventListener('playing', updateUI);
  a.addEventListener('pause', updateUI);
  return a;
}
/** fade a deck's own gain (crossfades) */
function deckFade(a, to, sec) {
  if (a._gain && ctx) { const g = a._gain.gain; g.cancelScheduledValues(ctx.currentTime); g.setValueAtTime(g.value, ctx.currentTime); g.linearRampToValueAtTime(to, ctx.currentTime + Math.max(0.05, sec)); }
  else simpleFade(a, to * targetVol(), sec);
  a.dataset.gain = String(to);
}
function simpleFade(a, to, sec) {
  cancelAnimationFrame(a._raf);
  const from = a.volume, t0 = performance.now(), dur = Math.max(0.05, sec) * 1000;
  const step = now => { const k = Math.min(1, (now - t0) / dur); a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) a._raf = requestAnimationFrame(step); };
  a._raf = requestAnimationFrame(step);
}
/** fade the whole music bus (volume, mute, duck) */
function busTo(v, sec = 0.6) {
  if (ctx && musicBus) { const g = musicBus.gain; g.cancelScheduledValues(ctx.currentTime); g.setValueAtTime(g.value, ctx.currentTime); g.linearRampToValueAtTime(v, ctx.currentTime + Math.max(0.05, sec)); }
  else decks.forEach(d => simpleFade(d, v * (+d.dataset.gain || 0), sec));
}

function loadInto(a, track) { a.dataset.src = track.src; a.src = track.src; a.currentTime = 0; }

function onDeckError(a) {
  const src = a.dataset.src;
  if (!src) return;
  const idx = tracks.findIndex(t => t.src === src);
  console.info(`[Lily Garden] Music file not found: "${src}". Add it to assets/music/ or update music.tracks in js/config.js.`);
  if (inFinale && finaleTrack && src === finaleTrack.src) { inFinale = false; finaleBad = true; playIndex(pos, 0.8); return; }
  if (idx >= 0) bad.add(idx);
  if (!availableCount()) { wantPlaying = false; status('No music file yet. Add an MP3 to assets/music/ (see README).'); updateUI(); return; }
  // the failing file is the one we were trying to play: move on to the next track
  if (wantPlaying && (a === decks[active] || src === current()?.src)) { xfading = false; next(false, true); }
  updateUI();
}
let finaleBad = false;

function maybeAutoAdvance(a) {
  if (a !== decks[active] || !wantPlaying || xfading || inFinale || !a.duration || !isFinite(a.duration)) return;
  const xf = M.crossfadeSeconds ?? 3;
  if (availableCount() > 1 && a.duration - a.currentTime < xf + 0.1) next(true);
  else if (availableCount() === 1 && a.duration - a.currentTime < xf + 0.1 && a.duration > xf * 3) crossTo(order[pos], xf, true);
}

/** crossfade from the active deck to a track */
function crossTo(trackIdxOrObj, sec, fromStart = true) {
  const track = typeof trackIdxOrObj === 'number' ? tracks[trackIdxOrObj] : trackIdxOrObj;
  if (!track) return;
  const from = decks[active], to = decks[1 - active];
  loadInto(to, track);
  xfading = true;
  deckFade(to, 0, 0.01);
  to.play().then(() => {
    deckFade(to, 1, sec);
    deckFade(from, 0, sec);
    active = 1 - active;
    setTimeout(() => { if (decks[1 - active] === from) from.pause(); xfading = false; }, sec * 1000 + 80);
    status(''); updateUI();
  }).catch(err => {
    xfading = false;
    if (err && err.name === 'NotAllowedError') status('Tap Play to start the music.');
  });
  updateUI();
}
function playIndex(p, sec) {
  for (let tries = 0; tries < tracks.length && bad.has(order[p]); tries++) p = (p + 1) % tracks.length;
  if (bad.has(order[p])) return;
  pos = p;
  crossTo(order[pos], sec);
}
function next(auto = false, immediate = false) {
  if (!availableCount()) return;
  let p = pos;
  for (let i = 0; i < tracks.length; i++) { p = (p + 1) % tracks.length; if (!bad.has(order[p])) break; }
  playIndex(p, immediate ? 0.3 : auto ? (M.crossfadeSeconds ?? 3) : Math.min(1.5, M.crossfadeSeconds ?? 3));
}
function prev() {
  if (!availableCount()) return;
  let p = pos;
  for (let i = 0; i < tracks.length; i++) { p = (p - 1 + tracks.length) % tracks.length; if (!bad.has(order[p])) break; }
  playIndex(p, Math.min(1.5, M.crossfadeSeconds ?? 3));
}

/* ---------- generated nature sounds ---------- */
function startAmbient() {
  if (!ctx || windGain) return;
  // wind: brown noise → band-pass → slow swells
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 560;
  const swell = ctx.createGain(); swell.gain.value = 0.5;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 0.35;
  lfo.connect(lfoAmt).connect(swell.gain);
  windGain = ctx.createGain(); windGain.gain.value = 0;
  src.connect(lp).connect(swell).connect(windGain).connect(ambBus);
  src.start(); lfo.start();
  birdGain = ctx.createGain(); birdGain.gain.value = 0; birdGain.connect(ambBus);
  insectGain = ctx.createGain(); insectGain.gain.value = 0; insectGain.connect(ambBus);
  scheduleBird(); scheduleInsects();
  applyScene(0.1);
}
function voice(t, f0, f1, dur, pan, peak, out, type = 'sine') {
  const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.012, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (p) { p.pan.value = pan; o.connect(g).connect(p).connect(out); } else o.connect(g).connect(out);
  o.start(t); o.stop(t + dur + 0.02);
}
function scheduleBird() {
  clearTimeout(birdTimer);
  const rate = scene.birds;
  birdTimer = setTimeout(() => {
    if (ctx && ctx.state === 'running' && prefs.ambient && AMB.birds && scene.birds > 0.05 && !document.hidden) {
      const t = ctx.currentTime + 0.05, pan = Math.random() * 1.6 - 0.8, base = 2200 + Math.random() * 1800;
      const n = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) voice(t + i * (0.11 + Math.random() * 0.06), base * (1 + Math.random() * 0.15), base * (1.35 + Math.random() * 0.4), 0.07 + Math.random() * 0.05, pan, 0.16, birdGain);
    }
    scheduleBird();
  }, (2500 + Math.random() * 6500) / Math.max(0.35, rate || 0.35));
}
function scheduleInsects() {
  clearTimeout(insectTimer);
  insectTimer = setTimeout(() => {
    if (ctx && ctx.state === 'running' && prefs.ambient && AMB.insects && scene.insects > 0.05 && !document.hidden) {
      // crickets: short trains of high pulses from a couple of "insects"
      const n = 1 + Math.floor(Math.random() * 2);
      for (let k = 0; k < n; k++) {
        const t = ctx.currentTime + 0.05 + Math.random() * 0.3, f = 3900 + Math.random() * 900, pan = Math.random() * 1.8 - 0.9;
        const pulses = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < pulses; i++) voice(t + i * 0.045, f, f * 0.98, 0.022, pan, 0.05, insectGain, 'triangle');
      }
    }
    scheduleInsects();
  }, 280 + Math.random() * 520);
}
function applyScene(sec = 3) {
  if (!ctx || !windGain) return;
  const on = prefs.ambient && !prefs.muted;
  const amp = M.ambientVolume ?? 0.25;
  const t = ctx.currentTime;
  [[ambBus, on ? amp : 0], [windGain, AMB.wind ? scene.wind : 0], [birdGain, AMB.birds ? Math.min(1, scene.birds) : 0], [insectGain, AMB.insects ? scene.insects : 0]].forEach(([g, v]) => {
    g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, sec / 3);
  });
}

/* ---------- visualizer ---------- */
function drawViz() {
  const cv = $('#viz');
  if (!cv || !analyser || $('#sound-panel')?.hidden) { vizRaf = 0; return; }
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  const data = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(data);
  g.clearRect(0, 0, W, H);
  const bars = 18, bw = W / bars;
  const grd = g.createLinearGradient(0, H, 0, 0); grd.addColorStop(0, 'rgba(244,166,192,.9)'); grd.addColorStop(1, 'rgba(246,213,142,.9)');
  g.fillStyle = grd;
  for (let i = 0; i < bars; i++) {
    const v = data[Math.min(data.length - 1, 1 + i)] / 255;
    const h = Math.max(2, v * H * 0.95);
    g.beginPath(); g.roundRect ? g.roundRect(i * bw + 2, H - h, bw - 4, h, 3) : g.rect(i * bw + 2, H - h, bw - 4, h); g.fill();
  }
  vizRaf = requestAnimationFrame(drawViz);
}

/* ---------- public ---------- */
export const music = {
  /** Call from the Enter click (a user gesture). */
  start({ withSound = true } = {}) {
    if (started) return;
    started = true;
    if (!withSound) { prefs.muted = true; }
    ensureContext();
    ctx?.resume?.();
    if (!decks.length) decks.push(makeDeck(), makeDeck());
    if (prefs.ambient) startAmbient();
    applyScene(1);
    if (M.shuffle) order = order.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
    if (!tracks.length) { status('No music listed in js/config.js → music.tracks.'); updateUI(); return; }
    wantPlaying = true;
    busTo(targetVol(), M.fadeSeconds ?? 2.5);
    playIndex(0, M.fadeSeconds ?? 2.5);
  },
  toggle() {
    if (!availableCount()) return;
    ensureContext(); ctx?.resume?.();
    if (!decks.length) decks.push(makeDeck(), makeDeck());
    const d = decks[active];
    if (!d.dataset.src) { wantPlaying = true; busTo(targetVol(), 1); playIndex(pos, 1); return; }
    if (d.paused || !wantPlaying) {
      wantPlaying = true;
      d.play().then(() => { deckFade(d, 1, 0.3); busTo(targetVol(), 0.8); }).catch(() => {});
    } else {
      wantPlaying = false;
      busTo(0, 0.6);
      setTimeout(() => { if (!wantPlaying) decks.forEach(x => x.pause()); }, 650);
    }
    updateUI();
  },
  next: () => { if (!wantPlaying) { wantPlaying = true; busTo(targetVol(), 0.8); } next(false); },
  prev: () => { if (!wantPlaying) { wantPlaying = true; busTo(targetVol(), 0.8); } prev(); },
  setVolume(v) {
    prefs.volume = v; if (v > 0 && prefs.muted) prefs.muted = false; savePrefs();
    if (wantPlaying) busTo(targetVol(), 0.15);
    applyScene(0.5); updateUI();
  },
  toggleMute() {
    prefs.muted = !prefs.muted; savePrefs();
    if (wantPlaying) busTo(targetVol(), 0.6);
    applyScene(0.6); updateUI();
  },
  setAmbient(on) {
    prefs.ambient = on; savePrefs();
    ensureContext(); ctx?.resume?.();
    if (on && started) startAmbient();
    applyScene(1); updateUI();
  },
  /** follow the garden's lighting mood */
  setScene(mood) { scene = SCENES[mood] || scene; applyScene(3); },
  duck(amount = 0.5, seconds = 1.5) { duckLevel = amount; if (wantPlaying) busTo(targetVol(), seconds); },
  unduck(seconds = 1.5) { duckLevel = 1; if (wantPlaying) busTo(targetVol(), seconds); },
  /** the ending: crossfade to the finale track and swell a little */
  playFinale() {
    duckLevel = 1.15;
    if (!started) return;
    if (finaleTrack && !finaleBad) { inFinale = true; wantPlaying = true; crossTo(finaleTrack, 3.5); }
    if (wantPlaying || inFinale) busTo(Math.min(1, targetVol()), 3);
  },
  endFinale() {
    duckLevel = 1;
    if (inFinale) { inFinale = false; playIndex(pos, 2.5); }
    else if (wantPlaying) busTo(targetVol(), 2);
  },
  get available() { return availableCount() > 0; },
  get state() { return { started, wantPlaying, inFinale, track: current()?.title || '', bad: [...bad], ctx: !!ctx, scene: Object.entries(SCENES).find(([, v]) => v === scene)?.[0] }; },
};

export function initMusicUI() {
  const btn = $('#sound-btn'), panel = $('#sound-panel');
  const close = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); cancelAnimationFrame(vizRaf); vizRaf = 0; };
  btn.addEventListener('click', e => {
    e.stopPropagation();
    panel.hidden = !panel.hidden; btn.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden && M.showVisualizer !== false && !vizRaf) vizRaf = requestAnimationFrame(drawViz);
  });
  document.addEventListener('click', e => { if (!panel.hidden && !e.target.closest('.sound-wrap')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) close(); });
  $('#music-toggle').addEventListener('click', () => music.toggle());
  $('#track-prev').addEventListener('click', () => music.prev());
  $('#track-next').addEventListener('click', () => music.next());
  $('#mute-toggle').addEventListener('click', () => music.toggleMute());
  $('#volume-slider').addEventListener('input', e => music.setVolume(e.target.value / 100));
  $('#ambient-toggle').addEventListener('change', e => music.setAmbient(e.target.checked));
  if (M.showVisualizer === false) $('#viz')?.remove();
  document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume(); });
  if (!tracks.length) status('No music listed in js/config.js → music.tracks.');
  updateUI();
}
