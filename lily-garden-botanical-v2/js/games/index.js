/* ==========================================================
   Games hub: builds the game cards and wires every game
   ========================================================== */
import { CONFIG } from '../config.js';
import { $, el, escapeHtml, openModal, openGameModal, closeGameModal, toast } from '../utils.js';
import { progress } from '../progress.js';
import { checkSecretSurprise } from '../interactions.js';
import petals from './petals.js';
import hearts from './hearts.js';
import memory from './memory-match.js';
import butterfly from './butterfly.js';
import flowers from './flower-selection.js';
import puzzle from './photo-puzzle.js';
import maze from './lily-maze.js';

export const GAMES = [petals, hearts, memory, butterfly, flowers, puzzle, maze];

export function initGames({ garden, nav, onGlade }) {
  const grid = $('#games-grid');

  function makeCtx(game, root) {
    const closers = [];
    const ctx = {
      root, cfg: CONFIG, garden, nav,
      $: s => root.querySelector(s),
      escape: escapeHtml,
      openModal,
      onClose: fn => closers.push(fn),
      close: () => closeGameModal(),
      complete: () => {
        if (progress.add('games', game.id)) {
          toast(`✦ ${game.title}: complete!`);
          refresh();
          garden?.celebrate?.('soft');
          checkSecretSurprise(garden, onGlade);
        }
      },
      surprise: () => game.surprise?.(ctx),
      _closers: closers,
    };
    return ctx;
  }

  function open(game) {
    let ctx;
    garden?.pause?.(); // the 3D garden rests while a game is open (smoother games, less battery)
    const root = openGameModal(game.title, () => { garden?.resume?.(); ctx?._closers.forEach(fn => { try { fn(); } catch (e) { console.warn(e); } }); });
    root.dataset.game = game.id;
    ctx = makeCtx(game, root);
    try { game.open(ctx); } catch (e) { console.error(`[Lily Garden] ${game.title} failed to start`, e); root.append(el('p', { text: 'Sorry, this game could not start. See the browser console for details.' })); }
  }

  function card(game) {
    const done = progress.has('games', game.id);
    const c = el('article', { class: 'game-card' + (done ? ' done' : '') }, [
      el('div', { class: 'game-icon', 'aria-hidden': 'true', text: game.icon }),
      el('h3', { text: game.title }),
      el('p', { text: game.blurb }),
      el('div', { class: 'game-card-foot' }, [
        el('span', { class: 'pill', text: done ? '✓ Completed' : 'Not played yet' }),
        el('button', { class: 'btn btn-small ' + (done ? 'btn-ghost' : 'btn-primary'), type: 'button', 'data-game': game.id, text: done ? 'Play again' : 'Play', onclick: () => open(game) }),
      ]),
    ]);
    return c;
  }

  function secretCard() {
    const S = CONFIG.games?.secretSurprise || {};
    const unlocked = progress.allGamesDone();
    const n = progress.count('games');
    return el('article', { class: 'game-card secret' + (unlocked ? ' unlocked' : '') }, [
      el('div', { class: 'game-icon', 'aria-hidden': 'true', text: unlocked ? '✦' : '🔒' }),
      el('h3', { text: S.title || 'The Secret Bloom' }),
      el('p', { text: unlocked ? 'Unlocked. Thank you for playing every game.' : `Finish all seven games to unlock. (${n} / 7)` }),
      el('div', { class: 'game-card-foot' }, [
        el('div', { class: 'mini-bar', 'aria-hidden': 'true' }, [el('i', { style: { width: (n / 7 * 100) + '%' } })]),
        el('button', { class: 'btn btn-small btn-primary', type: 'button', text: unlocked ? 'Open' : 'Locked', disabled: !unlocked, onclick: () => { garden?.celebrate('big'); openModal({ title: S.title, html: `<p>${escapeHtml(S.message || '')}</p>`, ornament: '✦', actions: [{ label: '✦ Visit the secret glade', primary: true, onClick: () => onGlade?.() }, { label: 'Close' }] }); } }),
      ]),
    ]);
  }

  function refresh() {
    grid.innerHTML = '';
    GAMES.forEach(g => grid.append(card(g)));
    grid.append(secretCard());
  }
  progress.on(kind => { if (kind === 'games' || kind === 'reset') refresh(); });
  refresh();

  return { open: id => { const g = GAMES.find(x => x.id === id); if (g) open(g); }, refresh, heartsSurprise: () => hearts.surprise(makeCtx(hearts, $('#game-root'))) };
}
