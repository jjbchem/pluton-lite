// The Handpan tab: a steel drum you play with the mouse, your fingers or the keyboard, and an ambient mode that plays it by itself.
// Sound in ../synth/pan.js, the player in ../synth/ambient.js. synth.js owns the audio; this page draws the pan and sends settings.
import { h, icon } from '../ui.js';
import { PAN, TUNES, RING, notesOf, placeOf } from '../synth/pan.js';
import { AMBIENT, MOODS } from '../synth/ambient.js';
import { ROOTS } from '../synth/spec.js';

const LOWKEYS = 'asdfghjkl', TOPKEYS = 'qwer', TRAIL = 9000;
import { resetBtn } from './synth_kit.js';

export function panPage({ cfg, keepCfg, send, power, dial, audio, key, keySel, snapBtn, songBtn, songOn, open: go, wake: sound }) {
  const O = cfg.pan = { ...PAN, ...AMBIENT, ...cfg.pan, play: 0 }, paints = [], paint = () => paints.forEach((f) => f()), knobs = {}, timers = new Set();
  let from = cfg.panFrom || cfg.panMood || '', open = false, notes = [], glow = [], hits = [], live = null, raf = 0, base = null, seen = 0, hush = false, hot = -1;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, led = (on) => 'led ' + (on ? 'c' : 'off');
  const put = (o, own = true) => { Object.assign(O, o); if (own) cfg.panMood = ''; keepCfg(); send({ pan: o }); if ('tune' in o || 'extra' in o) retune(); paint(); };
  const flip = (k, label, tip, on = 1) => { const b = h('button.sy-flip', { type: 'button', title: tip, onclick: () => put({ [k]: O[k] ? 0 : on }, false) }, h('span.led.off'), label); paints.push(() => { b.firstChild.className = led(O[k]); b.setAttribute('aria-pressed', String(!!O[k])); }); return b; };
  const big = (k, label, lo, hi, tip) => { const d = dial({ label, min: 0, max: 1, def: { ...PAN, ...AMBIENT }[k] }, () => O[k], (v) => put({ [k]: v }), { size: 'xl', label, tip, home: () => (MOODS.find((m) => m[0] === from)?.[2] || {})[k] ?? { ...PAN, ...AMBIENT }[k] }); d.firstChild.append(h('em')); knobs[k] = d; paints.push(d.paint); return h('div.sy-big', d, h('div.sy-ends', h('span', lo), h('span', hi))); };

  // ---- the pan itself
  const cv = h('canvas.hp-pan', { role: 'img', 'aria-label': 'Handpan. Click a note, or use the keys A to L' }), g = cv.getContext('2d');
  const letter = (i) => (i <= RING ? LOWKEYS[i] : TOPKEYS[i - RING - 1]).toUpperCase(), named = (n) => { const r = Math.round(n); return ROOTS[((r % 12) + 12) % 12]; };
  function retune() { const [scale, root] = key(), now = notesOf({ ...O, ...(songOn() ? { tune: 0 } : {}) }, scale, root); if (now.join() !== notes.join()) { notes = now; base = null; draw(); } }
  const size = () => { const w = cv.clientWidth, r = Math.min(2, window.devicePixelRatio || 1); if (!w) return 0; if (cv.width !== Math.round(w * r)) { cv.width = cv.height = Math.round(w * r); base = null; } return cv.width; };
  const oval = (c, x, y, a, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); };
  function steel(W) {   // the parts that never move: hammered steel, the fields and their dimples
    const c = document.createElement('canvas'); c.width = c.height = W; const q = c.getContext('2d'), R = W * 0.485, m = W / 2; let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    let f = q.createRadialGradient(m, m, R * 0.9, m, m, R); f.addColorStop(0, '#0d0f16'); f.addColorStop(0.5, '#5d6478'); f.addColorStop(1, '#141620'); q.fillStyle = f; oval(q, m, m, 0, R, R); q.fill();
    f = q.createRadialGradient(m - R * 0.32, m - R * 0.42, R * 0.05, m, m, R * 0.97); [[0, '#a3a7b5'], [0.22, '#7d8296'], [0.48, '#5d5b72'], [0.7, '#4d4560'], [0.86, '#3a3550'], [1, '#1d1c2b']].forEach(([a, b]) => f.addColorStop(a, b)); q.fillStyle = f; oval(q, m, m, 0, R * 0.955, R * 0.955); q.fill();
    q.save(); oval(q, m, m, 0, R * 0.955, R * 0.955); q.clip(); for (let i = 0; i < 900; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * R * 0.95, z = W * (0.008 + rnd() * 0.022), x = m + Math.cos(a) * d, y = m + Math.sin(a) * d; f = q.createRadialGradient(x - z * 0.3, y - z * 0.3, 0, x, y, z); f.addColorStop(0, `rgba(255,255,255,${0.035 * rnd()})`); f.addColorStop(0.6, 'rgba(0,0,0,.035)'); f.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = f; q.fillRect(x - z, y - z, z * 2, z * 2); }
    f = q.createLinearGradient(0, m - R, W, m + R); f.addColorStop(0, 'rgba(255,170,90,.13)'); f.addColorStop(0.45, 'rgba(160,90,255,.05)'); f.addColorStop(1, 'rgba(40,190,255,.13)'); q.fillStyle = f; q.fillRect(0, 0, W, W); q.restore();
    notes.forEach((_, i) => { const p = placeOf(i), x = m + p.x * R, y = m + p.y * R, rx = p.r * R, ry = rx * (i && i <= RING ? 0.8 : 1), d = i ? 0.42 : 0.5; f = q.createRadialGradient(x - rx * 0.3, y - rx * 0.35, 0, x, y, rx); f.addColorStop(0, 'rgba(255,255,255,.17)'); f.addColorStop(0.75, 'rgba(255,255,255,.03)'); f.addColorStop(1, 'rgba(0,0,0,.3)'); q.fillStyle = f; oval(q, x, y, p.a, rx, ry); q.fill(); q.lineWidth = W * 0.0028; q.strokeStyle = 'rgba(0,0,0,.45)'; q.stroke(); q.strokeStyle = 'rgba(255,255,255,.13)'; oval(q, x + W * 0.002, y + W * 0.0025, p.a, rx, ry); q.stroke();
      f = q.createRadialGradient(x + (i ? rx * 0.12 : -rx * 0.12), y + (i ? ry * 0.16 : -ry * 0.16), 0, x, y, rx * d); const up = ['rgba(255,255,255,.3)', 'rgba(255,255,255,.05)'], dn = ['rgba(0,0,0,.05)', 'rgba(0,0,0,.4)'], t = i ? dn : up; f.addColorStop(0, t[0]); f.addColorStop(0.85, t[1]); f.addColorStop(1, 'rgba(0,0,0,.12)'); q.fillStyle = f; oval(q, x, y, p.a, rx * d, ry * d); q.fill(); });
    return c;
  }
  function draw() {
    if (!open) return; const W = size(); if (!W) return; if (!base) base = steel(W); const now = performance.now(), R = W * 0.485, m = W / 2, col = getComputedStyle(cv).getPropertyValue('--c').trim() || '#00e5ff', you = '#fe7ac8'; hits = hits.filter((x) => now - x.t < TRAIL);
    g.clearRect(0, 0, W, W); g.drawImage(base, 0, 0); g.save(); g.globalCompositeOperation = 'lighter';
    notes.forEach((_, i) => { const e = glow[i] || 0; if (e < 0.02 && hot !== i) return; const p = placeOf(i), x = m + p.x * R, y = m + p.y * R, rx = p.r * R, f = g.createRadialGradient(x, y, 0, x, y, rx * 1.5); g.globalAlpha = Math.min(0.85, e * 0.9 + (hot === i ? 0.12 : 0)); f.addColorStop(0, col); f.addColorStop(0.55, col + '66'); f.addColorStop(1, col + '00'); g.fillStyle = f; oval(g, x, y, p.a, rx * 1.5, rx * 1.3); g.fill(); });
    const way = hits.filter((x) => x.i >= 0 && now - x.t < TRAIL * 0.6); g.lineWidth = W * 0.003; g.strokeStyle = col; for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i]; if (a.who !== b.who || b.t - a.t > 3200) continue; g.globalAlpha = 0.5 * (1 - (now - b.t) / (TRAIL * 0.6)) ** 2; g.beginPath(); g.moveTo(m + a.x * R, m + a.y * R); g.quadraticCurveTo(m + (a.x + b.x) * R * 0.38, m + (a.y + b.y) * R * 0.38, m + b.x * R, m + b.y * R); g.stroke(); }
    for (const q of hits) { const age = (now - q.t) / 1000, x = m + q.x * R, y = m + q.y * R, k = q.who === 'you' ? you : col; g.fillStyle = g.strokeStyle = k; g.globalAlpha = Math.max(0, 0.85 * (1 - age / (TRAIL / 1000)) ** 2); g.beginPath(); g.arc(x, y, W * (0.005 + 0.009 * q.v), 0, 7); g.fill(); if (!calm) for (const lag of [0, 0.13]) { const z = age - lag; if (z < 0 || z > 1.1) continue; g.globalAlpha = (0.35 + 0.6 * q.v) * (1 - z / 1.1) ** 2; g.lineWidth = W * 0.005 * (1 - z / 1.3); g.beginPath(); g.arc(x, y, W * (0.015 + (0.07 + 0.13 * q.v) * (1 - (1 - z / 1.1) ** 2)), 0, 7); g.stroke(); } if (age < 0.12) { g.globalAlpha = 0.9 * (1 - age / 0.12); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, W * 0.012 * (0.6 + q.v), 0, 7); g.fill(); } }
    g.restore(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = W * 0.008; notes.forEach((n, i) => { const p = placeOf(i), x = m + p.x * R, y = m + p.y * R, z = Math.max(i > RING ? 0.019 : 0.026, (i > RING ? 11 : 13.5) / cv.clientWidth); g.fillStyle = '#fff'; g.font = `600 ${W * z}px ui-sans-serif, system-ui, sans-serif`; g.fillText(named(n), x, y - W * z * 0.35); g.fillStyle = 'rgba(255,255,255,.62)'; g.font = `500 ${W * z * 0.62}px ui-monospace, monospace`; g.fillText(letter(i), x, y + W * z * 0.75); }); g.shadowBlur = 0;
  }
  const loop = () => { raf = 0; if (!open) return; draw(); if (hits.length || glow.some((x) => x > 0.02)) raf = requestAnimationFrame(loop); }, wake = () => { if (!raf && open) raf = requestAnimationFrame(loop); };
  function landed(x) {   // one hit, at the moment you hear it. Your own land where you touched, the player's somewhere on the field
    const p = x.i < 0 ? { x: 0, y: 0, r: 0 } : placeOf(x.i), a = Math.random() * 6.283, d = x.edge * p.r * 0.75, q = x.who === 'you' && spot && spot.i === x.i ? spot : { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }; hits.push({ i: x.i, v: x.v, who: x.who, x: q.x, y: q.y, t: performance.now() }); if (hits.length > 160) hits.shift(); seen++; wake();
  }

  // ---- your hands
  let spot = null; const fingers = new Map();
  const at = (e) => { const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - 0.5) / 0.485, y = ((e.clientY - r.top) / r.height - 0.5) / 0.485; let i = -2, edge = 0, best = 1.12; notes.forEach((_, k) => { const p = placeOf(k), d = Math.hypot(x - p.x, y - p.y) / p.r; if (d < best) { best = d; i = k; edge = Math.min(1, d); } }); if (i < 0 && Math.hypot(x, y) < 0.95) i = -1; return { i, edge, x, y }; };
  async function strike(i, v, edge) { sound(); await power(true); send({ strike: [i, v, edge] }); }
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; const q = at(e); if (q.i === -2) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, q.i); spot = q; strike(q.i, e.pointerType === 'pen' && e.pressure ? 0.25 + e.pressure * 0.7 : 0.72, q.edge); });
  cv.addEventListener('pointermove', (e) => { const q = at(e); if (!fingers.has(e.pointerId)) { if (e.pointerType === 'mouse' && hot !== q.i) { hot = q.i; cv.style.cursor = q.i > -2 ? 'pointer' : ''; draw(); } return; } if (q.i === fingers.get(e.pointerId)) return; fingers.set(e.pointerId, q.i); if (q.i >= 0) { spot = q; strike(q.i, 0.5, q.edge); } });
  const lift = (e) => fingers.delete(e.pointerId); cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('pointerleave', () => { if (hot !== -1) { hot = -1; draw(); } });
  function press(k) { let i = LOWKEYS.indexOf(k); if (i < 0) { i = TOPKEYS.indexOf(k); if (i >= 0) i += RING + 1; } if (i < 0 || i >= notes.length) return false; spot = null; strike(i, 0.62 + Math.random() * 0.16, 0.2 + Math.random() * 0.25); return true; }

  // ---- ambient mode
  const playTxt = h('span'), playBtn = h('button.btn.primary', { type: 'button', title: 'The handpan plays itself, always in the scale. You can play along', onclick: () => ambient(!O.play) }, h('span.hp-ic'), playTxt), say = h('div.small.muted.hp-say', { 'aria-live': 'polite' });
  async function ambient(on) { put({ play: on ? 1 : 0 }, false); if (on) { seen = 0; sound(); await power(true); } }
  paints.push(() => { playBtn.firstChild.replaceChildren(icon(O.play ? 'pause' : 'play', 14)); playTxt.textContent = O.play ? 'Stop ambient mode' : 'Start ambient mode'; playBtn.setAttribute('aria-pressed', String(!!O.play)); chip.hidden = !O.play || open; tell(); });
  function tell() { const t = !O.play ? 'It plays itself, and shows every hit on the pan. Turn any knob while it plays.' : hush ? 'Resting' : 'Playing. Turn anything, it follows at once.'; if (say.textContent !== t) say.textContent = t; }
  const chip = h('button.sy-flip.hp-chip', { type: 'button', hidden: true, title: 'Ambient mode is on. Open the handpan', onclick: () => go() }, h('span.led.c'), 'Handpan playing');
  const tiles = h('div.sy-tiles', MOODS.map(([n, t, o]) => h('button.sy-tile', { type: 'button', dataset: { key: n }, onclick: () => { cfg.panMood = cfg.panFrom = from = n; put({ ...o, play: 1 }, false); sound(); power(true); } }, h('b', n), h('span', t)))); paints.push(() => [...tiles.children].forEach((b) => { const on = b.dataset.key === cfg.panMood; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }));
  const tuneSel = h('select.sy-sel', { 'aria-label': 'Tuning', onchange: () => { put({ tune: +tuneSel.value }, false); tuneSel.blur(); } }, TUNES.map(([n], i) => h('option', { value: String(i) }, n))); paints.push(() => { const on = songOn(); tuneSel.value = String(on ? 0 : O.tune); tuneSel.disabled = on; tuneSel.title = on ? 'In a song the handpan follows the song’s own key' : TUNES[O.tune][1]; });

  const cards = h('div.hp', { dataset: { c: 'cyan' } },
    h('div.hp-main',
      h('section.card.sy-card.hp-stage', { dataset: { c: 'cyan' } }, h('div.card-h', h('div.t', 'Handpan'), h('div.tools', tuneSel, keySel, flip('extra', '13 notes', 'Four small high notes around the middle'))), cv,
        h('div.hp-under', snapBtn, songBtn, resetBtn('Reset handpan', 'Puts every handpan knob back to how this mood started', () => { const m = from; Object.values(knobs).forEach((d) => d.reset()); cfg.panMood = m; put({ tune: PAN.tune, extra: PAN.extra, drift: AMBIENT.drift }, false); })), h('div.micro.faint.sy-hint', 'Every note fits, so nothing you hit is wrong. A is the middle, S to L go round from low to high. Near the edge of a note is brighter.')),
      h('section.card.sy-card', { dataset: { c: 'violet' } }, h('div.card-h', h('div.t', 'Ambient mode'), h('div.tools', flip('drift', 'Let it drift', 'The knobs move slowly by themselves, around where you left them. The small dot shows where each one is now', 0.6))), h('div.hp-play', playBtn, say), tiles,
        h('div.sy-macros.hp-knobs', big('often', 'How often', 'now and then', 'a stream', 'How many notes it plays'), big('rest', 'Pauses', 'none', 'long', 'How often it stops to let the notes ring out'), big('high', 'Height', 'low notes', 'high notes', 'Which part of the pan it plays on'), big('reach', 'Reach', 'close by', 'all over', 'How far its hands travel'), big('force', 'Strength', 'gentle', 'strong', 'How hard it hits'), big('pair', 'Two at once', 'never', 'a lot', 'How often both hands land together'), big('change', 'Change', 'same pattern', 'always new', 'How soon it moves on to a new pattern'), big('loose', 'Timing', 'on the beat', 'floating', 'Strictly with the metronome, or free')))),
    h('section.card.sy-card', { dataset: { c: 'orange' } }, h('div.card-h', h('div.t', 'Sound')), h('div.sy-macros', big('ring', 'Ring', 'short', 'long', 'How long each note lasts'), big('tone', 'Tone', 'dark', 'bright', 'How much of the higher sound inside each note you hear'), big('touch', 'Touch', 'fingertip', 'knuckle', 'How hard the hand itself is'), big('shim', 'Shimmer', 'still', 'wavering', 'A slow waver inside every note'), big('space', 'Space', 'dry', 'far away', 'The room it plays in'), big('level', 'Loudness', 'quiet', 'loud', 'How loud the handpan is against the rest'))));
  new ResizeObserver(() => { if (open) draw(); }).observe(cv); retune(); paint();
  return { cards, chip, press, ambient, retune() { retune(); paint(); }, init: () => ({ ...O, alone: 0 }),   // the switches at the top say who plays
   
    show(on) { open = on; paint(); if (on) requestAnimationFrame(() => { retune(); draw(); wake(); }); },
    struck(list) { const c = audio(); if (!c) return; for (const x of list) { const wait = Math.min(1000, Math.max(0, (x.at + (c.outputLatency || c.baseLatency || 0) - c.currentTime) * 1000)), t = setTimeout(() => { timers.delete(t); landed(x); }, wait); timers.add(t); } },
    meter(m) { if (!m.pan) return; glow = m.pan.glow; if (hush !== m.pan.hush) { hush = m.pan.hush; tell(); } live = m.pan.live; if (open) { for (const k in knobs) { const on = !!live && k in live; knobs[k].classList.toggle('live', on); if (on) knobs[k].style.setProperty('--live', live[k].toFixed(3)); } wake(); } },
    off() { timers.forEach(clearTimeout); timers.clear(); glow = []; hush = false; O.play = 0; for (const k in knobs) knobs[k].classList.remove('live'); paint(); draw(); } };
}
