// Live Cams in Pluton Lite: the same page Pluton itself uses (build.py copies it here, with the camera lists), with this phone in place of the computer.
import cams from './pages/cams.js';
import { h, icon, clear, store } from './ui.js';
import { store as phone } from './data.js';

const NAV = [['index.html#now', 'Today', 'home'], ['index.html#weather', 'Weather', 'cloud'], ['index.html#launches', 'Launches', 'rocket'], ['index.html#sky', 'Sky', 'sky'], ['cams.html', 'Cams', 'webcam'], ['synth.html', 'Synth', 'synth'], ['index.html#more', 'More', 'more']];
const view = document.getElementById('view'), head = document.getElementById('head'), nav = document.getElementById('nav');
nav.append(...NAV.map(([href, l, i]) => h('a' + (i === 'webcam' ? '.on' : ''), { href, 'data-c': 'teal', 'aria-current': i === 'webcam' ? 'page' : null }, icon(i, 22), h('span', l))));

// Pluton's addresses are kept after the # here: /cams/wall is #wall, /cams?at=1,2,13 is #?at=1,2,13
const hash = (href) => '#' + href.replace(/^\/cams\/?/, '');
const where = () => { const [p, q] = location.hash.slice(1).split('?'); return { path: p === 'wall' ? '/cams/wall' : '/cams', query: new URLSearchParams(q || '') }; };
head.set = ({ title, tabs, actions }) => clear(head).append(h('div.titlewrap', h('h1', title), h('nav.tabs', { 'aria-label': 'Live Cams pages' }, tabs.map((t) => h('a' + (t.href === where().path ? '.on' : ''), { href: hash(t.href) }, t.label)))), h('div.cp-act', actions));

const settings = { cams_saved: store.get('cams_saved', []), location: phone.get('place') };
let cleanups = [], seq = 0;
async function render() {
  cleanups.forEach((f) => f()); cleanups = []; clear(view); scrollTo(0, 0); const n = ++seq;
  try { await cams(view, { head, state: { settings }, ...where(), onCleanup: (f) => cleanups.push(f) }); } catch (e) { console.error(e); if (n === seq) view.append(h('p.soft', `Live Cams hit a problem: ${e.message}`)); }
}
addEventListener('hashchange', render);
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="/cams"]'); if (a) { e.preventDefault(); location.hash = hash(a.getAttribute('href')); } });
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* works without it */ });
