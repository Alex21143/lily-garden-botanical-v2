/* ==========================================================
   Game 2: Find Hidden Hearts
   Hearts are hidden among the lilies in the 3D garden.
   ========================================================== */
import { el } from '../utils.js';
import { progress } from '../progress.js';
import { showExploreBanner, updateExploreBanner, hideExploreBanner } from '../interactions.js';

export default {
  id: 'hearts',
  title: 'Find Hidden Hearts',
  icon: '♥',
  blurb: 'Little hearts are tucked between the lilies. Walk the path and find them all.',
  open(ctx) {
    const total = progress.totals.hearts;
    const found = progress.count('hearts');
    const done = found >= total;
    ctx.root.append(
      el('div', { class: 'game-intro' }, [
        el('div', { class: 'big-count', html: `<b>${found}</b> / ${total}` }),
        el('p', { text: done ? 'You found every heart. They were all yours anyway.' : 'Hearts are hidden low among the flowers along the garden path. Drag to look around and scroll (or pinch, or use ▲▼) to walk. Click a heart to collect it.' }),
        el('div', { class: 'row-center' }, [
          el('button', { class: 'btn btn-primary', type: 'button', text: done ? 'Visit the garden' : 'Search the garden', onclick: () => go() }),
          done ? el('button', { class: 'btn btn-ghost', type: 'button', text: 'Read the surprise', onclick: () => ctx.surprise() }) : null,
        ]),
      ]),
    );
    function go() {
      ctx.close();
      ctx.nav.go('garden');
      if (done) return;
      const label = () => `♥ Hidden hearts: ${progress.count('hearts')} / ${total}`;
      showExploreBanner(label(), { onHint: () => { ctx.garden.highlightHearts(4); }, onExit: () => off() });
      const off = progress.on(kind => {
        if (kind === 'hearts' || kind === 'reset') updateExploreBanner(label());
        if (progress.count('hearts') >= total) { off(); hideExploreBanner(); }
      });
    }
  },
  surprise(ctx) {
    ctx.openModal({ title: 'Every heart, found', html: `<p>${ctx.escape(ctx.cfg.games?.hearts?.winMessage || '')}</p>`, ornament: '♥' });
  },
};
