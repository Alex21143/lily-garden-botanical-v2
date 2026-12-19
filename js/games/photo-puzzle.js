/* ==========================================================
   Game 6: Photo Puzzle (sliding tiles)
   Choose a photo and a size, then slide the tiles back in place.
   ========================================================== */
import { el, loadImage, makeImg } from '../utils.js';
import { getAllPhotos } from '../gallery.js';

export default {
  id: 'puzzle',
  title: 'Photo Puzzle',
  icon: '▦',
  blurb: 'Turn one of your photos into a sliding puzzle and put it back together.',
  open(ctx) {
    const G = ctx.cfg.games?.puzzle || {};
    const photos = getAllPhotos().filter(p => p.src);
    let N = 3, chosen = 0;
    const root = ctx.root;

    function chooser() {
      root.innerHTML = '';
      const thumbs = el('div', { class: 'pz-thumbs', role: 'radiogroup', 'aria-label': 'Choose a photo' });
      photos.forEach((p, i) => {
        const t = el('button', { class: 'pz-thumb' + (i === chosen ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(i === chosen), 'aria-label': p.caption || `Photo ${i + 1}` }, [makeImg(p.src, '', '', i * 40)]);
        t.addEventListener('click', () => { chosen = i; thumbs.querySelectorAll('.pz-thumb').forEach((x, k) => { x.classList.toggle('on', k === i); x.setAttribute('aria-checked', String(k === i)); }); });
        thumbs.append(t);
      });
      const sizes = el('div', { class: 'row-center' }, [3, 4, 5].map(n => {
        const b = el('button', { class: 'btn btn-small ' + (n === N ? 'btn-primary' : 'btn-ghost'), type: 'button', text: `${n} × ${n}` });
        b.addEventListener('click', () => { N = n; chooser(); });
        return b;
      }));
      root.append(
        el('p', { class: 'center muted', text: photos.length ? 'Choose a photo and a difficulty.' : 'Add photos in config.js to use your own. Using a placeholder for now.' }),
        thumbs, sizes,
        el('div', { class: 'row-center' }, [el('button', { class: 'btn btn-primary', type: 'button', text: 'Make the puzzle', onclick: () => build() })]),
      );
    }

    async function build() {
      const src = photos[chosen]?.src || '';
      root.innerHTML = '';
      root.append(el('p', { class: 'center muted', text: 'Preparing your puzzle…' }));
      const img = await loadImage(src);
      // crop to a square so every photo works
      let url = img.src;
      try {
        const S = 720, c = document.createElement('canvas'); c.width = c.height = S;
        const g = c.getContext('2d');
        const w = img.naturalWidth || S, h = img.naturalHeight || S, m = Math.min(w, h);
        g.drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, S, S);
        url = c.toDataURL('image/jpeg', 0.9);
      } catch { /* fall back to the raw image */ }
      play(url);
    }

    function play(url) {
      root.innerHTML = '';
      let tiles = [...Array(N * N).keys()]; // tiles[pos] = tile id; id N*N-1 = empty
      const empty = N * N - 1;
      let moves = 0, done = false;
      const hud = el('div', { class: 'game-hud' }, [el('span', { html: 'Moves <b class="pz-moves">0</b>' }), el('span', { text: `${N} × ${N}` })]);
      const board = el('div', { class: 'pz-board', role: 'grid', 'aria-label': 'Sliding puzzle. Use arrow keys or tap a tile next to the gap.', tabindex: '0' });
      board.style.setProperty('--n', N);
      const ghost = el('div', { class: 'pz-ghost' }); ghost.style.backgroundImage = `url("${url}")`;
      board.append(ghost);
      const tileEls = [];
      for (let id = 0; id < N * N; id++) {
        const t = el('button', { class: 'pz-tile' + (id === empty ? ' pz-empty' : ''), type: 'button', tabindex: '-1', 'aria-label': `Tile ${id + 1}` });
        if (id !== empty) {
          t.style.backgroundImage = `url("${url}")`;
          t.style.backgroundSize = `${N * 100}% ${N * 100}%`;
          t.style.backgroundPosition = `${(id % N) / (N - 1) * 100}% ${Math.floor(id / N) / (N - 1) * 100}%`;
        }
        t.addEventListener('click', () => tryMove(tiles.indexOf(id)));
        board.append(t); tileEls[id] = t;
      }
      const result = el('div', { class: 'pz-result', hidden: true });
      root.append(hud, board, result, el('div', { class: 'row-center' }, [
        el('button', { class: 'btn btn-ghost btn-small', type: 'button', text: '👁 Peek', onpointerdown: () => board.classList.add('peek'), onpointerup: () => board.classList.remove('peek'), onpointerleave: () => board.classList.remove('peek') }),
        el('button', { class: 'btn btn-ghost btn-small', type: 'button', text: '↺ Shuffle', onclick: () => { shuffle(); render(); } }),
        el('button', { class: 'btn btn-ghost btn-small', type: 'button', text: '← Another photo', onclick: () => chooser() }),
      ]));

      const neighbors = pos => { const r = Math.floor(pos / N), c = pos % N, out = []; if (r > 0) out.push(pos - N); if (r < N - 1) out.push(pos + N); if (c > 0) out.push(pos - 1); if (c < N - 1) out.push(pos + 1); return out; };
      function shuffle() {
        tiles = [...Array(N * N).keys()];
        let e = N * N - 1, prev = -1;
        for (let i = 0; i < N * N * 40; i++) { // random legal moves → always solvable
          const opts = neighbors(e).filter(p => p !== prev);
          const p = opts[Math.floor(Math.random() * opts.length)];
          [tiles[e], tiles[p]] = [tiles[p], tiles[e]]; prev = e; e = p;
        }
        if (tiles.every((t, i) => t === i)) shuffle();
        moves = 0; done = false; result.hidden = true; board.classList.remove('solved');
        root.querySelector('.pz-moves').textContent = '0';
      }
      function render() {
        tiles.forEach((id, pos) => { tileEls[id].style.setProperty('--x', pos % N); tileEls[id].style.setProperty('--y', Math.floor(pos / N)); });
      }
      function tryMove(pos) {
        if (done) return;
        const e = tiles.indexOf(empty);
        if (!neighbors(e).includes(pos)) { tileEls[tiles[pos]].classList.remove('nope'); void tileEls[tiles[pos]].offsetWidth; tileEls[tiles[pos]].classList.add('nope'); return; }
        [tiles[e], tiles[pos]] = [tiles[pos], tiles[e]];
        moves++; root.querySelector('.pz-moves').textContent = moves;
        render();
        if (tiles.every((t, i) => t === i)) win();
      }
      function win() {
        done = true;
        board.classList.add('solved');
        ctx.complete();
        setTimeout(() => {
          result.innerHTML = '';
          result.append(el('h4', { text: `Solved in ${moves} moves ✦` }), el('p', { text: G.winMessage || '' }));
          result.hidden = false;
        }, 500);
      }
      board.addEventListener('keydown', e => {
        const eIdx = tiles.indexOf(empty), r = Math.floor(eIdx / N), c = eIdx % N;
        const map = { ArrowUp: r < N - 1 ? eIdx + N : -1, ArrowDown: r > 0 ? eIdx - N : -1, ArrowLeft: c < N - 1 ? eIdx + 1 : -1, ArrowRight: c > 0 ? eIdx - 1 : -1 };
        if (e.key in map) { e.preventDefault(); if (map[e.key] >= 0) tryMove(map[e.key]); }
      });
      shuffle(); render();
      setTimeout(() => board.focus(), 100);
      // test hook: solve instantly (used by automated QA only)
      board._solve = () => { tiles = [...Array(N * N).keys()]; [tiles[N * N - 2], tiles[N * N - 1]] = [tiles[N * N - 1], tiles[N * N - 2]]; render(); tryMove(N * N - 1); };
    }
    chooser();
  },
};
