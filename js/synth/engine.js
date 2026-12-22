// Charon's sound engine. Plain JavaScript with no browser parts, so it runs in the audio thread (worklet.js) and in
// tests alike. Everything is worked out per sample, so any output can be patched into any input, even in a loop
// (a loop is one sample late). Slow settings (knob smoothing, filter tuning) are refreshed every 16 samples.
import { PARAMS, INDEX, STACKS, OUT_INDEX, IN_INDEX, INS, OUTS, MAX_CABLES, stepToNote } from './spec.js';
import { makeFx, sat, rnd } from './fx.js';

const TAU = Math.PI * 2, TICK = 16;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const hzOf = (n) => 440 * Math.pow(2, (n - 69) / 12);
const O = OUT_INDEX, I = IN_INDEX;
const SPREAD = [0, 1, -1, 0.53, -0.71];

// Band-limited step: rounds the corner where a wave jumps, so high notes don't alias
function blep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}
// shape 0 = triangle, 0.5 = saw, 1 = narrow pulse
export function osc(t, dt, shape) {
  const saw = 2 * t - 1 - blep(t, dt);
  if (shape <= 0.5) { const a = shape * 2, tri = 1 - 4 * Math.abs(t - 0.5); return tri + (saw - tri) * a; }
  const b = shape * 2 - 1, w = 0.5 - 0.4 * b;
  let u = t + 1 - w; if (u >= 1) u -= 1;
  const pulse = (saw - (2 * u - 1 - blep(u, dt))) * 0.62 + (1 - 2 * w) * 0.62;
  return saw + (pulse - saw) * Math.min(1, b * 2.5);
}

class Swarm {
  constructor() {
    this.t = Array.from({ length: 5 }, () => rnd()); this.inc = new Float64Array(5); this.g = new Float64Array(5);
    this.last = new Float64Array(5); this.fm = 0; this.w = new Float64Array(5); this.wt = new Float64Array(5); this.wn = new Float64Array(5);
  }
  tick(note, spread, drift, stack, mask, tangle, p, t1, sr) {
    const base = hzOf(note), r = STACKS[stack][1];
    let on = 0; this.fm = tangle * tangle * 3;
    for (let i = 0; i < 5; i++) if (mask >> i & 1) on++;
    for (let i = 0; i < 5; i++) {
      if ((this.wn[i] -= TICK / sr) <= 0) { this.wn[i] = 0.4 + rnd() * 2.5; this.wt[i] = rnd() * 2 - 1; }
      this.w[i] += (this.wt[i] - this.w[i]) * TICK / sr * 0.8;
      const cents = SPREAD[i] * spread * spread * 150 + this.w[i] * drift * drift * 90;
      this.inc[i] = Math.min(0.45, base * r[i] * Math.pow(2, cents / 1200 + p[t1 + i] / 12) / sr);
      this.g[i] += ((mask >> i & 1 ? 0.95 / Math.sqrt(on + 0.6) : 0) - this.g[i]) * 0.04;
    }
  }
  run(shape, mul) {
    let s = 0; const fm = this.fm, y = this.last;
    for (let i = 0; i < 5; i++) {
      const dt = clamp(this.inc[i] * mul * (fm ? 1 + fm * y[(i + 1) % 5] : 1), 0, 0.45); let t = this.t[i] + dt; if (t >= 1) t -= 1; this.t[i] = t;
      if (this.g[i] > 1e-4) s += (y[i] = osc(t, dt, shape)) * this.g[i]; else y[i] = 0;
    }
    return s;
  }
}

class Clash {   // two oscillators that bend each other, combined by logic; worked out four times per sample
  constructor() { this.a = rnd(); this.b = rnd(); this.ta = this.tb = 0; this.s = 0; this.reg = 0x5a; this.x = this.y = 0; }
  tick(note, ratio, cross, tone, mode, sr) {
    this.fa = hzOf(note) / sr / 4; this.fb = this.fa * ratio; this.cross = cross * cross * 5; this.mode = mode;
    this.k = 1 - Math.exp(-TAU * Math.min(90 * Math.pow(200, tone), sr * 0.45) / sr);
  }
  run(mul, more) {
    const c = Math.max(0, this.cross + more); let sum = 0;
    for (let i = 0; i < 4; i++) {
      const step = this.mode === 3 ? this.s : 0;
      this.a += Math.min(0.12, this.fa * mul * (c ? Math.pow(2, c * (this.mode === 3 ? step : this.tb)) : 1));
      this.b += Math.min(0.12, this.fb * mul * (c ? Math.pow(2, c * this.ta) : 1));
      if (this.a >= 1) this.a -= 1;
      if (this.b >= 1) {
        this.b -= 1;
        this.reg = (this.reg << 1 | ((this.ta > 0) ^ (this.reg >> 7 & 1))) & 0xff;
        this.s = 0.5 * this.ta + 0.5 * ((this.reg & 7) / 3.5 - 1);
      }
      const A = this.ta = 1 - 4 * Math.abs(this.a - 0.5), B = this.tb = 1 - 4 * Math.abs(this.b - 0.5);
      sum += this.mode === 0 ? A * B * 1.5 : this.mode === 1 ? ((A > 0) !== (B > 0) ? 0.6 : -0.6) : this.mode === 2 ? (A > B ? 0.6 : -0.6) : this.s * 0.95;
    }
    this.x += (sum * 0.25 - this.x) * this.k; this.y += (this.x - this.y) * this.k;
    return this.y;
  }
}

class Voice {
  constructor() { this.t = rnd(); this.u = rnd(); this.v = 0; this.half = 0; this.note = 57; this.goal = 57; this.env = 0; this.stage = 0; this.gate = false; this.key = null; this.keyNote = 57; this.at = 0; this.cv = false; this.own = false; this.look = null; this.w = 0; this.sh = 0.3; this.sb = 0; this.lv = 1; this.hg = 0.05; }
  tick(tune, detune, glide, a, s, r, sr) {
    const k = glide < 0.002 ? 1 : 1 - Math.exp(-TICK / sr / (glide * 0.35));
    this.note += (this.goal - this.note) * k;
    const hz = hzOf(this.note + tune);
    this.i1 = Math.min(0.45, hz / sr); this.i2 = Math.min(0.45, hz * Math.pow(2, detune * detune * 700 / 1200) / sr);
    this.ka = 1.6 / (a * sr); this.kr = 4.6 / (r * sr); this.sus = s;
  }
  trig(on) { if (on) this.stage = 1; else if (this.stage) this.stage = 3; this.gate = on; }
  run(shape, sub, mul) {
    if (this.stage === 1) { this.env += (1.25 - this.env) * this.ka; if (this.env >= 1) { this.env = 1; this.stage = 2; } }
    else if (this.stage === 2) this.env += (this.sus - this.env) * this.kr * 2;
    else if (this.env > 1e-6) this.env -= this.env * this.kr; else this.env = 0;
    const a = Math.min(0.45, this.i1 * mul), b = Math.min(0.45, this.i2 * mul);
    this.t += a; if (this.t >= 1) { this.t -= 1; this.half ^= 1; }
    this.u += b; if (this.u >= 1) this.u -= 1;
    if (this.env === 0) return 0;
    const ts = (this.t + this.half) / 2, ds = a / 2; let sq = ts < 0.5 ? 1 : -1; sq += blep(ts, ds); const th = ts < 0.5 ? ts + 0.5 : ts - 0.5; sq -= blep(th, ds);
    return (osc(this.t, a, shape) + osc(this.u, b, shape)) * 0.42 + sq * sub * 0.45;
  }
}

export class Filter {   // 12 dB state-variable filter whose two integrators overload; runs twice per sample
  constructor() { this.s1 = this.s2 = this.px = 0; this.g = 0.05; this.k = 1; this.dc = 0; this.out = 0; }
  run(x, g) {
    this.dc += (x - this.dc) * 0.0009; x -= this.dc;
    const d = this.drive; x = (sat(x * (1 + d * d * 14) + d * 0.18) - sat(d * 0.18)) * (1 + 0.25 * (1 - d));
    let o = 0; const k = this.k, D = 1 / (1 + g * (g + k));
    for (let i = 0; i < 2; i++) {
      const u = i ? x : (x + this.px) * 0.5;
      const hp = (u - (k + g) * this.s1 - this.s2) * D, bp = g * hp + this.s1, lp = g * bp + this.s2;
      this.s1 = 1.5 * sat((g * hp + bp) / 1.5); this.s2 = 2.2 * sat((g * bp + lp) / 2.2);
      o += this.mode === 0 ? lp : this.mode === 1 ? bp * 1.2 : hp;
    }
    this.px = x;
    return o * 0.5;
  }
}
const tanish = (x) => { const y = x * x; return x * (1 + y * (1 / 3 + y * (2 / 15 + y * 17 / 315))); };

class Lfo {
  constructor() { this.t = 0; this.v = 0; this.goal = 0; this.from = 0; this.next = rnd() * 2 - 1; }
  run(dt, shape) {
    this.t += dt; if (this.t >= 1) { this.t -= Math.floor(this.t); this.from = this.next; this.next = rnd() * 2 - 1; }
    const t = this.t;
    switch (shape) {
      case 0: return Math.sin(TAU * t);
      case 1: return 1 - 4 * Math.abs(t - 0.5);
      case 2: return 2 * t - 1;
      case 3: return 1 - 2 * t;
      case 4: return t < 0.5 ? 1 : -1;
      case 5: return this.next;
      default: return this.from + (this.next - this.from) * t * t * (3 - 2 * t);
    }
  }
}

export class Engine {
  constructor(sr) {
    this.sr = sr; this.n = 0;
    this.want = Float64Array.from(PARAMS, (p) => p.def); this.p = Float64Array.from(this.want);
    this.fixed = PARAMS.map((p) => !!(p.options || p.toggle || p.bits || p.step));
    this.sw = [0, 1, 2, 3].map(() => new Swarm()); this.cl = [new Clash(), new Clash()];
    this.vo = [new Voice(), new Voice()]; this.fi = [new Filter(), new Filter()]; this.lfo = [new Lfo(), new Lfo()]; this.wan = new Lfo(); this.wan.t = rnd();
    this.o = new Float64Array(OUTS.length); this.m = new Float64Array(INS.length); this.patched = new Uint8Array(INS.length); this.cables = [];
    this.light = new Float64Array(6); this.lights = new Float64Array(6); this.swell = new Float64Array(6); this.amp = new Float64Array(8); this.aim = new Float64Array(8); this.bend = new Float64Array(8);
    this.keys = []; this.touch = 0; this.touchs = 0;
    this.slot = [0, 1].map((i) => { const type = this.want[INDEX[`x${i + 1}.type`]]; return { type, fx: makeFx(type, sr), g: 1, dry: 1, wet: 0, id: `x${i + 1}` }; });
    this.seq = { t: 1, i: -1, dir: 1, gate: false, left: 0, note: 57, last: 0, since: 0, cv: 0, high: false, run: false };
    this.gain = 1; this.fol = 0; this.trim = this.trimT = 1; this.ears = null; this.dcl = this.dcr = 0; this.vol = 0; this.dirt = 0;
    this.meters = new Float64Array(8); this.pkL = this.pkR = 0; this.gA = [0, 0]; this.dg = [0, 0];
    this.ids = {
      d: [1, 2, 3, 4, 5, 6].map((i) => Object.fromEntries(PARAMS.filter((p) => p.id.startsWith(`d${i}.`)).map((p) => [p.id.slice(3), INDEX[p.id]]))),
      v: [1, 2].map((i) => Object.fromEntries(PARAMS.filter((p) => p.id.startsWith(`v${i}.`)).map((p) => [p.id.slice(3), INDEX[p.id]]))),
      f: [1, 2].map((i) => Object.fromEntries(PARAMS.filter((p) => p.id.startsWith(`f${i}.`)).map((p) => [p.id.slice(3), INDEX[p.id]]))),
      l: [1, 2].map((i) => Object.fromEntries(PARAMS.filter((p) => p.id.startsWith(`l${i}.`)).map((p) => [p.id.slice(3), INDEX[p.id]]))),
      s: Array.from({ length: 8 }, (_, i) => [INDEX[`s${i + 1}.step`], INDEX[`s${i + 1}.on`]]),
    };
    for (let i = 0; i < 6; i++) this.swell[i] = this.want[this.ids.d[i].hold];
    // In a Song your keys get a lane of their own (hand, set by song.js): past the drones' filters, at a loudness set against the song's. null = off.
    this.hand = null; this.hf = [new Filter(), new Filter()]; this.hgain = 0; this.bg = 1e-4; this.bx = 0; this.duck = 1; this.duckT = 1;
    this.kit = null;   // drums (drums.js), once asked for
    this.chords = null;   // chords without a song (chords.js), only while one sounds
    this.pan = null;   // the handpan (pan.js), once asked for
    this.pedal = null;   // Tidepool (chain.js, pedal.js), once asked for
    this.routes = Array.from({ length: 8 }, () => [0.7, 0.7]);
    this.tick(true);
  }

  // ---- messages from the page
  set(id, v, now) { const i = INDEX[id]; if (i === undefined || !Number.isFinite(v)) return; this.want[i] = clamp(v, PARAMS[i].min, PARAMS[i].max); if (now || this.fixed[i]) this.p[i] = this.want[i]; if (now && id.endsWith('.hold')) this.swell[+id[1] - 1] = this.want[i]; }
  patch(cables) {
    this.cables = cables.slice(0, MAX_CABLES).filter((c) => c[0] in O && c[1] in I && Number.isFinite(c[2])).map((c) => ({ s: O[c[0]], d: I[c[1]], a: c[2] * Math.abs(c[2]) }));
    this.patched.fill(0); this.m.fill(0); for (const c of this.cables) this.patched[c.d] = 1;
  }
  press(i, v) { if (i >= 0 && i < 6 && Number.isFinite(v)) this.light[i] = clamp(v, 0, 1); }
  takesKeys(i) { const s = this.p[this.ids.v[i].src]; return s === 0 || s === 2; }
  keyOn(id, note) {
    this.keys = this.keys.filter((k) => k.id !== id); this.keys.push({ id, note });
    let vs = [0, 1].filter((i) => this.takesKeys(i));
    if (vs.length === 2 && this.p[INDEX['keys.duo']]) {   // the resting voice takes it, else the one that has held longest
      const free = vs.filter((i) => this.vo[i].key === null || this.vo[i].key === 'song');
      vs = [(free.length ? free : vs).sort((a, b) => this.vo[a].at - this.vo[b].at)[0]];
    }
    for (const i of vs) { const v = this.vo[i]; v.key = id; v.keyNote = v.goal = note; v.at = this.n; v.own = !!this.hand; if (v.own) { v.look = this.hand.look[i]; if (v.env < 0.05) v.note = note; } v.trig(true); }
  }
  keyOff(id) {
    this.keys = this.keys.filter((k) => k.id !== id);
    this.vo.forEach((v, i) => {
      if (v.key !== id) return;
      const back = this.keys.filter((k) => !this.vo.some((w) => w.key === k.id)).pop() || (this.p[INDEX['keys.duo']] ? null : this.keys[this.keys.length - 1]);
      if (back) { v.key = back.id; v.keyNote = v.goal = back.note; } else { v.key = null; if (!this.held(i)) v.trig(false); }
    });
  }
  note(i, n) {   // the song plays a voice directly, and steps aside while you hold a key on it
    const v = this.vo[i]; if (v.key !== null && v.key !== 'song') return;
    if (n === null) { if (v.key === 'song') { v.key = null; if (!this.held(i)) v.trig(false); } } else { v.key = 'song'; v.own = false; v.keyNote = v.goal = n; if (v.env < 0.01) v.note = n; v.at = this.n; v.trig(true); }
  }
  allOff() { this.keys = []; this.vo.forEach((v) => { v.key = null; v.cv = false; v.trig(false); }); this.light.fill(0); }
  held(i) {   // something other than a key is holding this voice open
    const s = this.p[this.ids.v[i].src];
    return s === 3 || this.vo[i].cv || (s > 0 && this.seq.gate && this.seq.run);
  }

  step() {   // the sequencer moves on
    const q = this.seq, len = this.p[INDEX['seq.len']], dir = this.p[INDEX['seq.dir']];
    if (dir === 2) q.i = Math.floor(rnd() * len);
    else if (dir === 1 && len > 1) { if (q.i < 0) { q.i = 0; q.dir = 1; } else { if (q.i >= len - 1) q.dir = -1; else if (q.i <= 0) q.dir = 1; q.i = clamp(q.i + q.dir, 0, len - 1); } }
    else q.i = (q.i + 1) % len;
    const [st, on] = this.ids.s[q.i], sc = this.p[INDEX.scale], root = this.p[INDEX.root];
    q.last = q.since; q.since = 0;
    if (this.p[on]) {
      q.note = stepToNote(sc, root, this.p[st]); q.cv = (q.note - 48 - root) / 36; q.gate = true;
      q.left = this.p[INDEX['seq.gate']] * (this.patched[I.clock] ? (q.last || this.sr * 0.25) : 60 * this.sr / this.p[INDEX['seq.bpm']]);
      this.vo.forEach((v, i) => { const s = this.p[this.ids.v[i].src]; if ((s === 1 || s === 2) && v.key === null) { v.goal = q.note; v.trig(true); } });
    } else this.seqOff();
  }
  seqOff() {
    if (!this.seq.gate) return; this.seq.gate = false;
    this.vo.forEach((v, i) => { const s = this.p[this.ids.v[i].src]; if ((s === 1 || s === 2) && v.key === null && !v.cv) v.trig(false); });
  }

  tick(first) {
    const { p, want, m, sr, ids, patched } = this, k = first ? 1 : 1 - Math.exp(-TICK / sr / 0.012);
    for (let i = 0; i < p.length; i++) if (p[i] !== want[i]) { p[i] += (want[i] - p[i]) * k; if (Math.abs(p[i] - want[i]) < 1e-7 * (1 + Math.abs(want[i]))) p[i] = want[i]; }
    const kl = 1 - Math.exp(-TICK / sr / 0.03);
    this.touchs += (this.touch - this.touchs) * kl;
    for (let i = 0; i < 6; i++) {
      const d = ids.d[i];
      this.lights[i] += (this.light[i] - this.lights[i]) * kl;
      const goal = p[d.hold] ? 1 : this.light[i];
      this.swell[i] += (goal - this.swell[i]) * (first ? 1 : 1 - Math.exp(-TICK / sr / (p[d.fade] * 0.35)));
      const C = this.chords, note = (C ? C.note(i, p[d.pitch]) : p[d.pitch]) + p[d.bend] * this.lights[i];
      if (i < 4) this.sw[i].tick(note, p[d.spread], p[d.drift], p[d.stack], p[d.mask], p[d.tangle], p, d.t1, sr);
      else this.cl[i - 4].tick(note, p[d.ratio], p[d.cross], p[d.tone], p[d.mode], sr);
      this.aim[i] = p[d.level] * p[d.level] * this.swell[i]; if (C) this.aim[i] *= C.dr[i].g; this.route(i, p[d.route]);
    }
    for (let i = 0; i < 2; i++) {
      const v = ids.v[i], vo = this.vo[i];
      if (p[v.src] === 3 && !vo.gate) { vo.goal = vo.keyNote = stepToNote(p[INDEX.scale], p[INDEX.root], 0); vo.trig(true); vo.always = true; }
      else if (p[v.src] !== 3 && vo.always) { vo.always = false; if (vo.key === null && !this.held(i)) vo.trig(false); }
      if (vo.key !== null && !this.takesKeys(i)) { vo.key = null; if (!this.held(i)) vo.trig(false); }
      const H = this.hand, y = H && vo.own ? vo.look : null;
      if (y) vo.tick(p[v.tune], y.detune, y.glide, y.attack, y.sustain, y.release * H.ring, sr); else vo.tick(p[v.tune], p[v.detune], p[v.glide], p[v.attack], p[v.sustain], p[v.release], sr);
      if (H) {
        vo.sh += ((y ? y.shape : p[v.shape]) - vo.sh) * k; vo.sb += ((y ? y.sub : p[v.sub]) - vo.sb) * k; vo.lv += (H.lv[i] - vo.lv) * k;
        const hf = this.hf[i]; hf.k = 1.7; hf.drive = 0.06; hf.mode = 0; vo.hg = tanish(Math.PI * clamp(Math.max(500, hzOf(vo.note) * 2.6) * H.open, 150, Math.min(11000, sr * 0.42)) / (2 * sr));   // opens with the note, so high keys aren't dulled
      }
      this.aim[6 + i] = p[v.level] * p[v.level]; this.route(6 + i, p[v.route]);
      const f = ids.f[i], fi = this.fi[i];
      fi.k = 2 * (1 - p[f.res] / 0.92); fi.drive = p[f.drive]; fi.mode = p[f.mode];
      this.gA[i] = p[f.cut]; this.dg[i] = tanish(Math.PI * Math.min(p[f.cut], sr * 0.42) / (2 * sr));
      if (first) fi.g = this.dg[i];
      const s = this.slot[i], type = p[INDEX[s.id + '.type']];
      if (type !== s.type && s.g < 0.002) { s.type = type; s.fx = makeFx(type, sr); }
      const mod = (n) => { const j = I[`${s.id}.${n}`]; return clamp(p[INDEX[`${s.id}.${n}`]] + (j !== undefined && patched[j] ? m[j] : 0), 0, 1); };
      s.fx.knobs(mod('a'), mod('b'), mod('c'));
      const mix = s.type ? mod('mix') : 0;
      s.dryT = Math.min(1, 2 - 2 * mix); s.wetT = Math.min(1, 2 * mix); s.gT = type === s.type ? 1 : 0;
      if (first) { s.dry = s.dryT; s.wet = s.wetT; }
    }
    const seqOn = !!p[INDEX['seq.on']] || (patched[I.clock] === 1);
    if (seqOn && !this.seq.run) { this.seq.run = true; this.seq.i = -1; this.seq.t = 1; } else if (!seqOn && this.seq.run) { this.seqOff(); this.seq.run = false; this.seq.i = -1; }
    if (this.hand) {
      const H = this.hand, on = Math.max(...this.vo.map((v) => (v.own ? Math.min(1, v.env * 2.5) : 0))); this.duckT = 1 - on * (1 - H.room);
      this.hgain += (clamp(Math.sqrt(this.bg), 0.02, 0.4) * H.gain - this.hgain) * (first ? 1 : 1 - Math.exp(-TICK / sr / 0.25));
    }
    const w = p[INDEX.width] * 0.5, d = p[INDEX.dirt];
    this.al = Math.cos((0.5 - w) * Math.PI / 2); this.ar = Math.sin((0.5 - w) * Math.PI / 2);
    this.volT = p[INDEX.volume] * p[INDEX.volume]; this.dirt = d; this.dGain = 1 + d * d * 30; this.dMake = 1 / (1 + d * 1.3);
    this.kl1 = p[ids.l[0].rate] / sr; this.kl2 = p[ids.l[1].rate] / sr; this.seqInc = p[INDEX['seq.bpm']] / 60 / sr;
  }
  route(i, x) { this.routes[i][0] = Math.cos(x * Math.PI / 2); this.routes[i][1] = Math.sin(x * Math.PI / 2); }

  process(L, R, n) {
    const { p, m, o, ids, patched, cables, amp, aim, sr, vo, seq } = this;
    const shId = ids.d.map((d) => d.shape), vs = [ids.v[0].shape, ids.v[1].shape], sub = [ids.v[0].sub, ids.v[1].sub];
    const l1 = ids.l[0].shape, l2 = ids.l[1].shape, ka = 1 - Math.exp(-1 / sr / 0.004), kg = 0.02, jx = INDEX['joy.x'], jy = INDEX['joy.y'];
    const relax = 1 - Math.exp(-1 / sr / 0.25), H = this.hand, K = this.kit, P = this.pedal, C = this.chords, N = this.pan, kb = 1 - Math.exp(-2 * Math.PI * 130 / sr), kp = 1 - Math.exp(-1 / sr / 0.5), kd = 1 - Math.exp(-1 / sr / 0.05), ku = 1 - Math.exp(-1 / sr / 0.35);
    for (let i = 0; i < n; i++, this.n++) {
      if (this.n % TICK === 0) this.tick();
      // cables: last sample's outputs into this sample's inputs
      if (cables.length) { for (const c of cables) m[c.d] = 0; for (const c of cables) m[c.d] += o[c.s] * c.a; }

      // sequencer
      seq.since++;
      if (seq.run) {
        if (patched[I.clock]) { const x = m[I.clock]; if (!seq.high && x > 0.02) { seq.high = true; this.step(); } else if (seq.high && x < 0.005) seq.high = false; }
        else { seq.t += this.seqInc; if (seq.t >= 1) { seq.t -= Math.floor(seq.t); this.step(); } }
        if (seq.gate && p[INDEX['seq.gate']] < 0.995 && --seq.left <= 0) this.seqOff();
      }
      for (let j = 0; j < 2; j++) {   // patched gates
        const g = I['v1.gate'] + j; if (!patched[g]) { if (vo[j].cv) { vo[j].cv = false; if (vo[j].key === null && !this.held(j)) vo[j].trig(false); } continue; }
        const x = m[g]; if (!vo[j].cv && x > 0.02) { vo[j].cv = true; vo[j].trig(true); } else if (vo[j].cv && x < 0.005) { vo[j].cv = false; if (vo[j].key === null && !this.held(j)) vo[j].trig(false); }
      }

      // slow waves
      o[O.l1] = this.lfo[0].run(patched[I['l1.rate']] ? Math.min(0.2, this.kl1 * Math.pow(2, clamp(m[I['l1.rate']] * 4, -10, 10))) : this.kl1, p[l1]);
      o[O.l2] = this.lfo[1].run(patched[I['l2.rate']] ? Math.min(0.2, this.kl2 * Math.pow(2, clamp(m[I['l2.rate']] * 4, -10, 10))) : this.kl2, p[l2]);
      o[O.wander] = this.wan.run(0.35 / sr, 6);

      // drones and voices into the two filters
      let A = 0, B = 0, hl = 0, hr = 0; const shAdd = m[I.shape], cross = m[I.cross] * 3;
      for (let j = 0; j < 8; j++) {
        const pj = patched[j] ? Math.pow(2, clamp(m[j] * 3, -9, 9)) : 1;
        let t = aim[j]; if (patched[8 + j]) t = clamp(t + m[8 + j], 0, 1.2);
        amp[j] += (t - amp[j]) * ka;
        let x;
        if (j < 4) x = amp[j] > 1e-5 || patched[8 + j] ? this.sw[j].run(clamp(p[shId[j]] + shAdd, 0, 1), pj) : 0;
        else if (j < 6) x = this.cl[j - 4].run(pj, cross);
        else { const v = vo[j - 6]; x = v.run(clamp((H ? v.sh : p[vs[j - 6]]) + shAdd, 0, 1), H ? v.sb : p[sub[j - 6]], pj) * v.env; }
        o[O.d1 + j] = x;
        if (H && j > 5) { const v = vo[j - 6]; v.w += ((v.own ? 1 : 0) - v.w) * ka; if (v.w > 1e-4) { const y = this.hf[j - 6].run(x * v.w, v.hg) * v.lv * this.hgain; hl += y * (j === 6 ? 1 : 0.8); hr += y * (j === 6 ? 0.8 : 1); } x *= 1 - v.w; }
        x *= amp[j]; const r = this.routes[j]; A += x * r[0]; B += x * r[1];
        const ax = x < 0 ? -x : x; if (ax > this.meters[j]) this.meters[j] = ax;
      }
      o[O.e1] = vo[0].env; o[O.e2] = vo[1].env; o[O.seqcv] = seq.cv; o[O.seqgate] = seq.gate && seq.run ? 1 : 0; o[O.keyy] = this.touchs;
      for (let j = 0; j < 6; j++) o[O.p1 + j] = this.lights[j];

      for (let j = 0; j < 2; j++) {
        const f = this.fi[j], c = I['f1.cut'] + j;
        if (patched[c]) f.g = tanish(Math.PI * clamp(this.gA[j] * Math.pow(2, clamp(m[c] * 5, -10, 10)), 16, sr * 0.42) / (2 * sr));
        else f.g += (this.dg[j] - f.g) * 0.06;
        o[O.f1 + j] = f.out = f.run((j ? B : A) * 0.8, f.g);
      }
      const a = this.fi[0].out, b = this.fi[1].out;
      const loud = Math.abs(a) + Math.abs(b); this.fol += (loud - this.fol) * (loud > this.fol ? 0.004 : 0.00012);
      o[O.follow] = Math.min(1, this.fol * 1.5); o[O.jx] = p[jx]; o[O.jy] = p[jy];
      let l = a * this.al + b * this.ar, r = a * this.ar + b * this.al;
      if (this.dirt > 0.001) { l = sat(l * this.dGain) * this.dMake; r = sat(r * this.dGain) * this.dMake; }
      if (H) {   // the song steps back while you play, and your notes join it here
        const q = (l + r) * 0.5; this.bx += (q - this.bx) * kb; this.bg += ((q - this.bx) * (q - this.bx) - this.bg) * kp;
        this.duck += (this.duckT - this.duck) * (this.duckT < this.duck ? kd : ku); const dk = this.duck * (K ? 1 - 0.3 * K.pump * Math.min(1, K.gain) : 1); this.dk = dk; l = l * dk + hl; r = r * dk + hr;
      }
      if (C) { C.run(l, r); l += C.l; r += C.r; }
      if (K) K.run();

      for (let j = 0; j < 2; j++) {
        const s = this.slot[j];
        s.g += (s.gT - s.g) * 0.003; s.dry += (s.dryT - s.dry) * 0.003; s.wet += (s.wetT - s.wet) * 0.003;
        if (s.type === 0) continue;
        const e = K && j ? K.send : 0; s.fx.run((l + e) * s.g, (r + e) * s.g);   // while a cartridge is swapped its input and output fade out, then back in
        const d = 1 + (s.dry - 1) * s.g; l = l * d + s.fx.l * s.wet * s.g; r = r * d + s.fx.r * s.wet * s.g; hl *= d; hr *= d;
      }

      // output: no DC, volume, then a limiter that catches peaks at once and lets go slowly
      this.dcl += (l - this.dcl) * 0.0007; this.dcr += (r - this.dcr) * 0.0007; l -= this.dcl; r -= this.dcr;
      if (this.ears) this.ears.hear(H ? ((l + r) - (hl + hr)) * 0.5 / this.dk : (l + r) * 0.5);   // it levels the song, not you
      this.trim += (this.trimT - this.trim) * 0.0002; l *= this.trim; r *= this.trim;
      if (N) { N.run(); l = l * N.back + N.l; r = r * N.back + N.r; }   // the handpan: past the levelling, so a song never turns it down
      if (P) { const both = K && P.o.drums; if (both) { l += K.l; r += K.r; } P.run(l, r); l = P.l; r = P.r; if (K && !both) { l += K.l; r += K.r; } } else if (K) { l += K.l; r += K.r; }
      this.vol += (this.volT - this.vol) * kg * 0.05; l *= this.vol * 0.62; r *= this.vol * 0.62;
      const pk = Math.max(Math.abs(l), Math.abs(r)), need = pk > 0.89 ? 0.89 / pk : 1;
      this.gain = need < this.gain ? need : this.gain + (need - this.gain) * relax;
      l *= this.gain; r *= this.gain;
      if (!(l < 4 && l > -4 && r < 4 && r > -4)) { l = r = 0; this.rescue(); }   // never let a bad number reach the speakers
      L[i] = l; R[i] = r;
      const al = Math.abs(l), ar = Math.abs(r); if (al > this.pkL) this.pkL = al; if (ar > this.pkR) this.pkR = ar;
    }
  }
  rescue() {   // start the parts that remember sound from silence
    this.rescued = (this.rescued || 0) + 1;
    this.fi = [new Filter(), new Filter()]; this.hf = [new Filter(), new Filter()]; this.bg = 1e-4; this.bx = 0; this.cl = [new Clash(), new Clash()]; this.m.fill(0); this.o.fill(0); this.dcl = this.dcr = 0; this.gain = 1;
    for (const s of this.slot) s.fx = makeFx(s.type, this.sr);
    this.n -= this.n % TICK; this.tick(true);
  }
  read() {   // for the meters on the page; clears the peaks
    const r = { v: Array.from(this.meters), l: this.pkL, r: this.pkR, step: this.seq.run ? this.seq.i : -1, lfo: [this.o[O.l1], this.o[O.l2]], env: [this.vo[0].env, this.vo[1].env], cut: this.gain, bad: this.rescued || 0 };
    this.meters.fill(0); this.pkL = this.pkR = 0; return r;
  }
}
