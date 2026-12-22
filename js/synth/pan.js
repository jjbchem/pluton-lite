// The handpan: a steel drum you play with your hands, made from scratch (no recordings). Every field is tuned to a scale, so nothing you hit is wrong.
// Pure JS, no browser parts. engine.js runs pan.run() once per sample, after the Song's levelling and before the pedal; ambient.js plays it by itself.
import { SCALES } from './spec.js';
import { makeFx } from './fx.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), TAU = Math.PI * 2, hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
export const TUNES = [   // cents above the root, null = the synth's own scale. Saved as numbers: new entries at the END
  ['With the synth', 'The same key and scale as the rest of the synth, so it fits whatever is playing', null],
  ['Calm', 'Minor, the classic handpan mood', [0, 200, 300, 500, 700, 800, 1000]], ['Open', 'Five notes, easy and wide', [0, 300, 500, 700, 1000]], ['Bright', 'Five notes, warm and happy', [0, 200, 400, 700, 900]],
  ['Dreamy', 'Major, with a floating top', [0, 200, 400, 700, 1100]], ['Temple', 'Five notes, still and serious', [0, 200, 300, 700, 800]], ['Desert', 'Tense and winding', [0, 100, 400, 500, 700, 800, 1000]], ['Night', 'Minor, with a hopeful step', [0, 200, 300, 500, 700, 900, 1000]],
];
export const PAN = { ring: 0.5, tone: 0.45, touch: 0.35, shim: 0.35, space: 0.45, level: 0.6, extra: 0, tune: 0, alone: 1 };   // extra: four high notes more; alone: the synth's own sound steps aside (never a song)
export const RING = 8, EXTRA = 4;

export function tuneOf(o, scale) {   // the steps of one octave, in cents
  const own = TUNES[o.tune]?.[2]; if (own) return own; const c = SCALES[scale][1]; if (c.length <= 8) return c;
  return [0, 300, 500, 700, 1000].map((x) => c.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)));   // scales with every note in them would let you play a wrong one: five that always agree
}
export function notesOf(o, scale, root) {   // [middle, then the ring from low to high], in semitones where 60 = middle C. The ring starts a fifth above the middle, as on the real thing
  const c = tuneOf(o, scale), n = c.length, ding = 43 + ((root - 7) % 12 + 12) % 12, from = c.reduce((a, x, i) => (Math.abs(x - 700) < Math.abs(c[a] - 700) ? i : a), 0);
  return [ding, ...Array.from({ length: RING + (o.extra ? EXTRA : 0) }, (_, i) => { const s = from + i; return ding + Math.floor(s / n) * 12 + c[s % n] / 100; })];
}
export function placeOf(i) {   // where a field sits: x right, y down, r its size, all against the pan's radius. Low notes nearest you, then left, right, left, right
  if (!i) return { x: 0, y: 0, r: 0.2, a: 0 };
  if (i > RING) { const k = i - RING - 1, side = k % 2 ? 1 : -1, t = (45 + 90 * (k >> 1)) * Math.PI / 180, d = 0.355; return { x: Math.sin(t) * d * side, y: Math.cos(t) * d, r: 0.085, a: 0 }; }
  const k = i - 1, side = k % 2 ? 1 : -1, t = (22.5 + 45 * (k >> 1)) * Math.PI / 180, d = 0.695; return { x: Math.sin(t) * d * side, y: Math.cos(t) * d, r: 0.2 - k * 0.009, a: Math.atan2(Math.cos(t), Math.sin(t) * side) };
}

const MODES = [[1, -0.545, 0.62, 1], [1, 1.455, 0.38, 1.05], [2, -0.38, 0.34, 0.75], [2, 1.22, 0.19, 0.7], [3, 0, 0.22, 0.5], [4, 0, 0.05, 0.3]];   // a handpan field is tuned to a note, its octave and the fifth above that: multiple, which way it's off by, loudness, length
const SHELL = [[437, 0.03, 0.5], [791, 0.022, 0.6], [1213, 0.015, 0.5], [1747, 0.011, 0.35], [2633, 0.007, 0.25]];   // the steel itself: short and without a note
const KIN = [[2, 0, 0.07], [3, 0, 0.04], [1.5, 2, 0.035], [0.5, 2, 0.05], [2 / 3, 4, 0.03]];   // fields that ring along: how far away, which of their modes, how much

const firm = (x) => { const a = x < 0 ? -x : x; if (!(a > 1)) return x; const y = 1 + (a - 1) / (1 + (a - 1) * 0.5); return x < 0 ? -y : y; };   // many hard hits at once press against a ceiling instead of piling up

class Field {
  constructor(sr, note, at) { this.sr = sr; this.note = note; this.f = hz(note); this.n = MODES.length; this.re = new Float64Array(6); this.im = new Float64Array(6); this.c = new Float64Array(6); this.s = new Float64Array(6); this.dr = new Float64Array(6); this.di = new Float64Array(6); this.left = 0; this.on = false; this.hush = 1; this.k = 1; this.age = 1e9; const p = placeOf(at).x * 0.55; this.gl = Math.cos((p + 1) * Math.PI / 4) * 1.2; this.gr = Math.sin((p + 1) * Math.PI / 4) * 1.2; }
  tune(ring, shim) { const long = (0.35 + 3.6 * ring * ring + ring) * Math.pow(220 / this.f, 0.45); for (let m = 0; m < 6; m++) { const [x, d, , t] = MODES[m], w = TAU * Math.min(this.f * x + d * (0.05 + shim * 0.85 * Math.min(1, Math.sqrt(this.f / 330))), this.sr * 0.45) / this.sr, r = Math.exp(-1 / (this.sr * long * t)) * this.k; this.c[m] = Math.cos(w) * r; this.s[m] = Math.sin(w) * r; } }   // it beats a set number of times a second, evenly about the true note
  strike(v, bright, len, only = -1, amt = 1) {
    if (only >= 0 && this.left > 0) return; const eq = Math.pow(220 / this.f, 0.3); this.left = Math.max(8, Math.round(len * this.sr)); this.hush = only >= 0 ? 1 : Math.pow(0.35, 1 / this.left); this.on = true; if (only < 0) this.age = 0;
    for (let m = 0; m < 6; m++) { const [x, , g] = MODES[m], a = only < 0 ? g * Math.pow(x, (bright - 0.5) * 2.4) : MODES[m][0] === MODES[only][0] ? g * amt : 0; this.dr[m] = 0; this.di[m] = -v * eq * a / this.left; }
  }
  run() {
    const { re, im, c, s } = this; let y = 0;
    if (this.left > 0) { this.left--; const h = this.hush, { dr, di } = this; for (let m = 0; m < 6; m++) { let a = dr[m], b = di[m]; dr[m] = a * c[m] - b * s[m]; di[m] = a * s[m] + b * c[m]; a = dr[m]; b = di[m]; const p = re[m] * h, q = im[m] * h; re[m] = p * c[m] - q * s[m] + a; im[m] = p * s[m] + q * c[m] + b; y += re[m]; } return y; }
    for (let m = 0; m < 6; m++) { const p = re[m], q = im[m]; re[m] = p * c[m] - q * s[m]; im[m] = p * s[m] + q * c[m]; y += re[m]; } return y;
  }
  size() { let e = 0; for (let m = 0; m < 6; m++) e += this.re[m] * this.re[m] + this.im[m] * this.im[m]; if (e < 1e-11 && !this.left) { this.on = false; this.re.fill(0); this.im.fill(0); } return Math.sqrt(e); }
}

export class Pan {
  constructor(sr) { this.sr = sr; this.o = { ...PAN }; this.live = {}; this.key = ''; this.fields = []; this.tails = []; this.wait = []; this.struck = []; this.fx = makeFx(1, sr); this.wet = 0; this.gain = 0; this.back = 1; this.backT = 1; this.l = this.r = 0; this.n = 0; this.quiet = 1e9; this.seed = 7;
    this.sh = SHELL.map(([f, t, g]) => ({ re: 0, im: 0, c: Math.cos(TAU * f / sr) * Math.exp(-1 / sr / t), s: Math.sin(TAU * f / sr) * Math.exp(-1 / sr / t), g })); this.air = { re: 0, im: 0, c: 0, s: 0 }; this.nz = 0; this.nk = Math.exp(-1 / sr / 0.004); this.nl = 0; this.kick = 0; this.kickN = 0; this.airN = 0; this.airA = 0; this.now = 0; this.set({}); }
  set(o) { for (const k in PAN) if (Number.isFinite(o[k])) this.o[k] = k === 'tune' ? (TUNES[Math.round(o[k])] ? Math.round(o[k]) : 0) : k === 'extra' || k === 'alone' ? (o[k] ? 1 : 0) : clamp(o[k], 0, 1); this.dirty = true; }
  val(k) { return this.live[k] ?? this.o[k]; }   // live: where ambient mode has let it drift to
  tune(scale, root, follow) {   // a new key: notes that still belong ring on, the rest fade quickly
    const notes = notesOf(follow && this.o.tune ? { ...this.o, tune: 0 } : this.o, scale, root), key = notes.map((x) => x.toFixed(3)).join(); if (key === this.key) return; this.key = key; const fits = (x) => notes.some((y) => Math.abs((((x - y) % 12) + 12.02) % 12 - 0.02) < 0.03);
    this.fields = notes.map((x, i) => { const was = this.fields[i]; if (was && Math.abs(was.note - x) < 0.001) return was; if (was && was.on) { was.left = 0; if (!fits(was.note)) was.k = Math.exp(-1 / this.sr / 0.12); this.tails.push(was); } return new Field(this.sr, x, i); }).concat([]);
    this.notes = notes; this.air.f = hz(notes[0]) / 2; this.dirty = true; if (this.tails.length > 24) this.tails.splice(0, this.tails.length - 24);
  }
  hit(i, v = 0.7, edge = 0.3, wait = 0, who = 'you') { if (this.wait.length < 64) this.wait.push({ i, v: clamp(v, 0.02, 1), edge: clamp(edge, 0, 1), at: this.now + Math.max(0, wait), who }); }   // i = -1 is the steel between the notes
  calm(who) { this.wait = this.wait.filter((x) => x.who !== who); }
  strike({ i, v, edge }) {
    const touch = this.o.touch, len = 0.0065 * Math.pow(0.14, clamp(touch * 0.75 + v * 0.25, 0, 1)), f = this.fields[i], loud = Math.pow(v, 1.1); this.quiet = 0;
    if (f) { f.strike(loud, clamp(this.val('tone') * 0.8 + v * 0.22 + edge * 0.3 - 0.07, 0, 1.1), len); for (const g of this.fields) if (g !== f) for (const [r, m, a] of KIN) if (Math.abs(g.f / f.f / r - 1) < 0.004) g.strike(loud, 0.5, 0.02, m, a / MODES[m][2]); }
    this.kick = loud * (f ? 0.03 + touch * 0.34 : 0.34 + touch * 0.2); this.kickN = Math.max(12, Math.round(len * 0.5 * this.sr)); this.kickA = this.kick / this.kickN; this.nz = Math.max(this.nz, loud * (f ? touch * 0.09 : 0.05 + touch * 0.06)); if (!f || i === 0) { this.airN = Math.round(0.006 * this.sr); this.airA = loud * (f ? 0.1 : 0.34) / this.airN; }
  }
  block(n) {   // now and then: settings, and notes that have rung out
    if (this.dirty) { this.dirty = false; const g = this.val('ring'), s = this.o.shim; this.fields.forEach((f) => f.tune(g, s)); this.tails.forEach((f) => f.tune(g, s)); const p = this.val('space'); this.fx.knobs(0.2 + p * 0.55, 0.55, 0.35); this.wetT = 0.75 * Math.pow(p, 1.4); this.gainT = 2.8 * Math.pow(this.o.level, 1.6); const w = TAU * this.air.f / this.sr, r = Math.exp(-1 / this.sr / 0.16); this.air.c = Math.cos(w) * r; this.air.s = Math.sin(w) * r; }
    this.fields.forEach((f) => { if (f.on) f.size(); f.age += n; }); this.tails = this.tails.filter((f) => (f.size(), f.on)); this.quiet += n;
  }
  get idle() { return !this.wait.length && this.quiet > this.sr * 14 && !this.fields.some((f) => f.on) && !this.tails.length && this.wet2 < 1e-6; }
  run() {
    if (this.n++ % 128 === 0) { this.block(128); this.sleep = this.idle; } this.back += (this.backT - this.back) * 0.00007; if (Math.abs(this.back - this.backT) < 1e-4) this.back = this.backT;
    if (this.wait.length) for (let j = 0; j < this.wait.length; j++) if (this.wait[j].at <= this.now) { const x = this.wait.splice(j--, 1)[0]; if (x.i < this.fields.length) { this.strike(x); this.struck.push({ i: x.i, v: x.v, edge: x.edge, who: x.who, at: this.now }); this.sleep = false; } }
    this.now++; if (this.sleep) { this.l = this.r = 0; return; }
    let l = 0, r = 0; for (const f of this.fields) if (f.on) { const y = f.run(); l += y * f.gl; r += y * f.gr; } for (const f of this.tails) { const y = f.run(); l += y * f.gl; r += y * f.gr; }
    let k = 0; if (this.kickN > 0) { this.kickN--; k = this.kickA; } let m = 0; for (const q of this.sh) { const a = q.re, b = q.im; q.re = a * q.c - b * q.s; q.im = a * q.s + b * q.c - k * q.g; m += q.re; }
    const a = this.air, p = a.re, q = a.im; a.re = p * a.c - q * a.s; a.im = p * a.s + q * a.c; if (this.airN > 0) { this.airN--; a.im -= this.airA; } m += a.re;
    if (this.nz > 1e-6) { this.seed = (this.seed * 16807) % 2147483647; this.nl += (this.seed / 1073741823.5 - 1 - this.nl) * 0.3; m += this.nl * this.nz; this.nz *= this.nk; }
    l += m; r += m; this.fx.run(l * 0.5, r * 0.5); this.wet += (this.wetT - this.wet) * 0.0002; this.gain += (this.gainT - this.gain) * 0.0004; const d = 1 - this.wet * 0.35; this.wet2 = Math.abs(this.fx.l) + Math.abs(this.fx.r);
    l = (l * d + this.fx.l * this.wet) * this.gain; r = (r * d + this.fx.r * this.wet) * this.gain; l = firm(l); r = firm(r); if (!(l < 9 && l > -9 && r < 9 && r > -9)) { l = r = 0; this.key = ''; this.fields = []; this.tails = []; this.fx = makeFx(1, this.sr); this.dirty = true; this.bad = (this.bad || 0) + 1; } this.l = l; this.r = r;
  }
  read() { return this.fields.map((f) => (f.on ? Math.min(1, Math.sqrt(f.size()) * 1.3) : 0)); }
}
