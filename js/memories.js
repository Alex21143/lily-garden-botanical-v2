/* ==========================================================
   Memory Timeline: edit in js/config.js → timeline.moments
   ========================================================== */
import { CONFIG } from './config.js';
import { $, el, makeImg } from './utils.js';
import { openLightbox } from './gallery.js';

export function initTimeline() {
  const T = CONFIG.timeline || {};
  const moments = T.moments || [];
  const list = $('#timeline-list');
  const withPhotos = moments.filter(m => m.photo).map(m => ({ src: m.photo, caption: m.title, date: m.date }));

  moments.forEach((m, i) => {
    const card = el('div', { class: 'tl-card' }, [
      el('time', { class: 'tl-date', text: m.date || '' }),
      el('h3', { text: m.title || '' }),
      el('p', { text: m.text || '' }),
    ]);
    if (m.photo) {
      const btn = el('button', { class: 'tl-photo', type: 'button', 'aria-label': `View photo: ${m.title || ''}` }, [makeImg(m.photo, m.title || '', '', (i * 61) % 360)]);
      btn.addEventListener('click', () => openLightbox(withPhotos, withPhotos.findIndex(p => p.src === m.photo && p.caption === m.title), false));
      card.append(btn);
    }
    list.append(el('li', { class: 'tl-item reveal' }, [el('span', { class: 'tl-dot', 'aria-hidden': 'true' }), card]));
  });

  // reveal on scroll inside the glass panel
  const root = $('#timeline-scroll');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { root, threshold: 0.15 });
    list.querySelectorAll('.tl-item').forEach(n => io.observe(n));
  } else list.querySelectorAll('.tl-item').forEach(n => n.classList.add('in'));
}

/** called when the timeline section opens */
export function onTimelineEnter() {
  const root = $('#timeline-scroll');
  root.scrollTop = 0;
  // make the first items visible immediately
  [...document.querySelectorAll('.tl-item')].slice(0, 2).forEach((n, i) => setTimeout(() => n.classList.add('in'), 300 + i * 250));
}
