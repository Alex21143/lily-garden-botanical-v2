/* ==========================================================
   Game 3: Memory Matching
   Flip two cards at a time and find all the pairs.
   Uses your gallery photos (config: games.memoryMatch.useGalleryPhotos)
   ========================================================== */
import { el, makeImg } from '../utils.js';
import { getAllPhotos } from '../gallery.js';

const ICONS = [
  // little hand-drawn symbols used when photos are not used
  '<svg viewBox="0 0 64 64"><g fill="#fff">' + [0, 60, 120, 180, 240, 300].map(a => `<ellipse rx="7" ry="18" transform="translate(32 32) rotate(${a}) translate(0 -14)"/>`).join('') + '</g><circle cx="32" cy="32" r="5" fill="#f6d58e"/></svg>',
  '<svg viewBox="0 0 64 64"><path d="M32 52 C10 38 8 22 18 16 C26 11 32 18 32 22 C32 18 38 11 46 16 C56 22 54 38 32 52Z" fill="#ff7fa6"/></svg>',
  '<svg viewBox="0 0 64 64"><path d="M40 10 A22 22 0 1 0 54 44 A17 17 0 1 1 40 10Z" fill="#f6eac2"/></svg>',
  '<svg viewBox="0 0 64 64"><g fill="#f6d58e"><circle cx="32" cy="32" r="10"/>' + Array.from({ length: 8 }, (_, i) => `<rect x="30" y="6" width="4" height="10" rx="2" transform="rotate(${i * 45} 32 32)"/>`).join('') + '</g></svg>',
  '<svg viewBox="0 0 64 64"><g><ellipse cx="22" cy="26" rx="13" ry="10" fill="#9be7ff" transform="rotate(-25 22 26)"/><ellipse cx="42" cy="26" rx="13" ry="10" fill="#9be7ff" transform="rotate(25 42 26)"/><ellipse cx="24" cy="42" rx="9" ry="7" fill="#5aa8ff"/><ellipse cx="40" cy="42" rx="9" ry="7" fill="#5aa8ff"/><rect x="30.5" y="20" width="3" height="28" rx="1.5" fill="#2a2030"/></g></svg>',
  '<svg viewBox="0 0 64 64"><path d="M32 8 L38 26 L56 26 L41 37 L47 55 L32 44 L17 55 L23 37 L8 26 L26 26Z" fill="#ffe6a3"/></svg>',
  '<svg viewBox="0 0 64 64"><path d="M16 40 Q32 4 48 40 Z" fill="#f4a6c0"/><rect x="20" y="40" width="24" height="12" rx="3" fill="#c9a37a"/></svg>',
  '<svg viewBox="0 0 64 64"><rect x="14" y="18" width="36" height="28" rx="3" fill="#ffe8ef"/><path d="M14 20 L32 34 L50 20" stroke="#d9668f" stroke-width="3" fill="none"/></svg>',
];

export default {
  id: 'memory',
  title: 'Memory Match',
  icon: '❖',
  blurb: 'Flip the cards and match every pair of memories.',
  open(ctx) {
    const G = ctx.cfg.games?.memoryMatch || {};
    const photos = getAllPhotos().filter(p => p.src);
    const usePhotos = G.useGalleryPhotos !== false && photos.length >= 6;
    const faces = usePhotos ? photos.slice(0, 6).map((p, i) => ({ key: 'p' + i, photo: p })) : ICONS.slice(0, 6).map((svg, i) => ({ key: 'i' + i, svg }));
    let deck, flipped, matched, moves, lock, t0, timerInt;

    const hud = el('div', { class: 'game-hud' }, [el('span', { html: 'Moves <b class="mm-moves">0</b>' }), el('span', { html: 'Pairs <b class="mm-pairs">0</b> / 6' }), el('span', { html: 'Time <b class="mm-time">0</b>s' })]);
    const grid = el('div', { class: 'mm-grid', role: 'grid', 'aria-label': 'Memory cards' });
    const result = el('div', { class: 'stage-overlay mm-result', hidden: true });
    const stage = el('div', { class: 'mm-stage' }, [grid, result]);
    ctx.root.append(hud, stage, el('div', { class: 'row-center' }, [el('button', { class: 'btn btn-ghost btn-small', type: 'button', text: '↺ Shuffle & restart', onclick: () => deal() })]));

    function deal() {
      clearInterval(timerInt);
      deck = [...faces, ...faces].map((f, i) => ({ ...f, id: i })).sort(() => Math.random() - 0.5);
      flipped = []; matched = new Set(); moves = 0; lock = false; t0 = 0;
      ctx.root.querySelector('.mm-moves').textContent = '0';
      ctx.root.querySelector('.mm-pairs').textContent = '0';
      ctx.root.querySelector('.mm-time').textContent = '0';
      result.hidden = true;
      grid.innerHTML = '';
      deck.forEach((c, i) => {
        const front = el('div', { class: 'mm-face mm-front' });
        if (c.photo) front.append(makeImg(c.photo.src, c.photo.caption || '', '', i * 40)); else front.innerHTML = c.svg;
        const card = el('button', { class: 'mm-card', type: 'button', 'aria-label': `Card ${i + 1}, face down` }, [
          el('div', { class: 'mm-inner' }, [el('div', { class: 'mm-face mm-back', html: '<span>✿</span>' }), front]),
        ]);
        card.style.animationDelay = (i * 0.04) + 's';
        card.addEventListener('click', () => flip(card, c));
        grid.append(card);
      });
    }
    function flip(card, c) {
      if (lock || matched.has(c.key) || flipped.some(f => f.c.id === c.id)) return;
      if (!t0) { t0 = performance.now(); timerInt = setInterval(() => { ctx.root.querySelector('.mm-time').textContent = Math.floor((performance.now() - t0) / 1000); }, 500); }
      card.classList.add('flipped');
      card.setAttribute('aria-label', 'Card face up');
      flipped.push({ card, c });
      if (flipped.length < 2) return;
      moves++; ctx.root.querySelector('.mm-moves').textContent = moves;
      const [a, b] = flipped;
      if (a.c.key === b.c.key) {
        matched.add(a.c.key);
        a.card.classList.add('matched'); b.card.classList.add('matched');
        a.card.setAttribute('aria-label', 'Matched'); b.card.setAttribute('aria-label', 'Matched');
        flipped = [];
        ctx.root.querySelector('.mm-pairs').textContent = matched.size;
        if (matched.size === faces.length) win();
      } else {
        lock = true;
        setTimeout(() => { a.card.classList.remove('flipped'); b.card.classList.remove('flipped'); a.card.setAttribute('aria-label', 'Card face down'); b.card.setAttribute('aria-label', 'Card face down'); flipped = []; lock = false; }, 850);
      }
    }
    function win() {
      clearInterval(timerInt);
      const secs = Math.round((performance.now() - t0) / 1000);
      ctx.complete();
      setTimeout(() => {
        result.innerHTML = '';
        result.append(el('h4', { text: 'All pairs matched ✦' }), el('p', { text: `${moves} moves · ${secs} seconds` }), el('p', { text: G.winMessage || '' }), el('button', { class: 'btn btn-primary', type: 'button', text: 'Play again', onclick: () => deal() }));
        result.hidden = false;
      }, 700);
    }
    deal();
    ctx.onClose(() => clearInterval(timerInt));
  },
};
