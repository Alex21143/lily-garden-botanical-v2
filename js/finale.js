/* ==========================================================
   The Final Question & cinematic ending
   Text lives in config.js → finale
   Sequence after "Yes" (about 16 seconds, skippable):
     interface fades → camera rises over the garden → lanterns and lilies
     glow → petals fall → the music swells (finale track) → an envelope
     appears and opens → the letter is revealed → a final message
     appears over the garden, with Replay / Back to the garden.
   ========================================================== */
import { CONFIG } from './config.js';
import { $, el, petalShower, prefersReducedMotion } from './utils.js';
import { progress } from './progress.js';

export function initFinale({ garden, nav, music, onReplay, daysText }) {
  const F = CONFIG.finale || {};
  const replies = F.playfulReplies?.length ? F.playfulReplies : ['Are you sure?'];
  const yes = $('#yes-btn'), maybe = $('#maybe-btn'), reply = $('#q-reply');
  const overlay = $('#ending'), envWrap = $('#ending-envelope'), env = $('#envelope'), final = $('#ending-final'), skip = $('#ending-skip');
  let tries = 0, timers = [], playing = false;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  // ---- letter inside the envelope
  $('#ending-title').textContent = F.afterYesTitle || '';
  const letterBox = $('#ending-letter');
  (F.endingLetter || []).forEach((t, i) => { const p = el('p', { class: 'env-line', text: t }); p.style.setProperty('--i', i); letterBox.append(p); });
  $('#ending-sign').textContent = F.endingSignature || '';
  skip.textContent = F.skipButton || 'Skip ›';
  const days = daysText?.();
  if (days) { $('#ending-days').textContent = days; $('#ending-days').hidden = false; }

  // ---- the playful "Let me think…" button
  const coarse = matchMedia('(pointer: coarse)').matches;
  function dodge() {
    if (prefersReducedMotion() || coarse || tries >= replies.length) return;
    const box = $('#q-buttons').getBoundingClientRect();
    const dx = (Math.random() - 0.5) * Math.min(260, box.width * 0.9);
    const dy = (Math.random() - 0.5) * 70;
    maybe.style.transform = `translate(${dx}px, ${dy}px) scale(${Math.max(0.55, 1 - tries * 0.1)})`;
  }
  maybe.addEventListener('pointerenter', dodge);
  maybe.addEventListener('click', () => {
    reply.textContent = replies[Math.min(tries, replies.length - 1)];
    tries++;
    yes.style.setProperty('--grow', (1 + Math.min(tries, 5) * (innerWidth < 560 ? 0.04 : 0.12)).toFixed(2));
    maybe.style.transform = `scale(${Math.max(0.5, 1 - tries * 0.12)})`;
    if (tries >= replies.length) {
      maybe.style.opacity = '0';
      setTimeout(() => { maybe.hidden = true; }, 450);
      yes.focus();
    }
  });

  // ---- YES → cinematic ending
  yes.addEventListener('click', () => play());

  function play() {
    if (playing) return;
    playing = true;
    progress.add('answered');
    const quick = prefersReducedMotion() || CONFIG.animation?.cinematicEnding === false;
    document.body.classList.add('cinematic');
    $('#question-stage').classList.add('fade-away');
    overlay.hidden = false; overlay.classList.remove('done');
    envWrap.hidden = true; final.hidden = true; env.classList.remove('open');
    skip.hidden = quick;
    garden?.setMood?.('night');
    garden?.startEnding?.();
    music?.playFinale?.();
    if (quick) { showEnvelope(true); later(400, showFinal); return; }
    later(600, () => petalShower(26));
    later(5200, () => showEnvelope(false));
    later(16500, showFinal);
  }
  function showEnvelope(instant) {
    envWrap.hidden = false;
    envWrap.classList.remove('rise'); void envWrap.offsetWidth; envWrap.classList.add('rise');
    later(instant ? 50 : 1500, () => { env.classList.add('open'); });
  }
  function showFinal() {
    clearTimers();
    skip.hidden = true;
    env.classList.add('open');
    envWrap.classList.add('tuck');
    later(prefersReducedMotion() ? 0 : 700, () => { envWrap.hidden = true; envWrap.classList.remove('tuck'); final.hidden = false; overlay.classList.add('done'); petalShower(30); $('#closing-garden-btn').focus({ preventScroll: true }); });
  }
  skip.addEventListener('click', () => { if (envWrap.hidden) showEnvelope(true); later(60, showFinal); });

  const toggleReread = () => {
    const showing = !envWrap.hidden;
    envWrap.hidden = showing;
    document.body.classList.toggle('rereading', !showing);
    if (!showing) { envWrap.classList.remove('rise'); void envWrap.offsetWidth; envWrap.classList.add('rise', 'reread'); env.classList.add('open'); }
    $('#ending-letter-btn').textContent = showing ? '✉ Read the letter again' : '✕ Close the letter';
  };
  $('#ending-letter-btn').addEventListener('click', toggleReread);
  envWrap.addEventListener('click', e => { if (envWrap.classList.contains('reread') && !e.target.closest('.env-letter')) toggleReread(); });

  function exit() {
    clearTimers();
    playing = false;
    overlay.hidden = true; envWrap.hidden = true; final.hidden = true;
    envWrap.classList.remove('reread');
    document.body.classList.remove('rereading');
    $('#ending-letter-btn').textContent = '✉ Read the letter again';
    document.body.classList.remove('cinematic');
    garden?.stopEnding?.();
    music?.endFinale?.();
    reset();
  }
  $('#closing-garden-btn').addEventListener('click', () => { exit(); nav.go('garden'); });
  $('#replay-btn').addEventListener('click', () => { exit(); onReplay?.(); });

  function reset() {
    tries = 0;
    reply.textContent = '';
    yes.style.setProperty('--grow', '1');
    maybe.hidden = false; maybe.style.opacity = ''; maybe.style.transform = '';
    $('#question-stage').classList.remove('fade-away');
  }
  return { reset, exit, get playing() { return playing; } };
}
