// Charon's drums: a small kit made from scratch (no recordings), and a drummer that plays it with the Song or on its own.
// Pure JS, no browser parts. The engine runs kit.run() once per sample; worklet.js calls drummer.block() after the song's block().
// Their chance is their own, so turning drums on never changes what a song's number plays. Menus are saved as numbers: new entries at the END.
import { makeFx } from './fx.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), TAU = Math.PI * 2;
export const PADS = ['Kick', 'Snare', 'Clap', 'Hat', 'Open hat', 'Tom'];
export const KITS = [   // k: note, bend, bend time, length, drive, click · s: pitch, body, noise length, noise, brightness · c: pitch, length, level · h: from Hz, length, level · o: length, level · t: note, length, level · tone Hz, echo (into the song's space), late off-beats
  { name: 'Deep', tip: 'Soft and wide', k: [31, 2.2, 0.035, 0.55, 1.3, 0.12], s: [170, 0.16, 0.24, 0.5, 4200], c: [1000, 0.2, 0.5], h: [6500, 0.045, 0.3], o: [0.32, 0.26], t: [43, 0.5, 0.75], tone: 7500, send: 0.34, swing: 0 },
  { name: 'Night', tip: 'Long booms, sharp claps', k: [31, 3.4, 0.028, 0.95, 1.7, 0.2], s: [190, 0.1, 0.16, 0.6, 7500], c: [1250, 0.26, 0.75], h: [8000, 0.035, 0.32], o: [0.4, 0.28], t: [45, 0.36, 0.7], tone: 15000, send: 0.22, swing: 0 },
  { name: 'Dusty', tip: 'Old and worn', k: [33, 1.8, 0.03, 0.26, 2.4, 0.3], s: [205, 0.09, 0.15, 0.62, 3600], c: [900, 0.14, 0.55], h: [5200, 0.04, 0.34], o: [0.2, 0.26], t: [46, 0.26, 0.7], tone: 4200, send: 0.16, swing: 0.16 },
  { name: 'Titan', tip: 'Huge, like film trailers', k: [29, 2.6, 0.05, 0.9, 2.2, 0.35], s: [120, 0.3, 0.34, 0.55, 3000], c: [700, 0.32, 0.6], h: [4800, 0.06, 0.2], o: [0.45, 0.2], t: [38, 0.85, 1], tone: 6000, send: 0.5, swing: 0 },
  { name: 'Tight', tip: 'Short and clean', k: [35, 3, 0.018, 0.2, 1.5, 0.35], s: [215, 0.07, 0.11, 0.62, 9000], c: [1400, 0.12, 0.65], h: [8500, 0.024, 0.34], o: [0.16, 0.28], t: [48, 0.18, 0.75], tone: 16000, send: 0.08, swing: 0 },
];
export const BEATS = [   // one bar of 16 steps each: kick, snare, clap, hat, open hat, tom. 9 = hard, 1 = barely, . = nothing
  { name: 'Follows the song', tip: 'Picks a beat that suits, and changes it now and then' },
  { name: 'Heartbeat', tip: 'Slow and simple', p: ['9..6............', '........5.......', '........4.......', '....4.......4...', '..............3.', '...........4.5..'] },
  { name: 'Slow and heavy', tip: 'Wide open, one big backbeat', p: ['9.........7.....', '........9.......', '........7.......', '6...5...6...5...', '......5.......4.', '.............4.6'] },
  { name: 'Broken', tip: 'Skips and stumbles', p: ['9.....7...8.....', '....8..2.2..8...', '............6...', '6.5.6.5.6.556.5.', '......5.......5.', '...3.......3...4'] },
  { name: 'Steady', tip: 'A kick on every beat', p: ['9...8...9...8...', '....6.......6...', '....7.......7...', '3.6.3.6.3.6.3.63', '..5...5...5...5.', '.......3......4.'] },
  { name: 'Half speed', tip: 'Heavy, with fast hats', p: ['9......7..6.....', '........9.......', '........8.......', '6.4.6.4.6.446.64', '..........5.....', '..............56'] },
  { name: 'Tribal', tip: 'Led by the toms', p: ['9.....6...8.....', '............5...', '............5...', '..4...4...4...4.', '..............4.', '6..5..6.5..5.67.'] },
];
export const DRUMS = { on: 0, kit: 0, beat: 0, level: 0.5, busy: 0.5, tempo: 66, mine: 0, rest: 1, verb: 0.25 };   // mine: play the beat you drew; rest: it pauses before a song's peak; verb: 0 = dry, 0.25 = the kit as made, above = a room of its own
export const OWN = ['9.......9.......', '....6.......6...', '................', '6...6...6...6...', '................', '................'];   // the beat you start drawing from
export const MAXBARS = 8;   // a drawn beat is 1 to 8 bars: six lines, 16 steps for each bar
export const cleanBeat = (p) => (Array.isArray(p) && p.length === 6 && p.every((l) => /^[1-9.]+$/.test(l) && l.length === p[0].length) && p[0].length % 16 === 0 && p[0].length <= MAXBARS * 16 ? [...p] : [...OWN]);
const NEED = [-1, 0.3, 0.62, 0.16, 0.45, 0.6];   // how much energy each drum waits for, so calm parts stay calm

export class Kit {
  constructor(sr) {
    this.sr = sr; this.n = 0; this.q = []; this.hits = 0; this.k = KITS[0]; this.root = 0; this.gain = this.gainT = 1; this.l = this.r = this.send = 0; this.pump = 0; this.seed = 1234567;
    this.v = PADS.map(() => ({ on: false, t: 0, vel: 0, a: 0, b: 0, p: 0, c: 0, ph: 0, ph2: 0, f: 0, x: 0, y: 0, z: 0, out: 0, rest: 0, ka: 0, kb: 0, kp: 0 })); this.tl = this.tr = 0; this.dry = this.dryT = 1; this.wet = this.wetT = 0; this.room = null; this.hp = 0; this.sq = new Float64Array(4); this.set(0);
  }
  set(i) { this.k = KITS[i] || KITS[0]; this.kt = this.pole(this.k.tone); }
  verb(x) {   // Reverb: down to a quarter takes the song's space away, above it a room of the drums' own grows
    this.dryT = Math.min(1, x * 4); const w = clamp((x - 0.25) / 0.75, 0, 1); this.wetT = 3.3 * Math.sqrt(w); if (!w) return;
    if (!this.room) { this.room = makeFx(1, this.sr); this.room.knobs(0.3, 0.62, 0.3); } const rt = 1.5 + 2.7 * w; for (let i = 0; i < 8; i++) this.room.g[i] = Math.pow(10, -3 * this.room.want[i] / (rt * this.sr));   // only the length changes, so turning it never bends the pitch
  }
  pole(hz) { return 1 - Math.exp(-TAU * Math.min(hz, this.sr * 0.45) / this.sr); }
  fade(secs) { return Math.exp(-6.9 / (secs * this.sr)); }   // 60 dB down after this long
  near(note) { let d = (((this.root - note) % 12) + 12) % 12; if (d > 6) d -= 12; return 440 * Math.pow(2, (note + d - 69) / 12); }   // kick and tom are tuned to the song's key
  hit(i, vel, wait = 0) { if (!(i >= 0 && i < 6) || !(vel > 0) || this.q.length > 90) return; const at = this.n + Math.max(0, Math.round(wait)); let j = this.q.length; while (j && this.q[j - 1].at > at) j--; this.q.splice(j, 0, { i, vel: Math.min(1, vel), at }); }
  clear() { this.q = []; }
  noise() { let s = this.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.seed = s; return s / 2147483648; }
  strike(i, vel) {
    const v = this.v[i], k = this.k; v.rest += v.on ? v.out : 0; v.on = true; v.t = 0; v.vel = vel; v.a = v.b = v.p = v.c = 1; v.ph = v.ph2 = 0; v.x = v.y = v.z = 0; this.hits |= 1 << i;
    if (i === 0) { v.f = this.near(k.k[0]) / this.sr; v.ka = this.fade(k.k[3] * 1.6); v.kp = Math.exp(-1 / (k.k[2] * this.sr)); this.pump = Math.max(this.pump, vel); }
    else if (i === 1) { v.f = k.s[0] / this.sr; v.ka = this.fade(k.s[1] * 1.7); v.kb = this.fade(k.s[2] * 1.7); v.kp = this.pole(k.s[4] * (0.6 + 0.4 * vel)); v.c = this.pole(700); }
    else if (i === 2) { v.ka = this.fade(k.c[1] * 1.7); v.kp = this.pole(k.c[0] * 2.4); v.c = this.pole(k.c[0] * 0.6); }
    else if (i === 5) { v.f = this.near(k.t[0]) / this.sr; v.ka = this.fade(k.t[1] * 1.7); v.kp = Math.exp(-1 / (0.06 * this.sr)); }
    else { v.ka = this.fade((i === 3 ? k.h[1] : k.o[0]) * 1.9); v.c = this.pole(k.h[0]); if (i === 3 && this.v[4].on) this.v[4].ka = this.fade(0.03); }   // the hat closes an open one
  }
  run() {
    while (this.q.length && this.q[0].at <= this.n) { const h = this.q.shift(); this.strike(h.i, h.vel); }
    this.n++; this.pump *= 0.99985; this.gain += (this.gainT - this.gain) * 0.0006;
    let l = 0, r = 0, send = 0; const k = this.k, v = this.v;
    for (let i = 0; i < 6; i++) {
      const d = v[i]; let y = 0;
      if (d.on) {
        d.t++; const up = d.t < 40 ? d.t / 40 : 1;
        if (i === 0) { d.p *= d.kp; d.a *= d.ka; d.c *= 0.985; d.ph += d.f * (1 + k.k[1] * d.p); if (d.ph >= 1) d.ph -= 1; const x = Math.sin(TAU * d.ph) * d.a * k.k[4]; d.x += (this.noise() - d.x) * 0.35; y = x / (1 + Math.abs(x) * 0.45) * 0.95 + d.x * d.c * k.k[5]; }
        else if (i === 1) { d.a *= d.ka; d.b *= d.kb; d.ph += d.f * (1 + 0.25 * d.a); d.ph2 += d.f * 1.83; if (d.ph >= 1) d.ph -= 1; if (d.ph2 >= 1) d.ph2 -= 1; const w = this.noise(); d.x += (w - d.x) * d.c; d.y += (w - d.x - d.y) * d.kp; y = (Math.sin(TAU * d.ph) * 0.6 + Math.sin(TAU * d.ph2) * 0.25) * d.a * 0.6 + d.y * d.b * k.s[3] * 1.25; }
        else if (i === 2) { const ms = d.t / this.sr * 1000; if (ms < 31) d.a = Math.exp(-(ms % 10.5) / 3.2); else d.a *= d.ka; const w = this.noise(); d.x += (w - d.x) * d.kp; d.y += (d.x - d.y) * d.c; y = (d.x - d.y) * d.a * k.c[2] * 2.7; }
        else if (i === 5) { d.p *= d.kp; d.a *= d.ka; d.c *= 0.992; d.ph += d.f * (1 + 0.55 * d.p); if (d.ph >= 1) d.ph -= 1; d.x += (this.noise() - d.x) * 0.2; const x = Math.sin(TAU * d.ph) * d.a * 1.3; y = (x / (1 + Math.abs(x) * 0.4) * 0.8 + d.x * d.c * 0.25) * k.t[2]; }
        else { d.a *= d.ka; const w = this.noise(); d.x += (w - d.x) * d.c; const h1 = w - d.x; d.y += (h1 - d.y) * d.c; y = (h1 - d.y) * d.a * (i === 3 ? k.h[2] : k.o[1]) * 4.4; }
        y *= up * d.vel; if (d.t > 400 && d.a < 6e-5 && (i !== 1 || d.b < 6e-5)) { d.on = false; y = 0; }
      }
      if (d.rest) { d.rest *= 0.975; if (Math.abs(d.rest) < 1e-6) d.rest = 0; y += d.rest; }   // a drum struck again while ringing hands over without a click
      d.out = y; const pan = [0, 0.05, -0.12, -0.3, 0.32, 0.2][i]; l += y * (1 - Math.max(0, pan)); r += y * (1 + Math.min(0, pan)); send += y * [0.12, 1, 1, 0.45, 0.5, 0.8][i];
    }
    this.tl += (l - this.tl) * this.kt; this.tr += (r - this.tr) * this.kt; this.l = this.tl * this.gain; this.r = this.tr * this.gain; this.send = send * k.send * this.gain * this.dry; if (this.dry !== this.dryT) { this.dry += (this.dryT - this.dry) * 0.0006; if (Math.abs(this.dry - this.dryT) < 1e-5) this.dry = this.dryT; }
    if (this.room) { this.wet += (this.wetT - this.wet) * 0.0006; this.hp += (send - this.hp) * 0.02; const x = send - this.hp; this.room.run(x, x); const g = this.wet * this.gain; this.l += this.room.l * g; this.r += this.room.r * g; }
  }
}

export class Drummer {
  constructor(kit, engine, root) { this.kit = kit; this.e = engine; this.rootAt = root; this.o = { ...DRUMS }; this.s = 99; this.bar = 0; this.at = null; this.i = 0; this.count = 0; this.song = null; this.now = 0; this.pick = 1; this.turn = 0; this.pat = cleanBeat(); this.fill = ''; this.set({}); }
  r() { this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0; return this.s / 4294967296; }
  set(o) {
    const was = this.o.on, mine = this.o.mine, q = this.o; for (const k in DRUMS) if (Number.isFinite(+o[k])) q[k] = k === 'on' || k === 'mine' || k === 'rest' ? (o[k] ? 1 : 0) : k === 'kit' ? clamp(Math.round(o[k]), 0, KITS.length - 1) : k === 'beat' ? clamp(Math.round(o[k]), 0, BEATS.length - 1) : k === 'tempo' ? clamp(o[k], 40, 140) : clamp(o[k], 0, 1);
    if (o.pat) { this.pat = cleanBeat(o.pat); this.turn %= this.bars; } if (!was && q.on || o.mine && !mine) this.turn = 0; this.kit.verb(q.verb);
    this.kit.set(q.kit); this.kit.gainT = Math.pow(q.level * 2, 1.6) * 1.9; if (was && !q.on) this.kit.clear(); if (!was && q.on && !this.song) this.at = null;
  }
  choose(cycle) { this.s = ((this.song.seed || 1) * 7919 + cycle * 104729) >>> 0; this.r(); this.r(); this.pick = 1 + Math.floor(this.r() * (BEATS.length - 1)); }
  block(n, song) {   // place this block's hits, to the sample
    if (song !== this.song) { this.song = song; this.at = null; this.turn = -1; this.kit.clear(); this.last = null; this.cyc = -1; }
    const t0 = this.now, bar0 = this.count, fresh = this.at === null; this.now += n; let kind = 'own', E = 0.68, last = false, swell = 0;
    if (song) {
      if (song.i < 0 || song.done) { this.at = null; return; }
      const start = song.nextBar - song.bar; if (start !== this.last) { this.last = start; this.at = start - (song.t - n) + t0; this.bar = song.bar; this.i = 0; this.count++; }
      const sec = song.sec, turn = song.cycle * 10 + (song.turns || 0); if (turn !== this.cyc) { this.cyc = turn; this.choose(turn); }
      kind = sec.kind; E = song.energy; last = song.secBar >= sec.bars; if (kind === 'rise') swell = clamp((song.along - 0.55) / 0.45, 0, 1); if (kind === 'end') E = song.along < 0.3 ? 0.1 : -9;
    } else if (this.o.on) {
      const seq = this.e.seq, bpm = seq.run ? this.e.want[this.rootAt.bpm] : this.o.tempo, beat = 60 / bpm * this.e.sr;
      if (this.at === null) { this.at = t0; this.i = 0; this.bar = beat * 4; this.count = 0; if (seq.run) this.at += (1 - seq.t) * beat; }
      else if (t0 >= this.at + this.bar) { this.at += this.bar; this.i = 0; this.bar = beat * 4; this.count++; if (seq.run) { const off = ((t0 - this.at) / beat - seq.t) % 1; this.at += (off > 0.5 ? off - 1 : off < -0.5 ? off + 1 : off) * beat; } }   // stays with the step sequencer when that's running
      last = this.count % 8 === 7;
    }
    if (fresh && !song) this.turn = 0; else if (this.count !== bar0 && this.at + this.bar > t0 + 1) this.turn = this.hush(kind) ? -1 : (this.turn + 1) % this.bars;   // which bar of your beat; after a pause it starts again from the first (a new song also reports the bar before it began: not counted)
    if (!this.o.on || this.at === null) return;
    this.kit.root = this.e.want[this.rootAt.root]; const st = this.bar / 16; while (this.i < 16 && this.at + this.i * st < t0) { if (this.at + this.i * st > t0 - 200) break; this.i++; }   // switched on mid-bar: join in from here
    while (this.i < 16 && this.at + this.i * st < t0 + n) { this.step(this.i, Math.max(0, this.at + this.i * st - t0), st, kind, E, last, swell); this.i++; }
  }
  get spot() { return this.o.on && this.at !== null ? clamp(Math.floor((this.now - this.at) / (this.bar / 16)), 0, 15) + (this.o.mine ? Math.max(0, this.turn) * 16 : 0) : -1; }
  get bars() { return this.pat[0].length / 16; }
  hush(kind) { return !!this.o.rest && (kind === 'breath' || kind === 'prep'); }   // the step sounding now
  own(i, wait, st, kind, E) {   // your beat, exactly as drawn: nothing added, nothing left out
    if (E < -1 || this.hush(kind)) return; const j = Math.max(0, this.turn) * 16 + i, loud = this.song ? 0.6 + 0.4 * clamp(E, 0, 1) : 0.84, late = i % 2 ? KITS[this.o.kit].swing * st : 0;
    for (let d = 0; d < 6; d++) { const c = this.pat[d][j]; if (c !== '.') this.kit.hit(d, +c / 9 * loud, wait + late); }
  }
  step(i, wait, st, kind, E, last, swell) {
    if (this.o.mine) { this.own(i, wait, st, kind, E); return; }
    if (kind === 'breath' || kind === 'prep' || E < -1) return; const k = this.kit, c = (this.o.busy - 0.5) * 2, want = clamp(E + c * 0.55, 0, 1.2), fill = last || c > 0.4 && this.count % 4 === 3 && kind !== 'drift', b = BEATS[this.o.beat || this.pick] || BEATS[1], p = b.p, late = i % 2 ? KITS[this.o.kit].swing * st : 0, loud = 0.5 + 0.5 * clamp(E, 0, 1);
    const go = (d, vel, more = 0) => k.hit(d, clamp(vel * loud * (0.94 + this.r() * 0.12), 0.03, 1), wait + late + more + (d ? this.r() * 0.004 * k.sr : 0));
    if (kind === 'peak' && i === 0 && this.song && this.song.secBar === 1) { go(0, 1); go(4, 1); return; }   // the peak lands
    if (kind === 'rise' && last && i >= 12) { if (i < 15) go(1, 0.35 + (i - 12) * 0.2); return; }   // the last beat before the breath: no kick, just the roll
    if (fill && kind !== 'rise' && want > 0.4 && i >= 12) { go(i % 2 ? 1 : 5, 0.45 + (i - 12) * 0.13); if (i === 12) go(0, 0.7); return; }   // a fill into the next part
    for (let d = 0; d < 6; d++) { const c = p[d][i]; if (c === '.' || want < NEED[d]) { continue; } const v = +c / 9; if (v < 0.4 && d !== 3 && want < 0.5) continue; if (v < 0.6 && this.r() < 0.1 || c < 0 && (i % 2 || v < 0.6) && this.r() < -c) continue; go(d, v); }
    if (c > 0) {   // Drum complexity: hats fill in, then ghost notes and pushed kicks
      if (p[3][i] === '.' && this.r() < c * 0.75) go(3, 0.2 + this.r() * 0.2);
      if (i % 4 && p[1][i] === '.' && this.r() < c * 0.2) go(1, 0.14 + this.r() * 0.14);
      if (i % 4 && p[0][i] === '.' && this.r() < c * 0.16) go(0, 0.45);
      if (want > 0.7 && p[5][i] === '.' && this.r() < c * 0.09) go(5, 0.4);
    }
    if (c <= 0 && want > 0.8 && i % 2 && p[3][i] === '.' && this.r() < 0.25) go(3, 0.25);
    if (swell > 0 && (swell > 0.55 || i % 2 === 0) && p[1][i] === '.') go(1, 0.1 + 0.4 * swell);   // a roll climbs out of nothing
  }
}
