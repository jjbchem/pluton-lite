// Ambient mode: the handpan plays itself. A short pattern goes round, changes a little, rests, and moves on. Every setting is read at every step,
// so a turned knob is heard at once and the pattern itself stays. Its chance is its own. Pure JS; worklet.js gives it the metronome's clock.
import { RING } from './pan.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), LEN = 32;
export const AMBIENT = { play: 0, often: 0.45, reach: 0.5, high: 0.45, force: 0.4, pair: 0.3, change: 0.35, rest: 0.35, loose: 0.25, drift: 0 };
export const MOODS = [   // ready-made settings: name, what it's like, what it sets (for the pan too)
  ['Still water', 'A few long notes with room between', { often: 0.26, reach: 0.45, high: 0.35, force: 0.45, pair: 0.25, change: 0.25, rest: 0.6, loose: 0.45, ring: 0.8, tone: 0.3, touch: 0.15, space: 0.7 }],
  ['Morning light', 'Easy, warm and rolling', { often: 0.45, reach: 0.5, high: 0.5, force: 0.4, pair: 0.3, change: 0.35, rest: 0.35, loose: 0.25, ring: 0.55, tone: 0.45, touch: 0.3, space: 0.45 }],
  ['Rolling river', 'Quick hands that hardly stop', { often: 0.82, reach: 0.6, high: 0.45, force: 0.45, pair: 0.2, change: 0.4, rest: 0.12, loose: 0.08, ring: 0.4, tone: 0.45, touch: 0.45, space: 0.35 }],
  ['Night walk', 'Low, dark and slow', { often: 0.32, reach: 0.35, high: 0.12, force: 0.35, pair: 0.2, change: 0.3, rest: 0.45, loose: 0.3, ring: 0.65, tone: 0.22, touch: 0.2, space: 0.6 }],
  ['High stars', 'Small bright notes far away', { often: 0.4, reach: 0.4, high: 0.9, force: 0.25, pair: 0.35, change: 0.45, rest: 0.4, loose: 0.55, ring: 0.7, tone: 0.6, touch: 0.2, space: 0.85 }],
  ['Campfire', 'Strong and close, on the beat', { often: 0.62, reach: 0.55, high: 0.4, force: 0.75, pair: 0.35, change: 0.3, rest: 0.2, loose: 0, ring: 0.35, tone: 0.5, touch: 0.6, space: 0.2 }],
];
const DRIFTS = ['often', 'reach', 'high', 'force', 'pair', 'rest', 'ring', 'tone', 'space'], SAME = (a, b) => Math.abs((((a - b) % 12) + 18) % 12 - 6);   // how far apart two notes are, whatever the octave
const WEIGHT = [1.25, 0.32, 0.7, 0.38, 1, 0.32, 0.78, 0.42, 1.1, 0.32, 0.7, 0.4, 1, 0.34, 0.8, 0.5];

export class Ambient {
  constructor(sr, pan, seed = 1) { this.sr = sr; this.pan = pan; this.o = { ...AMBIENT }; this.live = {}; this.s = seed >>> 0 || 1; this.t = 0; this.k = null; this.src = ''; this.pos = 0; this.hush = 0; this.left = 0; this.last = []; this.waves = DRIFTS.map(() => [23 + this.r() * 26, this.r() * 6.3, 53 + this.r() * 40, this.r() * 6.3]); }
  r() { this.s = (this.s + 0x6D2B79F5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  set(o) { const was = this.o.play; for (const k in AMBIENT) if (Number.isFinite(o[k])) this.o[k] = k === 'play' ? (o[k] ? 1 : 0) : clamp(o[k], 0, 1); if (this.o.play && !was) { this.k = null; this.hush = 0; this.pos = 0; this.left = 0; this.bars = null; } if (!this.o.play && was) { this.pan.calm('ambient'); this.wander(true); } if (this.o.rest < 0.04) this.hush = 0; }
  val(k) { return this.live[k] ?? this.o[k]; }
  wander(stop) {   // Let it drift: every knob moves slowly around where you left it
    const d = stop ? 0 : this.o.drift, s = this.t / this.sr; this.live = {}; const was = this.pan.live; this.pan.live = {}; if (d > 0.01) DRIFTS.forEach((k, i) => { const [p, a, q, b] = this.waves[i], w = 0.62 * Math.sin(6.2832 * s / p + a) + 0.38 * Math.sin(6.2832 * s / q + b), own = k in AMBIENT, v = clamp((own ? this.o : this.pan.o)[k] + w * d * 0.42, 0.02, 0.98); (own ? this.live : this.pan.live)[k] = v; });
    if (Object.keys(was).length || d > 0.01) this.pan.dirty = true;
  }
  pattern(old) {   // thirty-two steps: how likely each is to sound (its rank), and where it sits between low (-1) and high (1)
    const kind = Math.floor(this.r() * 5), per = [8, 12, 16, 6][Math.floor(this.r() * 4)], ph = this.r(); let w = this.r() * 2 - 1;
    const at = (i) => { const x = (i / per + ph) % 1; if (kind === 0) return Math.sin(x * 6.2832); if (kind === 1) return x * 2 - 1; if (kind === 2) return 1 - x * 2; if (kind === 3) return i % 4 < 2 ? -0.8 + 0.3 * Math.sin(x * 6.28) : 0.7 * Math.sin(x * 6.28 + 1); w += (this.r() - 0.5) * 0.9; if (w > 1) w = 2 - w; if (w < -1) w = -2 - w; return w; };
    this.bars = Array.from({ length: LEN }, (_, i) => { const y = at(i), n = { u: this.r(), y: clamp(y + (this.r() - 0.5) * 0.25, -1, 1), p: this.r(), v: this.r(), j: this.r(), d: this.r(), e: this.r() }; return old && this.r() > 0.35 ? old[i] : n; });
  }
  fits(i, avoid) { const n = this.pan.notes[i], bad = (x) => { const d = SAME(n, x); return d > 0.3 && d < 1.45; }; return !avoid.some(bad) && !this.last.some((q) => q.at > this.t - this.sr * 1.6 && bad(q.n)); }
  near(i, avoid, from = 1) { const top = this.pan.notes.length - 1; for (const d of [0, 1, -1, 2, -2, 3, -3]) { const k = i + d; if (k >= from && k <= top && this.fits(k, avoid)) return k; } return -1; }
  play(i, v, edge, wait) { this.last.push({ i, n: this.pan.notes[i], at: this.t }); if (this.last.length > 12) this.last.shift(); this.pan.hit(i, v, edge, wait, 'ambient'); }
  step(len, late, avoid) {
    if (!this.pan.notes) return; const at = this.pos % LEN;
    if (at === 0) {
      if (!this.bars) this.pattern(); else if (--this.left <= 0) this.pattern(this.r() < 0.45 ? this.bars : null); if (this.left <= 0) this.left = Math.max(1, Math.round((1 - this.val('change')) * 7 * (0.7 + this.r() * 0.6)));
      const q = this.val('rest'); if (this.pos && this.r() < q) this.hush = 4 * Math.round(1 + this.r() * q * 9);
    }
    this.pos++; if (this.hush > 0) { this.hush--; return; }
    const s = this.bars[at], often = this.val('often'), chance = Math.min(0.97, (0.05 + 1.15 * Math.pow(often, 1.4)) * WEIGHT[at % 16]), top = this.pan.notes.length - 1, human = this.o.loose, wait = -late + human * s.j * len * 0.95 + (human > 0.02 ? s.j * 0.006 * this.sr : 0);
    const power = clamp(0.16 + 0.62 * this.val('force') + (at % 4 ? -0.05 : 0.05) + (s.v - 0.5) * 0.2 + 0.06 * Math.sin(at / LEN * 6.2832 - 1.5), 0.08, 1);
    if (at % 16 === 0 && s.d < 0.35 + often * 1.1 || at % 16 === 8 && s.d < often * 0.4) { if (this.fits(0, avoid)) { this.play(0, power * 0.95, s.e * 0.4, wait); if (s.u > chance * 0.5) return; } }
    if (s.u > chance) return; const mid = 1 + this.val('high') * (top - 1), want = mid + s.y * (0.6 + this.val('reach') * top * 0.55); let i = Math.round(want < 1 ? 2 - want : want > top ? 2 * top - want : want); i = clamp(i, 1, top);
    const two = this.last.slice(-2); if (two.length === 2 && two[0].i === i && two[1].i === i) i = i < top ? i + 1 : i - 1;
    i = this.near(i, avoid); if (i < 0) return; this.play(i, power, 0.12 + s.e * 0.5, wait);
    if (s.p < this.val('pair') * 0.7 && at % 2 === 0) { const n = this.pan.notes[i], ok = []; for (let j = 1; j <= top; j++) { const d = Math.abs(this.pan.notes[j] - n); if (j !== i && [3, 4, 5, 7, 8, 9, 12].some((x) => Math.abs(d - x) < 0.3) && this.fits(j, avoid)) ok.push(j); } if (ok.length) { const j = ok[Math.floor(s.v * ok.length) % ok.length]; this.play(j, power * 0.8, 0.2 + s.e * 0.4, wait + human * 0.02 * this.sr); } }
  }
  block(n, c, avoid = []) {   // c = the metronome's clock; avoid = notes something else is holding
    if (!this.o.play) return; this.t += n; if ((this.tick = (this.tick || 0) + 1) % 16 === 0) this.wander(); if (!c) { this.k = null; return; }
    const p = c.phase * 4, k = Math.floor(p), len = c.beat / 4, into = (p - k) * len; if (c.src !== this.src) { this.src = c.src; this.k = null; }
    if (k === this.k) return; const first = this.k === null; this.k = k; if (first && into > Math.max(n, this.sr * 0.01)) return; if (c.src !== 'seq') { const bar = ((k % 16) + 16) % 16; if (this.pos % 16 !== bar) { if (this.pos === 0 && bar % 4) return; this.pos = Math.floor(this.pos / 16) * 16 + bar; if (!this.bars) this.pattern(); } }
    this.step(len, into - n, avoid);
  }
  read() { const drift = this.o.play && this.o.drift > 0.01; return { live: drift ? { ...this.live, ...this.pan.live } : null, hush: this.hush > 0 && !!this.o.play, at: this.pos % LEN }; }
}
