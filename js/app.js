// Pluton Lite: the live parts of Pluton (weather, radar, launches, sky) as a phone app with no computer behind it.
// Text goes in with textContent only. Nothing personal is in here; the place you pick stays on this phone.
import * as data from './data.js';
import * as sky from './sky.js';

export const VERSION = '1.7.0';
const { store } = data;
const view = document.getElementById('view'), head = document.getElementById('head'), nav = document.getElementById('nav');
const state = { place: store.get('place'), units: store.get('units', 'f'), tz: store.get('tz', Intl.DateTimeFormat().resolvedOptions().timeZone) };

// ------------------------------------------------------------ small helpers
const ICONS = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>', cloud: '<path d="M7 18a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 10.500a3.800 3.800 0 0 1-.500 7.500z"/>',
  rocket: '<path d="M12 3c3 2 4.500 5.500 4.500 9l-2 4h-5l-2-4C7.500 8.500 9 5 12 3z"/><circle cx="12" cy="10" r="1.600"/><path d="M7.500 13L5 16v3l3-1.500M16.500 13l2.500 3v3l-3-1.500M11 19l1 2.500 1-2.500"/>',
  sky: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>', more: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>', pin: '<path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', calendar: '<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>', bag: '<rect x="3.500" y="8" width="17" height="11.500" rx="2"/><path d="M9 8V6a1.500 1.500 0 0 1 1.500-1.500h3A1.500 1.500 0 0 1 15 6v2M3.500 13h17"/>',
  star: '<path d="M12 4l2.400 5 5.500.700-4 3.800 1 5.500L12 16.300 7.100 19l1-5.500-4-3.800 5.500-.700z"/>', heart: '<path d="M12 20s-7.500-4.700-7.500-10.200A4.200 4.200 0 0 1 12 7.300a4.200 4.200 0 0 1 7.500 2.500C19.500 15.300 12 20 12 20z"/>', wallet: '<rect x="3.500" y="6.500" width="17" height="12.500" rx="2"/><path d="M3.500 10h17M16 14.500h1.500"/>',
  plane: '<path d="M12 3c.900 0 1.400 1.300 1.400 3v3.500l7 4v2l-7-2v4l2 1.500V21L12 20l-3.400 1v-2l2-1.500v-4l-7 2v-2l7-4V6c0-1.700.500-3 1.400-3z"/>', play: '<path d="M8 5.500v13l10.500-6.500z"/>', pause: '<path d="M8 5.500v13M16 5.500v13"/>', refresh: '<path d="M20 11a8 8 0 0 0-14.600-4.500L4 8M4 4v4h4M4 13a8 8 0 0 0 14.600 4.500L20 16M20 20v-4h-4"/>',
  webcam: '<circle cx="12" cy="10" r="7"/><circle cx="12" cy="10" r="2.6"/><path d="M12 17v3M7.5 21h9"/>',
  synth: '<circle cx="12" cy="12" r="9"/><path d="M6 12c1.200-4.200 2.800-4.200 4 0s2.800 4.200 4 0 2.400-3.400 4-1.200"/>', iss: '<rect x="10" y="9" width="4" height="6" rx="1"/><path d="M10 12H7M17 12h-3M3 8h4v8H3zM17 8h4v8h-4z"/>', moon: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', bolt: '<path d="M13 3L5.500 13.500H11L10 21l8-11h-5.500z"/>',
};
function icon(name, size = 22) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  return t.content.firstChild;
}
function h(spec, attrs, ...kids) {
  const [tag, ...cls] = spec.split('.'), el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = (x) => { for (const c of x) if (Array.isArray(c)) add(c); else if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c)); };
  add(kids);
  return el;
}
function svg(tag, attrs, text) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}
const fill = (el, ...kids) => { el.replaceChildren(); el.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false)); return el; };
const fmt = (ms, o) => new Intl.DateTimeFormat('en-US', { timeZone: state.tz, ...o }).format(ms);
const clock = (ms) => (ms ? fmt(ms, { hour: 'numeric', minute: '2-digit' }) : '—');
const dayKey = (ms) => fmt(ms, { year: 'numeric', month: '2-digit', day: '2-digit' });
const dayName = (ms) => { const d = Math.round((sky.dayStart(ms, state.tz) - sky.dayStart(Date.now(), state.tz)) / 86400000); return d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : fmt(ms, { weekday: 'short', month: 'short', day: 'numeric' }); };
const ago = (ms) => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const deg = (x) => `${Math.round(x)}°`;
const span = ([a, b]) => (a && b ? `${clock(a)} – ${clock(b)}` : '—');
const spd = () => (state.units === 'c' ? 'km/h' : 'mph');
let toastT;
function toast(t) { const el = document.getElementById('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2600); }
const card = (c, title, ic, ...kids) => h('section.card', { 'data-c': c }, title ? h('div.ct', ic ? icon(ic, 17) : null, title) : null, ...kids);
const wait = (t = 'Loading…') => h('div.wait', h('i'), t);
const note = (t, bad) => h('div.note' + (bad ? '.bad' : ''), t);
const asOf = (r, src) => h('div.src', `${src} · ${r.stale ? 'couldn’t update, showing ' : 'updated '}${ago(r.at)}`);
// Fill a box when its data arrives; say plainly when it can't.
async function into(box, job, what) {
  try { const x = await job(); if (box.isConnected) fill(box, x); }
  catch (e) { console.warn(what, e); if (box.isConnected) fill(box, note(navigator.onLine === false ? `You’re offline, so ${what} can’t load.` : `Couldn’t load ${what} right now.`, true)); }
}
const CODE = { 0: ['Clear', '☀️', '🌙'], 1: ['Mostly clear', '🌤️', '🌙'], 2: ['Partly cloudy', '⛅', '☁️'], 3: ['Overcast', '☁️'], 45: ['Fog', '🌫️'], 48: ['Icy fog', '🌫️'], 51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'],
  56: ['Freezing drizzle', '🌧️'], 57: ['Freezing drizzle', '🌧️'], 61: ['Light rain', '🌦️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'], 66: ['Freezing rain', '🌧️'], 67: ['Freezing rain', '🌧️'], 71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'], 77: ['Snow grains', '🌨️'],
  80: ['Showers', '🌦️'], 81: ['Showers', '🌧️'], 82: ['Heavy showers', '🌧️'], 85: ['Snow showers', '🌨️'], 86: ['Snow showers', '❄️'], 95: ['Thunderstorm', '⛈️'], 96: ['Storm with hail', '⛈️'], 99: ['Storm with hail', '⛈️'] };
const wx = (code, day = 1) => { const c = CODE[code] || ['—', '·']; return { t: c[0], e: day ? c[1] : c[2] || c[1] }; };

// things that tick every second while on screen; cleaned up on every page change
let ticks = [], cleanups = [];
setInterval(() => { if (!document.hidden) ticks.forEach((f) => f()); }, 1000);
function countdown(ms) {
  const el = h('span.cd');
  const t = () => { const s = Math.round((ms - Date.now()) / 1000), a = Math.abs(s), p = (n) => String(n).padStart(2, '0'); el.textContent = `T${s >= 0 ? '−' : '+'}${a >= 86400 ? Math.floor(a / 86400) + 'd ' : ''}${p(Math.floor(a % 86400 / 3600))}:${p(Math.floor(a % 3600 / 60))}:${p(a % 60)}`; };
  t(); ticks.push(t);
  return el;
}

// ------------------------------------------------------------ shared data for a place
async function getWeather() {
  const r = await data.weather(state.place, state.units);
  if (r.v.timezone && r.v.timezone !== state.tz) { state.tz = r.v.timezone; store.set('tz', state.tz); setTimeout(render); }   // redraw every time in the place's own zone
  return r;
}
async function getPasses() {
  const [orbit, lib] = await Promise.all([data.issOrbit(), data.orbitLib()]);
  return { at: orbit.at, stale: orbit.stale, v: sky.issPasses(lib, ...orbit.v, state.place.lat, state.place.lon, Date.now(), 7) };
}
const hourIndex = (w, ms) => Math.max(0, w.hourly.time.findIndex((t) => t * 1000 > ms) - 1);
function sunsetOdds(w, setMs) {
  const i = w.hourly.time.findIndex((t) => Math.abs(t * 1000 - setMs) <= 1800000), q = w.hourly;
  return i < 0 ? null : sky.sunsetScore(q.cloud_cover_low[i], q.cloud_cover_mid[i], q.cloud_cover_high[i], q.precipitation_probability[i]);
}
function warningCards(list) {
  return list.map((a) => h('details.warn' + (/Extreme|Severe/.test(a.severity) ? '.hot' : ''), h('summary', h('b', a.event), a.ends ? h('span', ` until ${dayName(Date.parse(a.ends))} ${clock(Date.parse(a.ends))}`) : null),
    h('p', a.text), a.todo ? h('p', h('b', 'What to do: '), a.todo) : null));
}

// ------------------------------------------------------------ pages
const LOCKED = [['To do', 'check'], ['Calendar', 'calendar'], ['Jobs', 'bag'], ['Gigs', 'star'], ['Health', 'heart'], ['Money', 'wallet']];
const lockedGrid = () => h('div.locks', LOCKED.map(([n, i]) => h('button.lock', { onclick: () => toast(`${n} lives in Pluton on your computer`), 'aria-label': `${n}, only on your computer` }, icon(i), h('span', n), h('em', icon('lock', 11), 'On your computer'))));

function now() {
  const hr = +fmt(Date.now(), { hour: 'numeric', hourCycle: 'h23' });
  const time = h('div.big.mono'); const tick = () => { time.textContent = fmt(Date.now(), { hour: 'numeric', minute: '2-digit', second: '2-digit' }); }; tick(); ticks.push(tick);
  const warn = h('div'), cur = h('div', wait()), launch = h('div', wait()), iss = h('div', wait('Working out passes…')), light = h('div', wait());
  fill(view, h('div.hello', h('h2', hr < 5 ? 'Up late' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'), time, h('div.soft', fmt(Date.now(), { weekday: 'long', month: 'long', day: 'numeric' }))),
    warn, h('a.card.link', { href: '#weather', 'data-c': 'cyan' }, h('div.ct', icon('cloud', 17), 'Weather'), cur),
    h('a.card.link', { href: '#launches', 'data-c': 'orange' }, h('div.ct', icon('rocket', 17), 'Next launch from Vandenberg'), launch),
    h('div.two', h('a.card.link', { href: '#sky', 'data-c': 'yellow' }, h('div.ct', icon('iss', 17), 'ISS'), iss), h('a.card.link', { href: '#sky', 'data-c': 'amber' }, h('div.ct', icon('sky', 17), 'Light'), light)),
    h('div.sub', 'On your computer'), lockedGrid());
  data.warnings(state.place).then((r) => { if (warn.isConnected) fill(warn, warningCards(r.v)); }).catch(() => { /* outside the US */ });
  into(cur, async () => {
    const r = await getWeather(), c = r.v.current, x = wx(c.weather_code, c.is_day), rain = r.v.minutely_15.precipitation, i = rain.findIndex((v) => v > 0);
    return [h('div.row', h('span.emoji', x.e), h('div', h('div.big', deg(c.temperature_2m)), h('div.soft', `${x.t} · feels ${deg(c.apparent_temperature)}`)), h('div.right', h('b', `H ${deg(r.v.daily.temperature_2m_max[0])}`), h('span.soft', `L ${deg(r.v.daily.temperature_2m_min[0])}`))),
      h('div.hint', c.precipitation > 0 ? 'Raining now' : i >= 0 ? `Rain possible around ${clock(r.v.minutely_15.time[i] * 1000)}` : 'No rain in the next 3 hours'), r.stale ? asOf(r, 'Open-Meteo') : null];
  }, 'the weather');
  into(launch, async () => {
    const r = await data.launches('vsfb'), L = r.v.find((q) => q.net > Date.now() - 1800000);
    if (!L) return h('div.soft', 'Nothing on the schedule.');
    const [lab, glow] = sky.launchLight(L.net, L.lat, L.lon);
    return [h('b', L.mission || L.name), h('div.soft', L.rocket), L.exact ? countdown(L.net) : h('div.cd', dayName(L.net)), h('div.soft', L.exact ? `${dayName(L.net)} ${clock(L.net)}` : 'Time not set yet'), L.exact ? h('span.chip' + (glow ? '.hot' : ''), lab) : null];
  }, 'launches');
  into(iss, async () => { const p = (await getPasses()).v[0]; return p ? [h('div.big', clock(p.start)), h('div.soft', dayName(p.start)), h('div.soft', `${sky.compass(p.startAz)} → ${sky.compass(p.endAz)}, up to ${deg(p.maxEl)}`)] : h('div.soft', 'No visible passes this week.'); }, 'ISS passes');
  into(light, async () => {
    const r = await getWeather(); let t = sky.dayTimes(sky.dayStart(Date.now(), state.tz), state.place.lat, state.place.lon), d = 'Today';
    if (t.sunset && t.sunset < Date.now()) { t = sky.dayTimes(sky.dayStart(Date.now(), state.tz, 1), state.place.lat, state.place.lon); d = 'Tomorrow'; }
    const s = t.sunset && sunsetOdds(r.v, t.sunset);
    return [h('div.big', clock(t.sunset)), h('div.soft', `Sunset · ${d}`), h('div.soft', `Golden from ${clock(t.goldenPm[0])}`), s ? h('div.soft', `Color: ${s[1]}`) : null];
  }, 'sun times');
}

function seg(base, cur, items) { return h('div.seg', items.map(([k, l]) => h('a' + (k === cur ? '.on' : ''), { href: `#${base}${k ? '/' + k : ''}` }, l))); }

function weatherPage(tab = '') {
  const box = h('div.stack');
  fill(view, seg('weather', tab, [['', 'Forecast'], ['radar', 'Radar'], ['satellite', 'Satellite'], ['lightning', 'Lightning']]), box);
  ({ '': forecast, radar, satellite: satPage, lightning })[tab]?.(box);
}

function forecast(box) {
  const warn = h('div'), main = h('div.stack', wait());
  fill(box, warn, main);
  data.warnings(state.place).then((r) => { if (warn.isConnected) fill(warn, warningCards(r.v)); }).catch(() => { /* outside the US */ });
  into(main, async () => {
    const r = await getWeather(), w = r.v, c = w.current, x = wx(c.weather_code, c.is_day), i0 = hourIndex(w, Date.now());
    const aq = await data.air(state.place).then((q) => q.v.us_aqi, () => null);
    const aqw = aq === null || aq === undefined ? '—' : `${Math.round(aq)} ${aq <= 50 ? 'Good' : aq <= 100 ? 'Moderate' : aq <= 150 ? 'Unhealthy for some' : aq <= 200 ? 'Unhealthy' : 'Very unhealthy'}`;
    const stat = (l, v) => h('div.stat', h('span', l), h('b', v));
    const lo = Math.min(...w.daily.temperature_2m_min), hi = Math.max(...w.daily.temperature_2m_max), rg = hi - lo || 1;
    return [card('cyan', null, null, h('div.row', h('span.emoji.xl', x.e), h('div', h('div.huge', deg(c.temperature_2m)), h('div.soft', `${x.t} · feels ${deg(c.apparent_temperature)}`))),
      h('div.stats', stat('Wind', `${Math.round(c.wind_speed_10m)} ${spd()} ${sky.compass(c.wind_direction_10m)}`), stat('Gusts', `${Math.round(c.wind_gusts_10m)} ${spd()}`), stat('Humidity', `${c.relative_humidity_2m}%`),
        stat('UV now', String(Math.round(c.uv_index ?? 0))), stat('Rain today', `${w.daily.precipitation_probability_max[0] ?? 0}%`), stat('Air', aqw))),
    card('cyan', 'Next 24 hours', 'cloud', chart(w, i0), h('div.hours', w.hourly.time.slice(i0, i0 + 24).map((t, k) => { const i = i0 + k; return h('div.hour', h('span', k ? fmt(t * 1000, { hour: 'numeric' }) : 'Now'), h('span.emoji', wx(w.hourly.weather_code[i], w.hourly.is_day[i]).e), h('b', deg(w.hourly.temperature_2m[i])), h('em', w.hourly.precipitation_probability[i] >= 10 ? `${w.hourly.precipitation_probability[i]}%` : '')); }))),
    card('blue', '7 days', 'calendar', w.daily.time.map((t, i) => h('div.day', h('b', i ? fmt(t * 1000 + 43200000, { weekday: 'short' }) : 'Today'), h('span.emoji', wx(w.daily.weather_code[i]).e), h('em', (w.daily.precipitation_probability_max[i] ?? 0) >= 10 ? `${w.daily.precipitation_probability_max[i]}%` : ''),
      h('span.soft', deg(w.daily.temperature_2m_min[i])), h('span.bar', h('i', { style: { left: `${(w.daily.temperature_2m_min[i] - lo) / rg * 100}%`, right: `${(hi - w.daily.temperature_2m_max[i]) / rg * 100}%` } })), h('span', deg(w.daily.temperature_2m_max[i]))))),
    asOf(r, 'Weather by Open-Meteo')];
  }, 'the forecast');
}

// Temperature line over rain-chance bars, 24 hours
function chart(w, i0) {
  const W = 360, H = 130, T = w.hourly.temperature_2m.slice(i0, i0 + 25), P = w.hourly.precipitation_probability.slice(i0, i0 + 25), n = T.length - 1;
  const lo = Math.min(...T) - 2, hi = Math.max(...T) + 2, X = (i) => 6 + i * (W - 12) / n, Y = (t) => 12 + (hi - t) / (hi - lo) * 78;
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': `Temperature from ${deg(Math.min(...T))} to ${deg(Math.max(...T))} over the next 24 hours` });
  P.forEach((p, i) => { if (p > 0) s.append(svg('rect', { x: X(i) - 5, y: 112 - p * 0.45, width: 10, height: p * 0.45, rx: 2, fill: 'var(--blue)', opacity: 0.45 })); });
  s.append(svg('polyline', { points: T.map((t, i) => `${X(i).toFixed(1)},${Y(t).toFixed(1)}`).join(' '), fill: 'none', stroke: 'var(--cyan)', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  const a = T.indexOf(Math.max(...T)), b = T.indexOf(Math.min(...T));
  for (const [i, dy] of [[a, -6], [b, 16]]) s.append(svg('circle', { cx: X(i), cy: Y(T[i]), r: 3.5, fill: 'var(--cyan)' }), svg('text', { x: Math.max(14, Math.min(W - 14, X(i))), y: Y(T[i]) + dy, 'text-anchor': 'middle', class: 'v' }, deg(T[i])));
  for (let i = 0; i <= n; i += 6) s.append(svg('text', { x: X(i), y: 127, 'text-anchor': i === 0 ? 'start' : i === n ? 'end' : 'middle' }, i ? fmt(w.hourly.time[i0 + i] * 1000, { hour: 'numeric' }) : 'Now'));
  return s;
}

// Dark radar map: NOAA NEXRAD tiles from Iowa State. The loop's older pictures only load when you press play.
function radar(box) {
  const map = h('div.map', wait('Loading the map…')), label = h('b.mono', 'Now'), play = h('button.btn', { disabled: true }, icon('play', 17), 'Play last 50 min'), modes = h('div.seg');
  fill(box, modes, map, h('div.row.ctl', play, label), h('div.legend', 'Light', h('i'), 'Heavy'), h('div.src', 'Radar: NOAA NEXRAD via Iowa State (US only) · Map: Esri, OpenStreetMap'));
  (async () => {
    let L, st = '';
    try { [L, st] = await Promise.all([data.mapLib(), data.point(state.place).then((r) => r.v.radar, () => '')]); } catch (e) { if (map.isConnected) fill(map, note('The map couldn’t load. Check your connection.', true)); return; }
    if (!map.isConnected) return;
    map.replaceChildren();
    const m = L.map(map, { attributionControl: false, zoomControl: false }).setView([state.place.lat, state.place.lon], 8), E = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/', I = 'https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/';
    const stamp = () => Math.floor(Date.now() / 300000), steps = [50, 40, 30, 20, 10, 0], url = (x) => `${I}nexrad-n0q-900913${x ? `-m${x}m` : ''}/{z}/{x}/{y}.png?t=${stamp()}`, frames = {};
    L.tileLayer(E + 'World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16 }).addTo(m);
    const add = (x) => { frames[x] = frames[x] || L.tileLayer(url(x), { opacity: 0, maxNativeZoom: 10, maxZoom: 14, zIndex: 5 }).addTo(m); return frames[x]; };
    const near = st ? L.tileLayer(`${I}ridge::${st}-N0B-0/{z}/{x}/{y}.png?t=${stamp()}`, { opacity: 0, maxNativeZoom: 12, maxZoom: 15, zIndex: 6 }) : null;
    L.tileLayer(E + 'World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16, pane: 'shadowPane' }).addTo(m);
    L.circleMarker([state.place.lat, state.place.lon], { radius: 6, color: '#fe01a2', weight: 2, fillOpacity: 0.9 }).addTo(m);
    let cur = 0, mode = 'all', timer = null;
    const show = () => { for (const [k, f] of Object.entries(frames)) f.setOpacity(mode === 'all' && +k === cur ? 0.8 : 0); if (near) near.setOpacity(mode === 'near' ? 0.85 : 0); label.textContent = mode === 'near' || !cur ? 'Now' : `${cur} min ago`; };
    const stop = () => { clearInterval(timer); timer = null; cur = 0; fill(play, icon('play', 17), 'Play last 50 min'); show(); };
    play.onclick = () => { if (timer) return stop(); steps.forEach(add); let i = -1; const go = () => { i = (i + 1) % (steps.length + 2); cur = steps[Math.min(i, steps.length - 1)]; show(); }; go(); timer = setInterval(go, 700); fill(play, icon('pause', 17), 'Stop'); };
    const pick = (k) => { mode = k; if (k === 'near') { stop(); near.addTo(m); } play.disabled = k === 'near'; fill(modes, [['all', 'All radars'], ...(near ? [['near', `${st} close-up`]] : [])].map(([q, l]) => h('button' + (q === mode ? '.on' : ''), { onclick: () => pick(q) }, l))); show(); };
    add(0); pick('all');
    const ro = new ResizeObserver(() => m.invalidateSize()); ro.observe(map);
    const again = setInterval(() => { for (const [k, f] of Object.entries(frames)) f.setUrl(url(+k)); }, 300000);
    cleanups.push(() => { clearInterval(timer); clearInterval(again); ro.disconnect(); m.remove(); });
  })();
}

function satPage(box) {
  const s = data.satellite(state.place), img = h('img.sat', { alt: 'Satellite picture', decoding: 'async' }), st = h('div.src'), loop = h('button.btn'), modes = h('div.seg');
  let view_ = 'color', moving = false;
  const draw = () => {
    const bust = Math.floor(Date.now() / 300000);
    st.textContent = moving ? 'Loading the loop…' : 'Loading…';
    img.onload = () => { st.textContent = `${s.name} · NOAA`; }; img.onerror = () => { st.textContent = 'NOAA didn’t send that picture. Try again in a minute.'; };
    img.src = `${s.views[view_][moving ? 1 : 0]}?t=${bust}`;
    fill(loop, icon(moving ? 'pause' : 'play', 17), moving ? 'Back to the still' : 'Play the loop (about 10 MB)');
    fill(modes, [['color', 'Color'], ['infrared', 'Infrared'], ['flashes', 'Lightning']].map(([k, l]) => h('button' + (k === view_ ? '.on' : ''), { onclick: () => { view_ = k; moving = false; draw(); } }, l)));
  };
  loop.onclick = () => { moving = !moving; draw(); };
  fill(box, modes, card('blue', null, null, img, h('div.row.ctl', loop), st)); draw();
}

function lightning(box) {
  const p = state.place, url = `https://map.blitzortung.org/#7/${p.lat.toFixed(2)}/${p.lon.toFixed(2)}`;
  fill(box, card('yellow', 'Live strikes', 'bolt', h('p.soft', 'Strikes show up within seconds on Blitzortung’s map, the same network lightningmaps.org uses. It opens on their site, which asks about cookies the first time.'),
    h('a.btn.main', { href: url, target: '_blank', rel: 'noopener noreferrer' }, icon('bolt', 17), 'Open the live map')),
  card('blue', 'Seen from space', 'cloud', h('p.soft', 'The satellite’s lightning view covers the last few minutes.'), h('a.btn', { href: '#weather/satellite' }, 'Open Satellite')));
}

function launchesPage(where = '') {
  const list = h('div.stack', wait());
  fill(view, seg('launches', where, [['', 'Vandenberg'], ['all', 'Everywhere']]), list);
  into(list, async () => {
    const r = await data.launches(where === 'all' ? 'all' : 'vsfb'), up = r.v.filter((L) => L.net > Date.now() - 3600000);
    return [...up.map((L, i) => {
      const [lab, glow] = L.lat ? sky.launchLight(L.net, L.lat, L.lon) : ['', false];
      return card('orange', null, null, h('div.row.top', L.img && i < 6 ? h('img.thumb', { src: L.img, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : null, h('div.grow', h('b.lt', L.mission || L.name), h('div.soft', `${L.rocket || ''}${L.who ? ' · ' + L.who : ''}`), h('div.soft', where === 'all' ? L.site : L.pad))),
        L.exact ? countdown(L.net) : null, h('div', L.exact ? `${dayName(L.net)} · ${clock(L.net)}` : `${fmt(L.net, L.precision === 'Day' ? { month: 'long', day: 'numeric' } : { month: 'long', year: 'numeric' })} · time not set`),
        h('div.chips', h('span.chip' + (L.status === 'Go' ? '.ok' : ''), L.statusName || L.status || '—'), L.exact && lab ? h('span.chip' + (glow ? '.hot' : ''), lab) : null),
        L.about ? h('details', h('summary', 'About this launch'), h('p.soft', L.about)) : null, i === 0 ? h('a.btn', { href: `https://www.youtube.com/results?search_query=${encodeURIComponent((L.mission || L.name) + ' launch live')}`, target: '_blank', rel: 'noopener noreferrer' }, icon('play', 17), 'Find the webcast') : null);
    }), up.length ? null : h('div.soft', 'Nothing on the schedule right now.'), asOf(r, 'Launch data by The Space Devs'), h('div.src', 'Times change often. Check again on launch day.')];
  }, 'launches');
}

function skyPage() {
  const iss = h('div', wait('Working out passes…')), sun = h('div', wait()), week = h('div', wait()), m = sky.moon(), p = state.place;
  const moonEl = () => { const s = svg('svg', { viewBox: '0 0 100 100', class: 'moon', role: 'img', 'aria-label': m.name }), k = Math.cos(2 * Math.PI * m.phase), wax = m.phase < 0.5, south = p.lat < 0;
    s.append(svg('circle', { cx: 50, cy: 50, r: 44, fill: '#1a1624' }), svg('path', { d: `M50 6A44 44 0 0 ${wax ? 1 : 0} 50 94A${Math.abs(44 * k)} 44 0 0 ${(k > 0) === wax ? 0 : 1} 50 6`, fill: '#e9e2f5', transform: south ? 'rotate(180 50 50)' : '' })); return s; };
  fill(view, card('yellow', 'ISS passes you can see', 'iss', iss), card('amber', 'Light today', 'sky', sun), card('lilac', 'Moon', 'moon', h('div.row', moonEl(), h('div', h('b', m.name), h('div.soft', `${m.lit}% lit`), h('div.soft', m.toFull < m.toNew ? `Full in about ${Math.round(m.toFull)} days` : `New in about ${Math.round(m.toNew)} days`)))), card('pink', 'Sunsets this week', 'sky', week));
  into(iss, async () => {
    const r = await getPasses();
    return r.v.length ? [...r.v.slice(0, 8).map((q, i) => h('div.pass', h('div', h('b', `${dayName(q.start)} ${clock(q.start)}`), h('div.soft', `${sky.compass(q.startAz)} → ${sky.compass(q.endAz)} · ${Math.max(1, Math.round((q.end - q.start) / 60000))} min`)), h('div.right', h('b', deg(q.maxEl)), h('span.soft', q.mag < -3 ? 'Very bright' : q.mag < -0.8 ? 'Bright' : 'Dimmer')))), h('div.src', 'Height is above the horizon: 90° is straight up. Worked out on your phone from CelesTrak orbit data; times can shift by a minute or so after a few days.')] : h('div.soft', 'None in the next 7 days.');
  }, 'ISS passes');
  into(sun, async () => {
    await getWeather(); const t = sky.dayTimes(sky.dayStart(Date.now(), state.tz), p.lat, p.lon), li = (a, b) => h('div.kv', h('span', a), h('b', b));
    return [li('Blue hour (morning)', span(t.blueAm)), li('Sunrise', t.sunrise ? `${clock(t.sunrise)} · ${sky.compass(t.sunriseAz)}` : '—'), li('Golden hour (morning)', span(t.goldenAm)), li('Golden hour (evening)', span(t.goldenPm)), li('Sunset', t.sunset ? `${clock(t.sunset)} · ${sky.compass(t.sunsetAz)} ${deg(t.sunsetAz)}` : '—'), li('Blue hour (evening)', span(t.bluePm)), li('Daylight', t.length ? `${Math.floor(t.length / 3600000)}h ${Math.round(t.length % 3600000 / 60000)}m` : '—')];
  }, 'sun times');
  into(week, async () => {
    const w = (await getWeather()).v;
    return [...Array.from({ length: 7 }, (_, i) => { const t = sky.dayTimes(sky.dayStart(Date.now(), state.tz, i), p.lat, p.lon); if (!t.sunset) return null; const s = sunsetOdds(w, t.sunset); return h('div.pass', h('div', h('b', dayName(t.sunset)), h('div.soft', clock(t.sunset))), s ? h('div.right', h('b', s[1]), h('span.meter', h('i', { style: { width: `${s[0]}%` } }))) : null); }), h('div.src', 'Color is my estimate from the cloud forecast, not a promise.')];
  }, 'sunsets');
}

function more() {
  const unit = (k, l) => h('button' + (state.units === k ? '.on' : ''), { onclick: () => { state.units = k; store.set('units', k); render(); } }, l);
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  fill(view, card('magenta', 'Place', 'pin', h('b', state.place.name), placePicker()), card('cyan', 'Units', 'cloud', h('div.seg', unit('f', '°F · mph'), unit('c', '°C · km/h'))),
    h('div.sub', 'On your computer'), lockedGrid(), h('div.locks.one', h('button.lock', { onclick: () => toast('Live planes are next') }, icon('plane'), h('span', 'Planes'), h('em', icon('lock', 11), 'Coming later'))),
    app ? null : card('violet', 'Put it on your home screen', 'home', h('ol', h('li', 'Open this page in Safari.'), h('li', 'Tap Share, then Add to Home Screen.'), h('li', 'Tap Add, then open Pluton from its icon.'))),
    card('white', 'About', 'star', h('p.soft', 'Pluton Lite shows live public data. It has no account and keeps no records about you. Your place is saved on this phone and sent only to the weather, radar and map services to look up what’s there. Live Cams plays each camera straight from whoever runs it. The Synth runs on the phone itself, and what you save in it stays here.'),
      h('div.row.wrap', h('button.btn', { onclick: () => { data.store.clearCache(); toast('Fetching everything again'); render(); } }, icon('refresh', 17), 'Refresh everything')), h('div.src', `Version ${VERSION} · KromaKore`),
      h('div.src', 'Open-Meteo · National Weather Service · NOAA · Iowa State · The Space Devs · CelesTrak · Esri · each camera’s owner is named beside it')));
}

function placePicker() {
  const q = h('input', { type: 'search', placeholder: 'City or ZIP code', enterkeyhint: 'search', autocomplete: 'off', 'aria-label': 'City or ZIP code' }), out = h('div.found'), gps = h('button.btn.main', { type: 'button', onclick: locate }, icon('pin', 17), 'Use my location');
  const choose = (p) => { state.place = { name: p.name, lat: +(+p.lat).toFixed(3), lon: +(+p.lon).toFixed(3) }; store.set('place', state.place); toast(`Showing ${p.name}`); if (location.hash === '#now' || !location.hash) render(); else location.hash = '#now'; };
  function locate() {
    if (!navigator.geolocation) return toast('This phone won’t share a location here');
    gps.disabled = true;
    navigator.geolocation.getCurrentPosition(async ({ coords: c }) => { const p = { lat: +c.latitude.toFixed(3), lon: +c.longitude.toFixed(3) }; p.name = await data.point(p).then((r) => r.v.name, () => null) || 'My location'; choose(p); },
      (e) => { gps.disabled = false; toast(e.code === 1 ? 'Location is off for this app. Search instead.' : 'Couldn’t find you. Search instead.'); }, { timeout: 15000, maximumAge: 600000 });
  }
  const go = async () => { if (q.value.trim().length < 2) return; fill(out, wait('Searching…')); try { const r = await data.findPlace(q.value.trim()); fill(out, r.length ? r.map((p) => h('button.pick', { type: 'button', onclick: () => choose(p) }, p.name)) : note('No place by that name.')); } catch (e) { fill(out, note('Couldn’t search right now.', true)); } };
  return h('form.picker', { onsubmit: (e) => { e.preventDefault(); q.blur(); go(); } }, gps, h('div.row', q, h('button.btn', { type: 'submit' }, 'Search')), out);
}

function welcome() {
  nav.hidden = true;
  fill(head, h('h1', 'Pluton Lite'));
  fill(view, h('div.hello', h('img.mark', { src: 'img/icon-180.png', alt: '', width: 84, height: 84 }), h('h2', 'Where are you?'), h('p.soft', 'For your weather, radar, launches and sky. It’s saved only on this phone.')), card('magenta', null, null, placePicker()));
}

// ------------------------------------------------------------ router
const PAGES = { now: ['Today', 'home', 'magenta', now], weather: ['Weather', 'cloud', 'cyan', weatherPage], launches: ['Launches', 'rocket', 'orange', launchesPage], sky: ['Sky', 'sky', 'yellow', skyPage], more: ['More', 'more', 'violet', more] };
let shown = 0;
function render() {
  ticks = []; cleanups.forEach((f) => f()); cleanups = []; shown = Date.now();
  if (!state.place) return welcome();
  const [k, sub] = location.hash.slice(1).split('/'), key = PAGES[k] ? k : 'now', [title, , c, page] = PAGES[key];
  nav.hidden = false; document.body.dataset.c = c;
  fill(head, h('h1', title), h('a.place', { href: '#more' }, icon('pin', 14), state.place.name));
  const links = Object.entries(PAGES).map(([q, [l, i, col]]) => h('a' + (q === key ? '.on' : ''), { href: `#${q}`, 'data-c': col, 'aria-current': q === key ? 'page' : null }, icon(i), h('span', l)));
  links.splice(-1, 0, h('a', { href: 'cams.html', 'data-c': 'teal' }, icon('webcam'), h('span', 'Cams')), h('a', { href: 'synth.html', 'data-c': 'orange' }, icon('synth'), h('span', 'Synth')));   // pages of their own, see cams.html and synth.html
  fill(nav, links);
  scrollTo(0, 0);
  page(sub);
}
addEventListener('hashchange', render);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - shown > 600000 && document.activeElement?.tagName !== 'INPUT') render(); });
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* works without it */ });
