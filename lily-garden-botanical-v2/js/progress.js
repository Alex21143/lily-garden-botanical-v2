/* ==========================================================
   Progress & unlocks (saved in this browser via localStorage)
   ========================================================== */
import { store } from './utils.js';

const KEY = 'lily-garden-progress-v1';
const blank = () => ({ petals: [], hearts: [], lilies: [], games: [], secrets: [], notes: [], lanterns: [], pages: [], answered: false });

let state = Object.assign(blank(), store.get(KEY, {}));
const listeners = new Set();
let totals = { petals: 15, hearts: 7, lilies: 6, games: 7, notes: 3, lanterns: 6 };

export const GAME_IDS = ['petals', 'hearts', 'memory', 'butterfly', 'flowers', 'puzzle', 'maze'];

export const progress = {
  get state() { return state; },
  setTotals(t) { totals = { ...totals, ...t }; emit(); },
  get totals() { return totals; },
  has(kind, id) { return kind === 'answered' ? state.answered : state[kind].includes(id); },
  /** add an item; returns true if it was new */
  add(kind, id) {
    if (kind === 'answered') { const n = !state.answered; state.answered = true; save(); emit(kind, id); return n; }
    if (state[kind].includes(id)) return false;
    state[kind].push(id); save(); emit(kind, id);
    return true;
  },
  count(kind) { return kind === 'answered' ? +state.answered : state[kind].length; },
  allGamesDone() { return GAME_IDS.every(g => state.games.includes(g)); },
  /** 0..1 overall "bloom" */
  percent() {
    const parts = [
      [state.petals.length, totals.petals],
      [state.hearts.length, totals.hearts],
      [state.lilies.length, totals.lilies],
      [state.games.length, totals.games],
      [state.notes.length, totals.notes],
      [['golden', 'capsule', 'letter'].filter(s => state.secrets.includes(s)).length, 3],
      [+state.answered, 1],
    ];
    const done = parts.reduce((a, [d, t]) => a + Math.min(d, t), 0);
    const all = parts.reduce((a, [, t]) => a + t, 0);
    return all ? done / all : 0;
  },
  reset() { state = blank(); save(); emit('reset'); },
  /** forget only the ending, so the final question can be answered again */
  clearAnswer() { state.answered = false; save(); },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};

function save() { store.set(KEY, state); }
function emit(kind, id) { listeners.forEach(fn => fn(kind, id)); }
