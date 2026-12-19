/* ==========================================================
   Game 7: Lily Garden Maze
   Guide the glowing petal through the hedges to the golden lily.
   Controls: arrow keys / WASD, on-screen pad, or swipe.
   ========================================================== */
import { el } from '../utils.js';

function generate(N) {
  // recursive backtracker → walls[y][x] = {n,e,s,w}
  const cells = Array.from({ length: N }, () => Array.from({ length: N }, () => ({ n: 1, e: 1, s: 1, w: 1, v: 0 })));
  const stack = [[0, 0]]; cells[0][0].v = 1;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const opts = [[0, -1, 'n', 's'], [1, 0, 'e', 'w'], [0, 1, 's', 'n'], [-1, 0, 'w', 'e']]
      .map(([dx, dy, a, b]) => [x + dx, y + dy, a, b]).filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < N && ny < N && !cells[ny][nx].v);
    if (!opts.length) { stack.pop(); continue; }
    const [nx, ny, a, b] = opts[Math.floor(Math.random() * opts.length)];
    cells[y][x][a] = 0; cells[ny][nx][b] = 0; cells[ny][nx].v = 1;
    stack.push([nx, ny]);
  }
  return cells;
}

export default {
  id: 'maze',
  title: 'Lily Garden Maze',
  icon: '⌘',
  blurb: 'Find your way through the hedges to the golden lily.',
  open(ctx) {
    const G = ctx.cfg.games?.maze || {};
    const N = innerWidth < 560 ? 9 : 11;
    let maze, pos, draw = { x: 0, y: 0 }, steps, t0, won, raf = 0, trail;
    const hud = el('div', { class: 'game-hud' }, [el('span', { html: 'Steps <b class="mz-steps">0</b>' }), el('span', { html: 'Time <b class="mz-time">0</b>s' })]);
    const canvas = el('canvas', { class: 'mz-canvas', tabindex: '0', 'aria-label': 'Maze. Use the arrow keys or the buttons to move.' });
    const result = el('div', { class: 'stage-overlay', hidden: true });
    const stage = el('div', { class: 'mz-stage' }, [canvas, result]);
    const pad = el('div', { class: 'mz-pad', 'aria-label': 'Movement controls' }, [
      el('button', { class: 'glass-pill icon-btn mz-up', type: 'button', 'aria-label': 'Up', text: '▲', onclick: () => move(0, -1) }),
      el('button', { class: 'glass-pill icon-btn mz-left', type: 'button', 'aria-label': 'Left', text: '◀', onclick: () => move(-1, 0) }),
      el('button', { class: 'glass-pill icon-btn mz-down', type: 'button', 'aria-label': 'Down', text: '▼', onclick: () => move(0, 1) }),
      el('button', { class: 'glass-pill icon-btn mz-right', type: 'button', 'aria-label': 'Right', text: '▶', onclick: () => move(1, 0) }),
    ]);
    ctx.root.append(hud, el('div', { class: 'mz-layout' }, [stage, pad]), el('div', { class: 'row-center' }, [el('button', { class: 'btn btn-ghost btn-small', type: 'button', text: '↺ New maze', onclick: () => reset() })]));

    const g = canvas.getContext('2d');
    let S = 0, cell = 0;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const resize = () => { S = Math.min(stage.clientWidth, 520); canvas.style.width = S + 'px'; canvas.style.height = S + 'px'; canvas.width = S * dpr; canvas.height = S * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); cell = S / N; };
    const ro = new ResizeObserver(resize); ro.observe(stage);

    function reset() { maze = generate(N); pos = { x: 0, y: 0 }; draw = { x: 0, y: 0 }; steps = 0; t0 = 0; won = false; trail = [{ x: 0, y: 0 }]; result.hidden = true; ctx.root.querySelector('.mz-steps').textContent = '0'; ctx.root.querySelector('.mz-time').textContent = '0'; canvas.focus(); }
    function move(dx, dy) {
      if (won) return;
      const c = maze[pos.y][pos.x];
      const wall = dx === 1 ? c.e : dx === -1 ? c.w : dy === 1 ? c.s : c.n;
      if (wall) { canvas.classList.remove('bump'); void canvas.offsetWidth; canvas.classList.add('bump'); return; }
      if (!t0) t0 = performance.now();
      pos = { x: pos.x + dx, y: pos.y + dy };
      steps++; ctx.root.querySelector('.mz-steps').textContent = steps;
      trail.push({ ...pos }); if (trail.length > 40) trail.shift();
      if (pos.x === N - 1 && pos.y === N - 1) finish();
    }
    function finish() {
      won = true;
      ctx.complete();
      const secs = Math.round((performance.now() - t0) / 1000);
      setTimeout(() => {
        result.innerHTML = '';
        result.append(el('h4', { text: 'You reached the golden lily ✦' }), el('p', { text: `${steps} steps · ${secs} seconds` }), el('p', { text: G.winMessage || '' }), el('button', { class: 'btn btn-primary', type: 'button', text: 'Another maze', onclick: () => reset() }));
        result.hidden = false;
      }, 500);
    }
    // keyboard
    const onKey = e => {
      const k = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] }[e.key];
      if (k) { e.preventDefault(); move(...k); }
    };
    ctx.root.addEventListener('keydown', onKey);
    // swipe
    let sw = null;
    canvas.addEventListener('pointerdown', e => { sw = { x: e.clientX, y: e.clientY }; canvas.focus(); });
    canvas.addEventListener('pointerup', e => {
      if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx), 0); else move(0, Math.sign(dy));
    });

    function render(now) {
      draw.x += (pos.x - draw.x) * 0.3; draw.y += (pos.y - draw.y) * 0.3;
      if (t0 && !won) ctx.root.querySelector('.mz-time').textContent = Math.floor((now - t0) / 1000);
      g.clearRect(0, 0, S, S);
      // ground
      const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#f6ead8'); gr.addColorStop(1, '#ead6c0');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
      // trail of petals
      trail.forEach((p, i) => { g.globalAlpha = (i / trail.length) * 0.5; g.fillStyle = '#f4a6c0'; g.beginPath(); g.arc((p.x + 0.5) * cell, (p.y + 0.5) * cell, cell * 0.08, 0, 7); g.fill(); });
      g.globalAlpha = 1;
      // hedges
      g.lineCap = 'round';
      const hedge = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
      for (const pass of [0, 1, 2]) {
        g.strokeStyle = pass === 0 ? 'rgba(30,50,20,.35)' : pass === 1 ? '#3f6b2c' : '#6f9c45';
        g.lineWidth = cell * (pass === 0 ? 0.34 : pass === 1 ? 0.26 : 0.1);
        const off = pass === 0 ? cell * 0.05 : pass === 2 ? -cell * 0.03 : 0;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const c = maze[y][x], X = x * cell, Y = y * cell + off;
          if (c.n) hedge(X, Y, X + cell, Y);
          if (c.w) hedge(X, Y, X, Y + cell);
          if (y === N - 1 && c.s) hedge(X, Y + cell, X + cell, Y + cell);
          if (x === N - 1 && c.e) hedge(X + cell, Y, X + cell, Y + cell);
        }
      }
      // tiny flowers on hedge corners
      g.fillStyle = '#fff';
      for (let y = 0; y <= N; y += 2) for (let x = 0; x <= N; x += 3) { g.globalAlpha = 0.85; g.beginPath(); g.arc(x * cell, y * cell, cell * 0.06, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      // goal: golden lily
      const gx = (N - 0.5) * cell, gy = (N - 0.5) * cell, pulse = 1 + Math.sin(now / 300) * 0.08;
      g.save(); g.translate(gx, gy); g.scale(pulse, pulse);
      g.shadowColor = 'rgba(246,213,142,.9)'; g.shadowBlur = 16; g.fillStyle = '#f6d58e';
      for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(0, -cell * 0.17, cell * 0.08, cell * 0.18, 0, 0, 7); g.fill(); }
      g.fillStyle = '#b95a24'; g.beginPath(); g.arc(0, 0, cell * 0.05, 0, 7); g.fill();
      g.restore();
      // player: glowing petal
      const px = (draw.x + 0.5) * cell, py = (draw.y + 0.5) * cell;
      g.save(); g.translate(px, py); g.rotate(Math.sin(now / 400) * 0.3);
      g.shadowColor = 'rgba(244,166,192,.95)'; g.shadowBlur = 18;
      const pg = g.createLinearGradient(0, -cell * 0.3, 0, cell * 0.3); pg.addColorStop(0, '#fff'); pg.addColorStop(1, '#f4a6c0');
      g.fillStyle = pg; g.beginPath(); g.moveTo(0, -cell * 0.3); g.bezierCurveTo(cell * 0.24, -cell * 0.15, cell * 0.2, cell * 0.2, 0, cell * 0.3); g.bezierCurveTo(-cell * 0.2, cell * 0.2, -cell * 0.24, -cell * 0.15, 0, -cell * 0.3); g.fill();
      g.restore();
      raf = requestAnimationFrame(render);
    }
    resize(); reset();
    raf = requestAnimationFrame(render);
    // test hook (automated QA only): walk the solution
    canvas._solve = () => {
      const prev = {}, q = [[0, 0]], key = (x, y) => x + ',' + y; prev[key(0, 0)] = null;
      while (q.length) { const [x, y] = q.shift(); if (x === N - 1 && y === N - 1) break; const c = maze[y][x]; [[0, -1, 'n'], [1, 0, 'e'], [0, 1, 's'], [-1, 0, 'w']].forEach(([dx, dy, d]) => { const k = key(x + dx, y + dy); if (!c[d] && !(k in prev)) { prev[k] = [x, y]; q.push([x + dx, y + dy]); } }); }
      const path = []; let cur = [N - 1, N - 1]; while (cur) { path.unshift(cur); cur = prev[key(...cur)]; }
      for (let i = 1; i < path.length; i++) move(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    };
    ctx.onClose(() => { cancelAnimationFrame(raf); ro.disconnect(); });
  },
};
