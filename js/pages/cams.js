// Live Cams: every public camera Pluton knows on one map, a viewer beside it, and My wall with the ones you saved.
// The list comes from /api/cams (app/livecams.py): road, fire, river, volcano and buoy cameras, and YouTube live streams of places.
// Pluton Lite uses this file too, with a list of its own (lite/build.py), so a new ui.js helper or icon must be added to lite/js/ui.js.
import { h, icon, clear, api, toast, empty } from '../ui.js';
import { leaflet } from './radarmap.js';
import { player } from './camplay.js';

export const KINDS = [['beach', 'Beaches & surf', '#2de2c8', 'Beaches, piers, islands and surf, live on YouTube'], ['train', 'Trains', '#ff7a1a', 'Virtual Railfan and other railcams, live on YouTube'],
  ['animal', 'Animals', '#b6ff3b', 'Nests, waterholes, zoos and aquariums, live on YouTube'], ['city', 'Cities & streets', '#fe01a2', 'Skylines, squares and streets, live on YouTube'],
  ['sky', 'Planes, ships & rockets', '#ffd84d', 'Airports, harbours and launch pads, live on YouTube'], ['snow', 'Mountains & snow', '#c9d8ff', 'Ski areas, peaks and northern skies, live on YouTube'],
  ['volcano', 'Volcanoes', '#ff3b4e', 'USGS cameras, and volcano streams on YouTube'], ['fire', 'Fire lookouts', '#ff9d3c', 'ALERTCalifornia mountaintop cameras, a new picture every few seconds'],
  ['water', 'Rivers & ocean', '#4d9fff', 'USGS river cameras and NOAA ocean buoys'], ['road', 'Traffic', '#958ea4', 'Road cameras from states, provinces, cities and countries']];
const COL = Object.fromEntries(KINDS.map((k) => [k[0], k[2]])), NAME = Object.fromEntries(KINDS.map((k) => [k[0], k[1]]));
const TABS = [{ href: '/cams', label: 'Map' }, { href: '/cams/wall', label: 'My wall' }];
const KEY = 'pluton.cams', ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/';
const LOOK = window.name === 'pluton-look';        // the Mainframe's small picture of this page never plays anything
const [SRC, ID, LAT, LON, KIND, TITLE, MOVES, NEAR] = [0, 1, 2, 3, 4, 5, 6, 7];

const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const keep = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ ...load(), ...o })); } catch { /* private window */ } };
const wx = (lon) => (lon + 180) / 360, wy = (lat) => { const s = Math.sin(lat * Math.PI / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
const askOne = (c) => api.get('/api/cams/one?' + new URLSearchParams({ src: c.src, id: c.id, name: c.name || '' }));

function saver(ctx) {
  const list = () => ctx.state.settings.cams_saved || [], same = (a, c) => a.src === c.src && (a.id === c.id || (a.src === 'yt' && a.name === c.name));
  return { list, has: (c) => list().some((a) => same(a, c)),
    async flip(c) {
      const on = !list().some((a) => same(a, c)), next = on ? [...list(), { src: c.src, id: c.id, name: c.name, lat: c.lat, lon: c.lon, kind: c.kind }] : list().filter((a) => !same(a, c));
      try { await api.post('/api/settings', { cams_saved: next }); ctx.state.settings.cams_saved = next; toast(on ? 'Added to My wall' : 'Taken off My wall', 'ok'); } catch (e) { toast(e.message, 'bad'); }
      return list().some((a) => same(a, c));
    } };
}

export default async function cams(view, ctx) {
  return ctx.path === '/cams/wall' ? wall(view, ctx) : map(view, ctx);
}

// ------------------------------------------------------------ the map
async function map(view, ctx) {
  const saved = load(), saves = saver(ctx), loc = ctx.state.settings.location || null;
  const show = { ...Object.fromEntries(KINDS.map((k) => [k[0], true])), ...saved.show }; let moving = !!saved.moving, open = saved.open ?? window.innerWidth > 760;
  const find = h('input.cam-find', { type: 'search', placeholder: 'Find a place or camera', 'aria-label': 'Find a place or camera', value: '' });
  const dice = h('button.btn.sm', { type: 'button', 'data-tip': 'Opens a random live stream somewhere in the world' }, icon('spark', 14), 'Surprise me');
  ctx.head.set({ title: 'Live Cams', tabs: TABS, actions: h('div.row', dice) });
  const mapEl = h('div.trf-map'), canvas = h('canvas.trf-canvas'), panel = h('div.trf-panel.cam-panel'), side = h('aside.cam-side'), status = h('div.trf-status'), hits = h('div.cam-hits', { hidden: true });
  view.append(h('div.cam-page', h('div.cam-top', h('div.cam-search', icon('search', 14), find, hits)), h('div.cam-cols', h('div.trf.cam-map', mapEl, panel), side), status));
  let L; try { L = await leaflet(); } catch (e) { clear(mapEl).append(h('div.note.bad', e.message)); return; }
  const at = (ctx.query.get('at') || '').split(',').map(Number), given = at.length >= 2 && at.every(Number.isFinite) && Math.abs(at[0]) <= 85;
  const m = L.map(mapEl, { zoomControl: false, attributionControl: false, worldCopyJump: true, minZoom: 2, maxZoom: 16 }).setView(...(given ? [[at[0], at[1]], at[2] || 11] : saved.view || (loc ? [[loc.lat, loc.lon], 9] : [[30, -40], 2])));
  L.control.zoom({ position: 'bottomright' }).addTo(m);
  for (const n of ['Base', 'Reference']) L.tileLayer(`${ESRI}World_Dark_Gray_${n}/MapServer/tile/{z}/{y}/{x}`, { maxZoom: 16 }).addTo(m);
  mapEl.append(canvas);

  let all = [], src = {}, stamp = '', loose = [], groups = new Map(), sel = null, now = null, drawn = [], pollT = 0, dead = false, seq = 0;
  const pass = (c) => show[c[KIND]] && (!moving || c[MOVES]);

  // cameras closer than a thumb's width share one dot with a count; worked out once per zoom level
  function group(z) {
    if (groups.has(z)) return groups.get(z);
    const size = 256 * 2 ** z, cell = z >= 15 ? 14 : 44, box = new Map();
    for (const c of all) {
      if (!pass(c)) continue; const x = c.x * size, y = c.y * size, up = c[KIND] === 'road' ? 0 : c[KIND] === 'water' || c[KIND] === 'fire' ? 1 : 2, k = (Math.floor(x / cell) * 1e7 + Math.floor(y / cell)) * 3 + up; let g = box.get(k);
      if (!g) box.set(k, g = { x: 0, y: 0, n: 0, up, kinds: {}, list: [] }); g.x += x; g.y += y; g.n++; g.kinds[c[KIND]] = (g.kinds[c[KIND]] || 0) + 1; g.list.push(c);
    }
    const out = [...box.values()].sort((a, b) => a.up - b.up);      // three layers, so thousands of road and river cameras never hide the live places
    for (const g of out) { g.x /= g.n; g.y /= g.n; g.col = COL[KINDS.map((k) => k[0]).filter((k) => g.kinds[k]).sort((a, b) => g.kinds[b] - g.kinds[a])[0]]; }
    groups.set(z, out); return out;
  }
  let zooming = false; const mono = (getComputedStyle(document.body).getPropertyValue('--mono') || 'monospace').trim();
  function draw() {
    const W = mapEl.clientWidth, H = mapEl.clientHeight, d = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; }
    const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); drawn = []; if (zooming) return;
    const z = Math.round(m.getZoom()), size = 256 * 2 ** z, o = m.getPixelBounds().min; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (loc) { g.strokeStyle = '#fe01a2'; g.lineWidth = 1.5; g.beginPath(); g.arc(wx(loc.lon) * size - o.x, wy(loc.lat) * size - o.y, 6, 0, 7); g.stroke(); }
    for (let w = Math.floor(o.x / size); w <= Math.floor((o.x + W) / size); w++) for (const q of group(z)) {
      const x = q.x + w * size - o.x, y = q.y - o.y; if (x < -30 || y < -30 || x > W + 30 || y > H + 30) continue;
      const r = q.n === 1 ? 5 : Math.min(19, 9 + Math.log2(q.n) * 1.25); drawn.push({ x, y, r, q });
      g.beginPath(); g.arc(x, y, r, 0, 7);
      if (q.n === 1) { g.fillStyle = '#07060b'; g.fill(); g.lineWidth = 2; g.strokeStyle = q.col; g.stroke(); if (q.list[0][MOVES]) { g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fillStyle = q.col; g.fill(); } }
      else { g.fillStyle = q.up ? 'rgba(9,8,15,.94)' : 'rgba(9,8,15,.72)'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = q.col; g.stroke(); g.fillStyle = q.up ? '#f1edf7' : '#a9a2b8'; g.font = `600 ${q.n > 999 ? 9.5 : 10.5}px ${mono}`; g.fillText(q.n > 999 ? (q.n / 1000).toFixed(1) + 'k' : q.n, x, y + 0.5); }
    }
    if (sel) { const x0 = sel.x * size, w = Math.round((o.x + W / 2 - x0) / size), x = x0 + w * size - o.x, y = sel.y * size - o.y; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 11, 0, 7); g.stroke(); }
  }
  const under = (p) => { let best = null, bd = 1e9; for (const t of drawn) { const d = Math.hypot(t.x - p.x, t.y - p.y); const far = d - t.q.up * 4; if (d < t.r + 7 && far < bd) { best = t; bd = far; } } return best; };
  m.on('move zoom resize', draw); m.on('zoomstart', () => { zooming = true; draw(); }); m.on('zoomend', () => { zooming = false; draw(); });
  m.on('mousemove', (e) => mapEl.classList.toggle('trf-hover', !!under(e.containerPoint)));
  let clickT = 0; m.on('dblclick', () => clearTimeout(clickT));
  m.on('click', (e) => { clearTimeout(clickT); const p = e.containerPoint; clickT = setTimeout(() => {
    const t = under(p); if (!t) return; const l = t.q.list;
    if (l.length === 1) { pick(l[0]); return; }
    const la = l.map((c) => c[LAT]), lo = l.map((c) => c[LON]), wide = Math.max(Math.max(...la) - Math.min(...la), Math.max(...lo) - Math.min(...lo));
    if (wide < 0.0006 || m.getZoom() >= 16) many(l); else m.fitBounds([[Math.min(...la), Math.min(...lo)], [Math.max(...la), Math.max(...lo)]], { padding: [60, 60], maxZoom: 16 });
  }, 220); });
  let saveT = 0; m.on('moveend', () => { clearTimeout(saveT); saveT = setTimeout(() => { const c = m.getCenter().wrap(); keep({ view: [[+c.lat.toFixed(4), +c.lng.toFixed(4)], m.getZoom()] }); drawPanel(); }, 250); });

  // ---------------------------------------------------------- what to show
  function changed() { groups = new Map(); keep({ show, moving }); draw(); drawPanel(); }
  const row = (on, col, label, n, tip, onclick) => h('button.trf-row' + (on ? '' : '.off'), { type: 'button', style: { '--c': col }, 'data-tip': tip, 'aria-pressed': String(on), onclick }, h('span.led.c'), h('span.l', label), n === null ? null : h('b', n.toLocaleString()));
  function drawPanel() {
    panel.classList.toggle('closed', !open);
    clear(panel).append(h('button.trf-ph', { type: 'button', 'aria-expanded': String(open), onclick: () => { open = !open; keep({ open }); drawPanel(); } }, icon('layers', 14), h('span', 'Cameras'), h('span.grow'), icon(open ? 'x' : 'plus', 12)));
    if (!open) return;
    const b = m.getBounds(), n = Object.fromEntries(KINDS.map((k) => [k[0], 0])), mid = m.getCenter().lng;
    for (const c of all) { const lo = c[LON] + 360 * Math.round((mid - c[LON]) / 360); if ((!moving || c[MOVES]) && c[LAT] > b.getSouth() && c[LAT] < b.getNorth() && lo > b.getWest() && lo < b.getEast()) n[c[KIND]]++; }
    const every = KINDS.every((k) => show[k[0]]);
    panel.append(h('div.trf-g', h('button.trf-gh', { type: 'button', 'data-tip': 'Turn all kinds on or off', onclick: () => { KINDS.forEach((k) => { show[k[0]] = !every; }); changed(); } }, 'In view'),
      KINDS.map(([k, l, c, tip]) => row(show[k], c, l, n[k], tip, () => { show[k] = !show[k]; changed(); }))),
      h('div.trf-g', row(moving, '#38f28e', 'Moving video only', null, 'Hides the cameras that only send a picture now and then', () => { moving = !moving; changed(); }),
        loc ? h('button.trf-row.home', { type: 'button', onclick: () => m.setView([loc.lat, loc.lon], 10) }, icon('home', 12), h('span.l', loc.name || 'Home')) : '', h('button.trf-row.home', { type: 'button', onclick: () => m.setView([25, 0], 2) }, icon('globe', 12), h('span.l', 'Whole world'))));
  }

  // ---------------------------------------------------------- the viewer
  const asCam = (c) => ({ src: c[SRC], id: c[ID], lat: c[LAT], lon: c[LON], kind: c[KIND], name: c[TITLE] });
  const line = (c, go) => h('button.cam-line', { type: 'button', style: { '--c': COL[c[KIND]] }, onclick: go || (() => pick(c)) }, h('span.led.c'), h('span.l', c[TITLE]), c[MOVES] ? h('span.cam-tag', 'LIVE') : null);
  const stop = () => { if (now) now.stop(); now = null; };
  function idle() {
    stop(); sel = null; draw(); side.classList.remove('on');
    clear(side).append(...[empty('webcam', 'Pick a camera', 'Press a dot on the map. A number means several cameras: press it to zoom in. A filled dot is moving video.'),
      loose.length ? h('details.cam-loose', h('summary', `${loose.length} more live streams with no exact spot`), h('div.cam-list', loose.map((s) => { const c = ['yt', s.id, null, null, s.kind, s.name, 1, 1]; return line(c, () => pick(c)); }))) : null].filter(Boolean));
  }
  const toSide = () => { if (side.offsetWidth > view.offsetWidth * 0.8) side.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };   // one column: the viewer sits above the map
  function many(l) {
    stop(); sel = l[0]; draw(); side.classList.add('on');
    clear(side).append(h('div.row', h('span.cam-kind', `${l.length} cameras here`), h('span.grow'), h('button.btn.sm.ghost', { type: 'button', 'aria-label': 'Close', onclick: idle }, icon('x', 13))), h('div.cam-list', l.slice(0, 200).map((c) => line(c)))); toSide();
  }
  async function pick(c, fly) {
    const my = ++seq, cam = asCam(c); stop(); sel = c[LAT] === null ? null : c; side.classList.add('on'); side.style.setProperty('--c', COL[cam.kind]);
    if (fly && sel) m.setView([c[LAT], c[LON]], Math.max(m.getZoom(), 12)); draw();
    const frame = h('div.cam-frame', h('div.cam-msg', 'Opening…')), led = h('span.led.y'), said = h('span.small', 'Opening');
    const star = h('button.btn.sm', { type: 'button', 'data-tip': 'My wall plays your saved cameras side by side' }), paint = (on) => clear(star).append(icon('star', 13), on ? 'On My wall' : 'Add to My wall');
    star.onclick = async () => paint(await saves.flip(cam)); paint(saves.has(cam));
    const big = !frame.requestFullscreen && !frame.webkitRequestFullscreen ? null : h('button.btn.sm', { type: 'button', onclick: () => { (frame.requestFullscreen || frame.webkitRequestFullscreen).call(frame); } }, icon('expand', 13), 'Full screen'), foot = h('div.cam-foot');
    clear(side).append(h('div.row', h('span.led.c'), h('span.cam-kind', NAME[cam.kind]), h('span.grow'), h('button.btn.sm.ghost', { type: 'button', 'aria-label': 'Close', onclick: idle }, icon('x', 13))),
      h('div.cam-name', cam.name), frame, h('div.row.cam-say', led, said), h('div.row.wrap', star, big), foot);
    toSide();
    if (sel) {
      const cos = Math.cos(c[LAT] * Math.PI / 180), d = (o) => Math.hypot(o[LAT] - c[LAT], (o[LON] - c[LON]) * cos);
      const near = all.filter((o) => o !== c && pass(o) && Math.abs(o[LAT] - c[LAT]) < 1.5).map((o) => [d(o), o]).filter((o) => o[0] < 1.2).sort((a, b) => a[0] - b[0]).slice(0, 12);
      if (near.length) side.append(h('div.cam-sub', 'Nearby'), h('div.cam-list', near.map((o) => line(o[1]))));
    }
    if (LOOK) return;
    try {
      const full = await askOne(cam); if (my !== seq || dead) return;
      now = player(full, (t, l) => { said.textContent = t; led.className = 'led ' + l; }); clear(frame).append(now.el);
      foot.append(h('div', 'From ', h('a', { href: full.page || full.site, target: '_blank', rel: 'noopener' }, full.credit)), full.near ? h('div', 'The spot on the map is approximate') : '');
    } catch (e) { if (my === seq) { clear(frame).append(h('div.cam-msg', e.message)); said.textContent = 'Not found'; led.className = 'led r'; } }
  }
  dice.onclick = () => { const l = all.filter((c) => c[SRC] === 'yt' && show[c[KIND]]); if (l.length) pick(l[Math.floor(Math.random() * l.length)], true); };

  // ---------------------------------------------------------- finding by name
  const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let findT = 0; const search = () => {
    const words = plain(find.value).split(/\s+/).filter(Boolean); clear(hits); hits.hidden = !words.length; if (!words.length) return;
    const got = []; for (const c of [...all, ...loose.map((s) => ['yt', s.id, null, null, s.kind, s.name, 1, 1])]) { c.t ??= plain(c[TITLE] + ' ' + (src[c[SRC]]?.name || '')); if (words.every((w) => c.t.includes(w))) got.push(c); }
    got.sort((a, b) => b[MOVES] - a[MOVES] || (b[SRC] === 'yt') - (a[SRC] === 'yt'));
    if (got.length) hits.append(...got.slice(0, 40).map((c) => line(c, () => { hits.hidden = true; pick(c, true); })), got.length > 40 ? h('div.small.faint.cam-more', `${(got.length - 40).toLocaleString()} more: add another word`) : '');
    else hits.append(h('div.small.faint.cam-more', 'Nothing by that name'));
  };
  find.addEventListener('input', () => { clearTimeout(findT); findT = setTimeout(search, 180); });
  find.addEventListener('keydown', (e) => { if (e.key === 'Escape') { find.value = ''; search(); } if (e.key === 'Enter') { search(); hits.querySelector('button')?.click(); } });
  const away = (e) => { if (!e.target.closest('.cam-search')) hits.hidden = true; }; document.addEventListener('pointerdown', away); find.addEventListener('focus', () => { if (find.value) search(); });

  // ---------------------------------------------------------- the list
  async function fetchAll() {
    let d; try {
      d = await api.get('/api/cams'); if (dead) return; src = d.sources; stamp = d.stamp; loose = d.loose || []; all = d.cams;
      for (const c of all) { c.x = wx(c[LON]); c.y = wy(c[LAT]); } groups = new Map(); if (sel) sel = all.find((c) => c[SRC] === sel[SRC] && c[ID] === sel[ID]) || sel;
      draw(); drawPanel(); if (!now && !side.classList.contains('on')) idle();
    } catch (e) { clear(status).append(h('span.bad', e.message)); return; }
    const s = Object.values(src), busy = s.filter((x) => x.busy).length, bad = s.filter((x) => x.error && !x.count);
    clear(status).append(...[h('span', h('i', 'CAMERAS '), all.length.toLocaleString()), h('span', h('i', 'MOVING '), all.filter((c) => c[MOVES]).length.toLocaleString()), h('span', h('i', 'YOUTUBE '), ((src.yt?.count || 0) + loose.length).toLocaleString()),
      busy ? h('span.warn', `Loading ${busy} more list${busy > 1 ? 's' : ''}…`) : null, bad.length ? h('span.warn', { 'data-tip': bad.map((x) => `${x.name}: ${x.error}`).join('\n') }, `${bad.length} not answering`) : null, h('span.grow'), d.made ? h('span.faint', `List from ${d.made}`) : null, h('span.faint', 'Map: Esri · OpenStreetMap')].filter(Boolean));
  }
  async function poll() {
    if (dead) return;
    if (!document.hidden) try { const d = await api.get('/api/cams/stamp'); if (d.stamp !== stamp) await fetchAll(); } catch { /* next time */ }
    if (!dead) pollT = setTimeout(poll, stamp.endsWith('/0') ? 60000 : 4000);
  }
  drawPanel(); idle(); setTimeout(() => { if (!dead) { m.invalidateSize(); draw(); } }, 150);
  const ro = new ResizeObserver(() => { m.invalidateSize(); draw(); }); ro.observe(mapEl);
  ctx.onCleanup(() => { dead = true; stop(); clearTimeout(pollT); clearTimeout(saveT); clearTimeout(findT); clearTimeout(clickT); document.removeEventListener('pointerdown', away); ro.disconnect(); m.remove(); });
  clear(status).append(h('span.warn', 'Loading the cameras…'));
  await fetchAll(); if (!dead && !given && !saved.view && all.length) while (m.getZoom() > 3 && !all.some((c) => m.getBounds().contains([c[LAT], c[LON]]))) m.setZoom(m.getZoom() - 1, { animate: false });   // nothing around your place: look wider
  if (!dead) pollT = setTimeout(poll, 3000);
}

// ------------------------------------------------------------ My wall
async function wall(view, ctx) {
  const saves = saver(ctx), playing = []; let size = load().wall || 'm', dead = false;
  const sizes = h('div.seg', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']].map(([k, l]) => h('button' + (k === size ? '.on' : ''), { type: 'button', onclick: (e) => { size = k; keep({ wall: k }); grid.dataset.size = k; [...e.currentTarget.parentNode.children].forEach((b) => b.classList.toggle('on', b === e.currentTarget)); } }, l)));
  ctx.head.set({ title: 'Live Cams', tabs: TABS, actions: saves.list().length ? sizes : null });
  const grid = h('div.cam-wall', { dataset: { size } }); view.append(grid);
  ctx.onCleanup(() => { dead = true; playing.forEach((p) => p.stop()); });
  if (!saves.list().length) { grid.append(empty('webcam', 'Nothing on your wall yet', 'Open a camera on the map and press Add to My wall. They all play here side by side.', h('a.btn', { href: '/cams' }, 'Open the map'))); return; }
  for (const c of saves.list()) {
    const frame = h('div.cam-frame', h('div.cam-msg', 'Opening…')), led = h('span.led.y'), card = h('div.cam-card', { style: { '--c': COL[c.kind] } }, frame,
      h('div.row', led, h('a.cam-cap', { href: c.lat == null ? '/cams' : `/cams?at=${c.lat},${c.lon},13`, 'data-tip': c.lat == null ? '' : 'Show on the map' }, c.name),
        h('button.btn.sm.ghost', { type: 'button', 'aria-label': 'Take off My wall', 'data-tip': 'Take off My wall', onclick: async () => { if (!(await saves.flip(c))) { p?.stop(); card.remove(); } } }, icon('x', 12))));
    let p = null; grid.append(card);
    askOne(c).then((full) => { if (dead) return; p = player(full, (t, l) => { led.className = 'led ' + l; led.title = t; }, { still: LOOK }); playing.push(p); clear(frame).append(p.el); })
      .catch((e) => { clear(frame).append(h('div.cam-msg', e.message)); led.className = 'led r'; });
  }
}
