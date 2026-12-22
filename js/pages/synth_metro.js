// The metronome bar across the top of the Synth: always in view, one block a beat, with its flash and its click each on their own switch.
// synth/metro.js finds the beat in the audio thread; this draws it at the moment you hear it.
import { h } from '../ui.js';

const WHO = { song: 'song', drums: 'drums', seq: 'steps', free: '' };
export function metroBar({ cfg, keepCfg, send, power, audio, tempo }) {
  const M = cfg.metro = { sound: 0, flash: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1, ...cfg.metro }, timers = new Set();
  let src = 'free', bpm = 0, lit = 0;
  const beats = [1, 2, 3, 4].map((n) => h('i', String(n))), glow = h('span.mt-glow'), num = h('b.mono'), who = h('small');
  const step = (d) => h('button.btn.sm', { type: 'button', 'aria-label': d < 0 ? 'Slower' : 'Faster', title: d < 0 ? 'Slower' : 'Faster', onclick: () => tempo.set(tempo.get() + d) }, d < 0 ? '−' : '+'), less = step(-2), more = step(2);
  const flip = (k, on, off, tip) => { const b = h('button.sy-flip', { type: 'button', title: tip, onclick: () => { M[k] = M[k] ? 0 : 1; keepCfg(); send({ metro: { sound: M.sound } }); paint(); if (M[k]) power(true); } }, h('span.led'), h('span')); b.paint = () => { b.firstChild.className = 'led ' + (M[k] ? 'c' : 'off'); b.lastChild.textContent = M[k] ? on : off; b.setAttribute('aria-pressed', String(!!M[k])); }; return b; };
  const sound = flip('sound', 'Sound on', 'Sound off', 'A click on every beat, higher on the first. It isn’t recorded, and it follows Volume'), flash = flip('flash', 'Flash on', 'Flash off', 'Lights up the whole bar on every beat');
  const el = h('section.sy-metro.both', { role: 'group', 'aria-label': 'Metronome', dataset: { c: 'orange' } }, glow, h('div.mt-beats', { 'aria-hidden': 'true' }, beats), h('div.mt-tempo', { title: 'Beats a minute. A song keeps its own time' }, less, h('span', num, who), more), sound, flash);
  function paint() { sound.paint(); flash.paint(); const free = src === 'free' || src === 'drums'; num.textContent = String(Math.round(free ? tempo.get() : bpm)); who.textContent = WHO[src] || 'bpm'; less.disabled = more.disabled = src === 'song'; el.classList.toggle('calm', !M.flash); }
  function beat(d) {
    beats.forEach((b, i) => b.classList.toggle('on', i === d.n)); el.classList.toggle('one', d.n === 0);
    const now = performance.now(); if (!M.flash || now - lit < 350) return; lit = now;   // never more than three flashes a second, however fast the beat
    glow.animate([{ opacity: 1 }, { opacity: 0.75, offset: 0.2 }, { opacity: 0 }], { duration: Math.min(520, d.secs * 750), easing: 'ease-out' });
  }
  return { el, paint,
    init: () => ({ sound: M.sound, tempo: tempo.get() }),
    tick(d) { const c = audio(); if (!c) return; if (d.src !== src || Math.abs(60 / d.secs - bpm) > 0.4) { src = d.src; bpm = 60 / d.secs; paint(); } const wait = Math.min(1000, Math.max(0, (d.at + (c.outputLatency || c.baseLatency || 0) - c.currentTime) * 1000)), t = setTimeout(() => { timers.delete(t); beat(d); }, wait); timers.add(t); },   // with the click, not before it
    off() { timers.forEach(clearTimeout); timers.clear(); src = 'free'; beats.forEach((b) => b.classList.remove('on')); el.classList.remove('one'); paint(); },
    follow() { const head = document.getElementById('head'), fit = () => el.style.setProperty('--mt', getComputedStyle(head).position === 'sticky' ? `${head.offsetHeight}px` : '0px'), ro = new ResizeObserver(fit); ro.observe(head); window.addEventListener('resize', fit); fit(); return () => { ro.disconnect(); window.removeEventListener('resize', fit); }; } };
}
