// The spectrogram you can move around in, shared by the live one (Synth) and the file analyzer.
// Only what's on screen is worked out, one column per screen pixel, by a few workers. Columns sit on a fixed grid in time, so moving
// keeps the ones already done. While a new zoom level is being worked out, the old picture is stretched underneath it.
import { h, clear, seg, toast, saveFile } from '../ui.js';
import { PALETTES, palette } from './palettes.js';
import { WINDOWS, SIZES, hzAt, placeOf, reach, Ring } from './fftview.js';

const NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), minus = (s) => String(s).replace('-', '−');
export const clockOf = (s, step = 1) => { const d = step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3; s = +Math.max(0, s).toFixed(d); const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(d).padStart(d ? 3 + d : 2, '0')}`; };
const hzText = (hz) => (hz < 1000 ? `${hz.toFixed(hz < 100 ? 1 : 0)} Hz` : `${(hz / 1000).toFixed(2)} kHz`), noteOf = (hz) => { const m = 69 + 12 * Math.log2(hz / 440), n = Math.round(m), c = Math.round((m - n) * 100); return `${NOTES[((n % 12) + 12) % 12]}${Math.floor(n / 12) - 1}${Math.abs(c) > 4 ? ` ${c > 0 ? '+' : '−'}${Math.abs(c)}` : ''}`; };
const STYLES = [['crisp', 'Crisp'], ['soft', 'Soft'], ['lines', 'Lines']];
export const LOOK = { gain: 0, range: 80, size: 0, style: 'crisp', win: 0, scale: 'notes', pal: 'Heat' };
const KEEP = 300, LEAST = 0.005, THIN = 1 / 400;   // seconds of live sound kept; the closest zoom in time and pitch

export function specview({ live = false, cfg, keep, name, head = null, seek = null, play = null, home = null, moved: onMove = () => {} }) {
  for (const k in LOOK) if (cfg[k] === undefined) cfg[k] = LOOK[k]; if (cfg.size && !SIZES.includes(cfg.size)) cfg.size = 0; if (!WINDOWS[cfg.win]) cfg.win = 0; if (!STYLES.some((x) => x[0] === cfg.style)) cfg.style = 'crisp'; delete cfg.sharp;
  const cv = h('canvas.sv-view', { tabindex: '0', role: 'img', 'aria-label': 'Spectrogram. Arrow keys move, plus and minus zoom time, Shift with plus and minus zooms pitch, 0 shows everything' + (play ? ', Space plays' : '') }), map = h('canvas.sv-map', { 'aria-label': 'Everything there is. Drag to move', title: live ? 'The last five minutes. Drag to look back' : 'The whole file. Drag to move around' }), g = cv.getContext('2d');
  const say = h('span.mono.sv-say'), busy = h('span.led.off', { title: 'Yellow while it draws the detail' });
  let W = 0, H = 0, dpr = 1, V = null, rate = 48000, dur = 0, alive = true, layers = [], cur = null, nextId = 1, at = null, wantAuto = false, chan = 'x', wave = null, waveN = 0, span0 = 10;
  let end = 0, edge = 0, heard = 0, running = false, follow = live, raf = 0, dirty = true;   // live: samples so far, the time at the right-hand side
  const small = () => W < 560, box = () => ({ l: small() ? 40 : 52, r: small() ? 12 : 104, t: 10, b: 28 }), plot = () => { const { l, r, t, b } = box(); return { l, t, w: W - l - r, h: H - t - b }; };
  const first = () => (live ? Math.max(0, end / rate - KEEP) : 0), last = () => (live ? edge : dur), homeU = () => (home && home[cfg.scale] ? home[cfg.scale].map((hz) => clamp(placeOf(cfg.scale, rate, hz), 0, 1)) : [0, 1]);

  // ---------------------------------------------------------- workers: each gets the sound once, then columns to work out
  let pool = [];
  function hire(n, msg) { fire(); pool = Array.from({ length: n }, () => { const w = new Worker(new URL('./fftview_worker.js', import.meta.url), { type: 'module' }), o = { w, out: 0 }; w.onmessage = (e) => { o.out--; got(e.data); }; w.onerror = () => toast('The spectrogram couldn’t draw. Pluton may have just updated: reload the page.', 'err'); w.postMessage(msg); return o; }); }
  const fire = () => { pool.forEach((o) => o.w.terminate()); pool = []; };
  function pump() {
    if (!cur || !pool.length || !V) return; const L = cur, a = Math.max(0, Math.floor(V.t0 / L.cd)), z = Math.min(Math.ceil((V.t0 + V.dt) / L.cd) + (live ? 0 : 40), Math.floor((live ? ready() : dur) / L.cd - (live ? 1 : 0)) + (live ? 1 : 1)), old = Math.ceil(first() / L.cd), jobs = [];
    let free = pool.reduce((s, o) => s + Math.max(0, 2 - o.out), 0); if (!free) return; const need = (c) => { const s = c % L.cap; return L.ask[s] !== c; }, bite = 8, from = Math.floor(Math.max(a, old) / bite), to = Math.floor((z - 1) / bite);
    const take = (b) => { let c = Math.max(b * bite, a, old); const e = Math.min((b + 1) * bite, z); while (c < e && free > jobs.length) { if (!need(c)) { c++; continue; } let n = 1; while (c + n < e && need(c + n) && (c + n) % L.cap) n++; jobs.push([c, n]); c += n; } };
    if (follow && live) for (let b = to; b >= from && jobs.length < free; b--) take(b); else for (const s of [0, 4, 2, 6, 1, 3, 5, 7]) for (let b = from + ((s - from % 8) + 8) % 8; b <= to && jobs.length < free; b += 8) take(b);   // spread out first, so the whole view appears at once
    for (const [c, n] of jobs) { for (let i = 0; i < n; i++) L.ask[(c + i) % L.cap] = c + i; const o = pool.reduce((p, q) => (q.out < p.out ? q : p)); o.out++; o.w.postMessage({ layer: L.id, key: L.key, job: L.job, c, n }); }
    const waiting = jobs.length || pool.some((o) => o.out); busy.className = 'led ' + (waiting && !(live && follow) ? 'y' : 'g');
  }
  const ready = () => end / rate - reach(cfg.size, rate);
  function got(d) {
    if (!alive) return; const L = layers.find((x) => x.id === d.layer); if (L) {
      let from = -1; const slot = d.c % L.cap; for (let i = 0; i < d.n; i++) { const s = slot + i; if (L.ask[s] !== d.c + i) continue; if (L.have[s] === -1) L.count++; L.have[s] = d.c + i; L.db.set(d.db.subarray(i * L.H, (i + 1) * L.H), s * L.H); if (from < 0) from = i; }
      if (from >= 0) { ink(L, slot, d.n); dirty = true; }
      if (L === cur) { if (wantAuto && L.count > L.cap * 0.14) auto(); if (layers.length > 1 && full(L)) layers = layers.filter((x) => x === L || x.base); if (!live && !layers.some((x) => x.base) && V.t0 <= 0 && V.dt >= dur * 0.999 && V.du >= 0.999 && full(L)) L.base = true; }
    } pump(); draw();
  }
  const full = (L) => { const a = Math.max(0, Math.ceil(first() / L.cd), Math.floor(V.t0 / L.cd)), z = Math.floor(Math.min((V.t0 + V.dt), live ? ready() : dur) / L.cd); for (let c = a; c < z; c++) if (L.have[c % L.cap] !== c) return false; return true; };
  let pal32 = null, palName = '', outline = null, font = ''; const topDb = () => -20 - cfg.gain;
  function ink(L, s0, n) {   // loudness to colour. Gain, range and colours only touch this step
    if (palName !== cfg.pal) { palName = cfg.pal; const b = new Uint8ClampedArray(1024), f = palette(cfg.pal)[1]; for (let i = 0; i < 256; i++) { const [r, gg, bl] = f(i / 255); b.set([r, gg, bl, 255], i * 4); } pal32 = new Uint32Array(b.buffer); }
    const im = L.x.createImageData(n, L.H), o = new Uint32Array(im.data.buffer), k = 255 / cfg.range, lo = topDb() - cfg.range; for (let i = 0; i < n; i++) { const p = (s0 + i) * L.H, on = L.have[s0 + i] >= 0; for (let y = 0; y < L.H; y++) { const v = on ? (L.db[p + y] - lo) * k : 0; o[y * n + i] = pal32[v <= 0 ? 0 : v >= 255 ? 255 : v | 0]; } } L.x.putImageData(im, s0, 0);
  }
  const recolour = () => { for (const L of layers) ink(L, 0, L.cap); draw(true); };
  function auto() { wantAuto = false; const L = cur, s = []; if (!L) return; for (let c = 0; c < L.cap; c++) if (L.have[c] >= 0) for (let y = c % 7; y < L.H; y += 7) if (L.db[c * L.H + y] > -190) s.push(L.db[c * L.H + y]); if (s.length) { s.sort((a, b) => a - b); cfg.gain = clamp(Math.round(-20 - s[Math.floor(s.length * 0.998)] + (cfg.style === 'lines' ? 6 : 0)), -20, 80); cfg.range = clamp(Math.round((topDb() - s[Math.floor(s.length * 0.2)]) / 5) * 5, 50, 110); gainEl.sync(); rangeEl.sync(); keep(); } recolour(); }

  // ---------------------------------------------------------- which columns: a layer is one zoom level
  let layT = 0;
  function layer(now) {   // called after every change of view; a new layer only when the zoom or the settings changed
    clearTimeout(layT); if (!V || !W || !pool.length) return; const p = plot(), wide = Math.max(8, Math.round(p.w * dpr)), high = Math.max(8, Math.round(p.h * dpr)), cd = Math.max(V.dt / wide, live && follow && running ? 1 / 240 : 0);
    const job = { size: cfg.size, style: cfg.style, win: cfg.win, scale: cfg.scale, u0: V.u0, u1: V.u0 + V.du, H: high, cd }, key = JSON.stringify([job, chan]); if (cur && cur.key === key) { pump(); return; }
    if (!now) { layT = setTimeout(() => layer(true), 70); return; }
    const cap = Math.ceil(V.dt / cd) + 64, c = h('canvas', { width: cap, height: high }), L = { id: nextId++, key, job, cd, H: high, cap, u0: V.u0, u1: V.u0 + V.du, scale: cfg.scale, c, x: c.getContext('2d'), db: new Float32Array(cap * high), have: new Float64Array(cap).fill(-1), ask: new Float64Array(cap).fill(-1), count: 0 };
    const under = cur && cur.scale === cfg.scale && cur.count > cur.cap * 0.3 ? cur : layers.filter((x) => !x.base && x !== cur).pop(); layers = layers.filter((x) => x.base && x.scale === cfg.scale && x !== under); if (under && under.scale === cfg.scale) layers.push(under); layers.push(L); cur = L; pump(); draw();
  }
  const fresh = () => { layers.forEach((x) => { x.base = false; }); layer(true); };

  // ---------------------------------------------------------- drawing
  const steps = (span, n, list) => list.find((s) => span / s <= n) || list[list.length - 1];
  function blit(L, p) {   // in real screen pixels, so one column is one pixel and nothing is smeared
    const k = p.w * dpr / V.dt, px = L.cd * k, native = Math.abs(px - 1) < 1e-6, x0 = Math.round(p.l * dpr), y0 = Math.round(p.t * dpr), hh = Math.round(p.h * dpr), top = y0 + hh * (1 - (L.u1 - V.u0) / V.du), tall = hh * (L.u1 - L.u0) / V.du; g.imageSmoothingEnabled = !(native && Math.abs(tall - L.H) < 0.01); g.imageSmoothingQuality = L === cur ? 'high' : 'low';
    const X = (c) => (native ? x0 + c - Math.round(V.t0 / L.cd) : x0 + (c * L.cd - V.t0) * k), a = Math.max(0, Math.floor(V.t0 / L.cd) - 1), z = Math.ceil((V.t0 + V.dt) / L.cd) + 1; let c = a;
    while (c < z) { if (L.have[c % L.cap] !== c) { c++; continue; } const s = c % L.cap; let n = 1; while (c + n < z && s + n < L.cap && L.have[s + n] === c + n) n++; g.drawImage(L.c, s, 0, n, L.H, X(c), top, native ? n : n * px + (n > 1 || px > 1 ? 0.6 : 0), tall); c += n; }
  }
  function draw(now) { dirty = true; if (now === true) paint(); else if (!raf) raf = requestAnimationFrame(frame); }
  function frame() { raf = 0; if (!alive) return; if (live && running) { tick(); raf = requestAnimationFrame(frame); } if (head && head(true)) raf = raf || requestAnimationFrame(frame); if (!dirty && !(live && running && follow) && !(head && head(true))) return; const r = cv.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && r.width) paint(); }
  function paint() {
    if (!W || !H) return; dirty = false; const p = plot(), { l, t, w, h: hh } = p, light = palette(cfg.pal)[2], quiet = `rgb(${palette(cfg.pal)[1](0).join()})`, line = light ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.4)'; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); if (!V) { return; }
    g.fillStyle = quiet; g.fillRect(l * dpr, t * dpr, w * dpr, hh * dpr); g.save(); g.beginPath(); g.rect(Math.round(l * dpr), Math.round(t * dpr), Math.round(w * dpr), Math.round(hh * dpr)); g.clip(); const done = cur && cur.scale === cfg.scale && cur.u0 === V.u0 && cur.u1 === V.u0 + V.du && full(cur); for (const L of done ? [cur] : layers) if (L.scale === cfg.scale) blit(L, p); g.restore();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); const t1 = V.t0 + V.dt, u1 = V.u0 + V.du, X = (s) => l + w * (s - V.t0) / V.dt, Y = (u) => t + hh * (1 - (u - V.u0) / V.du); g.save(); g.beginPath(); g.rect(l, t, w, hh); g.clip(); g.lineWidth = 1; g.strokeStyle = light ? '#000' : '#fff';
    if (head) { const q = X(head()); g.globalAlpha = 0.85; g.beginPath(); g.moveTo(q, t); g.lineTo(q, t + hh); g.stroke(); } if (sel) { g.setLineDash([5, 4]); g.strokeRect(Math.min(sel[0], sel[2]), Math.min(sel[1], sel[3]), Math.abs(sel[2] - sel[0]), Math.abs(sel[3] - sel[1])); } g.restore();
    const ink2 = 'rgba(255,255,255,.72)'; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.strokeRect(l - 0.5, t - 0.5, w + 1, hh + 1); g.fillStyle = ink2; g.font = font = font || `500 10.5px ${getComputedStyle(cv).getPropertyValue('--mono') || 'monospace'}`; g.textBaseline = 'middle'; g.beginPath();
    const st = steps(V.dt, w / 78, [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800]); g.textAlign = 'center'; for (let n = Math.ceil(Math.max(0, V.t0) / st - 1e-6); n * st <= t1 + 1e-9; n++) { const x = Math.round(X(n * st)) + 0.5; g.moveTo(x, t + hh); g.lineTo(x, t + hh + 4); if (x < l + w - 14 || !live) g.fillText(clockOf(n * st, st), clamp(x, l + 10, W - 18), t + hh + 15); }
    const lo = hzAt(cfg.scale, rate, V.u0), hi = hzAt(cfg.scale, rate, u1), rowY = (hz) => Y(placeOf(cfg.scale, rate, hz)); g.textAlign = 'right'; let lastY = 1e9;
    const lin = steps(hi - lo, hh / 34, [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]), list = cfg.scale === 'even' || hi / lo < 4 ? Array.from({ length: Math.floor(hi / lin) - Math.ceil(lo / lin) + 1 }, (_, i) => (Math.ceil(lo / lin) + i) * lin) : [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].filter((x) => x >= lo && x <= hi);
    for (const hz of list) { const y = rowY(hz); if (lastY - y < 13) continue; lastY = y; g.moveTo(l - 4, Math.round(y) + 0.5); g.lineTo(l, Math.round(y) + 0.5); g.fillText(hz >= 1000 && lin >= 1 ? `${+(hz / 1000).toFixed(3)}k` : String(+hz.toFixed(2)), l - 7, y); }
    if (!small()) {   // notes up the right-hand side: every C, then every note once there's room
      g.textAlign = 'left'; lastY = 1e9; const m0 = Math.ceil(69 + 12 * Math.log2(Math.max(lo, 16) / 440)), m1 = Math.floor(69 + 12 * Math.log2(hi / 440)), all = Math.log2(hi / Math.max(lo, 16)) * 12 * 12 < hh; for (let m = m0; m <= m1; m++) { if (!all && m % 12) continue; const y = rowY(440 * 2 ** ((m - 69) / 12)); if (lastY - y < 11) continue; lastY = y; g.moveTo(l + w, Math.round(y) + 0.5); g.lineTo(l + w + 4, Math.round(y) + 0.5); g.fillText(`${NOTES[m % 12]}${Math.floor(m / 12) - 1}`, l + w + 7, y); }
      const bx = l + w + 42, gr = g.createLinearGradient(0, t + hh, 0, t + 14), f = palette(cfg.pal)[1]; for (let k = 0; k <= 32; k++) gr.addColorStop(k / 32, `rgb(${f(k / 32).join()})`); g.fillStyle = gr; g.fillRect(bx, t + 14, 12, hh - 14); g.fillStyle = ink2; g.fillText('dBFS', bx - 2, t + 3); const top = topDb(), ev = hh < 200 || cfg.range > 90 ? 20 : 10; for (let v = Math.floor(top / ev) * ev; v >= top - cfg.range; v -= ev) g.fillText(minus(v), bx + 17, t + 14 + (hh - 14) * (top - v) / cfg.range);
    }
    g.stroke();
    if (at && inside(at)) { g.strokeStyle = line; g.beginPath(); g.moveTo(l, at[1]); g.lineTo(l + w, at[1]); g.moveTo(at[0], t); g.lineTo(at[0], t + hh); g.stroke(); const s = look(at); if (say.textContent !== s) say.textContent = s; } else if (say.textContent) say.textContent = '';
    drawMap();
  }
  const inside = ([x, y]) => { const p = plot(); return x >= p.l && x <= p.l + p.w && y >= p.t && y <= p.t + p.h; };
  const where = ([x, y]) => { const p = plot(); return { t: V.t0 + V.dt * (x - p.l) / p.w, u: V.u0 + V.du * (1 - (y - p.t) / p.h) }; };
  function look(p) { const q = where(p), hz = hzAt(cfg.scale, rate, q.u); let db = null; for (let i = layers.length - 1; i >= 0 && db === null; i--) { const L = layers[i]; if (L.scale !== cfg.scale) continue; const c = Math.floor(q.t / L.cd), y = Math.floor((L.u1 - q.u) / (L.u1 - L.u0) * L.H); if (c >= 0 && L.have[c % L.cap] === c && y >= 0 && y < L.H) { db = -200; for (let r = Math.max(0, y - 2); r <= Math.min(L.H - 1, y + 2); r++) db = Math.max(db, L.db[(c % L.cap) * L.H + r]); } } return `${clockOf(q.t, 0.001)} · ${hzText(hz)}${hz > 20 ? ` · ${noteOf(hz)}` : ''}${db === null ? '' : db < -150 ? ' · silent' : ` · ${minus(db.toFixed(0))} dBFS`}`; }
  function drawMap() {
    const w = map.clientWidth, hh = map.clientHeight; if (!w || !wave || !V) return; if (map.width !== Math.round(w * dpr) || map.height !== Math.round(hh * dpr)) { map.width = Math.round(w * dpr); map.height = Math.round(hh * dpr); } const m = map.getContext('2d'), a0 = live ? Math.max(0, edge - KEEP) : 0, all = live ? Math.max(30, Math.min(KEEP, edge)) : dur, X = (s) => (s - a0) / all * w; m.setTransform(dpr, 0, 0, dpr, 0, 0); m.clearRect(0, 0, w, hh); m.fillStyle = 'rgba(255,255,255,.28)';
    if (!live) {   // a file's outline never changes: draw it once
      const id = `${map.width} ${map.height}`; if (!outline || outline.id !== id || outline.wave !== wave) { outline = h('canvas', { width: map.width, height: map.height }); outline.id = id; outline.wave = wave; const o = outline.getContext('2d'); o.scale(dpr, dpr); o.fillStyle = 'rgba(255,255,255,.28)'; for (let x = 0; x < w; x++) { const v = Math.max(0.5, (wave[Math.floor(x / w * wave.length)] || 0) * hh * 0.46); o.fillRect(x, hh / 2 - v, 1, v * 2); } } m.drawImage(outline, 0, 0, w, hh);
    } else for (let x = 0; x < w; x++) { const s = a0 + x / w * all; if (live && s > edge) break; const i = Math.floor(s * waveN) % wave.length, v = Math.max(0.5, (wave[i] || 0) * hh * 0.46); m.fillRect(x, hh / 2 - v, 1, v * 2); }
    const a = X(Math.max(V.t0, a0)), z = X(V.t0 + V.dt); m.fillStyle = 'rgba(254,1,162,.22)'; m.fillRect(a, 0, Math.max(3, z - a), hh); m.strokeStyle = '#fe01a2'; m.strokeRect(a + 0.5, 0.5, Math.max(3, z - a) - 1, hh - 1); if (head) { m.fillStyle = '#fff'; m.fillRect(X(head()), 0, 1, hh); }
  }
  function size() { if (!alive) return; W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (V) layer(); draw(true); }

  // ---------------------------------------------------------- moving around
  function show(n, stay) {   // keep the view inside what there is
    const most = live ? KEEP : dur, dt = n.dt === V.dt ? V.dt : clamp(n.dt, Math.min(most, LEAST), most), du = n.du === V.du ? V.du : clamp(n.du, THIN, 1), z = last(); let t0 = clamp(n.t0, live ? Math.min(first(), z - dt) : 0, z - dt);
    if (live && !stay) { const was = follow; follow = n.t0 + n.dt >= z - dt * 0.004; if (follow) t0 = z - dt; if (was !== follow) liveUI(); }
    V = { t0, dt, u0: clamp(n.u0, 0, 1 - du), du }; layer(); draw();
  }
  function zoom(ft, fu, p) { if (!V) return; const c = p || { t: live && follow ? V.t0 + V.dt : V.t0 + V.dt / 2, u: V.u0 + V.du / 2 }, most = live ? KEEP : dur, dt = ft === 1 ? V.dt : clamp(V.dt * ft, Math.min(most, LEAST), most), du = fu === 1 ? V.du : clamp(V.du * fu, THIN, 1), a = live && follow ? 1 : (c.t - V.t0) / V.dt, tt = live && follow ? V.t0 + V.dt : c.t, b = (c.u - V.u0) / V.du; show({ t0: tt - a * dt, dt, u0: c.u - b * du, du }); }
  const pan = (t, u) => { if (!V) return; if (t) onMove(); show({ ...V, t0: V.t0 + t, u0: V.u0 + u }); }, fit = () => { if (!V) return; const [a, b] = homeU(); if (live) follow = true; const dt = live ? span0 : dur; show({ t0: live ? edge - dt : 0, dt, u0: a, du: b - a }); if (live) liveUI(); };
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('wheel', (e) => {
    if (!V || (live && document.activeElement !== cv && !e.ctrlKey && !e.shiftKey && !document.fullscreenElement && pos(e)[0] >= plot().l)) return;   // on the Synth page, scrolling past it must still scroll the page: click it first
    e.preventDefault(); const p = pos(e), b = plot(), k = e.deltaMode ? 20 : 1, q = where([clamp(p[0], b.l, b.l + b.w), clamp(p[1], b.t, b.t + b.h)]), dx = e.deltaX * k, dy = e.deltaY * k, f = Math.exp(clamp(dy, -120, 120) * (e.ctrlKey ? 0.01 : 0.0025));
    if (e.shiftKey || Math.abs(dx) > Math.abs(dy)) pan((dx || dy) / b.w * V.dt, 0); else if (p[0] < b.l || e.altKey) zoom(1, f, q); else if (e.ctrlKey) zoom(f, f, q); else zoom(f, 1, q);
  }, { passive: false });
  const fingers = new Map(); let sel = null, moved = 0, grab = null;
  cv.addEventListener('pointerdown', (e) => { if (!V || e.button) return; cv.focus({ preventScroll: true }); cv.setPointerCapture(e.pointerId); const p = pos(e), b = plot(); fingers.set(e.pointerId, p); moved = 0; grab = p[0] < b.l ? 'u' : p[1] > b.t + b.h ? 't' : 'both'; if (e.shiftKey && grab === 'both') { sel = [...p, ...p]; if (live) { follow = false; liveUI(); } } });
  cv.addEventListener('pointermove', (e) => {
    const p = pos(e); at = p; if (!fingers.has(e.pointerId)) { if (V) draw(); return; } const was = fingers.get(e.pointerId), b = plot();
    if (fingers.size === 2) { const o = [...fingers].find(([k]) => k !== e.pointerId)[1], f = (i) => clamp(Math.max(24, Math.abs(was[i] - o[i])) / Math.max(24, Math.abs(p[i] - o[i])), 0.5, 2); fingers.set(e.pointerId, p); moved = 99; zoom(f(0), f(1), where(o)); return; }
    moved += Math.hypot(p[0] - was[0], p[1] - was[1]); fingers.set(e.pointerId, p); if (sel) { sel[2] = clamp(p[0], b.l, b.l + b.w); sel[3] = clamp(p[1], b.t, b.t + b.h); draw(); return; }
    if (moved > 4) pan(grab === 'u' ? 0 : (was[0] - p[0]) / b.w * V.dt, grab === 't' ? 0 : (p[1] - was[1]) / b.h * V.du);
  });
  const lift = (e) => { if (!fingers.delete(e.pointerId)) return; if (sel) { const s = sel; sel = null; if (Math.abs(s[2] - s[0]) > 6 && Math.abs(s[3] - s[1]) > 6) { onMove(); const a = where([Math.min(s[0], s[2]), Math.max(s[1], s[3])]), z = where([Math.max(s[0], s[2]), Math.min(s[1], s[3])]); show({ t0: a.t, dt: z.t - a.t, u0: a.u, du: z.u - a.u }); } else draw(); } else if (seek && moved <= 4 && e.type === 'pointerup' && inside(pos(e))) seek(where(pos(e)).t); };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('pointerleave', () => { at = null; if (V) draw(); }); cv.addEventListener('dblclick', fit);
  cv.addEventListener('keydown', (e) => { if (!V || e.metaKey || e.ctrlKey) return; const dt = V.dt / 8, du = V.du / 8, go = { ArrowLeft: () => pan(-dt, 0), ArrowRight: () => pan(dt, 0), ArrowUp: () => pan(0, du), ArrowDown: () => pan(0, -du), '=': () => zoom(0.7, 1), '-': () => zoom(1.43, 1), '+': () => zoom(1, 0.7), _: () => zoom(1, 1.43), 0: fit, ' ': play }[e.key]; if (go) { e.preventDefault(); go(); } });
  let mapOn = false; const mapTo = (e) => { const r = map.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, c = live ? Math.max(0, edge - KEEP) + u * Math.max(30, Math.min(KEEP, edge)) : u * dur; onMove(); show({ ...V, t0: c - V.dt / 2 }); }; map.addEventListener('pointerdown', (e) => { if (!V) return; mapOn = true; map.setPointerCapture(e.pointerId); mapTo(e); }); map.addEventListener('pointermove', (e) => mapOn && mapTo(e)); for (const n of ['pointerup', 'pointercancel']) map.addEventListener(n, () => { mapOn = false; });

  // ---------------------------------------------------------- live sound
  function tick() { const goal = ready() - 0.03, dt = Math.min(0.1, (performance.now() - heard) / 1000); heard = performance.now(); edge = Math.max(edge, Math.min(ready(), edge + dt + clamp(goal - edge - dt, -0.02, 0.5) * (goal - edge > 0.4 ? 1 : 0.06))); if (edge < 0) edge = 0; if (follow && V) { V.t0 = edge - V.dt; pump(); } }
  function add(x) { if (!pool.length || !alive) return; for (let i = 0; i < x.length; i += 512) { const s = Math.floor((end + i) / rate * waveN) % wave.length; let m = 0; for (let j = i; j < Math.min(x.length, i + 512); j++) m = Math.max(m, Math.abs(x[j])); if (s !== wave.at) { wave.at = s; wave[s] = 0; } wave[s] = Math.max(wave[s], m); } end += x.length; for (const o of pool) o.w.postMessage({ add: x }); if (follow) pump(); }
  const liveBtn = h('button.btn.sm.sv-live', { type: 'button', title: 'Back to what’s playing now', onclick: () => { follow = true; show({ ...V, t0: edge - V.dt }); liveUI(); } }, h('i.led.off'), 'Live');
  const liveUI = () => { liveBtn.firstChild.className = 'led ' + (follow ? (running ? 'g' : 'off') : 'y'); liveBtn.title = follow ? 'Showing what’s playing now' : 'Back to what’s playing now'; layer(); };

  // ---------------------------------------------------------- the controls
  const slide = (label, key, min, max, step, text, then, tip) => { const val = h('span.mono'), i = h('input', { type: 'range', min, max, step, 'aria-label': label, oninput: () => { cfg[key] = +i.value; val.textContent = text(cfg[key]); keep(); then(); } }), el = h('label.an-s', { title: tip }, h('span', label, val), i); el.sync = () => { i.value = String(cfg[key]); val.textContent = text(cfg[key]); }; el.sync(); return el; };
  const gainEl = slide('Gain', 'gain', -20, 80, 1, (v) => `${v > 0 ? '+' : ''}${minus(v)} dB`, recolour, 'Brightens the picture so quiet sounds show. It doesn’t change what you hear'), rangeEl = slide('Range', 'range', 20, 140, 5, (v) => `${v} dB`, recolour, 'From the brightest colour down to the darkest. Small = only the loud parts, big = everything');
  const b = (t, tip, go) => h('button.btn.sm', { type: 'button', title: tip, 'aria-label': tip, onclick: go }, t);
  const sizeSel = h('select.sy-sel', { 'aria-label': 'Resolution', title: 'Auto measures low notes for longer and high notes for less, so both are sharp. Or fix one: short is sharp in time (drums), long is sharp in pitch (drones)', onchange: () => { cfg.size = +sizeSel.value; keep(); sizeSel.blur(); fresh(); } }, h('option', { value: '0' }, 'Auto detail'), SIZES.map((n, i) => h('option', { value: String(n) }, `${n}${i === 0 ? ' · sharpest timing' : i === SIZES.length - 1 ? ' · sharpest pitch' : ''}`))); sizeSel.value = String(cfg.size);
  const winSel = h('select.sy-sel', { 'aria-label': 'Edges', title: WINDOWS.map((w) => `${w[0]}: ${w[2]}`).join('. '), onchange: () => { cfg.win = +winSel.value; keep(); winSel.blur(); fresh(); } }, WINDOWS.map((w, i) => h('option', { value: String(i) }, w[0]))); winSel.value = String(cfg.win);
  const styleSeg = seg(STYLES, cfg.style, (v) => { cfg.style = v; keep(); fresh(); }); styleSeg.title = 'Crisp: sharp drums and sharp notes, right for most music. Soft: the classic look. Lines: draws steady tones as thin lines, good for drones, but drums turn into false wiggles';
  const scaleSeg = seg([['notes', 'Notes'], ['even', 'Even Hz']], cfg.scale, (v) => { cfg.scale = v; keep(); if (V) { const [a, z] = homeU(); V.u0 = a; V.du = z - a; } fresh(); });
  const pals = h('div.sv-pals', { role: 'radiogroup', 'aria-label': 'Colours' }), palSay = h('span.small.muted.sv-palname'), palUI = () => { palSay.textContent = palette(cfg.pal)[0]; [...pals.children].forEach((x) => { const on = x.dataset.n === palette(cfg.pal)[0]; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); }); };
  for (const [n, f] of PALETTES) pals.append(h('button', { type: 'button', role: 'radio', title: n, 'aria-label': n, dataset: { n }, style: { background: `linear-gradient(90deg, ${Array.from({ length: 9 }, (_, i) => `rgb(${f(0.08 + i / 8 * 0.92).join()})`).join()})` }, onclick: () => { cfg.pal = n; keep(); palUI(); recolour(); } })); palUI();
  const zoomers = h('div.sv-zoom', h('span.lbl-x', 'Time'), b('−', 'Zoom out in time', () => zoom(1.6, 1)), b('+', 'Zoom in on time', () => zoom(0.62, 1)), h('span.lbl-x', 'Pitch'), b('−', 'Zoom out in pitch', () => zoom(1, 1.6)), b('+', 'Zoom in on pitch', () => zoom(1, 0.62)), b(live ? 'Reset view' : 'Show all', 'Back to the start (0, or double-click)', fit));
  const picBtn = b('Save picture', 'Save this view as a PNG', () => { paint(); cv.toBlob((bl) => saveFile(bl, `${name().replace(/[\\/:*?"<>|]/g, ' ')} - spectrogram.png`, 'Picture saved to Downloads')); });
  const fullBtn = (el) => (document.fullscreenEnabled ? b('Full screen', 'Fill the screen. Esc goes back', () => (document.fullscreenElement ? document.exitFullscreen() : el().requestFullscreen().catch((e) => toast(e.message, 'err')))) : null);
  const under = h('div.an-under', busy, say, h('span.grow'), h('span.small.faint.an-help', live ? 'Drag to look back · click it, then scroll to zoom time · scroll on the left numbers to zoom pitch · Shift-drag a box' : 'Scroll to zoom time · scroll on the left numbers to zoom pitch · drag to move · Shift-drag a box · click to set the playhead'));
  const ro = new ResizeObserver(size); ro.observe(cv);

  return {
    cv, map, under, gainEl, rangeEl, autoBtn: b('Auto', 'Set the gain and range from what’s on screen', auto), sizeSel, winSel, styleSeg, scaleSeg, palRow: h('div.sv-palrow', h('span.lbl-x', 'Colours'), pals, palSay), zoomers, picBtn, fullBtn, liveBtn, draw, zoom, pan, fit, centre(t) { if (V && !fingers.size && V.dt < dur) show({ ...V, t0: t - V.dt / 2 }); },
    get view() { return V; }, get last() { return last(); }, get following() { return follow; },
    file(sig, r, c, w) { rate = r; dur = sig.length / r; wave = w; waveN = w.length / dur; layers = []; cur = null; chan = c; V = { t0: 0, dt: dur, u0: 0, du: 1 }; wantAuto = true; hire(Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 2), sig.length < 2e7 ? 4 : sig.length < 8e7 ? 2 : 1), { sig, rate }); size(); },
    channel(sig, c) { chan = c; hire(pool.length, { sig, rate }); fresh(); },
    span(s) { span0 = Math.min(KEEP, s); if (!V) return; follow = true; show({ ...V, dt: span0, t0: edge - span0 }); liveUI(); },
    listen(r) { if (r !== rate || !pool.length) { rate = r; end = 0; edge = 0; wave = new Float32Array(1200); waveN = 1200 / KEEP; layers = []; cur = null; hire(Math.min(2, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)), { ring: KEEP * rate, rate }); const [a, z] = homeU(); V = V || { t0: -span0, dt: span0, u0: a, du: z - a }; } running = true; heard = performance.now(); edge = Math.max(edge, 0); liveUI(); draw(); },
    add, pause() { running = false; edge = Math.max(edge, ready()); if (follow && V) V.t0 = edge - V.dt; liveUI(); layer(true); draw(); },
    end() { alive = false; clearTimeout(layT); cancelAnimationFrame(raf); fire(); ro.disconnect(); },
  };
}
