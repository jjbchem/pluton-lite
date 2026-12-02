// Sun, moon and ISS maths, worked out on the phone. The sun and moon parts are a port of Pluton's app/sky.py
// (NOAA solar position). ISS passes use the SGP4 orbit model (satellite.js) with fresh orbit data from CelesTrak.
const R = Math.PI / 180, D = 180 / Math.PI;
const jd = (ms) => ms / 86400000 + 2440587.5;
const mod = (a, n) => ((a % n) + n) % n;

// Sun elevation and compass direction in degrees at a moment (ms) and place.
export function sunPos(ms, lat, lon) {
  const jc = (jd(ms) - 2451545) / 36525;
  const L = mod(280.46646 + jc * (36000.76983 + jc * 0.0003032), 360);
  const M = (357.52911 + jc * (35999.05029 - 0.0001537 * jc)) * R;
  const ecc = 0.016708634 - jc * (0.000042037 + 0.0000001267 * jc);
  const C = Math.sin(M) * (1.914602 - jc * (0.004817 + 0.000014 * jc)) + Math.sin(2 * M) * (0.019993 - 0.000101 * jc) + Math.sin(3 * M) * 0.000289;
  const om = (125.04 - 1934.136 * jc) * R;
  const lam = (L + C - 0.00569 - 0.00478 * Math.sin(om)) * R;
  const ob = (23 + (26 + (21.448 - jc * (46.815 + jc * (0.00059 - jc * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om)) * R;
  const dec = Math.asin(Math.sin(ob) * Math.sin(lam));
  const y = Math.tan(ob / 2) ** 2, l = L * R;
  const eq = 4 * D * (y * Math.sin(2 * l) - 2 * ecc * Math.sin(M) + 4 * ecc * y * Math.sin(M) * Math.cos(2 * l) - 0.5 * y * y * Math.sin(4 * l) - 1.25 * ecc * ecc * Math.sin(2 * M));
  const ha = (mod(mod(ms / 60000, 1440) + eq + 4 * lon, 1440) / 4 - 180) * R, p = lat * R;
  const cz = Math.max(-1, Math.min(1, Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(ha)));
  const el = 90 - Math.acos(cz) * D;
  const az = mod(Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(p) - Math.tan(dec) * Math.cos(p)) * D + 180, 360);
  return { el, az };
}

// Offset (ms) of a time zone at a moment, and the moment a calendar day starts there.
export function tzOffset(ms, tz) {
  const f = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(ms).map((x) => [x.type, x.value]));
  return Date.UTC(+f.year, f.month - 1, +f.day, +f.hour, +f.minute, +f.second) - Math.floor(ms / 1000) * 1000;
}
export function dayStart(ms, tz, plus = 0) {
  const loc = new Date(ms + tzOffset(ms, tz));
  const utc = Date.UTC(loc.getUTCFullYear(), loc.getUTCMonth(), loc.getUTCDate() + plus);
  return utc - tzOffset(utc - tzOffset(utc, tz), tz);
}

// Sun times for the local day that starts at `start` (ms). Each is a moment in ms, or null.
export function dayTimes(start, lat, lon) {
  const s = [];
  for (let m = 0; m <= 1440; m += 2) { const t = start + m * 60000, p = sunPos(t, lat, lon); s.push([t, p.el, p.az]); }
  const cross = (lev, up) => {
    for (let i = 1; i < s.length; i++) {
      const [t0, a, z0] = s[i - 1], [t1, b, z1] = s[i];
      if (up ? a < lev && b >= lev : a >= lev && b < lev) { const f = (lev - a) / (b - a); return { t: t0 + (t1 - t0) * f, az: z0 + (z1 - z0) * f }; }
    }
    return null;
  };
  const T = (x) => (x ? x.t : null);
  const rise = cross(-0.833, true), set = cross(-0.833, false);
  return { sunrise: T(rise), sunset: T(set), sunsetAz: set && set.az, sunriseAz: rise && rise.az,
    goldenAm: [T(rise), T(cross(6, true))], goldenPm: [T(cross(6, false)), T(set)],
    blueAm: [T(cross(-6, true)), T(cross(-4, true))], bluePm: [T(cross(-4, false)), T(cross(-6, false))],
    length: rise && set ? set.t - rise.t : null };
}

export const compass = (az) => ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.floor(mod(az, 360) / 22.5 + 0.5) % 16];

export function moon(ms = Date.now()) {
  const syn = 29.530588853, age = mod(jd(ms) - 2451550.1, syn), f = age / syn;
  const names = [[1.84566, 'New moon'], [5.53699, 'Waxing crescent'], [9.22831, 'First quarter'], [12.91963, 'Waxing gibbous'], [16.61096, 'Full moon'],
    [20.30228, 'Waning gibbous'], [23.99361, 'Last quarter'], [27.68493, 'Waning crescent'], [99, 'New moon']];
  return { phase: f, lit: Math.round((1 - Math.cos(2 * Math.PI * f)) / 2 * 100), name: names.find(([l]) => age < l)[1], toFull: mod(syn / 2 - age, syn), toNew: syn - age };
}

// How the sky will look at liftoff from a pad.
export function launchLight(ms, lat, lon) {
  const { el, az } = sunPos(ms, lat, lon), pm = az > 180;
  if (el > 3) return ['Daylight', false];
  if (el > -1) return [pm ? 'At sunset' : 'At sunrise', true];
  if (el > -12) return [pm ? 'Twilight: jellyfish likely' : 'Dawn twilight: jellyfish likely', true];
  if (el > -18) return [pm ? 'Late twilight: plume may glow' : 'Early dawn: plume may glow', true];
  return ['Night', false];
}

// Chance of a colourful sunset from cloud layers (percent) and rain chance. An estimate, not a forecast product.
export function sunsetScore(low, mid, high, rain) {
  const canvas = Math.max(mid || 0, high || 0);
  let s = canvas < 10 ? 35 : 25 + 60 * (1 - Math.abs(canvas - 50) / 50);
  s -= 0.5 * (low || 0) + 0.3 * Math.max(0, (rain || 0) - 20);
  if ((low || 0) > 85) s = Math.min(s, 10);
  s = Math.round(Math.max(0, Math.min(100, s)));
  return [s, s >= 70 ? 'Epic chance' : s >= 50 ? 'Good' : s >= 30 ? 'Fair' : 'Poor'];
}

// Sun direction in the same frame satellite.js uses (unit vector).
function sunEci(ms) {
  const n = jd(ms) - 2451545, g = (357.528 + 0.9856003 * n) * R;
  const lam = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = 23.439 * R;
  return { x: Math.cos(lam), y: Math.cos(e) * Math.sin(lam), z: Math.sin(e) * Math.sin(lam) };
}

// Passes you can see: ISS above 10 degrees and in sunlight, sky dark enough. sat = the satellite.js library.
export function issPasses(sat, l1, l2, lat, lon, from = Date.now(), days = 7) {
  const rec = sat.twoline2satrec(l1, l2), obs = { latitude: lat * R, longitude: lon * R, height: 0 };
  const look = (ms) => {
    const d = new Date(ms), pv = sat.propagate(rec, d), p = pv && pv.position;
    if (!p) return null;
    const a = sat.ecfToLookAngles(obs, sat.eciToEcf(p, sat.gstime(d)));
    return { p, el: a.elevation * D, az: mod(a.azimuth * D, 360), range: a.rangeSat };
  };
  const seen = (ms, k) => {
    if (!k || k.el < 10) return false;
    const s = sunEci(ms), dot = k.p.x * s.x + k.p.y * s.y + k.p.z * s.z;
    const off = Math.hypot(k.p.x - dot * s.x, k.p.y - dot * s.y, k.p.z - dot * s.z);
    return dot > 0 || off > 6371;       // outside the Earth's shadow
  };
  // Brightness: -1.8 at 1000 km, half lit
  const mag = (ms, k) => {
    const ph = Math.acos(Math.max(-1, Math.min(1, -Math.cos(sunAngle(ms, k, lat, lon)))));
    return -1.8 + 5 * Math.log10(k.range / 1000) - 2.5 * Math.log10(Math.max(1e-3, Math.sin(ph) + (Math.PI - ph) * Math.cos(ph)));
  };
  const out = [];
  let cur = null;
  for (let t = from; t < from + days * 86400000;) {
    const k = look(t);
    if (!k) break;
    const ok = k.el >= 10 && sunPos(t, lat, lon).el < -5 && seen(t, k);
    if (ok) {
      const m = mag(t, k);
      if (!cur) cur = { start: t, startAz: k.az, startEl: k.el, max: t, maxEl: k.el, maxAz: k.az, mag: m };
      if (k.el > cur.maxEl) Object.assign(cur, { max: t, maxEl: k.el, maxAz: k.az });
      cur.mag = Math.min(cur.mag, m);
      Object.assign(cur, { end: t, endAz: k.az, endEl: k.el });
    } else if (cur) { if (cur.end - cur.start >= 60000) out.push(cur); cur = null; }
    t += k.el < -25 ? 120000 : k.el < 5 ? 20000 : 5000;
  }
  if (cur && cur.end - cur.start >= 60000) out.push(cur);
  return out;
}
// Angle at the observer between the ISS and the sun (radians).
function sunAngle(ms, k, lat, lon) {
  const s = sunPos(ms, lat, lon), a = k.el * R, b = s.el * R;
  return Math.acos(Math.max(-1, Math.min(1, Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos((k.az - s.az) * R))));
}
