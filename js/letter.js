/* ==========================================================
   The Letter: word-by-word reveal. Edit text in config.js → letter
   ========================================================== */
import { CONFIG } from './config.js';
import { $, el, prefersReducedMotion } from './utils.js';

export function initLetter() {
  const L = CONFIG.letter || {};
  const body = $('#letter-body');
  const speed = Math.max(0.2, CONFIG.animation?.textRevealSpeed || 1);
  let delay = 0.2;
  const words = (text, cls) => {
    const p = el('p', { class: cls || '' });
    text.split(/(\s+)/).forEach(w => {
      if (/^\s+$/.test(w)) { p.append(document.createTextNode(' ')); return; }
      if (!w) return;
      const s = el('span', { class: 'w', text: w });
      s.style.setProperty('--wd', delay.toFixed(2) + 's');
      delay += 0.04 / speed;
      p.append(s);
    });
    delay += 0.35 / speed;
    return p;
  };
  if (L.greeting) body.append(words(L.greeting, 'greeting'));
  (L.paragraphs || []).forEach(t => body.append(words(t)));
  if (L.signOff) body.append(words(L.signOff, 'signoff'));
  body.append(words(L.signature || CONFIG.site?.senderName || '', 'signature'));
  $('#letter-replay').addEventListener('click', playLetter);
}

export function playLetter() {
  const body = $('#letter-body');
  body.classList.remove('play');
  void body.offsetWidth;
  if (prefersReducedMotion()) { body.classList.add('play'); return; }
  body.classList.add('play');
  body.closest('.panel-scroll').scrollTop = 0;
}
