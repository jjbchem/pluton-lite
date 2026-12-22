// The Synth in Pluton Lite: the same files Pluton itself uses (build.py copies them here), with this phone in place of the computer.
import synth from './pages/synth.js';
import { h, icon, clear, store } from './ui.js';

const NAV = [['index.html#now', 'Today', 'home'], ['index.html#weather', 'Weather', 'cloud'], ['index.html#launches', 'Launches', 'rocket'], ['index.html#sky', 'Sky', 'sky'], ['cams.html', 'Cams', 'webcam'], ['synth.html', 'Synth', 'synth'], ['index.html#more', 'More', 'more']];
const view = document.getElementById('view'), head = document.getElementById('head'), nav = document.getElementById('nav');
nav.append(...NAV.map(([href, l, i]) => h('a' + (i === 'synth' ? '.on' : ''), { href, 'data-c': 'orange', 'aria-current': i === 'synth' ? 'page' : null }, icon(i, 22), h('span', l))));

// Pluton's addresses (/synth/pedal) are kept after the # here
const path = () => { const p = location.hash.slice(1); return '/synth' + (['modular', 'pedal', 'handpan', 'analyze'].includes(p) ? '/' + p : ''); };
const hash = (href) => '#' + (href.split('/')[2] || '');
let cleanups = [], stay = null, seq = 0;
head.set = ({ title, tabs }) => { clear(head).append(h('div.titlewrap', h('h1', title), h('nav.tabs', { 'aria-label': 'Synth pages' }, tabs.map((t) => h('a' + (t.href === path() ? '.on' : ''), { href: hash(t.href) }, t.label))))); head.querySelector('.tabs .on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); };

// iPhone: play even with the ring switch on silent, and keep the screen awake while there's sound
if (navigator.audioSession) navigator.audioSession.type = 'playback';
let lock = null, on = false;
async function awake() { try { if (on && !document.hidden && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); if (!on) lock.release(); } else if (!on && lock) await lock.release(); } catch (e) { /* the phone decides */ } }
document.addEventListener('visibilitychange', awake);

const ctx = { head, state: { settings: { pedal_sounds: store.get('pedal_sounds', []), mod_sounds: store.get('mod_sounds', []) } }, go: (href) => { location.hash = hash(href); }, onCleanup: (f) => cleanups.push(f), onStay: (f) => { stay = f; }, power: (v) => { on = v; awake(); }, refresh: render };
async function render() {
  const p = path(); if (stay && stay(p)) return;
  stay = null; cleanups.forEach((f) => f()); cleanups = []; clear(view); scrollTo(0, 0); const n = ++seq;
  try { await synth(view, { ...ctx, path: p, parts: p.split('/').filter(Boolean) }); } catch (e) { console.error(e); if (n === seq) view.append(h('p.soft', `The Synth hit a problem: ${e.message}`)); }
}
addEventListener('hashchange', render);
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="/synth"]'); if (a) { e.preventDefault(); ctx.go(a.getAttribute('href')); } });
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* works without it */ });
