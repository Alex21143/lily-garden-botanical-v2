/* ==========================================================
   Game 4: Butterfly Trail
   A golden butterfly appears in the garden. Catch it, and it
   flies somewhere new. Follow the trail until you've caught it
   enough times.
   ========================================================== */
import { el } from '../utils.js';
import { showExploreBanner, updateExploreBanner, hideExploreBanner } from '../interactions.js';

export default {
  id: 'butterfly',
  title: 'Butterfly Trail',
  icon: '🦋',
  blurb: 'Follow the golden butterfly through the garden and catch it again and again.',
  open(ctx) {
    const G = ctx.cfg.games?.butterfly || {};
    const count = G.catches || 6;
    ctx.root.append(el('div', { class: 'game-intro' }, [
      el('div', { class: 'big-count', html: '🦋' }),
      el('p', { text: `A golden butterfly is waiting in the garden. Click it ${count} times. Each time you catch it, it flutters off somewhere new, so look around (drag) to follow its sparkling trail.` }),
      el('div', { class: 'row-center' }, [el('button', { class: 'btn btn-primary', type: 'button', text: 'Start the trail', onclick: () => go() })]),
    ]));
    function go() {
      ctx.close();
      ctx.nav.go('garden');
      const label = n => `🦋 Butterfly caught: ${n} / ${count}. Follow the sparkles!`;
      showExploreBanner(label(0), { onExit: () => ctx.garden.stopButterflyTrail() });
      setTimeout(() => ctx.garden.startButterflyTrail({
        count,
        onCatch: n => updateExploreBanner(label(n)),
        onDone: () => {
          hideExploreBanner();
          ctx.complete();
          setTimeout(() => ctx.openModal({ title: 'You followed the trail', html: `<p>${ctx.escape(G.winMessage || '')}</p>`, ornament: '🦋' }), 900);
        },
      }), 900);
    }
  },
};
