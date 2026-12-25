// Charon's effect cartridges. Each one: knobs(a, b, c) now and then, run(l, r) per sample, result in .l and .r (wet only).
// All original, built from textbook parts (delay lines, a feedback delay network, allpass filters, grains).

const TAU = Math.PI * 2;
export const sat = (x) => (x > 3 ? 1 : x < -3 ? -1 : x * (27 + x * x) / (27 + 9 * x * x));   // tanh, near enough
const lpCoef = (hz, sr) => 1 - Math.exp(-TAU * Math.min(hz, sr * 0.45) / sr);
let seed = 0x2545f491;
export function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; }
export function reseed(n = 0x2545f491) { seed = n | 0 || 1; }

class Line {   // a delay line read with interpolation
  constructor(max) { let n = 2; while (n < max + 4) n *= 2; this.b = new Float32Array(n); this.m = n - 1; this.w = 0; }
  put(x) { this.w = (this.w + 1) & this.m; this.b[this.w] = x; }
  at(d) {   // d samples ago (0 = the one just written)
    const i = d | 0, f = d - i, a = this.b[(this.w - i) & this.m];
    return f ? a + f * (this.b[(this.w - i - 1) & this.m] - a) : a;
  }
}

class Head {   // where an echo is read from while its time changes. Small moves bend a little like tape; big ones cross over to the new place, so the old sound isn't raced through (`calm`, the drawn machine)
  constructor(sr) { this.sr = sr; this.t = this.u = this.m = 0; }
  step(want, k) {
    if (this.m) { this.m += 1 / (0.09 * this.sr); if (this.m >= 1) { this.t = this.u; this.m = 0; } return; }
    const e = want - this.t; if (Math.abs(e) > 0.06 * this.t + 0.002 * this.sr) { this.u = want; this.m = 1e-9; } else this.t += Math.max(-0.06, Math.min(0.06, e * k));
  }
  read(line, more) { const a = line.at(Math.max(1, this.t + more)); if (!this.m) return a; const g = this.m * this.m * (3 - 2 * this.m); return a + (line.at(Math.max(1, this.u + more)) - a) * g; }
}

class Shifter {   // two overlapping taps sliding through a delay line
  constructor(sr, ratio) { this.n = Math.round(sr * 0.06); this.d = new Line(this.n + 2); this.step = (1 - ratio) / this.n; this.t = 0; }
  run(x) {
    this.d.put(x);
    let t = this.t + this.step; if (t >= 1) t -= 1; else if (t < 0) t += 1; this.t = t;
    const u = t < 0.5 ? t + 0.5 : t - 0.5, g = Math.sin(Math.PI * t);
    return this.d.at(t * this.n) * g * g + this.d.at(u * this.n) * (1 - g * g);
  }
}

const LENS = [37.1, 43.7, 53.3, 61.1, 71.9, 83.9, 97.3, 109.7];
class Reverb {   // eight lines mixed through a Householder matrix; kind: plain, up, down, freeze
  constructor(sr, kind) {
    this.sr = sr; this.kind = kind; this.l = this.r = 0; this.ph = 0;
    this.lines = LENS.map((ms) => new Line(ms * 2.4 * sr / 1000 + 200));
    this.len = new Float64Array(8); this.want = new Float64Array(8); this.g = new Float64Array(8); this.lp = new Float64Array(8); this.y = new Float64Array(8);
    this.ap = [4.77, 3.59, 12.7, 9.3, 5.13, 3.91, 13.3, 8.7].map((ms) => ({ d: new Line(ms * sr / 1000 + 2), n: Math.round(ms * sr / 1000) }));
    if (kind === 'up' || kind === 'down') this.sh = [new Shifter(sr, kind === 'up' ? 2 : 0.5), new Shifter(sr, kind === 'up' ? 2 : 0.5)];
    this.shift = 0; this.mod = 0; this.inp = 1; this.frozen = false; this.first = true;
  }
  knobs(a, b, c) {
    let size = a, tone = b;
    if (this.kind === 'freeze') { this.frozen = a > 0.5; size = b; tone = c; }
    const scale = 0.45 + 1.75 * size, rt = this.kind === 'down' ? 2 + 38 * size * size : 0.5 + 19.5 * size * size;
    for (let i = 0; i < 8; i++) {
      this.want[i] = Math.round(LENS[i] * scale * this.sr / 1000);
      if (this.first) this.len[i] = this.want[i];
      this.g[i] = this.frozen ? 1 : Math.pow(10, -3 * this.want[i] / (rt * this.sr));
    }
    this.slew = this.calm ? 0.05 : 0.4; this.even = this.calm && size > 0.5 && this.kind !== 'freeze' ? Math.pow((this.kind === 'down' ? 11.5 : 5.375) / rt, 0.4) : 1;   // calm: a growing room doesn't bend the notes or get louder
    this.first = false;
    this.damp = this.frozen ? 1 : lpCoef(500 * Math.pow(34, tone), this.sr);
    this.shift = this.sh ? c : 0;
    this.mod = this.frozen ? 0 : (this.kind === 'plain' ? c : 0.25) * 0.0006 * this.sr;
  }
  run(l, r) {
    const { lines, y, lp, ap, len } = this;
    this.inp += ((this.frozen ? 0 : this.even) - this.inp) * 0.0004;
    this.ph += 0.37 / this.sr; if (this.ph >= 1) this.ph -= 1;
    let L = l * this.inp, R = r * this.inp;
    for (let k = 0; k < 8; k++) {   // blur the input first so single clicks don't come back as echoes
      const a = ap[k], d = a.d.at(a.n - 1), x = k < 4 ? L : R, v = x - 0.6 * d; a.d.put(v);
      if (k < 4) L = d + 0.6 * v; else R = d + 0.6 * v;
    }
    let sum = 0;
    for (let i = 0; i < 8; i++) {
      const e = this.want[i] - len[i]; len[i] = Math.abs(e) < 0.01 ? this.want[i] : len[i] + Math.max(-this.slew, Math.min(this.slew, e * 0.0002));
      let d = len[i];
      if (this.mod && i < 4) d += this.mod * (1 + Math.sin(TAU * (this.ph + i * 0.25)));
      const x = lines[i].at(d);
      lp[i] += (x - lp[i]) * this.damp;
      y[i] = lp[i] * this.g[i]; sum += y[i];
    }
    sum *= 0.25;
    for (let i = 0; i < 8; i++) {
      let v = y[i] - sum;
      if (this.sh && i < 2) v += (this.sh[i].run(v) - v) * this.shift;
      lines[i].put(v + (i & 1 ? R : L) * 0.35 + 1e-20);
    }
    this.l = (y[0] + y[2] - y[4] + y[6]) * 0.9; this.r = (y[1] + y[3] - y[5] + y[7]) * 0.9;
  }
}

class Tape {
  constructor(sr) { this.sr = sr; this.d = [new Line(sr * 2.2), new Line(sr * 2.2)]; this.lp = [0, 0]; this.hp = [0, 0]; this.t = 0; this.ph = 0; this.fl = 0; this.l = this.r = 0; }
  knobs(a, b, c) {
    this.want = (0.03 * Math.pow(60, a)) * this.sr; if (!this.t) this.t = this.want;
    this.fb = b * 1.08; this.wear = c; this.k = lpCoef(9000 * Math.pow(0.16, c), this.sr);
  }
  run(l, r) {
    const H = this.calm ? this.head ||= new Head(this.sr) : null; if (H) { if (!H.t) H.t = this.t; H.step(this.want, 0.00012); this.t = H.t; } else { this.head = null; this.t += (this.want - this.t) * 0.00012; }
    this.ph += 0.55 / this.sr; if (this.ph >= 1) this.ph -= 1;
    this.fl += ((rnd() - 0.5) * 60 - this.fl) * 0.0009;
    const w = this.wear * this.sr * 0.0022 * (1 + Math.sin(TAU * this.ph)) + this.wear * this.fl;
    const inp = [l, r], out = [0, 0];
    for (let c = 0; c < 2; c++) {
      const x = H ? H.read(this.d[c], w + 30 + c * 90) : this.d[c].at(Math.max(1, this.t + w + 30 + c * 90));
      this.lp[c] += (x - this.lp[c]) * this.k; this.hp[c] += (this.lp[c] - this.hp[c]) * 0.004;
      out[c] = this.lp[c] - this.hp[c];
    }
    this.d[0].put(sat(inp[0] + out[0] * this.fb)); this.d[1].put(sat(inp[1] + out[1] * this.fb));
    this.l = out[0]; this.r = out[1];
  }
}

class Orbit {
  constructor(sr) { this.sr = sr; this.a = new Line(sr * 1.6); this.b = new Line(sr * 1.6); this.x = this.y = 0; this.t = 0; this.l = this.r = 0; }
  knobs(a, b, c) { this.want = 0.04 * Math.pow(37, a) * this.sr; if (!this.t) this.t = this.want; this.fb = b * 0.97; this.k = lpCoef(600 * Math.pow(25, c), this.sr); }
  run(l, r) {
    const H = this.calm ? this.head ||= new Head(this.sr) : null; if (H) { if (!H.t) H.t = this.t; H.step(this.want, 0.0002); this.t = H.t; } else { this.head = null; this.t += (this.want - this.t) * 0.0002; }
    const p = H ? H.read(this.a, 0) : this.a.at(this.t), q = H ? H.read(this.b, 0) : this.b.at(this.t);
    this.x += (p - this.x) * this.k; this.y += (q - this.y) * this.k;
    this.a.put(sat((l + r) * 0.6 + this.y * this.fb)); this.b.put(this.x);
    this.l = this.x; this.r = this.y;
  }
}

class Undertow {
  constructor(sr) { this.sr = sr; this.d = [new Line(sr * 4.2), new Line(sr * 4.2)]; this.t = 0; this.x = [0, 0]; this.l = this.r = 0; this.n = sr; }
  knobs(a, b, c) { this.want = Math.round(0.12 * Math.pow(16, a) * this.sr); if (!this.t) this.n = this.want; this.fb = b * 0.9; this.k = lpCoef(600 * Math.pow(25, c), this.sr); }
  run(l, r) {
    if (this.t >= this.n) { this.t = 0; this.n = this.want; }
    const h = this.n / 2, u = this.t < h ? this.t + h : this.t - h, g = Math.sin(Math.PI * this.t / this.n), g2 = g * g, inp = [l, r];
    for (let c = 0; c < 2; c++) {   // each head walks back while new sound goes in, so it falls behind two samples at a time
      const x = this.d[c].at(this.t * 2) * g2 + this.d[c].at(u * 2) * (1 - g2);
      this.x[c] += (x - this.x[c]) * this.k;
      this.d[c].put(sat(inp[c] + this.x[c] * this.fb));
    }
    this.t++; this.l = this.x[0]; this.r = this.x[1];
  }
}

class Ensemble {
  constructor(sr) { this.sr = sr; this.d = [new Line(sr * 0.05), new Line(sr * 0.05)]; this.ph = 0; this.l = this.r = 0; }
  knobs(a, b, c) { this.rate = 0.05 * Math.pow(120, a) / this.sr; this.dep = b * 0.006 * this.sr / (1 + a * 3); this.w = c; }
  run(l, r) {
    this.ph += this.rate; if (this.ph >= 1) this.ph -= 1;
    this.d[0].put(l); this.d[1].put(r);
    let a = 0, b = 0;
    for (let i = 0; i < 3; i++) {
      const m = Math.sin(TAU * (this.ph + i / 3)), base = 0.012 * this.sr;
      a += this.d[0].at(base + this.dep * (1 + m)); b += this.d[1].at(base + this.dep * (1 + Math.sin(TAU * (this.ph + i / 3 + 0.25))));
    }
    a *= 0.45; b *= 0.45; const m = (a + b) / 2;
    this.l = m + (a - m) * this.w * 1.4; this.r = m + (b - m) * this.w * 1.4;
  }
}

class Phase {
  constructor(sr) { this.sr = sr; this.z = [new Float64Array(6), new Float64Array(6)]; this.f = [0, 0]; this.ph = 0; this.l = this.r = 0; this.n = 0; this.k = [0, 0]; }
  knobs(a, b, c) { this.rate = 0.02 * Math.pow(250, a) / this.sr; this.dep = b; this.fb = c * 0.9; }
  run(l, r) {
    this.ph += this.rate; if (this.ph >= 1) this.ph -= 1;
    if ((this.n++ & 15) === 0) for (let c = 0; c < 2; c++) {
      const t = Math.tan(Math.PI * Math.min(0.4, 700 * Math.pow(2, this.dep * 2.2 * Math.sin(TAU * (this.ph + c * 0.2))) / this.sr));
      this.k[c] = (t - 1) / (t + 1);
    }
    for (let c = 0; c < 2; c++) {
      const dry = c ? r : l, z = this.z[c], k = this.k[c];
      let x = dry + sat(this.f[c]) * this.fb;
      for (let i = 0; i < 6; i++) { const y = k * x + z[i]; z[i] = x - k * y; x = y; }
      this.f[c] = x; if (c) this.r = (dry + x) * 0.7; else this.l = (dry + x) * 0.7;
    }
  }
}

class Cloud {
  constructor(sr) {
    this.sr = sr; this.d = [new Line(sr * 5.4), new Line(sr * 5.4)]; this.l = this.r = 0; this.next = 0;
    this.gr = Array.from({ length: 14 }, () => ({ on: false, d: 0, t: 0, n: 1, inc: 1, gl: 0, gr: 0 }));
  }
  knobs(a, b, c) {
    this.n = Math.round((0.03 * Math.pow(26, a)) * this.sr); this.sc = b;
    const st = Math.abs(c - 0.5) < 0.04 ? 0 : (c - 0.5) * 24; this.ratio = Math.pow(2, st / 12);
  }
  run(l, r) {
    this.d[0].put(l); this.d[1].put(r);
    if (--this.next <= 0) {
      this.next = this.n / 7 * (0.6 + 0.8 * rnd());
      const g = this.gr.find((x) => !x.on);
      if (g) {
        const pan = 0.5 + (rnd() - 0.5) * (0.3 + 0.7 * this.sc), oct = rnd() < this.sc * 0.18 ? 2 : 1;
        g.inc = this.ratio * oct; g.n = this.n; g.t = 0; g.on = true; g.gl = Math.cos(pan * Math.PI / 2); g.gr = Math.sin(pan * Math.PI / 2);
        g.d = 2 + Math.max(0, g.inc - 1) * g.n + rnd() * this.sc * 2.6 * this.sr;
      }
    }
    let a = 0, b = 0;
    for (const g of this.gr) {
      if (!g.on) continue;
      const w = Math.sin(Math.PI * g.t / g.n), e = w * w, x = (this.d[0].at(g.d) + this.d[1].at(g.d)) * 0.5 * e;
      a += x * g.gl; b += x * g.gr; g.d += 1 - g.inc; if (g.d < 0) g.d = 0;
      if (++g.t >= g.n) g.on = false;
    }
    this.l = a * 0.75; this.r = b * 0.75;
  }
}

class Alloy {
  constructor(sr) { this.sr = sr; this.p = 0; this.q = 0.25; this.w = 0; this.x = this.y = 0; this.l = this.r = 0; }
  knobs(a, b, c) { this.hz = 8 * Math.pow(500, a); this.dr = b; this.k = lpCoef(400 * Math.pow(40, c), this.sr); }
  run(l, r) {
    this.w += ((rnd() - 0.5) * 40 - this.w) * 0.0003;
    const f = this.hz * (1 + this.dr * this.w * 0.6) / this.sr;
    this.p += f; this.p -= Math.floor(this.p); this.q += f * (1.0015 + this.dr * 0.01); this.q -= Math.floor(this.q);
    this.x += (l * Math.sin(TAU * this.p) * 1.4 - this.x) * this.k; this.y += (r * Math.sin(TAU * this.q) * 1.4 - this.y) * this.k;
    this.l = this.x; this.r = this.y;
  }
}

class Dust {
  constructor(sr) { this.sr = sr; this.t = 0; this.x = this.y = 0; this.g = 1; this.gw = 1; this.n = 0; this.l = this.r = 0; this.a = this.b = 0; }
  knobs(a, b, c) { this.step = 700 * Math.pow(45, a) / this.sr; this.q = Math.pow(2, 2 + b * 10); this.drop = c; this.k = lpCoef(Math.min(16000, 700 * Math.pow(45, a) * 0.6), this.sr); }
  run(l, r) {
    this.t += this.step;
    if (this.t >= 1) { this.t -= Math.floor(this.t); this.x = Math.round(l * this.q) / this.q; this.y = Math.round(r * this.q) / this.q; }
    if (--this.n <= 0) { this.n = this.sr * (0.02 + rnd() * 0.18); this.gw = rnd() < this.drop * 0.6 ? 0.05 : 1; }
    this.g += (this.gw - this.g) * 0.006;
    this.a += (this.x - this.a) * this.k; this.b += (this.y - this.b) * this.k;
    this.l = this.a * this.g; this.r = this.b * this.g;
  }
}

class Empty { knobs() {} run() { this.l = this.r = 0; } constructor() { this.l = this.r = 0; } }

const MAKE = [Empty, (s) => new Reverb(s, 'plain'), (s) => new Reverb(s, 'up'), (s) => new Reverb(s, 'down'), Tape, Orbit, Undertow, Ensemble, Phase, Cloud, (s) => new Reverb(s, 'freeze'), Alloy, Dust];
const CLASSES = new Set([Empty, Tape, Orbit, Undertow, Ensemble, Phase, Cloud, Alloy, Dust]);
export function makeFx(type, sr) { const m = MAKE[type] || Empty; return CLASSES.has(m) ? new m(sr) : m(sr); }
