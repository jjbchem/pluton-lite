// Tidepool: a pedal that plays small pieces of what it just heard, in time with the music. Original work, made of textbook parts.
// One pool of pieces (short windows on a ten second memory, with speed, glide, filter and grit) does everything; each effect only
// decides which pieces to play and when. Then wobble, a low-pass filter, a reverb and the mix. Speeds are octaves only, so it is always in tune.
// Pure JS, no browser parts. chain.js puts several in a row; run() is per sample, block() brings the clock. Its chance is its own.
import { makeFx, sat } from './fx.js';
import { cleanPedal, TIMES } from './pedal_menu.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, SIZE = 1 << 19, MASK = SIZE - 1;
const RISE = new Float32Array(1026); for (let i = 0; i < 1026; i++) RISE[i] = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, i / 1024));   // half a bell
const SHAPES = [[0.01, 0.03], [0.01, 0.97], [0.5, 0.5], [0.95, 0.04]];   // fade in, fade out: flat, pluck, bell, swell
const PLANS = [[1, 2, 3, 4, 5, 6, 7, 8], [0.75, 1.5, 2, 2.75, 3.5, 4, 5.5, 6], [1, 1.5, 2.5, 3, 4.5, 5, 6.5, 7], [0.25, 0.5, 1, 1.75, 2.75, 4, 5.5, 7.25]];
const ROOM = [[1, 0.16, 0.82, 0.2], [1, 0.42, 0.22, 0.25], [1, 0.7, 0.5, 0.3], [2, 0.9, 0.42, 0.16]];
const PERIOD = [4, 3, 8, 6, 2, 12], OCTS = [1, 2, 1, 0.5, 2, 1, 2, 0.5], EVEN = [2.00, 1.80, 2.51, 2.14, 1.40, 1.50, 0.93, 1.45, 1.00, 1.05, 1.02, 1.00, 1.10, 1.24, 1.40, 1.26, 1.11, 0.79, 2.10, 1.17, 1.41, 1.16, 1.51, 1.88, 1.48, 1.62, 1.05, 1.78, 1.05, 0.99, 0.98, 1.05, 1.58, 1.74, 1.43, 1.58, 0.77, 0.74, 0.73, 0.77, 0.58, 1.62, 0.98, 0.79], RINGS = [420, 1250, 640, 1900, 880, 2600, 520, 1500];

export const soft = (x) => (x > 4 ? 4 + 3 * Math.tanh((x - 4) / 3) : x < -4 ? -4 + 3 * Math.tanh((x + 4) / 3) : x);   // untouched at any sane level

export class Pedal {
  constructor(sr) {
    this.sr = sr; this.o = cleanPedal({}); this.L = new Float32Array(SIZE); this.R = new Float32Array(SIZE); this.w = 0; this.seed = 987654321;
    this.pc = Array.from({ length: 56 }, () => ({ on: false, wait: 0, pos: 0, inc: 1, ik: 1, t: 0, n: 1, fa: 1, fr: 1, gl: 0, gr: 0, f: 0, g: 0, gk: 1, k: 1, a: 0, b: 0, c: 0, d: 0, hold: 0, hc: 0, q: 0, hl: 0, hr: 0 }));
    this.ph = 0; this.k = 0; this.st = sr / 2; this.beat = sr; this.hopT = 0; this.marks = []; this.fast = this.slow = 0; this.wait = 0; this.starts = 0; this.lev = 0;
    this.loops = PERIOD.map(() => ({ left: 0, at: 0, spd: 1, g: 0 })); this.seq = null; this.cave = { at: -1, g: 0 }; this.last = null; this.busy = this.gap = 0; this.mute = this.muteT = 0; this.head = 0; this.age = 0;
    this.live = 0; this.liveT = 0; this.tail = 0; this.mix = this.mixT = 0.5; this.spc = this.spcT = 0.3; this.lift = 0; this.x1 = this.y1 = this.fbx = 0; this.fl = this.fr = 0; this.fbg = 0.4; this.round = 0; this.even = 1;
    this.vd = [new Float32Array(4096), new Float32Array(4096)]; this.vw = 0; this.vp = 0; this.sv = new Float64Array(4); this.fg = 1; this.fgT = 1; this.open = 1; this.fk = 1.8;
    this.room = -1; this.rv = null; this.rg = 0; this.hb = null; this.hp = 0; this.hn = 0; this.held = 0; this.hg = 0;
    this.pin = this.pout = 1e-9; this.hx = this.hy = 0; this.mg = 1; this.act = 0.5; this.stat = { lo: 1e-9, mid: 1e-9, hi: 1e-9, a: 0, b: 0, rate: 0 }; this.l = this.r = 0; this.n = 0; this.vg = this.vgT = this.tg = 1; this.ov = 0;
    this.lp = { state: 0, mem: null, n: 0, len: 0, pos: 0, spd: 1, dir: 1, g: 0, kf: 0.0009, ki: 0.004, slow: false, over: 0, layer: false, level: 0.8, snap: 1, tail: 0, cut: 0 }; this.set({});
  }
  rnd() { let s = this.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.seed = s; return (s >>> 0) / 4294967296; }
  of(a) { return a[Math.floor(this.rnd() * a.length)]; }

  set(o) {
    const was = this.o, q = this.o = cleanPedal({ ...was, ...o }); this.liveT = q.on; if (q.on && !was.on && !this.tail) { this.marks = []; this.round = q.fx > 8 ? 1 : 0; }
    if (q.fx !== was.fx || q.v !== was.v) { this.seq = null; this.cave.g = 0; this.cave.at = -1; this.last = null; this.busy = 0; this.muteT = 0; this.loops.forEach((l) => { l.left = 0; }); for (const p of this.pc) if (p.on && p.wait > 0) p.on = false; else if (p.on && p.n - p.t > 1200) { const u = this.level(p); p.t = 1; p.n = 1201; p.fa = 1e9; p.fr = 1 / 1200; p.gl *= u; p.gr *= u; } this.hopT = 0; }
    const s = q.shape * 3, i = Math.min(2, Math.floor(s)), t = s - i; this.fa = lerp(SHAPES[i][0], SHAPES[i + 1][0], t); this.fro = lerp(SHAPES[i][1], SHAPES[i + 1][1], t);
    this.wob = q.depth * q.depth * 0.006 * this.sr; this.wr = 0.08 * Math.pow(75, q.rate) / this.sr; this.mixT = q.mix; this.spcT = q.space; this.act = q.act; this.vgT = q.gain * 2;
    this.openT = q.filter > 0.985 ? 1 : 0; const hz = 45 * Math.pow(400, q.filter); this.fgT = Math.tan(Math.PI * Math.min(hz, this.sr * 0.44) / this.sr); this.fk = 1.9 - 1.75 * q.res;
    if (q.hold !== was.hold) this.grab(q.hold);
  }
  grab(on) {   // Hold: the last couple of beats, looped into the effect until let go
    if (!on) { this.held = 0; return; }
    const n = this.hn = Math.round(clamp(this.beat * 2, this.sr * 0.6, this.sr * 4)); if (!this.hb) this.hb = [new Float32Array(this.sr * 4 + 8), new Float32Array(this.sr * 4 + 8)];
    for (let i = 0; i < n; i++) { const j = (this.w - n + i) & MASK; this.hb[0][i] = this.L[j]; this.hb[1][i] = this.R[j]; } this.hp = 0; this.held = 1;
  }

  // ---- the clock: from the song, the drums or the step sequencer when they run, else its own
  block(n, c) {
    this.beat = c && c.beat ? c.beat : 60 / this.o.tempo * this.sr; let mult = TIMES[this.o.time][1]; while (this.beat / mult > this.sr * 1.7) mult *= 2;   // slower than this wouldn't fit in the memory
    this.st = Math.max(this.beat / mult, this.sr * 0.045);
    if (c && c.beat && this.st === this.beat / mult) { const d = c.phase * mult - this.ph, e = d - Math.round(d); this.ph += Math.abs(e) > 0.04 ? e : e * 0.3; }
    const f = this.o.follow && c && c.kind ? c : null, E = f ? clamp(f.energy, 0, 1) : 0, hush = f && f.kind === 'breath', s = 1 - Math.exp(-n / this.sr / (hush ? 0.4 : 1.6));   // Follow the song: more of it in the calm, a wash before the peak, room for the peak
    this.lift += ((f ? (hush ? 0.3 : 0.12 - 0.3 * E) : 0) - this.lift) * s; this.mixT = clamp(this.o.mix * (1 + this.lift), 0, 1); this.spcT = clamp(this.o.space + Math.max(0, this.lift) * 0.8, 0, 1); this.act = clamp(this.o.act + (f ? (E - 0.4) * 0.25 : 0), 0, 1);
    this.stat.rate += (this.starts / (n / this.sr) - this.stat.rate) * (1 - Math.exp(-n / this.sr / 3)); this.starts = 0;
    const q = this.pin > 3e-7 && this.pin > this.pout * 0.04 ? clamp(Math.sqrt(this.pin / (this.pout + 1e-9)), 0.3, 1.7) : this.mg, g = this.o.match ? q : 1; this.mg += (g - this.mg) * (1 - Math.exp(-n / this.sr / (g < this.mg ? 0.35 : 1.2)));
  }

  // ---- one piece of the past. back = how long ago it starts (samples), n = how long it sounds
  put(back, n, o = {}) {
    const p = this.pc.find((x) => !x.on); if (!p) return; const { inc = 1, to = inc, g = 1, pan = 0, f = 0, cut = 1000, cutTo = cut, q = 0.8, grit = 0, wait = 0, bell = false } = o;
    n = Math.round(clamp(n, 160, this.sr * 4)); const mean = to === inc ? inc : (to - inc) / Math.log(to / inc), span = mean * n, rev = this.o.reverse;
    back = Math.max(back, (rev ? span : span - n) - wait + 8, 8 - wait); back = Math.min(back, SIZE - 512 - wait - n);
    p.on = true; p.wait = Math.round(wait); p.pos = this.w - back + (rev ? span : 0); p.inc = rev ? -to : inc; p.ik = to === inc ? 1 : Math.pow(rev ? inc / to : to / inc, 1 / n); p.t = 0; p.n = n;
    const least = Math.min(0.5, 0.004 * this.sr / n), a = bell ? 0.5 : Math.max(least, this.fa), r = bell ? 0.5 : Math.max(least, this.fro); p.fa = 1 / (a * n); p.fr = 1 / (r * n);
    p.gl = g * Math.cos((pan + 1) * Math.PI / 4) * 1.414; p.gr = g * Math.sin((pan + 1) * Math.PI / 4) * 1.414; p.f = f; p.a = p.b = p.c = p.d = 0; p.k = 1 / q;
    if (f) { const w = (hz) => Math.tan(Math.PI * clamp(hz, 40, this.sr * 0.4) / this.sr); p.g = w(cut); p.gk = cutTo === cut ? 1 : Math.pow(w(cutTo) / p.g, 32 / n); }
    p.hold = grit ? Math.round(lerp(2, 14, grit) * this.sr / 48000) : 0; p.hc = 0; p.q = grit ? Math.pow(2, 8 - 4 * grit) : 0;
  }
  level(p) { let e = 1; const a = p.t * p.fa, r = (p.n - p.t) * p.fr; if (a < 1) e = RISE[(a * 1024) | 0]; if (r < 1) e *= RISE[(r * 1024) | 0]; return e; }
  mark(j) { const a = this.marks; return a.length ? this.w - a[Math.max(0, a.length - 1 - j)] : this.st; }   // how long ago the last note started, or one before it

  // ---- effects that move in steps
  tick(k) {
    const { v, rep } = this.o, act = this.act, st = this.st, r = () => this.rnd(), side = (i) => (i % 2 ? 0.55 : -0.55), beat = this.beat;
    if ((this.lev > 1e-4 || this.held) && this.mark(0) > Math.max(beat * 2, st * 2)) { this.marks.push(this.w - Math.round(st)); if (this.marks.length > 8) this.marks.shift(); }   // nothing but held sound: call this a start
    switch (this.o.fx) {
      case 0: {
        const many = 1 + Math.round(act * 5), spd = [[1, 2, 1, 2, 2, 1], [1, 0.5, 1, 0.5, 1, 0.5], [2, 2, 2, 2, 2, 2], [1, 2, 0.5, 4, 2, 1]][v];
        for (let j = 0; j < many; j++) {
          const l = this.loops[j], most = Math.min(this.sr * 3.8, SIZE * 0.62 / Math.max(1, spd[j])); let per = PERIOD[j]; while (per > 1 && per * st > most) per = Math.ceil(per / 2); if (k % per !== j % per) continue; const n = Math.min(per * st, most);
          if (l.left <= 0 || this.w - l.at > SIZE * 0.7) { l.left = 1 + Math.round(rep * rep * 14 * (0.6 + 0.8 * r())); l.spd = spd[j]; l.at = this.w - Math.round(n * Math.max(1, l.spd)); l.g = 1; }
          this.put(this.w - l.at, n * 1.04, { inc: l.spd, g: l.g * (l.spd === 4 ? 0.4 : l.spd === 2 ? 0.7 : 1) * 1.1 / Math.sqrt(many), pan: side(j) }); l.left--; l.g *= 0.94;
        } break;
      }
      case 1: {
        if (!this.seq || this.seq.left <= 0 || this.w - this.seq.at > SIZE * 0.6) { const s = this.seq = { left: 8 * (1 + Math.round(rep * 5)), at: this.w - Math.round(Math.min(8 * st, SIZE * 0.35)), s: [] }; for (let i = 0; i < 8; i++) s.s.push([r() < 0.14 ? -1 : Math.floor(r() * 8), r(), r(), Math.floor(r() * 8)]); }
        const s = this.seq, j = k % 8, [slot, a, b, other] = s.s[j]; s.left--; const len = Math.min(st, SIZE * 0.35 / 8), at = (q) => this.w - (s.at + q * len);
        if (slot >= 0) {
          if (v === 0) { if (a < act * 0.4) { this.put(at(slot), st * 0.5, { pan: side(j) }); this.put(at(other), st * 0.5, { wait: st * 0.5, pan: -side(j) }); } else this.put(at(slot), st, a < 0.35 + act * 0.6 ? { f: 1, cut: 250 * Math.pow(24, b), q: 1.6, pan: side(j) * 0.7, g: 1.2 } : { pan: side(j) * 0.7 }); }
          else if (v === 1) this.put(at(slot), st, { inc: a < act ? 0.5 : 1, pan: side(j) * 0.7 });
          else if (v === 2) { const n = 1 + Math.round(act * 3); for (let i = 0; i < n; i++) this.put(at((slot + i * 3) % 8), st * 3, { f: 1, cut: 300 * Math.pow(12, 0.5 + 0.5 * Math.sin(TAU * (k / 32 + i / 4))), cutTo: 300 * Math.pow(12, 0.5 + 0.5 * Math.sin(TAU * ((k + 3) / 32 + i / 4))), q: 1.3, g: 0.75 / Math.sqrt(n), pan: side(i) }); }
          else { this.put(at(slot), st, { grit: a < 0.3 + act * 0.5 ? 0.25 + 0.5 * b : 0, pan: -0.3 }); if (b < act) this.put(at(other), st * 0.5, { wait: st * 0.5, g: 0.8, grit: 0.4, pan: 0.6 }); if (act > 0.8 && k % 4 === 0) this.put(at(0), st * 4, { inc: 0.5, grit: 0.35, f: 1, cut: 900, g: 0.7 }); }
        }
        if (v === 1 && act > 0.75 && k % 4 === 0) this.put(this.w - s.at, st * 8, { bell: true, g: 0.55 }); break;
      }
      case 2: {
        const every = st * 4 > this.sr * 2 ? 1 : 2; if (k % every) break; const pairs = [[[0.5, 1]], [[2, 0.5]], [[1, 2]], [[1, 2], [1, 0.5]]][v], n = st * 2 * every, far = 0.2 + 0.8 * act, echo = Math.min(every === 1 ? 1 : 3, Math.round(rep * 3));
        pairs.forEach(([a, b], i) => { const p = v === 0 ? [b * Math.pow(a / b, far), b] : [a, a * Math.pow(b / a, far)]; for (let e = 0; e <= echo; e++) this.put(n * Math.max(1, p[0], p[1]), n, { inc: p[0], to: p[1], wait: e * n * 0.5, g: 0.8 * Math.pow(0.62, e) / Math.sqrt(pairs.length), pan: pairs.length > 1 ? side(i) : side(e) * 0.6 }); }); break;
      }
      case 5: {
        const since = this.mark(0), hold = (0.8 + rep * rep * 14) * this.sr, g = Math.exp(-since / hold); if (g < 0.03) break;
        if (v === 0) { this.put(since, st, { g, pan: side(k) * 0.6 }); if (r() < act) this.put(since, st * 0.5, { g: g * 0.7, wait: st * 0.5, pan: -side(k) * 0.6 }); }
        else if (v === 1) { const n = 2 + Math.round(act * 6); for (let i = 0; i < n; i++) this.put(since, st * 1.6, { g: g * 1.1 / Math.sqrt(n), wait: i * (0.009 + 0.013 * act) * this.sr * (1 + 0.3 * Math.sin(k * 0.7 + i)), pan: n > 1 ? lerp(-0.8, 0.8, i / (n - 1)) : 0 }); }
        else if (k % 4 === 0) { const n = 2 + Math.round(act * 6); for (let i = 0; i < n; i++) { const b = this.mark(n - 1 - i), up = v === 3 && (i % 2 || r() < 0.3); this.put(b, st * 0.9, { g: g * 0.95 * (up ? 0.7 : 1), inc: up ? 2 : 1, wait: i * st * 0.5, pan: lerp(-0.7, 0.7, i / (n - 1)) }); } }
        break;
      }
      case 6: {
        const again = this.last && r() < rep * 0.65; let s = this.last; if (!again) { const move = r() < 0.25 + 0.75 * act; s = this.last = { at: this.w - Math.round(st * (move ? 1 + Math.floor(r() * 7) : 1)), inc: move && (v === 1 || v === 3) ? this.of([0.5, 1, 2, 2]) : 1, grit: v === 3 && r() < 0.3 + act * 0.6 ? 0.2 + 0.6 * r() * act : 0, burst: move && v === 0 && r() < act * 0.5, cut: 500 * Math.pow(8, r()) }; }
        const back = this.w - s.at; if (back > SIZE * 0.8) { this.last = null; break; }
        if (s.burst) for (let i = 0; i < 4; i++) this.put(back + i * st, st * 0.25, { wait: i * st * 0.25, pan: side(i) }); else if (v === 2) this.put(back, st * 2.6, { bell: true, f: 1, cut: s.cut, q: 1.1, g: 0.8, pan: side(k) * 0.7 }); else this.put(back, st, { inc: s.inc, grit: s.grit, g: s.inc === 2 ? 0.75 : 1, pan: side(k) * 0.4 }); break;
      }
      case 7: {
        if (this.busy <= 0) { this.muteT = 0; if (r() < (0.04 + 0.12 * rep + 0.4 * rep * rep) * (1 + 0.16 * this.gap++)) { this.gap = 0; this.busy = 1 + Math.floor(r() * (1 + 3 * act)); this.last = { back: Math.round(st * (1 + Math.floor(r() * 6))) }; } }
        if (this.busy > 0) {
          this.busy--; this.muteT = 1; const parts = this.of(act > 0.5 ? [1, 2, 4, 4] : [1, 1, 2]), n = st / parts;
          for (let i = 0; i < parts; i++) { const b = r() < act ? st * (1 + Math.floor(r() * 7)) : this.last.back, o = { wait: i * n, pan: side(i) * 0.6 }; if (v === 1) o.inc = this.of([0.5, 2, 2, 1]); if (v === 2) { o.f = 2; o.q = 2.2; o.cut = 400 * Math.pow(6, r()); o.cutTo = 400 * Math.pow(6, r()); o.g = 1.5; } if (v === 3) { o.grit = 0.3 + 0.6 * r(); o.inc = this.of([0.5, 1, 2, r() < act ? 4 : 1]); if (o.inc === 4) o.g = 0.5; } this.put(b, n, o); if (v === 2) for (const e of [1, 2]) this.put(b, n, { ...o, wait: i * n + e * st, g: 1.5 * Math.pow(0.45, e), pan: -o.pan }); }
        } break;
      }
      case 8: {
        const steps = 2 + Math.round(act * 6), since = this.mark(0), g = Math.exp(-since / ((1 + rep * rep * 16) * this.sr)); if (g < 0.03) break; const i = k % steps, b = this.mark((steps - 1 - i) % Math.max(1, Math.min(steps, this.marks.length))), inc = v === 1 ? OCTS[i] : 1;
        this.put(b, st * 0.96, { inc, g: g * (inc === 2 ? 0.75 : 1), pan: lerp(-0.5, 0.5, steps > 1 ? i / (steps - 1) : 0), ...(v === 2 ? { f: 1, cut: 350 * Math.pow(14, r()), q: 1.8 } : {}), ...(v === 3 ? { grit: 0.25 + 0.5 * r(), inc: act > 0.6 ? OCTS[(i * 3) % 8] : 1 } : {}) }); break;
      }
    }
  }

  // ---- effects that flow
  flow() {   // returns how long until it wants calling again
    const { v, rep } = this.o, act = this.act, sr = this.sr, r = () => this.rnd();
    switch (this.o.fx) {
      case 3: {
        const n = lerp(0.34, 0.22, act) * sr, hop = lerp(0.075, 0.016, act) * sr, g = 1.25 / Math.sqrt(n / hop), reach = (0.12 + act * 1.2 + rep * 4) * sr;
        if (v === 0) { this.head += hop * 0.28; let back = this.w - this.head; if (back > reach + n || back < n) { this.head = this.w - n * 1.2; back = n * 1.2; } this.put(back + r() * 0.05 * sr, n * 1.3, { bell: true, g, pan: (r() - 0.5) * (0.5 + act) }); }
        else { const other = v > 1 && r() < 0.42, inc = other ? (v === 2 ? 2 : 0.5) : 1; this.put(n * inc + r() * r() * reach, n, { bell: true, inc, g: g * (inc === 2 ? 0.75 : 1), pan: (r() - 0.5) * (0.6 + 1.2 * act) }); }
        return hop;
      }
      case 4: {
        const c = this.cave, env = clamp(this.lev * 5, 0, 1), wave = Math.sin(TAU * this.age * 0.07); let n = clamp(this.st * 2, 0.09 * sr, 1.1 * sr); if (v === 0) n *= Math.pow(2, act * 1.3 * wave); if (v === 3) n *= Math.pow(2, -act * 2.6 * env); n = clamp(n, 0.045 * sr, 1.6 * sr);
        const fresh = c.at < 0 || c.g < 0.3 || this.w - c.at > SIZE * 0.75 || this.mark(0) < n * 1.2 && c.at < this.w - this.mark(0); if (fresh && (this.lev > 1e-4 || this.held)) { c.at = this.w - Math.round(n * 1.05); c.g = 1; }
        if (c.at >= 0) { const o = { bell: true, g: c.g * 0.95, pan: wave * 0.3 }; if (v === 1) { this.put(this.w - c.at, n * 1, { ...o, inc: 0.5, f: 1, cut: 260 * Math.pow(9, act * (0.5 + 0.5 * wave)), q: 1.5, g: c.g * 1.2 }); } else if (v === 2) { for (const i of [0, 1]) this.put(this.w - c.at, n, { ...o, f: 2, q: 1.5 + 4 * act, cut: 330 * Math.pow(7, 0.5 + 0.5 * Math.sin(TAU * (this.age * 0.05 + i * 0.37))), g: c.g * 1.1, pan: i ? 0.6 : -0.6 }); } else this.put(this.w - c.at, n, o); c.g *= Math.pow(0.001, n / 2 / ((1 + rep * rep * 30) * sr)); }
        return n / 2;
      }
      case 9: case 10: {
        const n = (this.o.fx === 10 ? 0.2 : 0.12) * sr, plan = this.o.fx === 9 ? PLANS[v] : PLANS[1], many = 1 + Math.round(act * 7), deep = this.o.fx === 10 && v !== 1; let all = 0; for (let i = 0; i < many; i++) all += Math.pow(0.84, i) * 0.9 / Math.pow(many, 0.28);
        this.fbg = Math.min(0.8, (deep ? 0.6 : 0.95) / all);   // however many echoes, coming round again never builds up
        for (let i = 0; i < many; i++) {
          const d = plan[i] * this.st; if (d > SIZE - n * 6) continue; const o = { bell: true, g: Math.pow(0.84, i) * 0.9 / Math.pow(many, 0.28), pan: many > 1 ? (i % 2 ? 0.65 : -0.65) * Math.min(1, 0.4 + i * 0.2) : 0 };
          if (this.o.fx === 10) { if (v === 0) { o.f = 1; o.cut = 300 * Math.pow(18, clamp(this.lev * 5, 0, 1)); o.q = 1.7; } else if (v === 1) { o.f = 2; o.cut = RINGS[i]; o.q = 3.2; o.g *= 1.7; } else if (v === 2) { o.inc = [2, 0.5, 1, 2, 0.5, 1, 2, 1][i]; if (o.inc === 2) o.g *= 0.75; } else { const u = many > 1 ? i / (many - 1) : 0.5; this.put(d + n * 2, n, { ...o, inc: 2, g: o.g * u * 0.8 }); o.g *= 1 - u * 0.85; } }
          this.put(d + n * Math.max(1, o.inc || 1) * 0.5, n, o);
        }
        return n / 2;
      }
      default: return 1e9;
    }
  }

  hear(m) {   // always listening, also while off, so the page can pick a sound that suits: how loud, how bright, and where notes start
    const am = m < 0 ? -m : m, s = this.stat; this.fast += (am - this.fast) * (am > this.fast ? 0.01 : 0.0008); this.slow += (this.fast - this.slow) * (this.fast > this.slow ? 0.00025 : 0.0004); this.lev = this.fast;
    s.a += (m - s.a) * 0.017; const h1 = m - s.a; s.b += (h1 - s.b) * 0.23; const h2 = h1 - s.b; s.lo += (s.a * s.a - s.lo) * 1.2e-5; s.mid += (s.b * s.b - s.mid) * 1.2e-5; s.hi += (h2 * h2 - s.hi) * 1.2e-5;
    if (this.wait > 0) this.wait--; else if (this.fast > this.slow * 1.55 + 0.004) { this.wait = this.sr * 0.12; this.starts++; this.marks.push(this.w - Math.round(this.sr * 0.006)); if (this.marks.length > 8) this.marks.shift(); }
  }

  run(l, r) {
    const L0 = l, R0 = r, lp = this.lp, m = (l + r) * 0.5; this.hear(m); this.live += (this.liveT - this.live) * 0.0006; if (this.liveT) this.tail = this.sr * 12; else if (this.tail > 0) this.tail--;
    if (!this.tail && (!lp.state || this.linked)) { this.l = l; this.r = r; if (this.live) { this.live = 0; this.L.fill(0); this.R.fill(0); this.marks = []; for (const p of this.pc) p.on = false; } return; }
    this.n++; this.age += 1 / this.sr;
    // into the memory: you, or what Hold is keeping, plus echoes coming round again
    let a = l * this.live, b = r * this.live;
    this.hg += (this.held - this.hg) * 0.002; if (this.hb && this.hg > 1e-4) { const h = this.hg, n = this.hn, u = this.hp < n / 2 ? this.hp + n / 2 : this.hp - n / 2, g = RISE[(Math.min(this.hp, n - this.hp) / n * 2048) | 0]; a += (this.hb[0][this.hp] * g + this.hb[0][u | 0] * (1 - g) - a) * h; b += (this.hb[1][this.hp] * g + this.hb[1][u | 0] * (1 - g) - b) * h; if (++this.hp >= n) this.hp = 0; }
    const back = this.o.fx > 8 ? 1 : 0; if (this.round !== back) { this.round += (back - this.round) * 0.002; if (Math.abs(back - this.round) < 1e-4) this.round = back; }   // the echoes' way round fades in and out, never cut
    if (this.round) { const g = this.o.rep * this.fbg, u = this.round; this.fl += (this.x1 * g - this.fl) * 0.45; this.fr += (this.y1 * g - this.fr) * 0.45; const c = sat((a + this.fl) * 0.7) / 0.7, d = sat((b + this.fr) * 0.7) / 0.7; if (u === 1) { a = c; b = d; } else { a += (c - a) * u; b += (d - b) * u; } }
    const w = this.w & MASK; this.L[w] = a + 1e-20; this.R[w] = b + 1e-20; this.w++;
    // which pieces, when
    this.ph += 1 / this.st; const k = Math.floor(this.ph); if (k !== this.k) { const go = k > this.k; this.k = k; if (go && (this.liveT || this.held)) this.tick(k); }
    if (--this.hopT <= 0) this.hopT = this.liveT || this.held ? Math.max(200, this.flow()) : 4800;
    let x = 0, y = 0;
    for (const p of this.pc) {
      if (!p.on) continue; if (p.wait > 0) { p.wait--; continue; }
      const fl = Math.floor(p.pos), f = p.pos - fl, i = fl & MASK, j = (i + 1) & MASK; let c, d;
      if (p.hold) { if (--p.hc <= 0) { p.hc = p.hold; p.hl = Math.round(this.L[i] * p.q * 2) / p.q / 2; p.hr = Math.round(this.R[i] * p.q * 2) / p.q / 2; } c = p.hl; d = p.hr; } else { c = this.L[i] + (this.L[j] - this.L[i]) * f; d = this.R[i] + (this.R[j] - this.R[i]) * f; }
      if (p.f) {
        if (p.gk !== 1 && (p.t & 31) === 0) p.g *= p.gk; const g = p.g, D = 1 / (1 + g * (g + p.k)); let v3 = c - p.b, v1 = D * (p.a + g * v3), v2 = p.b + g * v1; p.a = 2 * v1 - p.a; p.b = 2 * v2 - p.b; c = p.f === 1 ? v2 : v1 * p.k;
        v3 = d - p.d; v1 = D * (p.c + g * v3); v2 = p.d + g * v1; p.c = 2 * v1 - p.c; p.d = 2 * v2 - p.d; d = p.f === 1 ? v2 : v1 * p.k;
      }
      const e = this.level(p); x += c * e * p.gl; y += d * e * p.gr; p.pos += p.inc; if (p.ik !== 1) p.inc *= p.ik; if (++p.t >= p.n) p.on = false;
    }
    x = sat(x * 0.8) * 1.25; y = sat(y * 0.8) * 1.25; this.x1 = x; this.y1 = y; this.even += (EVEN[this.o.fx * 4 + this.o.v] - this.even) * 0.002; x *= this.even; y *= this.even;
    if (this.o.only || this.ov) { this.ov += (this.o.only - this.ov) * 0.002; if (!this.o.only && this.ov < 1e-4) this.ov = 0; x += (L0 * this.live - x) * this.ov; y += (R0 * this.live - y) * this.ov; }   // Looper only: no pieces, just you through the wobble, the filter and the room
    // wobble, filter, reverb
    if (this.wob > 0.5) { const V = this.vd; this.vp += this.wr; if (this.vp >= 1) this.vp -= 1; const z = this.vw = (this.vw + 1) & 4095; V[0][z] = x; V[1][z] = y; for (let c = 0; c < 2; c++) { const d = 4 + this.wob * (1 + Math.sin(TAU * (this.vp + c * 0.12))), i = Math.floor(d), f = d - i, u = V[c][(z - i) & 4095], q = u + (V[c][(z - i - 1) & 4095] - u) * f; if (c) y = q; else x = q; } }
    this.fg += (this.fgT - this.fg) * 0.001; this.open += (this.openT - this.open) * 0.001;
    { const g = this.fg, k2 = this.fk, D = 1 / (1 + g * (g + k2)), z = this.sv; let v3 = x - z[1], v1 = D * (z[0] + g * v3), v2 = z[1] + g * v1; z[0] = 2 * v1 - z[0]; z[1] = 2 * v2 - z[1]; x = v2 + (x - v2) * this.open; v3 = y - z[3]; v1 = D * (z[2] + g * v3); v2 = z[3] + g * v1; z[2] = 2 * v1 - z[2]; z[3] = 2 * v2 - z[3]; y = v2 + (y - v2) * this.open; }
    if (this.room !== this.o.room) { this.rg *= 0.997; if (this.rg < 0.002 || !this.rv) { const q = ROOM[this.room = this.o.room]; this.rv = makeFx(q[0], this.sr); this.rv.knobs(q[1], q[2], q[3]); } } else this.rg += (1 - this.rg) * 0.0006;
    this.spc += (this.spcT - this.spc) * 0.0005; this.mix += (this.mixT - this.mix) * 0.0008; this.mute += (this.muteT - this.mute) * 0.006;
    this.rv.run(x, y); const sp = this.spc, sd = sp > 0.5 ? 2 - 2 * sp : 1, sw = Math.min(1, sp * 1.6) * 1.35 * this.rg; x = x * sd + this.rv.l * sw; y = y * sd + this.rv.r * sw;
    // the mix, as loud as what came in
    const on = this.live, mx = this.mix, dry = this.o.fx === 7 ? 1 - this.mute * (1 - this.ov) * Math.min(1, mx * 1.6) : Math.min(1, 2 - 2 * mx), wet = Math.min(1, 2 * mx), dg = 1 + (dry - 1) * on; let ol = L0 * dg + x * wet, or = R0 * dg + y * wet;
    const o1 = (ol + or) * 0.5; this.hx += (m - this.hx) * 0.017; this.hy += (o1 - this.hy) * 0.017; const pi = m - this.hx, po = o1 - this.hy; this.pin += (pi * pi - this.pin) * 1.6e-5; this.pout += (po * po - this.pout) * 1.6e-5;
    this.vg += (this.vgT - this.vg) * 0.0008; this.tg += ((this.liveT || this.o.trails ? 1 : 0) - this.tg) * 0.002; const own = this.vg * this.tg; if (own !== 1) { ol += x * wet * (own - 1); or += y * wet * (own - 1); }   // after the measuring, or Even loudness would undo it
    const mg = 1 + (this.mg - 1) * on; ol *= mg; or *= mg;
    if (lp.state && !this.linked) { this.looper(ol, or); ol += lp.l; or += lp.r; }
    if (this.linked) { ol = soft(ol); or = soft(or); }
    if (!(ol < 9 && ol > -9 && or < 9 && or > -9)) { ol = L0; or = R0; this.L.fill(0); this.R.fill(0); this.rv = null; this.room = -1; this.sv.fill(0); this.fl = this.fr = 0; for (const p of this.pc) p.on = false; this.bad = (this.bad || 0) + 1; }
    this.l = ol; this.r = or;
  }

  // ---- the looper: up to a minute of the finished sound, with one layer on top. States: 0 empty, 1 recording, 2 playing, 3 layering, 4 stopped
  loop(cmd, v) {
    const q = this.lp; if (cmd === 'mem') { q.mem = v; return; } if (cmd === 'level') { q.level = clamp(v, 0, 1); return; } if (cmd === 'snap') { q.snap = v ? 1 : 0; return; } if (cmd === 'speed') { q.spd = [0.25, 0.5, 1, 2, 4].includes(v) ? v : 1; if (q.spd !== 1 && q.state === 3) q.state = 2; return; } if (cmd === 'back') { q.dir = v ? -1 : 1; return; }
    if (cmd === 'fade') { q.kf = v > 0.05 ? Math.min(0.0009, 5 / (v * this.sr)) : 0.0009; q.ki = v > 0.05 ? Math.min(0.004, 5 / (v * this.sr)) : 0.004; return; }   // seconds to die away, and to come back
    if (cmd === 'load') { if (!q.mem || !v || !v.parts || !(v.len > 0)) return; const len = Math.min(Math.floor(v.len), q.mem[0].length - 1); v.parts.forEach((a, i) => { q.mem[i].fill(0); q.mem[i].set(a.subarray(0, len)); }); Object.assign(q, { len, n: len, layer: v.parts.length > 2, state: 4, pos: 0, g: 0, want: 0, over: 0, tail: 0, fade: 0, drop: 0, lg: 1 }); return; }   // a saved loop, ready to play
    if (cmd === 'rec') { if (!q.mem) return; if (q.state === 0) { q.n = 0; q.len = 0; q.pos = 0; q.want = 0; q.layer = false; q.g = 0; q.over = 0; q.state = 1; } else if (q.state === 1) this.close(); else if (q.state === 2) { if (q.spd === 1) { q.state = 3; if (!q.layer) { q.mem[2].fill(0, 0, q.len); q.mem[3].fill(0, 0, q.len); q.layer = true; } } } else if (q.state === 3) q.state = 2; else { if (q.g < 0.01) q.pos = 0; q.state = 2; q.slow = true; } }
    if (cmd === 'stop' && q.state > 1) q.state = 4; if (cmd === 'stop' && q.state === 1) q.state = 0;
    if (cmd === 'undo' && q.layer) { q.drop = 1; if (q.state === 3) q.state = 2; } if (cmd === 'clear' && q.state) { if (q.state === 1 || q.g < 0.01) q.state = 0; else q.state = 5; }
  }
  close() {   // trims to whole beats, so it stays with the music
    const q = this.lp; if (q.n < this.sr * 0.15) { q.state = 0; return; } const most = q.mem[0].length - 1; let len = q.n; if (q.snap) { len = Math.max(1, Math.round(q.n / this.beat)) * this.beat; if (len > most) len = Math.floor(most / this.beat) * this.beat; } len = Math.max(1, Math.round(len));
    if (len > q.n) { q.want = len; return; } q.len = len; q.want = 0; const f = Math.min(len >> 2, Math.round(this.sr * 0.012)), spare = q.n - len; q.fade = f;
    if (spare >= f) for (let c = 0; c < 2; c++) for (let i = 0; i < f; i++) { const u = RISE[(i / f * 1024) | 0]; q.mem[c][i] = q.mem[c][i] * u + q.mem[c][len + i] * (1 - u); } q.tail = spare >= f ? f : 0; q.pos = spare; q.state = 2; q.g = 0; q.slow = false;
  }
  dump() { const q = this.lp; return q.mem && q.state > 1 && q.len ? { len: q.len, parts: q.mem.slice(0, q.layer ? 4 : 2).map((a) => a.slice(0, q.len)) } : null; }   // a copy of the loop, to save
  looper(l, r) {
    const q = this.lp, M = q.mem; q.l = q.r = 0;
    if (q.state === 1) { M[0][q.n] = l; M[1][q.n] = r; q.n++; if (q.want ? q.n >= q.want : q.n >= M[0].length - 1) this.close(); return; }
    q.g += q.state === 5 ? -q.g * 0.0009 : q.state > 3 ? -q.g * q.kf : (1 - q.g) * (q.slow ? q.ki : 0.004); if (q.state === 5 && q.g < 0.002) { q.state = 0; return; } if (q.state === 4 && q.g < 0.001) return;
    if (q.tail < q.fade && q.dir > 0) { const i = q.tail++, u = RISE[(i / q.fade * 1024) | 0]; if (i < q.len) { M[0][i] = M[0][i] * u + l * (1 - u); M[1][i] = M[1][i] * u + r * (1 - u); } }   // no click where the end meets the start
    const i = Math.floor(q.pos), f = q.pos - i, j = i + 1 >= q.len ? 0 : i + 1; let a = M[0][i] + (M[0][j] - M[0][i]) * f, b = M[1][i] + (M[1][j] - M[1][i]) * f;
    if (q.layer) { q.lg = (q.lg === undefined ? 1 : q.lg) + ((q.drop ? 0 : 1) - (q.lg === undefined ? 1 : q.lg)) * 0.002; a += (M[2][i] + (M[2][j] - M[2][i]) * f) * q.lg; b += (M[3][i] + (M[3][j] - M[3][i]) * f) * q.lg; if (q.drop && q.lg < 0.003) { q.layer = false; q.drop = 0; q.lg = 1; } }
    q.over += ((q.state === 3 ? 1 : 0) - q.over) * 0.003; if (q.over > 0.001 && q.layer && q.spd === 1) { M[2][i] += l * q.over; M[3][i] += r * q.over; }
    q.pos += q.spd * q.dir; if (q.pos >= q.len) q.pos -= q.len; else if (q.pos < 0) q.pos += q.len; const g = q.g * q.level; q.l = a * g; q.r = b * g;
  }
  read() {   // for the page: the lights, what it hears, and the looper
    const s = this.stat, all = s.lo + s.mid + s.hi + 1e-12, q = this.lp, near = [];
    for (const p of this.pc) if (p.on && p.wait <= 0) near.push([clamp((this.w - p.pos) / this.sr, 0, 11), this.level(p) * (p.gl + p.gr) / 2, Math.abs(p.inc), (p.gr - p.gl) / (p.gr + p.gl + 1e-9)]);
    return { near, rate: s.rate, bright: s.hi / all * 6 > 1 ? 1 : s.hi / all * 6, bass: s.lo / all, loud: Math.sqrt(all), loop: q.state, at: !q.state ? 0 : q.state === 1 ? q.n / this.sr : q.len ? q.pos / q.len : 0, len: q.len / this.sr, layer: q.layer, step: this.k };
  }
}
