/* ==========================================================
   Config validation
   Checks js/config.js, fills in sensible defaults, fixes what it
   safely can, and collects friendly notes instead of crashing.
   Imported first by main.js, so every other module sees the
   cleaned-up CONFIG object.
   ========================================================== */
import { CONFIG } from './config.js';

export const configWarnings = [];
const warn = (path, msg) => { configWarnings.push(`${path}: ${msg}`); console.warn(`[Lily Garden config] ${path}: ${msg}`); };

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const MOOD_NAMES = ['dawn', 'morning', 'golden', 'sunset', 'twilight', 'night'];
const MOOD_ALIASES = { day: 'morning', dusk: 'twilight', noon: 'morning', evening: 'sunset' };
const QUALITIES = ['auto', 'high', 'medium', 'low'];

const DEFAULTS = {
  site: { title: 'A Year in Bloom', recipientName: 'You', senderName: 'Me', year: String(new Date().getFullYear()), nextYear: String(new Date().getFullYear() + 1) },
  welcome: { eyebrow: 'A garden planted for', subtitle: '', enterButton: 'Enter the Garden', enterQuietButton: 'Enter without sound', hint: '' },
  dedication: { date: '', title: '', message: '' },
  relationship: { startDate: '', label: 'days together' },
  garden: { intro: '', lilyMessages: [], specialLily: { title: 'The Golden Lily', message: '' }, petalMessage: 'Petals collected' },
  story: { journalTitle: 'The Garden Journal', petalMilestones: [], heartFragments: [], hiddenNotes: [], gameFragments: {}, secretScene: { title: 'The Secret Glade', message: '' } },
  gallery: { heading: 'Gallery', subheading: '', slideshowSeconds: 5, backgroundBlur: true, allowBrowserUploads: true, allCategoryLabel: 'All', photos: [] },
  timeline: { heading: 'Timeline', subheading: '', moments: [] },
  letter: { heading: '', greeting: '', paragraphs: [], signOff: '', signature: '' },
  finale: { preface: '', message: '', question: 'Would you spend another year with me?', yesButton: 'Yes', playfulButton: 'Let me think…', playfulReplies: ['Are you sure?'], afterYesTitle: '', endingLetter: [], endingSignature: '', afterYesMessage: '', finalSurprise: '', closingLine: '', skipButton: 'Skip ›', replayButton: '↺ Walk through again' },
  games: {},
  surprises: { timeCapsule: { title: 'Time Capsule', openDate: '', lockUntilOpenDate: false, letter: '' }, lanternWhispers: ['A little light, for you.'] },
  music: { tracks: [], finaleTrack: null, volume: 0.55, fadeSeconds: 2.5, crossfadeSeconds: 3, shuffle: false, showVisualizer: true, ambientNature: true, ambientVolume: 0.25, ambience: { wind: true, birds: true, insects: true } },
  colors: {},
  environment: { quality: 'auto', flowerDensity: 1, windStrength: 1, shadows: true, butterflies: 7, fallingPetals: true, lanterns: true, scenery: true, transitionSeconds: 4, petalTranslucency: 0.6, lilyVarieties: [], moods: { welcome: 'dawn', garden: 'golden', gallery: 'morning', games: 'golden', timeline: 'sunset', letter: 'twilight', question: 'night' } },
  performance: { desktopQuality: 'auto', mobileQuality: 'medium', adaptiveResolution: true, targetFps: 50 },
  animation: { reduceMotion: 'auto', textRevealSpeed: 1, cameraTransitions: true, cinematicEnding: true },
};

/** fill missing keys from defaults (never overwrites what the user wrote) */
function fill(target, defaults, path) {
  for (const [k, dv] of Object.entries(defaults)) {
    if (target[k] === undefined || target[k] === null) { target[k] = structuredCloneSafe(dv); continue; }
    if (isObj(dv)) {
      if (!isObj(target[k])) { warn(`${path}.${k}`, 'should be a { … } group. Using the default instead.'); target[k] = structuredCloneSafe(dv); continue; }
      fill(target[k], dv, `${path}.${k}`);
    } else if (Array.isArray(dv) && !Array.isArray(target[k])) {
      warn(`${path}.${k}`, 'should be a list in [ … ]. Using the default instead.'); target[k] = structuredCloneSafe(dv);
    } else if (typeof dv === 'string' && (typeof target[k] === 'number' || typeof target[k] === 'boolean')) {
      target[k] = String(target[k]);
    }
  }
}
function structuredCloneSafe(v) { try { return structuredClone(v); } catch { return JSON.parse(JSON.stringify(v)); } }
const num = (obj, key, min, max, path) => {
  const v = Number(obj[key]);
  if (!Number.isFinite(v)) { warn(`${path}.${key}`, `"${obj[key]}" is not a number.`); obj[key] = Math.min(max, Math.max(min, 0)); return; }
  if (v < min || v > max) { warn(`${path}.${key}`, `${v} is outside ${min}–${max}; using ${Math.min(max, Math.max(min, v))}.`); }
  obj[key] = Math.min(max, Math.max(min, v));
};
export function parseDate(s) {
  if (!s || typeof s !== 'string') return null;
  const m = s.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 ? d : null;
}
const fileName = src => decodeURIComponent(String(src).split('/').pop().replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' '));

export function validateConfig(C = CONFIG) {
  if (!isObj(C)) return C;
  for (const [k, d] of Object.entries(DEFAULTS)) {
    if (!isObj(C[k])) { if (C[k] !== undefined) warn(k, 'should be a { … } group.'); C[k] = structuredCloneSafe(d); }
    else fill(C[k], d, k);
  }

  // ---- garden lily messages: accept plain strings or {title, message}
  C.garden.lilyMessages = C.garden.lilyMessages.map((m, i) => {
    if (typeof m === 'string') return { title: `Lily ${i + 1}`, message: m };
    if (isObj(m) && (m.message || m.text)) return { title: m.title || `Lily ${i + 1}`, message: m.message || m.text };
    warn(`garden.lilyMessages[${i}]`, 'needs a message. Skipped.'); return null;
  }).filter(Boolean).slice(0, 12);

  // ---- gallery photos: skip broken entries, hide disabled, sort by order
  const photos = [];
  C.gallery.photos.forEach((p, i) => {
    if (typeof p === 'string') p = { src: p };
    if (!isObj(p) || !p.src || typeof p.src !== 'string') { warn(`gallery.photos[${i}]`, 'needs a "src" (the image path). Skipped.'); return; }
    if (/^https?:\/\//i.test(p.src)) warn(`gallery.photos[${i}]`, 'is an online link. It works, but local files in assets/images/ are recommended.');
    if (p.enabled === false) return;
    photos.push({ caption: '', date: '', category: '', ...p, order: Number.isFinite(+p.order) ? +p.order : 1000 + i, _i: i });
  });
  photos.sort((a, b) => a.order - b.order || a._i - b._i);
  C.gallery.photos = photos;
  num(C.gallery, 'slideshowSeconds', 2, 30, 'gallery');

  // ---- timeline
  C.timeline.moments = C.timeline.moments.filter((m, i) => { if (!isObj(m)) { warn(`timeline.moments[${i}]`, 'is not a { … } entry. Skipped.'); return false; } return true; });

  // ---- letter / finale lists
  if (!Array.isArray(C.letter.paragraphs)) C.letter.paragraphs = [String(C.letter.paragraphs)];
  if (!C.finale.endingLetter.length && C.finale.afterYesMessage) C.finale.endingLetter = [C.finale.afterYesMessage];
  if (!C.finale.playfulReplies.length) C.finale.playfulReplies = ['Are you sure?'];

  // ---- dates
  if (C.dedication.date) {
    const d = String(C.dedication.date).trim();
    if (!/^\d{2}-\d{2}$/.test(d) && !parseDate(d)) { warn('dedication.date', `"${d}" should look like "12-24" or "2026-12-24". Dedication turned off.`); C.dedication.date = ''; }
  }
  if (C.relationship.startDate) {
    const d = parseDate(C.relationship.startDate);
    if (!d) { warn('relationship.startDate', `"${C.relationship.startDate}" should look like "2025-12-17". Day counter hidden.`); C.relationship.startDate = ''; }
    else if (d > new Date()) { warn('relationship.startDate', 'is in the future. Day counter hidden.'); C.relationship.startDate = ''; }
  }
  if (C.surprises.timeCapsule.openDate && !parseDate(C.surprises.timeCapsule.openDate)) {
    warn('surprises.timeCapsule.openDate', `"${C.surprises.timeCapsule.openDate}" should look like "2027-12-17". The capsule will open any time.`);
    C.surprises.timeCapsule.openDate = ''; C.surprises.timeCapsule.lockUntilOpenDate = false;
  }

  // ---- music
  const normTrack = (t, path) => {
    if (!t) return null;
    if (typeof t === 'string') return { src: t, title: fileName(t), artist: '' };
    if (isObj(t) && typeof t.src === 'string' && t.src) return { src: t.src, title: t.title || fileName(t.src), artist: t.artist || '' };
    warn(path, 'needs a "src" (the MP3 path). Skipped.'); return null;
  };
  C.music.tracks = C.music.tracks.map((t, i) => normTrack(t, `music.tracks[${i}]`)).filter(Boolean);
  C.music.finaleTrack = normTrack(C.music.finaleTrack, 'music.finaleTrack');
  num(C.music, 'volume', 0, 1, 'music'); num(C.music, 'ambientVolume', 0, 1, 'music');
  num(C.music, 'fadeSeconds', 0, 15, 'music'); num(C.music, 'crossfadeSeconds', 0, 15, 'music');

  // ---- environment
  const E = C.environment;
  num(E, 'flowerDensity', 0.3, 1.5, 'environment'); num(E, 'windStrength', 0, 2, 'environment');
  num(E, 'butterflies', 0, 16, 'environment'); num(E, 'transitionSeconds', 0.2, 20, 'environment'); num(E, 'petalTranslucency', 0, 1, 'environment');
  if (!QUALITIES.includes(E.quality)) { warn('environment.quality', `"${E.quality}" should be one of ${QUALITIES.join(', ')}.`); E.quality = 'auto'; }
  for (const [sec, m] of Object.entries(E.moods)) {
    const name = MOOD_ALIASES[m] || m;
    if (!MOOD_NAMES.includes(name)) { warn(`environment.moods.${sec}`, `"${m}" is not a mood. Use ${MOOD_NAMES.join(', ')}.`); E.moods[sec] = DEFAULTS.environment.moods[sec] || 'golden'; }
    else E.moods[sec] = name;
  }
  E.lilyVarieties = E.lilyVarieties.filter((v, i) => {
    if (!isObj(v) || typeof v.base !== 'string') { warn(`environment.lilyVarieties[${i}]`, 'needs at least a "base" colour like "#ffffff". Skipped.'); return false; }
    if (!/^#[0-9a-f]{6}$/i.test(v.base)) { warn(`environment.lilyVarieties[${i}].base`, `"${v.base}" should be a colour like "#f8c3d4". Skipped.`); return false; }
    return true;
  });
  if (!E.lilyVarieties.length) E.lilyVarieties = [{ name: 'White', weight: 1, base: '#fbf8f1', throat: '#dfe9a8' }];

  // ---- performance
  const P = C.performance;
  if (!QUALITIES.includes(P.desktopQuality)) { warn('performance.desktopQuality', `"${P.desktopQuality}" should be one of ${QUALITIES.join(', ')}.`); P.desktopQuality = 'auto'; }
  if (!QUALITIES.includes(P.mobileQuality) || P.mobileQuality === 'auto') { if (P.mobileQuality !== 'auto') warn('performance.mobileQuality', `"${P.mobileQuality}" should be high, medium or low.`); P.mobileQuality = 'medium'; }
  num(P, 'targetFps', 20, 120, 'performance');
  num(C.animation, 'textRevealSpeed', 0.2, 5, 'animation');
  return C;
}

validateConfig(CONFIG);
