/* ==========================================================
   Game 1: Catch the Falling Petals
   Click / tap petals before they reach the ground.
   Golden petals are worth 3. Reach the target score to win.
   ========================================================== */
import { el } from '../utils.js';

export default {
  id: 'petals',
  title: 'Catch the Falling Petals',
  icon: '🌸',
  blurb: 'Tap the drifting petals before they land. Golden ones count triple.',
  open(ctx) {
    const G = ctx.cfg.games?.petals || {};
    const SECONDS = G.seconds || 30, TARGET = G.target || 20;
    const root = ctx.root;
    const hud = el('div', { class: 'game-hud' }, [
      el('span', { html: 'Score <b id="pg-score">0</b> / ' + TARGET }),
      el('span', { html: 'Time <b id="pg-time">' + SECONDS + '</b>s' }),
    ]);
    const wrap = el('div', { class: 'game-stage petal-stage' });
    const canvas = el('canvas', { class: 'petal-canvas', 'aria-label': 'Falling petals play area' });
    const overlay = el('div', { class: 'stage-overlay' }, [
      el('p', { text: `Catch ${TARGET} petals in ${SECONDS} seconds.` }),
      el('button', { class: 'btn btn-primary', type: 'button', text: 'Start', onclick: () => begin() }),
    ]);
    wrap.append(canvas, overlay);
    root.append(hud, wrap);

    const g = canvas.getContext('2d');
    let W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2);
    const resize = () => { const r = wrap.getBoundingClientRect(); W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(wrap);

    let startedAt = 0, petals = [], score = 0, timeLeft = SECONDS, running = false, raf = 0, last = 0, spawnAcc = 0, pops = [];
    const COLORS = ['#ffd6e2', '#f4a6c0', '#ffffff', '#ffc4a8', '#f8bcd0'];

    function spawn() {
      const gold = Math.random() < 0.1;
      petals.push({ x: 20 + Math.random() * (W - 40), y: -30, vy: 45 + Math.random() * 55 + (SECONDS - timeLeft) * 1.6, sway: Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 3, s: 0.8 + Math.random() * 0.6, c: gold ? '#f6d58e' : COLORS[Math.floor(Math.random() * COLORS.length)], gold });
    }
    function drawPetal(p) {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(p.s, p.s);
      const grd = g.createLinearGradient(0, -18, 0, 18); grd.addColorStop(0, '#fff'); grd.addColorStop(1, p.c);
      g.fillStyle = grd; g.shadowColor = p.gold ? 'rgba(246,213,142,.9)' : 'rgba(0,0,0,.15)'; g.shadowBlur = p.gold ? 16 : 6;
      g.beginPath(); g.moveTo(0, -18); g.bezierCurveTo(14, -10, 12, 12, 0, 18); g.bezierCurveTo(-12, 12, -14, -10, 0, -18); g.fill();
      g.restore();
    }
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (running) {
        timeLeft = Math.max(0, SECONDS - (now - startedAt) / 1000); // real time, even on slow devices
        spawnAcc += dt;
        const rate = 0.55 - Math.min(0.3, (SECONDS - timeLeft) * 0.01);
        while (spawnAcc > rate) { spawnAcc -= rate; spawn(); }
        if (timeLeft <= 0) { timeLeft = 0; end(); }
        ctx.$('#pg-time').textContent = Math.ceil(timeLeft);
      }
      g.clearRect(0, 0, W, H);
      petals.forEach(p => { p.y += p.vy * dt; p.x += Math.sin(now / 600 + p.sway) * 30 * dt; p.rot += p.vr * dt; drawPetal(p); });
      petals = petals.filter(p => p.y < H + 40);
      pops.forEach(p => { p.t += dt; g.globalAlpha = Math.max(0, 1 - p.t * 1.5); g.fillStyle = p.gold ? '#f6d58e' : '#fff'; g.font = '600 18px Jost, sans-serif'; g.textAlign = 'center'; g.fillText(p.gold ? '+3' : '+1', p.x, p.y - p.t * 40); g.globalAlpha = 1; });
      pops = pops.filter(p => p.t < 0.8);
      raf = requestAnimationFrame(loop);
    }
    function hit(e) {
      if (!running) return;
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const radius = e.pointerType === 'touch' ? 34 : 26;
      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        if (Math.hypot(p.x - x, p.y - y) < radius * p.s) {
          petals.splice(i, 1);
          score += p.gold ? 3 : 1;
          pops.push({ x: p.x, y: p.y, t: 0, gold: p.gold });
          ctx.$('#pg-score').textContent = score;
          break;
        }
      }
    }
    canvas.addEventListener('pointerdown', hit);
    canvas._petals = () => petals; // used by automated QA only

    function begin() {
      overlay.hidden = true; score = 0; timeLeft = SECONDS; startedAt = performance.now(); petals = []; spawnAcc = 0;
      ctx.$('#pg-score').textContent = '0';
      running = true;
    }
    function end() {
      running = false;
      const won = score >= TARGET;
      if (won) ctx.complete();
      overlay.innerHTML = '';
      overlay.append(
        el('h4', { text: won ? `${score} petals! 🌸` : `${score} petals` }),
        el('p', { text: won ? (G.winMessage || 'You did it!') : (G.tryAgainMessage || 'Try again!') + ` (Goal: ${TARGET})` }),
        el('button', { class: 'btn btn-primary', type: 'button', text: 'Play again', onclick: () => begin() }),
      );
      overlay.hidden = false;
    }
    last = performance.now();
    raf = requestAnimationFrame(loop);
    ctx.onClose(() => { cancelAnimationFrame(raf); ro.disconnect(); });
  },
};
