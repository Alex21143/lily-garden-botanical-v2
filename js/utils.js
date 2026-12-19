/* ==========================================================
   Shared helpers: DOM, modals, toasts, storage, images
   ========================================================== */
import { CONFIG } from './config.js';

export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Read a dotted path from CONFIG, e.g. cfg('site.recipientName') */
export function cfg(path, fallback = '') {
  return path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), CONFIG) ?? fallback;
}

export function escapeHtml(s = '') {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Tiny element factory: el('div', {class:'x', onclick: fn}, [children]) */
export function el(tag, attrs = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  (Array.isArray(children) ? children : [children]).forEach(c => c != null && n.append(c.nodeType ? c : document.createTextNode(c)));
  return n;
}

/* ---------- Safe localStorage ---------- */
export const store = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* private mode etc. */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { } },
};

/* ---------- Reduced motion ---------- */
export function prefersReducedMotion() {
  const pref = CONFIG.animation?.reduceMotion;
  if (pref === true) return true;
  if (pref === false) return false;
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* ---------- Toast ---------- */
let toastTimer;
export function toast(msg, ms = 3200) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/* ---------- DOM petal shower ---------- */
const PETAL_COLORS = ['#f4a6c0', '#ffd6e2', '#ffffff', '#f6d58e', '#ffc4a8', '#e9b8ff'];
export function petalShower(count = 40, colors = PETAL_COLORS) {
  if (prefersReducedMotion()) return;
  const layer = $('#petal-layer');
  for (let i = 0; i < count; i++) {
    const p = el('i', { class: 'dom-petal' });
    const dur = 4.5 + Math.random() * 4;
    p.style.left = Math.random() * 100 + 'vw';
    p.style.setProperty('--c', colors[i % colors.length]);
    p.style.setProperty('--dur', dur + 's');
    p.style.setProperty('--sx', (Math.random() * 120 - 60) + 'px');
    p.style.animationDelay = (Math.random() * 1.8) + 's';
    p.style.transform = `scale(${0.6 + Math.random() * 0.9})`;
    layer.append(p);
    setTimeout(() => p.remove(), (dur + 2) * 1000);
  }
}

/* ---------- Button ripple + glass pointer sheen ---------- */
export function enableButtonFx() {
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('.btn');
    if (!b || prefersReducedMotion()) return;
    const r = b.getBoundingClientRect();
    const s = Math.max(r.width, r.height);
    const rp = el('span', { class: 'ripple' });
    Object.assign(rp.style, { width: s + 'px', height: s + 'px', left: (e.clientX - r.left - s / 2) + 'px', top: (e.clientY - r.top - s / 2) + 'px' });
    b.append(rp);
    setTimeout(() => rp.remove(), 650);
  });
  // move the specular highlight of glass panels with the pointer
  let raf = 0;
  document.addEventListener('pointermove', e => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      document.documentElement.style.setProperty('--mx', (e.clientX / innerWidth * 100).toFixed(1) + '%');
      document.documentElement.style.setProperty('--my', (e.clientY / innerHeight * 100).toFixed(1) + '%');
    });
  });
}

/* ---------- Images with graceful placeholder ---------- */
export function placeholderDataUri(label = 'Your photo here', hue = 340) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},60%,88%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360},45%,70%)"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/><g transform="translate(300 270)" fill="#fff" opacity=".85">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse rx="26" ry="80" transform="rotate(${a}) translate(0 -70)"/>`).join('')}<circle r="22" fill="hsl(${hue},55%,75%)"/></g><text x="300" y="470" font-family="Georgia,serif" font-size="30" fill="#fff" text-anchor="middle" opacity=".9">${escapeHtml(label)}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
export function makeImg(src, alt = '', cls = '', hue = 340) {
  const img = el('img', { src: src || placeholderDataUri('Add a photo', hue), alt, class: cls, loading: 'lazy', decoding: 'async' });
  img.addEventListener('error', () => {
    if (img.dataset.fallback) return;
    img.dataset.fallback = '1';
    console.info(`[Lily Garden] Image not found: "${src}". Showing a placeholder. Check the path in js/config.js.`);
    img.src = placeholderDataUri('Photo missing', hue);
  }, { once: false });
  return img;
}
/** Resolve when an image is loaded (or its placeholder is). */
export function loadImage(src) {
  return new Promise(res => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => { const p = new Image(); p.onload = () => res(p); p.src = placeholderDataUri('Photo missing'); };
    i.src = src;
  });
}

/* ==========================================================
   MODALS
   ========================================================== */
let lastFocus = null;
function trapKeys(modal, onClose) {
  const handler = e => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    if (e.key === 'Tab') {
      const f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter(x => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  modal.addEventListener('keydown', handler);
  return () => modal.removeEventListener('keydown', handler);
}

let modalCleanup = null, modalOnClose = null;
/**
 * openModal({ title, html | node, actions: [{label, primary, onClick, close=true}], onClose })
 */
export function openModal({ title = '', html = '', node = null, actions = [{ label: 'Close', primary: true }], onClose = null, ornament = '✿', wide = false } = {}) {
  const m = $('#modal');
  if (!m.hidden) closeModal(true);
  lastFocus = document.activeElement;
  $('#modal-title').textContent = title;
  $('.modal-card', m).classList.toggle('modal-wide', !!wide);
  $('.modal-ornament', m).textContent = ornament;
  const body = $('#modal-body'); body.innerHTML = '';
  if (node) body.append(node); else body.innerHTML = html;
  const act = $('#modal-actions'); act.innerHTML = '';
  actions.forEach(a => {
    const b = el('button', { class: 'btn ' + (a.primary ? 'btn-primary' : 'btn-ghost'), type: 'button' }, [a.primary ? el('span', { class: 'btn-shine' }) : null, a.label]);
    b.addEventListener('click', () => { if (a.close !== false) closeModal(); a.onClick?.(); });
    act.append(b);
  });
  modalOnClose = onClose;
  m.hidden = false;
  document.body.classList.add('modal-open');
  modalCleanup = trapKeys(m, () => closeModal());
  setTimeout(() => ($('#modal-actions .btn', m) || $('.modal-card', m)).focus(), 60);
}
export function closeModal(silent = false) {
  const m = $('#modal');
  if (m.hidden) return;
  m.hidden = true;
  document.body.classList.remove('modal-open');
  modalCleanup?.(); modalCleanup = null;
  const cb = modalOnClose; modalOnClose = null;
  if (!silent) cb?.();
  lastFocus?.focus?.();
}
$('#modal')?.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });

/* Game modal */
let gameCleanup = null, gameOnClose = null;
export function openGameModal(title, onClose) {
  const m = $('#game-modal');
  if (!m.hidden) closeGameModal();
  lastFocus = document.activeElement;
  $('#game-title').textContent = title;
  const root = $('#game-root'); root.innerHTML = '';
  gameOnClose = onClose;
  m.hidden = false;
  document.body.classList.add('modal-open');
  gameCleanup = trapKeys(m, () => closeGameModal());
  setTimeout(() => $('.modal-card', m).focus(), 60);
  return root;
}
export function closeGameModal() {
  const m = $('#game-modal');
  if (m.hidden) return;
  m.hidden = true;
  document.body.classList.remove('modal-open');
  gameCleanup?.(); gameCleanup = null;
  const cb = gameOnClose; gameOnClose = null;
  cb?.();
  $('#game-root').innerHTML = '';
  lastFocus?.focus?.();
}
$('#game-modal')?.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeGameModal(); });
