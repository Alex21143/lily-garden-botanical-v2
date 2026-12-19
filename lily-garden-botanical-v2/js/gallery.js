/* ==========================================================
   Memory Gallery (v2)
   • floating 3D polaroids in a gently scattered arrangement
   • categories with smooth transitions (config: photo.category)
   • zoom-from-the-card photo viewer, prev / next, swipe, keyboard
   • cinematic slideshow with progress bar; optional background blur
   • TEMPORARY browser uploads saved in this browser only (IndexedDB),
     clearly labelled and removable. They never touch project files.
   Permanent photos live in js/config.js → gallery.photos
   ========================================================== */
import { CONFIG } from './config.js';
import { $, $$, el, makeImg, prefersReducedMotion, toast, store } from './utils.js';

const G = CONFIG.gallery || {};
export const photos = (G.photos || []).filter(p => p && p.src);   // permanent (already sorted / filtered by config-validate)
let tempPhotos = [];                                                  // browser uploads
const ALL = () => G.allCategoryLabel || 'All';
const TEMP_CAT = 'Added in this browser';
let category = ALL();

/** every photo, permanent first, then temporary uploads */
export const getAllPhotos = () => [...photos, ...tempPhotos];

/* ---------- IndexedDB (temporary uploads) ---------- */
const DB = 'lily-garden-uploads', STORE = 'photos';
function idb() {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no indexedDB'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function idbAll() { const db = await idb(); return new Promise((res, rej) => { const q = db.transaction(STORE).objectStore(STORE).getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); }); }
async function idbPut(v) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(v); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function idbDel(id) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
const toTemp = rec => ({ src: URL.createObjectURL(rec.blob), caption: rec.caption, date: rec.date || '', category: TEMP_CAT, temp: true, id: rec.id });

async function loadTemp() {
  try { tempPhotos = (await idbAll()).sort((a, b) => a.addedAt - b.addedAt).map(toTemp); }
  catch { tempPhotos = []; }
}
/** shrink big phone photos so the browser storage stays small */
async function downscale(file, max = 1800) {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.size < 1.5e6) return file;
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || file), 'image/jpeg', 0.88));
  } catch { return file; }
}
async function addFiles(files) {
  const imgs = [...files].filter(f => f.type.startsWith('image/'));
  if (!imgs.length) return;
  let added = 0;
  for (const f of imgs) {
    const blob = await downscale(f);
    const rec = { id: 't' + Date.now() + Math.random().toString(36).slice(2, 7), blob, caption: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), date: '', addedAt: Date.now() };
    try { await idbPut(rec); } catch { /* storage unavailable: still show for this visit */ }
    tempPhotos.push(toTemp(rec)); added++;
  }
  toast(`Added ${added} photo${added === 1 ? '' : 's'} to this browser only. To keep them in the website, copy them to assets/images/ and list them in config.js.`, 6500);
  category = TEMP_CAT;
  render(true);
  document.dispatchEvent(new CustomEvent('gallery:changed'));
}
async function removeTemp(p) {
  try { await idbDel(p.id); } catch { }
  URL.revokeObjectURL(p.src);
  tempPhotos = tempPhotos.filter(x => x !== p);
  if (!tempPhotos.length && category === TEMP_CAT) category = ALL();
  render(true);
  document.dispatchEvent(new CustomEvent('gallery:changed'));
}
async function renameTemp(p, caption) {
  p.caption = caption;
  try { const all = await idbAll(); const rec = all.find(r => r.id === p.id); if (rec) { rec.caption = caption; await idbPut(rec); } } catch { }
}

/* ---------- board ---------- */
function categories() {
  const cats = [];
  photos.forEach(p => { if (p.category && !cats.includes(p.category)) cats.push(p.category); });
  if (tempPhotos.length) cats.push(TEMP_CAT);
  return cats.length ? [ALL(), ...cats] : [];
}
const visible = () => getAllPhotos().filter(p => category === ALL() || p.category === category);

function renderChips() {
  const box = $('#gallery-cats');
  box.innerHTML = '';
  const cats = categories();
  box.hidden = cats.length < 2;
  cats.forEach(c => {
    const n = c === ALL() ? getAllPhotos().length : getAllPhotos().filter(p => p.category === c).length;
    const b = el('button', { class: 'chip' + (c === category ? ' on' : '') + (c === TEMP_CAT ? ' chip-temp' : ''), type: 'button', role: 'tab', 'aria-selected': String(c === category) }, [c, el('span', { class: 'chip-n', text: String(n) })]);
    b.addEventListener('click', () => { if (c !== category) { category = c; render(true); } });
    box.append(b);
  });
}

let renderToken = 0;
function render(animate = false) {
  renderChips();
  const board = $('#polaroid-board');
  const token = ++renderToken;
  const build = () => {
    if (token !== renderToken) return;
    board.innerHTML = '';
    const list = visible();
    if (!list.length) board.append(el('p', { class: 'muted empty-note', text: photos.length ? 'No photos in this category yet.' : 'No photos yet. Add some in js/config.js → gallery.photos.' }));
    list.forEach((p, i) => board.append(card(p, i, list)));
    board.classList.remove('leaving');
    $('#slideshow-btn').disabled = !list.length;
  };
  if (animate && board.children.length && !prefersReducedMotion()) { board.classList.add('leaving'); setTimeout(build, 280); }
  else build();
}

function card(p, i, list) {
  const rot = ((i * 37) % 9 - 4) * 0.9;
  const img = makeImg(p.src, p.caption || '', 'polaroid-img', (i * 47) % 360);
  const caption = el('span', { class: 'pc-caption', text: p.caption || '' });
  const fig = el('figcaption', {}, [caption, p.date ? el('time', { text: p.date }) : null]);
  const c = el('div', { class: 'polaroid' + (p.temp ? ' temp' : ''), role: 'button', tabindex: '0', 'aria-label': `Open photo: ${p.caption || 'memory'}` }, [
    el('span', { class: 'tape', 'aria-hidden': 'true' }),
    el('div', { class: 'polaroid-photo' }, [img, el('span', { class: 'gloss', 'aria-hidden': 'true' })]),
    fig,
  ]);
  if (p.temp) {
    caption.contentEditable = 'true'; caption.spellcheck = false; caption.title = 'Click to edit the caption';
    caption.addEventListener('click', e => e.stopPropagation());
    caption.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); caption.blur(); } });
    caption.addEventListener('blur', () => renameTemp(p, caption.textContent.trim() || 'Untitled'));
    c.append(el('span', { class: 'temp-badge', text: 'Temporary · this browser' }),
      el('button', { class: 'pc-remove', type: 'button', 'aria-label': 'Remove this temporary photo', text: '✕', onclick: e => { e.stopPropagation(); removeTemp(p); } }));
  }
  c.style.setProperty('--rot', rot + 'deg');
  c.style.setProperty('--d', (i * 0.05) + 's');
  c.style.setProperty('--off', ((i % 3) - 1) * 10 + 'px');
  c.style.animationDelay = (-i * 0.9) + 's';
  const open = () => openLightbox(list, list.indexOf(p), false, img);
  c.addEventListener('click', open);
  c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  if (!prefersReducedMotion()) {
    c.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.setProperty('--ty', (x * 16) + 'deg'); c.style.setProperty('--tx', (-y * 16) + 'deg');
      c.style.setProperty('--gx', (x * 100 + 50) + '%');
    });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--ty', '0deg'); c.style.setProperty('--tx', '0deg'); });
  }
  return c;
}

export async function initGallery() {
  initLightbox();
  render();
  $('#slideshow-btn').addEventListener('click', () => openLightbox(visible(), 0, true));
  const up = $('#photo-upload'), label = $('#upload-label');
  if (G.allowBrowserUploads === false) label.remove();
  else up.addEventListener('change', () => { addFiles(up.files); up.value = ''; });
  await loadTemp();
  if (tempPhotos.length) { render(); document.dispatchEvent(new CustomEvent('gallery:changed')); }
}

/* ==========================================================
   Lightbox / slideshow with zoom-from-card animation
   ========================================================== */
let list = [], idx = 0, playing = false, timer = 0, progRaf = 0, lastFocus = null, originEl = null, openedPhoto = null;
let blurOn = store.get('lily-garden-blur', G.backgroundBlur !== false);
const lb = () => $('#lightbox');

function show(i) {
  if (!list.length) return;
  idx = (i + list.length) % list.length;
  const p = list[idx];
  const img = $('#lightbox-img');
  img.classList.remove('swap'); void img.offsetWidth; img.classList.add('swap');
  img.dataset.fallback = '';
  img.onerror = () => { if (img.dataset.fallback) return; img.dataset.fallback = '1'; img.src = makeImg('', '').src; };
  img.src = p.src || p.photo;
  img.alt = p.caption || p.title || '';
  $('#lightbox-caption').textContent = p.caption || p.title || '';
  $('#lightbox-date').textContent = p.date || '';
  $('#lightbox-badge').hidden = !p.temp;
  $('#lb-counter').textContent = `${idx + 1} / ${list.length}`;
  if (playing) restartTimer();
}
function restartTimer() {
  clearTimeout(timer); cancelAnimationFrame(progRaf);
  const ms = (G.slideshowSeconds || 5) * 1000, t0 = performance.now();
  const bar = $('#lb-progress');
  const step = now => { bar.style.width = Math.min(100, (now - t0) / ms * 100) + '%'; if (playing) progRaf = requestAnimationFrame(step); };
  progRaf = requestAnimationFrame(step);
  timer = setTimeout(() => show(idx + 1), ms);
}
function setPlaying(on) {
  playing = on;
  $('#lb-play').textContent = on ? 'Pause' : 'Play';
  lb().classList.toggle('slideshow', on);
  if (on) restartTimer(); else { clearTimeout(timer); cancelAnimationFrame(progRaf); $('#lb-progress').style.width = '0'; }
}
function applyBlur() { lb().classList.toggle('blur-bg', blurOn); $('#lb-blur').setAttribute('aria-pressed', String(blurOn)); }

/** FLIP: grow the photo from where it sits on the board */
function zoomFrom(fromEl, reverse = false) {
  const frame = $('.lightbox-frame');
  if (!fromEl || prefersReducedMotion() || !frame.animate || !fromEl.isConnected) return null;
  const a = fromEl.getBoundingClientRect(), b = frame.getBoundingClientRect();
  if (!a.width || !b.width) return null;
  const dx = (a.left + a.width / 2) - (b.left + b.width / 2), dy = (a.top + a.height / 2) - (b.top + b.height / 2);
  const s = Math.max(0.05, a.width / b.width);
  const kf = [{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.6 }, { transform: 'none', opacity: 1 }];
  return frame.animate(reverse ? kf.reverse() : kf, { duration: reverse ? 380 : 520, easing: 'cubic-bezier(.2,.8,.2,1)', fill: reverse ? 'forwards' : 'none' });
}

export function openLightbox(items, start = 0, autoplay = false, fromEl = null) {
  list = items; if (!list.length) return;
  lastFocus = document.activeElement; originEl = fromEl; openedPhoto = list[start];
  lb().hidden = false;
  lb().classList.remove('closing');
  applyBlur();
  window.LilyGarden?.garden?.pause?.();
  document.body.classList.add('modal-open');
  show(start);
  setPlaying(autoplay);
  $('#lb-play').hidden = list.length < 2;
  $$('.lb-nav').forEach(b => (b.hidden = list.length < 2));
  zoomFrom(fromEl);
  setTimeout(() => (list.length > 1 ? $('.lb-next') : $('#lb-play')).focus?.(), 60);
}
export function closeLightbox() {
  const box = lb();
  if (box.hidden || box.classList.contains('closing')) return;
  setPlaying(false);
  const target = list[idx] === openedPhoto ? originEl : null;
  box.classList.add('closing');
  const anim = zoomFrom(target, true);
  const done = () => {
    box.hidden = true; box.classList.remove('closing');
    $('.lightbox-frame').getAnimations?.().forEach(a => a.cancel());
    window.LilyGarden?.garden?.resume?.();
    document.body.classList.remove('modal-open');
    lastFocus?.focus?.();
  };
  if (anim) anim.finished.then(done, done); else setTimeout(done, prefersReducedMotion() ? 0 : 260);
}
function initLightbox() {
  const box = lb();
  box.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeLightbox(); });
  $('.lb-prev').addEventListener('click', () => show(idx - 1));
  $('.lb-next').addEventListener('click', () => show(idx + 1));
  $('#lb-play').addEventListener('click', () => setPlaying(!playing));
  $('#lb-blur').addEventListener('click', () => { blurOn = !blurOn; store.set('lily-garden-blur', blurOn); applyBlur(); });
  addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowRight') show(idx + 1);
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); setPlaying(!playing); }
  });
  // swipe left/right on phones and tablets
  let sx = null, sy = null;
  box.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  box.addEventListener('pointerup', e => {
    if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) closeLightbox();      // swipe down to close
  });
}
