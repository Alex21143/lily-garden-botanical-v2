/* ==========================================================
   Navigation: hash-based (#garden, #gallery …) so the browser
   back button and shared links work on GitHub Pages too.
   ========================================================== */
import { $, $$ } from './utils.js';

export const SECTIONS = ['garden', 'gallery', 'games', 'timeline', 'letter', 'question'];

export function initNavigation({ onChange }) {
  let current = null, enabled = false;

  function go(name, { push = true } = {}) {
    if (!SECTIONS.includes(name)) name = 'garden';
    if (name === current) return;
    const prev = current;
    current = name;
    $$('.section').forEach(s => {
      const on = s.dataset.section === name;
      s.classList.toggle('active', on);
      s.setAttribute('aria-hidden', String(!on));
      if ('inert' in s) s.inert = !on;
    });
    $$('#main-nav a').forEach(a => {
      const on = a.dataset.section === name;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.body.classList.toggle('panel-open', name !== 'garden');
    document.body.dataset.section = name;
    if (push && location.hash !== '#' + name) history.pushState(null, '', '#' + name);
    onChange?.(name, prev);
  }

  addEventListener('hashchange', () => { if (enabled) go(location.hash.slice(1), { push: false }); });
  addEventListener('popstate', () => { if (enabled) go(location.hash.slice(1) || 'garden', { push: false }); });

  // Hide every section until the visitor enters
  $$('.section').forEach(s => { s.setAttribute('aria-hidden', 'true'); if ('inert' in s) s.inert = true; });

  return {
    enable(startAt) { enabled = true; go(startAt || location.hash.slice(1) || 'garden'); },
    /** used by "Replay": forget the current section and clear the #hash */
    reset() { current = null; enabled = false; document.body.classList.remove('panel-open'); history.replaceState(null, '', location.pathname + location.search); },
    go,
    get current() { return current; },
  };
}
