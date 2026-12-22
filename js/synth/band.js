// The Song's band: brass, bells, bass, strings and the big gestures (booms, risers, sirens) that the styles in styles.js play. Pure JS.
// engine.js runs it before the cartridges, so it sits in the same room as the drones and the Song's levelling hears it. No band = the engine is untouched, bit for bit.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), TAU = Math.PI * 2, hz = (n) => 440 * Math.pow(2, (n - 69) / 12), TICK = 32;

// w: 0 saw, 1 square, 2 soft (sine with a little edge), 3 bell (one sine bends another), 4 organ (drawbars)
// a, d, s, r: how it starts, settles, holds and lets go · cut: where the filter rests, in octaves above the note · fe, fa, fd: how far it opens, how fast, how it closes
// det: spread of its two sides in cents · sub: an octave below · vib: cents · send: into the band's own echo
export const INST = {
  titan:  { w: 0, det: 9, sub: 0.35, a: 0.35, d: 2.5, s: 0.8, r: 0.9, cut: 0.6, base: 150, fe: 2.6, fa: 0.7, fd: 2.2, res: 0.35, g: 0.6, send: 0.1 },   // slow, huge brass
  stab:   { w: 0, det: 12, sub: 0.2, a: 0.008, d: 0.5, s: 0.25, r: 0.35, cut: 0.5, base: 180, fe: 3, fa: 0.01, fd: 0.35, res: 0.4, g: 0.62, send: 0.25 },
  strings:{ w: 0, det: 14, sub: 0, a: 0.7, d: 1, s: 0.9, r: 1.3, cut: 2.2, base: 700, fe: 0.4, fa: 1, fd: 2, res: 0.1, g: 0.42, vib: 5, send: 0.1 },
  organ:  { w: 4, det: 3, sub: 0, a: 0.05, d: 1, s: 1, r: 0.45, cut: 4, base: 2500, fe: 0, fa: 1, fd: 1, res: 0, g: 0.5, send: 0 },
  sweep:  { w: 0, det: 18, sub: 0.2, a: 1.2, d: 4, s: 0.9, r: 1.6, cut: 0.4, base: 160, fe: 3.6, fa: 3.5, fd: 4, res: 0.62, g: 0.5, send: 0.15 },   // a pad whose filter climbs right through it
  bell:   { w: 3, det: 2, sub: 0, a: 0.003, d: 1.6, s: 0, r: 1.8, cut: 6, base: 9000, fe: 0, fa: 1, fd: 1, res: 0, ratio: 3.5, bend: 1.5, g: 0.42, send: 0.45 },
  box:    { w: 3, det: 1, sub: 0, a: 0.002, d: 0.55, s: 0, r: 0.6, cut: 6, base: 9000, fe: 0, fa: 1, fd: 1, res: 0, ratio: 4, bend: 0.9, g: 0.42, send: 0.35 },
  glass:  { w: 3, det: 4, sub: 0, a: 0.25, d: 3, s: 0.5, r: 2.4, cut: 6, base: 9000, fe: 0, fa: 1, fd: 1, res: 0, ratio: 2, bend: 0.5, g: 0.36, vib: 6, send: 0.35 },
  pluck:  { w: 0, det: 7, sub: 0.15, a: 0.003, d: 0.28, s: 0.05, r: 0.2, cut: 0.4, base: 140, fe: 3.2, fa: 0.004, fd: 0.16, res: 0.5, g: 0.55, send: 0.3 },   // the running sequences
  square: { w: 1, det: 5, sub: 0, a: 0.004, d: 0.22, s: 0.2, r: 0.16, cut: 1, base: 200, fe: 2.4, fa: 0.004, fd: 0.2, res: 0.45, g: 0.4, send: 0.3 },
  bass:   { w: 0, det: 5, sub: 0.6, a: 0.006, d: 0.35, s: 0.55, r: 0.12, cut: 0.9, base: 110, fe: 2.2, fa: 0.006, fd: 0.22, res: 0.4, g: 0.7, send: 0, low: 1 },
  floor:  { w: 2, det: 2, sub: 0.35, a: 0.05, d: 2, s: 0.9, r: 0.6, cut: 2.2, base: 220, fe: 0.8, fa: 0.2, fd: 1.5, res: 0.1, g: 0.8, send: 0, low: 1 },   // a held low note you feel
  growl:  { w: 1, det: 11, sub: 0.7, a: 0.02, d: 0.8, s: 0.8, r: 0.3, cut: 0.7, base: 90, fe: 2.8, fa: 0.09, fd: 0.7, res: 0.6, g: 0.55, send: 0, low: 1 },
  hero:   { w: 0, det: 8, sub: 0.25, a: 0.06, d: 1.5, s: 0.85, r: 0.7, cut: 2, base: 500, fe: 1.4, fa: 0.12, fd: 1.4, res: 0.25, g: 0.6, vib: 16, send: 0.35 },   // the soaring lead
  voice:  { w: 2, det: 4, sub: 0, a: 0.14, d: 1, s: 0.9, r: 0.8, cut: 3.2, base: 700, fe: 0.4, fa: 0.3, fd: 1, res: 0.1, g: 0.62, vib: 22, send: 0.4 },
  siren:  { w: 1, det: 6, sub: 0.2, a: 0.5, d: 1, s: 1, r: 1.2, cut: 1.4, base: 400, fe: 1.2, fa: 1, fd: 2, res: 0.5, g: 0.36, vib: 10, send: 0.4 },
};
function saw(t, d) { let y = 2 * t - 1; if (t < d) { const x = t / d; y -= x + x - x * x - 1; } else if (t > 1 - d) { const x = (t - 1) / d; y -= x * x + x + x + 1; } return y; }
const osc = (w, t, d) => (w === 0 ? saw(t, d) : w === 1 ? (saw(t, d) - saw(t < 0.5 ? t + 0.5 : t - 0.5, d)) * 0.75 : w === 2 ? Math.sin(TAU * t) + 0.18 * Math.sin(2 * TAU * t) + 0.08 * Math.sin(3 * TAU * t) : Math.sin(TAU * t) + 0.55 * Math.sin(2 * TAU * t) + 0.3 * Math.sin(3 * TAU * t) + 0.22 * Math.sin(4 * TAU * t) + 0.1 * Math.sin(6 * TAU * t));

export class Band {
  constructor(sr, seed = 1) {
    this.sr = sr; this.s = (seed * 2654435761) >>> 0 || 1; this.l = this.r = 0; this.n = 0; this.q = []; this.open = 0; this.grit = 0; this.soft = 0; this.lv = { lead: 1, seq: 1, bells: 1, chords: 1, bass: 1 }; this.aim = { ...this.lv }; this.throb = 0; this.wave = 0; this.th = 0; this.tho = 0;
    this.v = Array.from({ length: 22 }, () => ({ on: false, i: null, line: '', n: 60, goal: 60, k: 1, e: 0, st: 0, fe: 0, fs: 0, t: 0, off: 0, v: 1, a: 0, b: 0, c: 0, h: 0, da: 0, db: 0, g: 0.1, D: 1, x: new Float64Array(4), pl: 0.7, pr: 0.7, ph: 0, ramp: 0 }));
    this.boom = { t: 1e9, v: 0, p: 0, z: 0, f: 40 }; this.rise = null; this.nz = new Float64Array(4); this.dl = new Float32Array(Math.ceil(sr * 2)); this.dr = new Float32Array(this.dl.length); this.dp = 0; this.wait = Math.round(sr * 0.5); this.fb = 0.45; this.la = this.lb = 0; this.dcx = this.dcy = 0;
  }
  rnd() { this.s = (this.s + 0x6d2b79f5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  echo(samples, fb) { this.wait = clamp(Math.round(samples), 100, this.dl.length - 2); this.fb = clamp(fb, 0, 0.75); }
  // play(name, note, { at: samples from now, len: samples, v: 0-1, pan: -1..1, line: one voice that slides from note to note, glide: s, from: a note to slide in from, ramp: swell all the way })
  play(name, note, o = {}) { if (!INST[name] || !Number.isFinite(note)) return; this.q.push({ name, note, at: this.n + Math.max(0, Math.round(o.at || 0)), len: this.sr, v: 0.8, pan: 0, ...o, t: this.n + Math.max(0, Math.round(o.at || 0)) }); this.dirty = true; }
  hit(v = 1, note = 28, at = 0) { this.q.push({ name: '*boom', note, v, t: this.n + Math.round(at) }); this.dirty = true; }
  climb(len, v = 1, at = 0) { this.q.push({ name: '*rise', len, v, t: this.n + Math.round(at) }); this.dirty = true; }   // noise that opens up, and stops dead when the peak lands
  cancel(keep) { this.q = this.q.filter((e) => keep && keep(e)); }
  settle(tones) {   // the chord changed: anything held that would sit a half-step from it lets go
    const bad = (n) => tones.some((t) => { const d = (((n - t) % 12) + 12) % 12; return d > 0.5 && d < 1.5 || d > 10.5 && d < 11.5; }); for (const v of this.v) if (v.on && v.st < 3 && bad(v.goal)) { v.st = 3; v.fast = v.i.r > 0.8; }
  }
  calm(quick) { this.q = []; for (const v of this.v) if (v.on) { v.st = 3; if (quick) v.fast = true; } this.rise = null; }
  start(e) {
    if (e.name === '*boom') { this.boom.t = 0; this.boom.v = e.v; this.boom.p = 0; this.boom.f = hz(e.note); return; } if (e.name === '*rise') { this.rise = { t: 0, len: Math.max(1, e.len), v: e.v, g: 0 }; return; }
    const I = INST[e.name]; let v = e.line ? this.v.find((q) => q.on && q.line === e.line && q.st < 3 && q.name === e.name) : null;
    if (v) { v.goal = e.note; v.k = e.glide ? 1 - Math.exp(-TICK / this.sr / (e.glide * 0.35)) : 1; v.off = this.n + e.len; v.v = e.v; v.fs = 1; return; }   // the same line slides on without starting again
    v = this.v.find((q) => !q.on) || this.v.reduce((a, b) => (b.st === 3 && a.st !== 3 ? b : a.st === 3 && b.st !== 3 ? a : b.e * b.v < a.e * a.v ? b : a));
    v.on = true; v.i = I; v.name = e.name; v.line = e.line || ''; v.goal = e.note; v.n = Number.isFinite(e.from) ? e.from : e.note; v.k = Number.isFinite(e.from) ? 1 - Math.exp(-TICK / this.sr / ((e.glide || 0.2) * 0.35)) : 1; v.e = 0; v.role = e.role || 'chords'; v.st = 1; v.fe = 0; v.fs = 1; v.age = 0; v.off = this.n + e.len; v.v = e.v; v.fast = false; v.ramp = e.ramp ? 1 / e.len : 0;
    v.a = this.rnd(); v.b = this.rnd(); v.c = v.h = 0; if (I.w === 3) { v.a = v.b = 0; } v.x.fill(0); const p = clamp(e.pan, -1, 1) * 0.8; v.pl = Math.cos((p + 1) * Math.PI / 4) * 1.3; v.pr = Math.sin((p + 1) * Math.PI / 4) * 1.3; v.att = I.a * Math.pow(6, this.soft); this.tune(v);
  }
  tune(v) {
    const I = v.i, dt = TICK / this.sr; v.n += (v.goal - v.n) * v.k; if (Math.abs(v.goal - v.n) < 0.001) v.n = v.goal; v.age += dt;
    const vib = I.vib ? I.vib * clamp((v.age - 0.35) / 0.9, 0, 1) * Math.sin(TAU * 5.1 * v.age) : 0, f = hz(v.n + vib / 100), top = this.sr * 0.42; v.f = f; v.da = Math.min(0.45, f * Math.pow(2, -I.det / 1200) / this.sr); v.db = Math.min(0.45, f * Math.pow(2, I.det / 1200) / this.sr);
    if (v.fs === 1) { v.fe += (1.2 - v.fe) * (1 - Math.exp(-dt / I.fa)); if (v.fe >= 1) { v.fe = 1; v.fs = 2; } } else v.fe += (0.12 - v.fe) * (1 - Math.exp(-dt / I.fd));
    const cut = clamp((I.base + f * Math.pow(2, I.cut)) * Math.pow(2, I.fe * v.fe * (0.55 + 0.45 * v.v) + this.open * (I.low ? 0.6 : 1) + (v.role === 'chords' || v.role === 'bass' ? this.tho : 0)), 60, Math.min(I.w === 3 || I.w === 4 ? 14000 : 9000, top)); v.g = Math.tan(Math.PI * cut / this.sr); v.R = 2 * (1 - I.res * 0.82); v.D = 1 / (1 + v.g * (v.g + v.R));
    v.gn = 1.45 * I.g * v.v * v.v * this.lv[v.role] * (f > 700 && I.w === 3 ? Math.pow(700 / f, 0.5) : f > 1200 ? Math.pow(1200 / f, 0.35) : 1);   // high notes a little quieter: ears are sharp up there
    v.ka = 1 - Math.exp(-1 / this.sr / Math.max(0.0015, v.att * 0.6)); v.kd = 1 - Math.exp(-1 / this.sr / (I.d * 0.6)); v.kr = 1 - Math.exp(-1 / this.sr / (v.fast ? 0.06 : I.r * 0.5));
  }
  run() {
    if (this.dirty) { this.q.sort((a, b) => a.t - b.t); this.dirty = false; } while (this.q.length && this.q[0].t <= this.n) this.start(this.q.shift());
    let x = 0, y = 0, sx = 0, sy = 0; const tick = this.n % TICK === 0; if (tick) { for (const k in this.lv) this.lv[k] += (this.aim[k] - this.lv[k]) * 0.02; this.th = (this.th + this.wave * TICK) % 1; this.tho = -this.throb * Math.cos(TAU * this.th); }
    for (const v of this.v) {
      if (!v.on) continue; const I = v.i; if (tick) this.tune(v); if (v.st < 3 && this.n >= v.off) v.st = 3;
      if (v.ramp && v.st === 1) { v.e += v.ramp; if (v.e >= 1) v.e = 1; } else if (v.st === 1) { v.e += (1.15 - v.e) * v.ka; if (v.e >= 1) { v.e = 1; v.st = 2; } } else if (v.st === 2) v.e += (I.s - v.e) * v.kd; else v.e -= v.e * v.kr; if (v.e < 1e-4 && v.st > 1) { v.on = false; continue; }
      v.a += v.da; if (v.a >= 1) { v.a -= 1; v.h ^= 1; } v.b += v.db; if (v.b >= 1) v.b -= 1; let a, b;
      if (I.w === 3) { v.c += v.da * I.ratio; if (v.c >= 1) v.c -= 1; const m = Math.sin(TAU * v.c) * I.bend * v.e * v.e * Math.min(1, 550 / v.f) / TAU; a = Math.sin(TAU * (v.a + m)); b = Math.sin(TAU * (v.b + m)); }
      else { a = osc(I.w, v.a, v.da); b = osc(I.w, v.b, v.db); if (I.sub) { const s = Math.sin(Math.PI * (v.a + v.h)) * I.sub * 1.2; a += s; b += s; } if (I.w === 4) { a *= 0.55; b *= 0.55; } }
      if (I.w !== 3) { const s = v.x, g = v.g, R = v.R, D = v.D; let h = (a - (R + g) * s[0] - s[1]) * D, bp = g * h + s[0], lp = g * bp + s[1]; s[0] = g * h + bp; s[1] = g * bp + lp; a = lp; h = (b - (R + g) * s[2] - s[3]) * D; bp = g * h + s[2]; lp = g * bp + s[3]; s[2] = g * h + bp; s[3] = g * bp + lp; b = lp; }
      const e = v.e * v.gn, L = (I.low ? (a + b) * 0.5 : a * 0.8 + b * 0.3) * e * v.pl, Q = (I.low ? (a + b) * 0.5 : b * 0.8 + a * 0.3) * e * v.pr; x += L; y += Q; if (I.send) { sx += L * I.send; sy += Q * I.send; }
    }
    const B = this.boom; if (B.t < 6 * this.sr) {   // a deep thud: falls two octaves in a blink, then hangs there
      const t = B.t++ / this.sr; B.p += B.f * (1 + 3 * Math.exp(-t / 0.045)) / this.sr; if (B.p >= 1) B.p -= 1; B.z += ((this.rnd() * 2 - 1) * Math.exp(-t / 0.05) - B.z) * 0.08; const w = (Math.sin(TAU * B.p) + 0.25 * Math.sin(2 * TAU * B.p)) * Math.exp(-t / 1.1) * Math.min(1, t / 0.004) * 0.75 + B.z * 1.2; x += w * B.v; y += w * B.v;
    }
    const U = this.rise; if (U) {
      const u = U.t++ / U.len, done = u >= 1, z = this.nz; if (U.t % TICK === 1) { U.k = Math.tan(Math.PI * Math.min(this.sr * 0.4, 260 * Math.pow(26, Math.min(1, u))) / this.sr); U.d = 1 / (1 + U.k * (U.k + 0.7)); } U.g += ((done ? 0 : Math.pow(u, 2.2)) - U.g) * (done ? 0.002 : 0.01); if (done && U.g < 1e-4) this.rise = null;
      const g = U.k, D = U.d; let h = (this.rnd() * 2 - 1 - (0.7 + g) * z[0] - z[1]) * D, bp = g * h + z[0], lp = g * bp + z[1]; z[0] = g * h + bp; z[1] = g * bp + lp; const a = bp; h = (this.rnd() * 2 - 1 - (0.7 + g) * z[2] - z[3]) * D; bp = g * h + z[2]; lp = g * bp + z[3]; z[2] = g * h + bp; z[3] = g * bp + lp; x += a * U.g * U.v * 0.4; y += bp * U.g * U.v * 0.4;
    }
    if (this.grit > 0.01) { const k = 1 + this.grit * 4, m = 1 / (1 + this.grit * 1.6); x = Math.tanh(x * k) * m; y = Math.tanh(y * k) * m; }
    const at = this.dp - this.wait, j = at < 0 ? at + this.dl.length : at, el = this.dl[j], er = this.dr[j]; this.la += (el - this.la) * 0.35; this.lb += (er - this.lb) * 0.35;   // echoes swing from side to side and dull as they go
    this.dl[this.dp] = sx + this.lb * this.fb; this.dr[this.dp] = sy * 0.6 + this.la * this.fb; if (++this.dp >= this.dl.length) this.dp = 0; x += this.la; y += this.lb;
    this.l = x; this.r = y; this.n++;
  }
}
