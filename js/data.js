// Live data, straight from public services to the phone. Everything is kept in this browser's storage so the app opens
// fast, works for a while offline, and doesn't ask the free services more often than they allow.
const PRE = 'plite.';
export const store = {
  get(k, d = null) { try { const v = JSON.parse(localStorage.getItem(PRE + k)); return v ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(PRE + k, JSON.stringify(v)); } catch (e) { /* full or private */ } },
  clearCache() { for (const k of Object.keys(localStorage)) if (k.startsWith(PRE + 'c.')) localStorage.removeItem(k); },
};

async function json(url, ms = 15000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal, referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return /json/.test(r.headers.get('content-type') || '') ? r.json() : r.text();
  } finally { clearTimeout(t); }
}

// {v, at, stale}: fresh enough from storage, else fetched; if that fails, the old copy marked stale.
const going = {};
async function cached(key, maxAge, fetcher) {
  const old = store.get('c.' + key);
  if (old && Date.now() - old.at < maxAge) return { ...old, stale: false };
  going[key] = going[key] || fetcher().then((v) => { const n = { v, at: Date.now() }; store.set('c.' + key, n); return { ...n, stale: false }; }).finally(() => { delete going[key]; });
  try { return await going[key]; } catch (e) { if (old) return { ...old, stale: true }; throw e; }
}
const at = (p) => `${p.lat.toFixed(3)},${p.lon.toFixed(3)}`;
const MIN = 60000, HOUR = 3600000;

export function weather(p, units) {
  const u = units === 'c' ? '' : '&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch';
  return cached(`wx.${at(p)}.${units}`, 10 * MIN, () => json(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}`
    + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,is_day,precipitation,uv_index'
    + '&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,is_day,cloud_cover_low,cloud_cover_mid,cloud_cover_high,relative_humidity_2m'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,uv_index_max,wind_gusts_10m_max'
    + `&minutely_15=precipitation&forecast_minutely_15=12&forecast_days=7&timezone=auto&timeformat=unixtime${u}`));
}
export const air = (p) => cached(`aq.${at(p)}`, 30 * MIN, async () => (await json(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${p.lat}&longitude=${p.lon}&current=us_aqi`)).current);

// National Weather Service (US only): warnings, and which radar covers the place
export const warnings = (p) => cached(`nws.${at(p)}`, 5 * MIN, async () => ((await json(`https://api.weather.gov/alerts/active?point=${at(p)}`)).features || []).map((f) => {
  const a = f.properties; return { event: a.event, severity: a.severity, ends: a.ends || a.expires, headline: a.headline, text: (a.description || '').slice(0, 2500), todo: (a.instruction || '').slice(0, 1200) };
}));
export const point = (p) => cached(`pt.${at(p)}`, 30 * 24 * HOUR, async () => {
  const q = (await json(`https://api.weather.gov/points/${at(p)}`)).properties, c = (q.relativeLocation || {}).properties;
  return { radar: (q.radarStation || '').replace(/^K(?=[A-Z]{3}$)/, ''), name: c ? `${c.city}, ${c.state}` : null };
});

export const findPlace = async (q) => ((await json(`https://geocoding-api.open-meteo.com/v1/search?count=6&name=${encodeURIComponent(q)}`)).results || [])
  .map((r) => ({ name: [r.name, r.country_code === 'US' ? r.admin1 : r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));

// Launch Library 2 allows 15 requests an hour per connection, so each list is kept for an hour.
export const launches = (where) => cached(`ll.${where}`, HOUR, async () => ((await json('https://ll.thespacedevs.com/2.3.0/launches/upcoming/?hide_recent_previous=true&limit=15'
  + (where === 'vsfb' ? '&location__ids=11' : ''))).results || []).map((L) => ({
  id: L.id, name: L.name, net: Date.parse(L.net), exact: ['Second', 'Minute', 'Hour'].includes((L.net_precision || {}).name), precision: (L.net_precision || {}).name,
  status: (L.status || {}).abbrev, statusName: (L.status || {}).name, who: (L.launch_service_provider || {}).name,
  rocket: ((L.rocket || {}).configuration || {}).full_name, mission: (L.mission || {}).name, about: (L.mission || {}).description,
  pad: (L.pad || {}).name, site: ((L.pad || {}).location || {}).name, lat: +(L.pad || {}).latitude, lon: +(L.pad || {}).longitude,
  img: (L.image || {}).thumbnail_url || null, credit: (L.image || {}).credit || null })));

// ISS orbit. CelesTrak asks for at most one download every couple of hours; the orbit stays good for days.
export const issOrbit = () => cached('iss', 12 * HOUR, async () => {
  let lines;
  try { lines = (await json('https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE')).split(/\r?\n/); }
  catch (e) { const r = await json('https://api.wheretheiss.at/v1/satellites/25544/tles'); lines = [r.line1, r.line2]; }
  const l1 = lines.find((x) => x.startsWith('1 25544')), l2 = lines.find((x) => x.startsWith('2 25544'));
  if (!l1 || !l2) throw new Error('no orbit data');
  return [l1.trim(), l2.trim()];
});

// NOAA GOES satellite pictures for a place (GOES-18 for the western US, GOES-19 for the rest)
export function satellite(p) {
  const S = 'https://cdn.star.nesdis.noaa.gov/';
  const sec = p.lon < -103 && p.lat >= 30 ? (p.lat < 42.5 ? ['psw', 'PSW', 'Pacific Southwest'] : ['pnw', 'PNW', 'Pacific Northwest']) : null;
  if (sec) {
    const b = `${S}GOES18/ABI/SECTOR/${sec[0]}/`, g = `${S}GOES18/GLM/SECTOR/${sec[0]}/EXTENT3/`;
    return { name: `GOES-18 · ${sec[2]}`, views: { color: [`${b}GEOCOLOR/1200x1200.jpg`, `${b}GEOCOLOR/GOES18-${sec[1]}-GEOCOLOR-600x600.gif`],
      infrared: [`${b}13/1200x1200.jpg`, `${b}13/GOES18-${sec[1]}-13-600x600.gif`], flashes: [`${g}1200x1200.jpg`, `${g}GOES18-${sec[1]}-EXTENT3-600x600.gif`] } };
  }
  const b = `${S}GOES19/ABI/CONUS/`, g = `${S}GOES19/GLM/CONUS/EXTENT3/`;
  return { name: 'GOES-19 · United States', views: { color: [`${b}GEOCOLOR/1250x750.jpg`, `${b}GEOCOLOR/GOES19-CONUS-GEOCOLOR-625x375.gif`],
    infrared: [`${b}13/1250x750.jpg`, `${b}13/GOES19-CONUS-13-625x375.gif`], flashes: [`${g}1250x750.jpg`, `${g}GOES19-CONUS-EXTENT3-625x375.gif`] } };
}

// Outside libraries: fixed versions, and the browser refuses them if a single byte changed (integrity).
const loaded = {};
function lib(src, integrity, name) {
  if (window[name]) return Promise.resolve(window[name]);
  loaded[src] = loaded[src] || new Promise((res, rej) => {
    const s = Object.assign(document.createElement('script'), { src, integrity, crossOrigin: 'anonymous' });
    s.onload = () => res(window[name]); s.onerror = () => { delete loaded[src]; s.remove(); rej(new Error('Couldn’t load the map or orbit tools')); };
    document.head.append(s);
  });
  return loaded[src];
}
export const orbitLib = () => lib('https://cdn.jsdelivr.net/npm/satellite.js@5.0.0/dist/satellite.min.js', 'sha384-e6V1JVpc+kVNTxT0gEOla7yL4c92Romsw7itPoipfzHbEjzUwPhTv6oeVDMHHzqT', 'satellite');
export function mapLib() {
  const css = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
  if (!document.querySelector(`link[href="${css}"]`)) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: css, integrity: 'sha384-c6Rcwz4e4CITMbu/NBmnNS8yN2sC3cUElMEMfP3vqqKFp7GOYaaBBCqmaWBjmkjb', crossOrigin: 'anonymous' }));
  return lib('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', 'sha384-NElt3Op+9NBMCYaef5HxeJmU4Xeard/Lku8ek6hoPTvYkQPh3zLIrJP7KiRocsxO', 'L');
}
