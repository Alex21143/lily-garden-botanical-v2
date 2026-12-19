/* ==========================================================
   Game 5: Interactive Flower Garden
   Pick flowers; each one reveals its own message.
   Messages live in config.js → games.flowers.messages
   ========================================================== */
import { el } from '../utils.js';

const COLORS = ['#ffffff', '#f8c3d4', '#ffcfa6', '#fde6ee', '#fff3c4', '#f4a6c0', '#e9d5ff', '#ffd6e2', '#fbf8f1'];
const flowerSVG = (c, i) => `<svg viewBox="-50 -50 100 150" aria-hidden="true">
  <path d="M0 10 C 4 50, -4 80, 0 100" stroke="#4f7f35" stroke-width="4" fill="none"/>
  <path d="M0 70 q -26 -8 -32 -30" stroke="#5d8f3c" stroke-width="7" fill="none" stroke-linecap="round"/>
  <g class="fl-petals">${[0, 60, 120, 180, 240, 300].map(a => `<path d="M0 0 C 12 -14 10 -34 0 -44 C -10 -34 -12 -14 0 0Z" fill="${c}" stroke="rgba(120,60,80,.18)" transform="rotate(${a + i * 7})"/>`).join('')}</g>
  <g fill="#b95a24">${[0, 72, 144, 216, 288].map(a => `<circle r="2.6" transform="rotate(${a}) translate(0 -12)"/>`).join('')}</g>
  <circle r="4" fill="#f6d58e"/></svg>`;

export default {
  id: 'flowers',
  title: 'The Flower Garden',
  icon: '✿',
  blurb: 'Pick a flower, any flower. Each one is holding a message.',
  open(ctx) {
    const G = ctx.cfg.games?.flowers || {};
    const msgs = G.messages?.length ? G.messages : ['You are wonderful.'];
    const opened = new Set();
    const note = el('div', { class: 'fl-note', 'aria-live': 'polite' }, [el('p', { class: 'muted', text: G.intro || 'Pick a flower.' })]);
    const bed = el('div', { class: 'fl-bed' });
    bed.style.setProperty('--cols', msgs.length <= 9 ? msgs.length : Math.ceil(msgs.length / 2));
    const counter = el('p', { class: 'tiny muted center', text: `0 / ${msgs.length} opened` });
    msgs.forEach((m, i) => {
      const b = el('button', { class: 'fl-flower', type: 'button', 'aria-label': `Flower ${i + 1}`, html: flowerSVG(COLORS[i % COLORS.length], i) });
      b.style.animationDelay = (-i * 0.7) + 's';
      b.addEventListener('click', () => {
        bed.querySelectorAll('.fl-flower').forEach(f => f.classList.remove('selected'));
        b.classList.add('selected', 'opened');
        note.innerHTML = '';
        note.append(el('p', { class: 'fl-msg', text: m }));
        opened.add(i);
        counter.textContent = `${opened.size} / ${msgs.length} opened`;
        if (opened.size === msgs.length) {
          ctx.complete();
          setTimeout(() => { note.append(el('p', { class: 'fl-win', text: G.winMessage || '' })); }, 600);
        }
      });
      bed.append(b);
    });
    ctx.root.append(bed, note, counter);
  },
};
