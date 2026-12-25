// Charon's Song: composes and plays a piece by itself, and never the same one twice unless you give it the same number.
// It runs in the audio thread next to the engine (worklet.js calls block()), turning the same knobs a person would.
//
// What it knows about sounding good, and what it refuses to do:
//  - Held notes are scored for roughness (how much their overtones beat against each other) and rough sets are never held.
//  - Low down, only roots, fifths and octaves: close notes in the bass turn to mud.
//  - A drone changes note only while it is silent, and only one changes at a time.
//  - Each song has one theme. Melodies are that theme, varied. Leaps are followed by a step back, phrases end on a restful
//    note and are followed by quiet. The top of the range is kept for the peaks.
//  - Energy moves along long curves, laid out in one of several ways (SHAPES): one climb, two peaks, waves, a false summit... A peak has to be earned:
//    something always climbs into it. Sections also differ in who plays (CASTS): a lone melody, only chords, only a running figure.
//  - New sounds are blends of voices that work, moved slowly. An instrument's character changes only between its notes.
//  - Echoes keep time with the song. Resonance, detune and distortion have ceilings, lower the brighter it gets.
//  - Keys change only at rest, to a neighbour that shares most of its notes, so the old tail still fits the new key.
//  - You can take the melody, the chords or both (hands()). With the melody yours it plays no notes of its own, only the drones, the sound
//    and the build-ups. With the chords yours it follows your pick within a second, keeps to chords that fit the key, and stays in one key.
//  - Your keys have their own way out (engine.hand): never dulled or buried by the drones, and as loud against the song as Key influence says.
//  - It listens to itself: too loud, too quiet, too harsh or too boomy gets corrected as it plays.
import { MOODS, LENGTHS, KINDS, KEYSOUNDS, MIX, FORMS, STYLES, chance, drawForm, drawForm2, styleOf } from './moods.js';
import { Arranger, styled, paceOf, modesOf } from './styles.js';
import { Band } from './band.js';
import { PARAMS, INDEX, SCALES, FX, toPos, toValue, noteToHz } from './spec.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- roughness: Plomp and Levelt's curve, as Sethares fitted it
const LO = 24, HI = 98, WIDE = 49, ROUGH = new Float32Array((HI - LO + 1) * WIDE);
for (let a = LO; a <= HI; a++) for (let d = 0; d < WIDE; d++) {
  let r = 0;
  for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) {
    const x = noteToHz(a) * i, y = noteToHz(a + d) * j, f = Math.min(x, y), g = Math.abs(x - y), s = 0.24 / (0.0207 * f + 18.96);
    r += Math.pow(0.72, i + j - 2) * (Math.exp(-3.51 * s * g) - Math.exp(-5.75 * s * g));
  }
  ROUGH[(a - LO) * WIDE + d] = r;
}
export function rough(a, b) { const l = clamp(Math.round(Math.min(a, b)), LO, HI), d = Math.min(WIDE - 1, Math.abs(Math.round(a) - Math.round(b))); return ROUGH[(l - LO) * WIDE + d]; }
// How badly a note sits against held ones. Half-steps (at any octave) are marked down beyond their roughness: they sour a slow piece.
export function clash(note, held) { let s = 0; for (const h of held) { const d = Math.abs(Math.round(note - h)), k = d % 12; s += rough(note, h) + (k === 1 ? 0.9 : k === 11 ? (d > 12 ? 0.25 : 0.45) : k === 6 ? 0.35 : 0) + (d > 0 && d < 7 && Math.min(note, h) < 48 ? 0.8 : 0); } return s; }

// ---------------------------------------------------------------- moods and voices
export { MOODS, LENGTHS, KINDS, FORMS, STYLES };
const M = Object.fromEntries(SCALES.map((s, i) => [s[0], i]));
const FAMILY = [null, ['Minor', 'Dorian', 'Phrygian'], ['Major', 'Lydian']];   // 0 = whatever the mood likes, 1 = minor, 2 = major
const L = (shape, detune, sub, attack, release, sustain, glide) => ({ shape, detune, sub, attack, release, sustain, glide });
const PAL = [   // voices known to work: lead, drones (shape, spread, drift), filter (cutoff, resonance, drive), effect 1, effect 2, slow waves
  { name: 'Brass', lead: L(0.5, 0.12, 0.2, 0.3, 2.6, 0.85, 0.22), dr: [0.5, 0.3, 0.3], f: [620, 0.28, 0.4], x1: [4, 0.42, 0.4], x2: [1, 0.86, 0.5, 0.35], w: [0.05, 0.07], cl: 0.1 },
  { name: 'Glass', lead: L(0.06, 0.05, 0, 0.03, 3.2, 0.25, 0), dr: [0.12, 0.28, 0.25], f: [1500, 0.16, 0.12], x1: [5, 0.5, 0.65], x2: [2, 0.76, 0.6, 0.42], w: [0.07, 0.11], cl: 0.2 },
  { name: 'Reed', lead: L(0.72, 0.06, 0.1, 0.12, 1.6, 0.8, 0.12), dr: [0.35, 0.22, 0.25], f: [840, 0.36, 0.3], x1: [4, 0.36, 0.3], x2: [1, 0.76, 0.55, 0.3], w: [0.08, 0.05], cl: 0.15 },
  { name: 'Choir', lead: L(0.25, 0.22, 0, 0.9, 4, 1, 0.3), dr: [0.2, 0.42, 0.35], f: [950, 0.2, 0.15], x1: [7, 0.24, 0.5], x2: [2, 0.8, 0.55, 0.35], w: [0.045, 0.062], cl: 0 },
  { name: 'Ember', lead: L(0.42, 0.18, 0.35, 0.06, 2, 0.6, 0.08), dr: [0.62, 0.34, 0.4], f: [520, 0.34, 0.48], x1: [4, 0.45, 0.6], x2: [3, 0.7, 0.45, 0.25], w: [0.06, 0.09], cl: 0.25 },
  { name: 'Mist', lead: L(0.15, 0.1, 0.1, 0.5, 3.5, 0.7, 0.35), dr: [0.28, 0.4, 0.5], f: [780, 0.18, 0.2], x1: [9, 0.62, 0.45], x2: [1, 0.92, 0.42, 0.45], w: [0.035, 0.05], cl: 0.1 },
  { name: 'Beacon', lead: L(0.58, 0.02, 0, 0.01, 1.2, 0.35, 0), dr: [0.45, 0.2, 0.2], f: [1050, 0.42, 0.25], x1: [5, 0.55, 0.55], x2: [1, 0.8, 0.6, 0.3], w: [0.09, 0.13], cl: 0.15 },
  { name: 'Abyssal', lead: L(0.32, 0.14, 0.4, 0.7, 4, 0.9, 0.5), dr: [0.55, 0.36, 0.45], f: [400, 0.3, 0.42], x1: [8, 0.16, 0.55], x2: [3, 0.78, 0.38, 0.35], w: [0.03, 0.045], cl: 0.3 },
];
const RHYTHM = [[3, 1, 4, 8], [4, 2, 2, 8], [6, 2, 8], [2, 2, 4, 8], [4, 4, 2, 6], [3, 3, 2, 8], [8, 2, 6], [2, 4, 2, 8], [6, 1, 1, 8], [4, 3, 1, 8]];   // half-beats; always lands on a long note
const PROG = [[0, 5, 6, 0], [0, 5, 2, 6], [0, 3, 5, 0], [0, 6, 5, 0], [0, 2, 5, 3], [0, 3, 0, 4], [0, 1, 0, 6]];   // bass, in scale steps; ones the scale can't carry are left out
const BARS = { drift: [6, 9], gather: [8, 12], rise: [6, 8], breath: [1, 1], peak: [8, 12], release: [5, 7], end: [8, 8] };
const ARC = { drift: [0.14, 0.22], gather: [0.24, 0.5], rise: [0.5, 0.86], breath: [0.4, 0.3], peak: [0.94, 1], release: [0.74, 0.22], end: [0.24, 0] };

// ---- layouts: [section, shortest, longest (bars), energy from, to (a wave: from, top, back to), who plays, how often it's there at all]
const SHAPES = [null,
  [['drift', 5, 10], ['gather', 7, 12], ['rise', 5, 9], ['breath'], ['peak', 7, 12], ['release', 4, 8]],
  [['drift', 4, 8], ['gather', 5, 9], ['rise', 4, 6], ['breath'], ['peak', 5, 7, [0.8, 0.86]], ['bare', 4, 7], ['rise', 6, 9], ['breath'], ['peak', 8, 12], ['release', 4, 7]],
  [['bare', 5, 9, [0.12, 0.2]], ['drift', 5, 8, [0.18, 0.28], 0, 0.6], ['gather', 7, 11, [0.24, 0.4]], ['groove', 7, 11, [0.4, 0.55]], ['rise', 9, 14, [0.5, 0.9]], ['breath', 0, 0, 0, 0, 0.6], ['peak', 7, 10], ['release', 3, 4]],
  [['wave', 3, 4, [0.35, 0.8, 0.78], 'full'], ['peak', 6, 9, [0.88, 0.94]], ['release', 3, 5], ['bare', 5, 8], ['gather', 6, 10], ['rise', 5, 8], ['breath'], ['peak', 7, 10], ['release', 3, 6]],
  [['drift', 4, 6], ['wave', 6, 9, [0.24, 0.6, 0.28]], ['bare', 3, 6, 0, 0, 0.6], ['wave', 7, 10, [0.28, 0.78, 0.32]], ['drift', 3, 6, 0, 0, 0.6], ['wave', 9, 13, [0.32, 1, 0.4]], ['release', 4, 7, [0.45, 0.2]]],
  [['drift', 4, 7], ['gather', 6, 9], ['rise', 5, 8], ['breath'], ['bare', 5, 8, [0.2, 0.3]], ['groove', 4, 7, [0.35, 0.5], 0, 0.6], ['rise', 5, 8], ['peak', 9, 13], ['release', 4, 7]],
  [['groove', 5, 8, [0.28, 0.4], 'figure'], ['groove', 6, 9, [0.42, 0.55]], ['groove', 6, 9, [0.55, 0.68]], ['bare', 3, 5, 0, 0, 0.7], ['groove', 5, 8, [0.62, 0.8]], ['peak', 6, 10, [0.9, 0.96]], ['groove', 4, 7, [0.6, 0.42]], ['release', 3, 5, [0.42, 0.2]]],
  [['gather', 4, 6, [0.3, 0.55]], ['rise', 4, 6], ['breath', 0, 0, 0, 0, 0.7], ['peak', 9, 13], ['groove', 6, 9, [0.72, 0.5]], ['release', 5, 8, [0.5, 0.26]], ['drift', 5, 8], ['bare', 4, 7, [0.2, 0.14]]],
  [['drift', 6, 10], ['wave', 6, 9, [0.2, 0.42, 0.24]], ['bare', 4, 7], ['groove', 7, 11, [0.3, 0.44]], ['wave', 6, 10, [0.28, 0.55, 0.26]], ['drift', 4, 7, 0, 0, 0.6]],
  [['gather', 4, 7, [0.14, 0.45]], ['rise', 5, 8, [0.45, 0.85]], ['bare', 5, 8, [0.1, 0.16]], ['gather', 6, 10, [0.16, 0.42]], ['rise', 8, 13, [0.42, 0.95]], ['peak', 14, 20, [0.94, 1]], ['release', 4, 7, [0.7, 0.12]]],
];
const CASTS = {   // who plays: loudness of the low notes and the chords, whether the melody and the running figure join in
  full: {}, solo: { chords: 0.3, melody: 1, pulse: 0, bass: 0.75 }, pads: { melody: 0, pulse: 0 }, figure: { melody: 0, pulse: 1, chords: 0.75, bass: 0.7, lift: 1.8 }, low: { melody: 0, pulse: 0, chords: 0.7, bass: 0.95 }, duet: { melody: 1, pulse: 1, chords: 0.7 }, high: { bass: 0, pulse: 1, lift: 1.35 },   // lift: the figure comes forward when it carries the part
};
const WHO = { drift: ['full', 'pads', 'solo', 'duet', 'figure'], gather: ['full', 'high', 'duet', 'solo'], groove: ['full', 'duet', 'high', 'figure'], bare: ['solo', 'solo', 'figure', 'pads', 'low'], wave: ['full', 'duet', 'pads'], release: ['full', 'pads', 'solo'] };
const FIGURES = [[0, 2, 1, 2, 3, 2, 1, 2], [0, 1, 2, 3, 4, 3, 2, 1], [0, -1, 2, 1, -1, 3, 2, 1], [0, 2, -1, 1, 3, -1, 2, 1], [0, -1, -1, 2, -1, -1, 1, -1], [3, 2, 1, 0, 3, 2, 1, 0], [0, -1, 1, -1, 2, -1, 3, -1], [0, 0, 2, 0, 0, 3, 0, 1]];
Object.assign(ARC, { groove: [0.4, 0.55], bare: [0.24, 0.28], wave: [0.25, 0.7, 0.3] });

class Ears {   // hears the finished sound (before your volume): loudness without the deep bass, and how much is harsh or boomy
  constructor(sr) { this.sr = sr; this.k = (hz) => 1 - Math.exp(-2 * Math.PI * hz / sr); this.a = this.k(130); this.b = this.k(2400); this.c = this.k(6500); this.x = this.y = this.z = 0; this.lo = this.mid = this.hi = 0; this.n = 0; this.loud = 1e-5; this.harsh = 0.1; this.boom = 1; this.slow = 1e-5; }
  hear(v) { this.x += (v - this.x) * this.a; const h = v - this.x; this.y += (h - this.y) * this.b; const t = h - this.y; this.z += (t - this.z) * this.c; this.lo += this.x * this.x; this.mid += h * h; this.hi += this.z * this.z; this.n++; }
  sum() { if (!this.n) return; const m = this.mid / this.n + 1e-10, k = 1 - Math.exp(-this.n / this.sr / 1.5); this.loud += (m - this.loud) * k; this.harsh += (Math.min(1, this.hi / this.n / m) - this.harsh) * k; this.boom += (Math.min(20, this.lo / this.n / m) - this.boom) * k; this.lo = this.mid = this.hi = this.n = 0; }
  get db() { return 10 * Math.log10(this.loud); }
}

export class Song {
  constructor(engine, { seed = 1, mood = 0, wild = 0.5, pace = 0.5, length = 0, fresh = false, hands = null, mix = null, family = 0, form = 1, style = 1 } = {}) {
    this.e = engine; this.sr = engine.sr; this.s = (seed >>> 0) || 1; this.seed = seed; this.wild = clamp(wild, 0, 1); this.pace = clamp(pace, 0, 1); this.length = length;
    for (let i = 0; i < 8; i++) this.r();
    this.mood = MOODS[mood] || MOODS[0]; this.bpm = lerp(this.mood[2], this.mood[3], this.r()); this.beat = 60 / this.bpm * this.sr; this.bar = this.beat * 4;
    this.family = FAMILY[family] ? family : 0; this.style = style ? (STYLES[style] ? style : 1) : styleOf(seed); this.st = styled(this.style); if (this.st) { const [a, b] = paceOf(this.style); this.bpm = lerp(a, b, this.r()); this.beat = 60 / this.bpm * this.sr; this.bar = this.beat * 4; } this.raise = null; this.mode = M[this.of(this.modes())]; this.root = Math.floor(this.r() * 12);
    this.ears = new Ears(this.sr); engine.ears = this.ears; this.mine = new Set(); this.aim = new Map(); this.moved = new Map(); this.log = [];
    this.t = 0; this.ctl = 0; this.ev = []; this.d = [0, 1, 2, 3].map(() => ({ note: null, want: null, on: false })); this.bass = 0; this.lead = [0, 1].map(() => ({ look: null, to: null }));
    this.trim = -5; this.tint = { bright: 0, space: 0, move: 0, grit: 0, thick: 0, soft: 0 }; this.dull = 0; this.thin = 0; this.kick = 0; this.cycle = 0; this.falseDawn = true; this.done = false; this.xq = []; this.x = [0, 0]; this.recent = []; this.chordAge = 0; this.role = ''; this.lastLead = 0; this.air = 0; this.you = { keys: !!(hands && hands.keys), chords: !!(hands && hands.chords) }; this.mystep = 0; this.hurry = 0; this.mix = { ...MIX }; engine.hand = { look: [null, null], lv: [1, 1], gain: 1, room: 1, open: 1, ring: 1 };
    this.arr = null; if (engine.band) engine.band.calm(); this.theme = this.makeTheme(); this.pal = this.blend(); this.options(mix || {}); this.progs = []; this.bars = 0; this.text = '';
    this.form = FORMS[form] ? form : 0; this.fr = chance(seed); this.forms = []; this.plan = []; this.makePlan(); this.i = -1; this.e0 = 0; this.energy = 0;
    this.begin(fresh);
  }
  // ---- chance, repeatable from the song's number
  r() { this.s = (this.s + 0x6d2b79f5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  of(a) { return a[Math.floor(this.r() * a.length)]; }
  int(a, b) { return a + Math.floor(this.r() * (b - a + 1)); }

  // ---- knobs: everything moves towards an aim, in knob travel, at its own pace
  to(id, v, secs = 4) { if (this.mine.has(id)) return; const p = PARAMS[INDEX[id]]; const a = this.aim.get(id); if (a) { a.x = toPos(p, clamp(v, p.min, p.max)); a.k = secs; } else this.aim.set(id, { p, i: INDEX[id], x: toPos(p, clamp(v, p.min, p.max)), k: secs, now: toPos(p, this.e.want[INDEX[id]]) }); }
  now(id, v) { if (this.mine.has(id)) return; this.aim.delete(id); if (this.e.want[INDEX[id]] === v) return; this.e.set(id, v, true); this.moved.set(id, this.e.want[INDEX[id]]); }
  get(id) { return this.e.want[INDEX[id]]; }
  touch(id) { this.mine.add(id); this.aim.delete(id); }   // you turned this knob: it's yours for the rest of the song
  glide(dt) {
    for (const [id, a] of this.aim) { const d = a.x - a.now; if (Math.abs(d) < 1e-5) { a.now = a.x; } else a.now += d * (1 - Math.exp(-dt / (a.k * 0.4))); const v = toValue(a.p, a.now); if (Math.abs(v - this.e.want[a.i]) > 1e-7 * (1 + Math.abs(v))) { this.e.want[a.i] = v; this.moved.set(id, v); } if (a.now === a.x) this.aim.delete(id); }
  }

  // ---- the shape of the whole piece
  layOut() {   // any layout but the plain Classic. Its chance is its own, so the theme and the sounds stay the number's
    const r = this.fr, slow = lerp(1.7, 0.65, this.pace), out = [], one = () => {
      const f = this.form || (this.st ? drawForm2(r, this.style, this.forms.slice(-4)) : drawForm(r, this.forms.slice(-4))); this.forms.push(f); let end = out.length ? out[out.length - 1].arc.at(-1) : 0;
      for (const [kind, a = 1, b = 1, arc, cast, odds] of SHAPES[f]) {
        if (odds && r() > odds) continue; const s = { kind, f, bars: kind === 'breath' ? 1 : (a + r() * (b - a)) * slow, arc: [...(arc || ARC[kind])] };
        if (['gather', 'groove', 'rise', 'wave'].includes(kind) && end) s.arc[0] = lerp(s.arc[0], end, 0.7); end = s.arc.at(-1);   // each part picks up where the last one left off
        const was = out.length ? out[out.length - 1].cast : ''; if (WHO[kind]) { const w = WHO[kind].filter((c) => c !== was); s.cast = cast || w[Math.floor(r() * w.length)]; }
        s.every = kind === 'peak' ? 2 : kind === 'groove' || kind === 'wave' ? (r() < 0.4 ? 2 : 4) : 4; s.dice = r(); out.push(s);
      } };
    if (!this.length) { one(); for (const s of out) if (s.kind !== 'breath') s.bars = Math.max(3, Math.round(s.bars)); this.plan = out; return; }
    one(); const want = Math.round(this.length * this.sr / this.bar) - BARS.end[0], n = Math.max(1, Math.round(want / (40 * (0.85 + 0.75 * r())))); for (let i = 1; i < n; i++) one();
    const soft = out.filter((s) => s.kind !== 'breath'), spare = Math.max(0, want - (out.length - soft.length) - soft.length * 3), sum = soft.reduce((a, s) => a + Math.max(0.2, s.bars - 2), 0); let left = spare;   // stretched to land on time, nothing under three bars
    for (const s of soft) { const x = spare * Math.max(0.2, s.bars - 2) / sum; s.more = x % 1; s.bars = 3 + Math.floor(x); left -= Math.floor(x); } [...soft].sort((a, b) => b.more - a.more).slice(0, left).forEach((s) => { s.bars++; });
    out.push({ kind: 'end', f: this.forms.at(-1), bars: BARS.end[0], arc: [Math.min(ARC.end[0], out.at(-1).arc.at(-1)), 0] }); this.plan = out;
  }
  makePlan() {
    if (this.form !== 1) { this.layOut(); return; }
    const add = (kind) => { const [a, b] = BARS[kind]; this.plan.push({ kind, bars: kind === 'breath' || kind === 'end' ? a : Math.max(3, Math.round(this.int(a, b) * lerp(1.7, 0.65, this.pace))) }); };
    const round = () => { const flat = !this.falseDawn && this.r() < 0.22; this.falseDawn = flat || this.falseDawn && this.plan.length === 0 && this.cycle > 0; add('drift'); add('gather'); if (!flat) { add('rise'); add('breath'); add('peak'); } add('release'); };
    if (this.length) {   // a set length: as many whole journeys as fit, stretched to land on time
      const want = this.length * this.sr / this.bar, n = Math.max(1, Math.round((want - 8) / 40));
      for (let i = 0; i < n; i++) { this.falseDawn = n === 1 || i === n - 1 ? true : this.falseDawn; round(); }
      add('end'); const soft = this.plan.filter((p) => p.kind !== 'breath' && p.kind !== 'end'), fixed = this.plan.reduce((s, p) => s + (soft.includes(p) ? 0 : p.bars), 0), have = soft.reduce((s, p) => s + p.bars, 0);
      let left = Math.round(want) - fixed; soft.forEach((p, i) => { p.bars = i === soft.length - 1 ? Math.max(3, left) : Math.max(3, Math.round(p.bars * (want - fixed) / have)); left -= p.bars; });
    } else { round(); this.falseDawn = this.plan.length < 6; }
  }
  get sec() { return this.plan[this.i] || { kind: 'prep', bars: 1 }; }

  begin(fresh) {
    for (const v of this.e.vo) { v.key = null; v.trig(false); }
    this.wait = fresh ? 0 : 2.6 * this.sr; this.text = 'Clearing the air';
    if (!fresh) { for (let i = 1; i <= 6; i++) this.to(`d${i}.level`, 0, 0.9); this.to('v1.level', 0, 0.9); this.to('v2.level', 0, 0.9); this.now('seq.on', 0); this.to('x1.mix', 0, 1.4); }
  }
  setUp() {   // while silent: every switch and menu to a known place
    this.e.band = this.st ? new Band(this.sr, this.seed) : null; if (this.st) { this.trim = 0; this.arr = new Arranger(this, this.style); const s = this.arr.st; this.e.band.echo((s.echo || 0.75) * this.beat, s.fb || 0.4); }
    const n = (o) => { for (const k in o) this.now(k, o[k]); };
    n({ rig: 0, dist: 1 }); for (const i of [1, 2]) n({ [`x${i}.on`]: 1, [`l${i}.tri`]: 0, [`v${i}.fine`]: 0, [`v${i}.lin`]: 0 });   // composed for the plain wiring, whatever was on the panel before
    for (let i = 1; i <= 4; i++) { n({ [`d${i}.level`]: 0, [`d${i}.hold`]: 1, [`d${i}.bend`]: 0, [`d${i}.fade`]: 0.5, [`d${i}.tangle`]: 0, [`d${i}.mask`]: 31 }); for (let k = 1; k <= 5; k++) this.now(`d${i}.t${k}`, 0); }
    for (const i of [5, 6]) n({ [`d${i}.level`]: 0, [`d${i}.hold`]: 1, [`d${i}.bend`]: 0 });
    n({ 'd1.route': 0.35, 'd2.route': 0.65, 'd3.route': 0.12, 'd4.route': 0.88, 'd5.route': 0.3, 'd6.route': 0.7, 'v1.route': 0.45, 'v2.route': 0.6, 'v1.src': 0, 'v2.src': 0, 'v1.tune': 0, 'v2.tune': 0, 'v1.level': 0, 'v2.level': 0, 'keys.duo': 1, 'seq.on': 0, 'f1.mode': 0, 'f2.mode': 0, dirt: 0, width: 0.85, 'l1.shape': 0, 'l2.shape': 0, 'joy.x': 0, 'joy.y': 0, scale: this.mode, root: this.root });
    this.cables = [['l1', 'f1.cut', 0.4], ['l2', 'f2.cut', 0.42], ['e1', 'f1.cut', 0.38], ['e1', 'f2.cut', 0.38], ['wander', 'd4.level', 0.22]]; this.e.patch(this.cables); this.newCables = this.cables;
    this.fx(0, this.pal, true); this.fx(1, this.pal, true); this.dress(0, this.pal.lead, true); this.dress(1, this.pal.lead, true); this.d.forEach((d) => { d.note = null; d.on = false; }); this.colour(0.05, true);
  }

  // ---- new sounds: two good ones blended, never the same pair twice running
  blend() {
    let a, b; do { a = this.int(0, PAL.length - 1); b = this.int(0, PAL.length - 1); } while (a === b || this.recent.includes(a) && this.recent.includes(b)); this.recent = [a, b];
    const A = PAL[a], B = PAL[b], t = 0.15 + this.r() * 0.35, mix = (x, y) => (Array.isArray(x) ? x.map((v, i) => mix(v, y[i])) : lerp(x, y, t)), lead = {}; for (const k in A.lead) lead[k] = k === 'attack' || k === 'release' ? A.lead[k] * Math.pow(B.lead[k] / A.lead[k], t) : lerp(A.lead[k], B.lead[k], t);
    return { name: `${A.name} into ${B.name}`, lead, dr: mix(A.dr, B.dr), f: [A.f[0] * Math.pow(B.f[0] / A.f[0], t), lerp(A.f[1], B.f[1], t), lerp(A.f[2], B.f[2], t)], x1: this.r() < 0.6 ? A.x1 : B.x1, x2: this.r() < 0.7 ? A.x2 : B.x2, w: mix(A.w, B.w), cl: lerp(A.cl, B.cl, t), ring: this.of([2, 1.5, 3, 0.5]) };
  }
  fx(slot, pal, at) {   // cartridges are swapped only once their sound has been turned down
    const x = slot ? pal.x2 : pal.x1, id = `x${slot + 1}`; this.x[slot] = x[0]; let k;
    if (slot) k = x.slice(1); else if (x[0] === 4 || x[0] === 5) { const s = this.beat / this.sr * (this.bpm > 62 ? 1 : 0.75); k = [x[0] === 4 ? Math.log(clamp(s - 0.0025, 0.05, 1.7) / 0.03) / Math.log(60) : Math.log(clamp(s, 0.05, 1.4) / 0.04) / Math.log(37), x[1], x[2]]; } else k = [x[1], x[2], x[0] === 9 ? 0.5 : x[0] === 7 ? 1 : 0.35];
    if (at) { this.now(`${id}.mix`, 0); this.now(`${id}.type`, x[0]); 'abc'.split('').forEach((c, i) => this.now(`${id}.${c}`, clamp(k[i], 0, 1))); } else this.xq.push({ slot, type: x[0], k, t: 0 });
  }
  // ---- options: how loud and what your keys are, and how much of each part the song uses (moods.js MIX)
  options(o) { for (const k in MIX) if (Number.isFinite(o[k])) this.mix[k] = k === 'sound' ? clamp(Math.round(o[k]), 0, KEYSOUNDS.length - 1) : clamp(o[k], 0, 1); this.handy(); }
  handy() {
    const h = this.e.hand, m = this.mix, s = this.tint.soft, own = KEYSOUNDS[m.sound][1], v = own || this.pal.lead; if (!h) return;
    h.gain = m.keys < 0.02 ? 0 : 11 * Math.pow(10, lerp(-20, 8, m.keys) / 20); h.room = Math.pow(10, -10 * m.room / 20); h.open = Math.pow(2, (m.tone - 0.5) * 4 + this.tint.bright * 0.7); h.ring = Math.pow(2, (m.ring - 0.5) * 4 + s);
    for (const i of [0, 1]) {
      const y = own ? { ...v } : { ...v, detune: Math.min(0.24, v.detune), attack: Math.min(0.12, v.attack), glide: Math.min(0.05, v.glide), sustain: Math.max(0.6, v.sustain), release: Math.min(3, v.release) }; y.attack = clamp(y.attack * Math.pow(8, Math.max(0, s)), 0.004, 1.2);
      for (const k in y) if (this.mine.has(`v${i + 1}.${k}`)) y[k] = this.get(`v${i + 1}.${k}`);   // a knob you turned in the full panel wins
      h.look[i] = y; h.lv[i] = this.mine.has(`v${i + 1}.level`) ? this.get(`v${i + 1}.level`) ** 2 / 0.35 : 1;
    }
  }
  push(e, k) { const x = this.mix.power; return x < 0.5 ? e * (0.3 + 1.4 * x) : k === 'end' || k === 'breath' ? e : lerp(e, 1, (x - 0.5) * 1.1); }   // Intensity: the whole curve lower or higher, still a curve
  who(k) { const c = CASTS[this.sec.cast]; return !c || c[k] === undefined || this.you.keys || this.you.chords ? 1 : c[k]; }   // playing along needs the whole band
  part(k) { return Math.sqrt(this.mix[k] * 2); }   // level knobs are squared in the engine: 0 = none, 0.5 = as composed, 1 = twice as strong
  // ---- your hands on it: keys = you play the melody, chords = you choose the harmony
  hands(o) {
    const was = this.you, you = this.you = { keys: !!o.keys, chords: !!o.chords }; if (this.i < 0) return;
    if (you.keys && !was.keys) { this.rest(); for (const i of [0, 1]) this.dress(i, this.pal.lead); }
    if (!you.keys && was.keys) { this.lastLead = this.t; this.dress(0, this.pal.lead); this.dress(1, this.role === 'pulse' ? this.plucked() : this.pal.lead); }
    if (you.chords && !was.chords) this.mystep = this.fifthOK(this.step || 0) ? this.step || 0 : 0;
  }
  // ---- minor or major, at any moment: the third-related key made of the very same notes, so nothing still ringing turns sour
  modes() { const f = FAMILY[this.family], own = this.st ? modesOf(this.style) : null, both_ = own && this.mood[1].filter((m) => own.includes(m)), l = own ? (both_.length ? both_ : own) : this.mood[1]; if (!f) return l; const both = l.filter((m) => f.includes(m)); return both.length ? both : f; }
  turn(family) {
    if (!(family in FAMILY) || family === this.family) return; this.family = family; const f = FAMILY[family]; if (!f || f.includes(SCALES[this.mode][0])) return;
    const set = (r, m) => SCALES[m][1].map((c) => (r + c / 100) % 12).sort((a, b) => a - b).join(), was = set(this.root, this.mode), liked = this.modes(); let best = null, top = 1e9;
    for (const m of f) for (const d of [3, 4, 8, 9]) { const r = (this.root + d) % 12; if (set(r, M[m]) !== was) continue; const s = liked.indexOf(m) < 0 ? 9 : liked.indexOf(m); if (s < top) { top = s; best = [r, M[m]]; } }
    if (!best) return; [this.root, this.mode] = best; if (this.i < 0) return;
    this.now('root', this.root); this.now('scale', this.mode); this.mystep = 0; if (!this.prog || !this.prog.every((x) => this.fifthOK(x))) this.prog = [0]; this.show = 14; this.move(0);
  }
  pads() { const kept = this.raise; this.raise = null; const out = []; for (let s = 0; s < this.scale().length; s++) if (this.fifthOK(s)) out.push(s); this.raise = kept; return out; }   // chords with a true fifth: the ones that rest
  pick(step) {
    if (!this.you.chords || this.i < 0 || !this.pads().includes(step)) return; this.mystep = step; if (step !== this.step) this.move(step);
  }
  move(step) {   // to a new chord, now
    if (this.arr) { this.step = step; this.arr.retouch(); return; }
    this.hurry = 2.5; this.chord(step, 0, true); const tones = [this.nextBass != null ? this.nextBass : this.d[this.bass].note, this.d[2].want, this.d[3].want].filter((n) => n !== null), soon = this.t + 0.5 * this.sr; if (this.you.keys) return;
    // what was already lined up: the running figure restarts on the new chord, melody notes that would rub move to the nearest that fits
    this.ev = this.ev.filter((e) => e.v === 0 || e.n === null); if (this.role === 'pulse' && this.sec.kind !== 'breath' && this.sec.kind !== 'prep') { this.pulse(this.nextBar - this.bar, soon, tones); }
    for (const e of this.ev) if (e.v === 0 && e.n !== null) e.n = this.fit(e.n, tones);
    const v = this.e.vo[0]; if (v.key === 'song' && tones.some((n) => this.semi(n, v.keyNote))) this.e.note(0, null);
  }
  fit(note, held) { const base = this.home(54) - 12; let best = note, top = 1e9; for (let s = -2; s < 24; s++) { const n = this.pitch(s, base); if (n < 45 || n > 86 || Math.abs(n - note) > 4) continue; const c = clash(n, held) * 1.5 + Math.abs(n - note) * 0.3; if (c < top) { top = c; best = n; } } return best; }
  dress(i, v, at) { if (this.you.keys) v = { ...this.pal.lead, attack: Math.min(0.12, this.pal.lead.attack), glide: Math.min(0.08, this.pal.lead.glide), sustain: Math.max(0.6, this.pal.lead.sustain) }; this.lead[i].to = v; if (at) this.wear(i); }
  wear(i) { const v = this.lead[i].to; if (!v) return; this.lead[i].to = null; this.lead[i].look = v; const s = this.tint.soft; for (const k in v) this.now(`v${i + 1}.${k}`, k === 'detune' ? Math.min(0.24, v[k]) : k === 'attack' ? clamp(v[k] * Math.pow(8, s) * (i ? 1 : 1 - 0.8 * Math.max(0, this.mix.busy * 2 - 1)), 0.004, 2.5) : k === 'release' ? v[k] * Math.pow(2.2, s) : v[k]); }
  plucked() { const v = this.pal.lead; return { ...v, attack: 0.012, release: 0.55, sustain: 0.25, glide: 0, sub: v.sub * 0.4, shape: Math.min(0.5, v.shape) }; }

  // ---- notes
  scale() { return this.raise || SCALES[this.mode][1]; }
  pitch(step, base) { const c = this.scale(), n = c.length, o = Math.floor(step / n); return base + o * 12 + c[step - o * n] / 100; }
  home(lo) { let n = this.root; while (n < lo) n += 12; return n; }   // the root at or above a note
  fifthOK(step) { const n = this.scale().length; return Math.round(this.pitch(step + 4, 0) - this.pitch(step, 0)) === 7 && n === 7; }
  held() {   // the notes the harmony is made of: what sounds now, or, when you choose the chords, what it is moving to
    if (this.arr && this.arr.tones.length) return this.arr.held();
    if (this.you.chords && this.d[2].want !== null) return [this.nextBass != null ? this.nextBass : this.d[this.bass].note, this.d[2].want, this.d[3].want].filter((n) => n !== null);
    return this.ringing();
  }
  ringing() { if (this.arr && this.arr.tones.length) return this.arr.held(); return this.d.filter((d) => d.on && d.note !== null).map((d) => d.note); }
  makeTheme() {   // write a dozen or so, keep the best
    let best = null, top = -1e9;
    for (let k = 0; k < 14; k++) {
      const rh = this.of(RHYTHM), st = [this.of([0, 2, 4])]; let leap = 0;
      for (let i = 1; i < rh.length; i++) { const p = st[i - 1]; let m; if (leap) { m = -Math.sign(leap); leap = 0; } else if (this.r() < 0.28) { m = this.of([3, 4, -3, 2]); leap = m; } else m = this.of([1, -1, 1, -1, 2, -2]); st.push(clamp(p + m, -3, 7)); }
      const end = st.length - 1; st[end] = [0, 2, 4, 7].sort((a, b) => Math.abs(a - st[end]) - Math.abs(b - st[end]))[0];
      const hi = Math.max(...st), lo = Math.min(...st), set = new Set(st).size; let s = this.r() * 1.8;
      s += set >= 3 ? 1.5 : -3; s += hi - lo >= 3 && hi - lo <= 7 ? 1.5 : -1.5; s += st.filter((x) => x === hi).length === 1 ? 1 : 0;
      for (let i = 1; i <= end; i++) { const j = Math.abs(st[i] - st[i - 1]); s -= j === 0 ? 0.9 : j > 5 ? 2 : j > 2 ? 0.35 : 0; if (i > 1 && Math.abs(st[i - 1] - st[i - 2]) > 2 && Math.sign(st[i] - st[i - 1]) === Math.sign(st[i - 1] - st[i - 2])) s -= 1.5; }
      if (s > top) { top = s; best = { rh, st }; }
    }
    return best;
  }
  vary(kind) {   // the theme, changed a little: recognisable, not repeated
    let { rh, st } = this.theme; rh = rh.slice(); st = st.slice(); const w = this.r();
    if (kind === 'drift' || kind === 'end') { const a = rh.length > 3 ? this.of([0, 1]) : 0; st = st.slice(a, a + 2).concat(st[st.length - 1]); rh = [6, 6, 12]; }
    else if (kind !== 'peak' || w < 0.45) { if (w < 0.25) { const m = this.of([-1, 1, 2]); st = st.map((x, i) => (i === st.length - 1 ? x : x + m)); } else if (w < 0.45) st[st.length - 1] = this.of([0, 2, 4]); else if (w < 0.6 && rh.length > 3) { rh = [rh[0] + rh[1], ...rh.slice(2)]; st = [st[0], ...st.slice(2)]; } }
    return { rh, st };
  }
  adorn({ rh, st }) {   // Key complexity: below the middle notes are left out, above it long ones break into runs
    const c = this.mix.busy * 2 - 1; if (Math.abs(c) < 0.04) return { rh, st }; const R = [], T = [], end = rh.length - 1;
    for (let i = 0; i <= end; i++) {
      if (c < 0) { if (i && i < end && this.r() < -c * 0.8) { R[R.length - 1] += rh[i]; continue; } R.push(rh[i]); T.push(st[i]); continue; }
      const next = i < end ? st[i + 1] : st[i], way = Math.sign(next - st[i]) || (this.r() < 0.5 ? 1 : -1);
      if (rh[i] >= 2 && this.r() < c * (i < end ? 0.85 : 0.5)) {
        const n = rh[i] >= 4 && this.r() < c ? 4 : 2, keep = i < end ? 0 : rh[i] / 2, len = (rh[i] - keep) / n, turn = n === 4 ? this.of([[0, 1, 2, 1], [0, 1, 0, -1], [0, 2, 1, 2], [0, -1, 0, 1]]) : [0, 1];
        for (const s of turn) { R.push(len); T.push(clamp(st[i] + s * way, -4, 9)); } if (keep) { R.push(keep); T.push(st[i]); }
      } else { R.push(rh[i]); T.push(st[i]); }
    }
    return { rh: R, st: T };
  }
  phrase(at, kind) {
    const { rh, st } = this.adorn(this.vary(kind)), base = this.home(54), top = Math.max(...st), hope = kind === 'peak' ? 7 : kind === 'rise' && this.r() < 0.5 ? 7 : 0, up = this.pitch(top + hope, base) <= 86 ? hope : this.pitch(top, base) <= 86 ? 0 : -7, held = this.held(); let t = at, prev = null;
    for (let i = 0; i < rh.length; i++) {
      const len = rh[i] * this.beat / 2, want = st[i] + up; let bestS = want, best = 1e9;
      for (const c of [want, want - 1, want + 1, want - 2, want + 2]) {   // long notes settle where they fit what is held; short ones may pass through
        const n = this.pitch(c, base); if (n > 86) continue; const cost = clash(n, held) * (rh[i] >= 4 ? 3 : 0.7) + Math.abs(c - want) * 0.55 + (n === prev ? 0.8 : 0); if (cost < best) { best = cost; bestS = c; } }
      const n = this.pitch(bestS, base), late = (this.r() - 0.4) * 0.018 * this.sr; prev = n; this.ev.push({ t: t + (i ? late : 0), v: 0, n }); t += len;
    }
    this.ev.push({ t: t - this.beat * 0.4, v: 0, n: null }); this.lastLead = t;
    if (kind === 'drift' && this.r() < 0.5) this.answer(t, prev);
    if (kind === 'peak' && this.role === 'double') for (const e of this.ev.filter((x) => x.v === 0 && x.t >= at - 1)) this.ev.push({ t: e.t + 0.012 * this.sr, v: 1, n: e.n === null ? null : e.n - 12 });
    this.ev.sort((a, b) => a.t - b.t);
  }
  answer(t, note) { if (this.role) return; const h = this.held(), n = note + 12; if (n <= 86 && clash(n, h) < 1) { this.ev.push({ t: t + this.beat, v: 1, n }, { t: t + this.beat * 2.5, v: 1, n: null }); } }
  pulse(at, from = -1, on = this.held()) {   // a quiet running figure made only of what is already held
    const h = [...new Set(on.map((n) => ((n % 12) + 12) % 12))]; if (!h.length) return; const lo = this.home(62) > 66 ? 57 : 62, set = [];
    for (let n = lo; n < lo + 20; n++) if (h.includes(n % 12)) set.push(n); if (set.length < 2) return;
    const pat = this.pat, step = this.beat / 2; const c = this.mix.busy * 2 - 1; for (let i = 0; i < 8; i++) { let x = pat[i]; if (x < 0) { if (c > 0.04 && this.r() < c) x = i % 4; else continue; } const n = set[x % set.length]; if (at + i * step < from) continue; const more = c > 0.04 && this.r() < c * 0.75; if (c < -0.04 && this.r() < -c * 0.8) continue; this.ev.push({ t: at + i * step, v: 1, n }, { t: at + i * step + step * (more ? 0.4 : 0.55), v: 1, n: null }); if (more) this.ev.push({ t: at + (i + 0.5) * step, v: 1, n: set[(x + this.of([1, 2, set.length - 1])) % set.length] }, { t: at + (i + 0.9) * step, v: 1, n: null }); } this.ev.sort((a, b) => a.t - b.t);
  }

  // ---- harmony: the bass picks a step; the two upper drones take the smoothest clean notes over it
  chord(step, tense, pure = this.you.chords) {   // pure = only the chord's own three notes
    this.step = step; const b = this.pitch(step, this.home(29)), low = b > 43 ? b - 12 : b; if (this.d[this.bass].note !== low || !this.d[this.bass].on) this.nextBass = low;
    const base = this.home(47), notes = []; for (let s = 0; s < 14; s++) { const n = this.pitch(s, base); if (n >= 50 && n <= 69 && (!pure || [0, 2, 4].some((k) => Math.round(this.pitch(step + k, this.root) - n) % 12 === 0))) notes.push(n); }
    let best = null, top = 1e9; const old = [this.d[2].note, this.d[3].note];
    for (const x of notes) for (const y of notes) {
      if (Math.abs(x - y) < 3) continue; if (pure && ![x, y].some((n) => Math.round(this.pitch(step + 2, this.root) - n) % 12 === 0)) continue; const c = clash(x, [low, low + 12]) + clash(y, [low, low + 12]) + clash(x, [y]), k = [x, y].map((n) => ((Math.round(n - low) % 12) + 12) % 12), third = k.some((q) => q === 3 || q === 4), plain = k.every((q) => q === 0 || q === 7);
      const s = c * lerp(1.6, 1.1, tense) + (old[0] ? Math.abs(x - old[0]) * 0.05 : 0) + (old[1] ? Math.abs(y - old[1]) * 0.05 : 0) - (third ? 0.55 : 0) + (plain ? 0.4 : 0) - tense * (k.includes(2) || k.includes(10) ? 0.3 : 0) + (this.you.chords ? 0 : this.r() * 0.18); if (s < top) { top = s; best = [x, y]; }
    }
    this.d[2].want = best[0]; this.d[3].want = best[1]; this.chordAge = 0;
  }
  drones(dt) {
    const k = this.sec.kind, E = this.energy;
    if (this.nextBass !== undefined && this.nextBass !== null) {   // the two bass drones hand over to each other
      const o = 1 - this.bass, sour = [2, 3].filter((i) => this.d[i].note !== null && this.semi(this.d[i].note, this.nextBass) && (this.d[i].on || this.get(`d${i + 1}.level`) > 0.08));
      for (const i of sour) this.d[i].on = false;   // anything that would grate on the new bass leaves first
      const under = this.d[this.bass], grate = under.note !== null && this.semi(under.note, this.nextBass) && this.get(`d${this.bass + 1}.level`) > 0.08; if (grate) under.on = false;
      if (!sour.length && !grate && this.get(`d${o + 1}.level`) < 0.02) { this.tuneDrone(o, this.nextBass); this.d[this.bass].on = false; this.bass = o; this.d[o].on = true; this.nextBass = null; }
    }
    this.busy = (this.busy || 0) - dt;
    for (const i of [2, 3]) {
      const d = this.d[i], may = k !== 'breath' && k !== 'prep' && (this.you.chords || this.show > 0 || (i === 2 ? E > 0.12 : E > 0.3)); if (!may) { d.on = false; continue; }
      const pal = this.d[5 - i]; if (d.want !== null && this.nextBass != null && (d.on === false)) continue;   // the bass moves first
      if (d.want !== null && d.want !== d.note && !d.on && pal.on && pal.note !== null && pal.note !== pal.want && this.semi(d.want, pal.note)) { pal.on = false; continue; }
      if (d.want !== null && d.want !== d.note) { if (!d.on || d.note === null) { if (this.get(`d${i + 1}.level`) < 0.03 && this.busy <= 0 && this.d.every((q, j) => j === i || q.note === null || !this.semi(q.note, d.want) || this.get(`d${j + 1}.level`) < 0.08)) { this.tuneDrone(i, d.want); d.on = true; this.busy = this.hurry > 0 ? 0.05 : 1.1; } } else if (this.busy <= 0) { d.on = false; this.busy = this.hurry > 0 ? 0 : 0.5; } }
      else if (d.want !== null && (d.on || this.d.every((q, j) => j === i || q.note === null || !this.semi(q.note, d.note) || this.get(`d${j + 1}.level`) < 0.08))) d.on = true;
    }
  }
  semi(a, b) { return Math.abs(Math.round(a - b)) % 12 === 1; }
  tuneDrone(i, note) {
    const d = this.d[i], id = `d${i + 1}`, st = i < 2 ? (this.fifthOK(this.step) && this.r() < 0.65 ? 2 : 1) : this.of([0, 1, 1]); d.note = note; this.now(`${id}.pitch`, note); this.now(`${id}.stack`, st);
    this.now(`${id}.mask`, i < 2 ? (note < 34 ? (st === 2 ? 27 : 29) : 31) : 29);   // no octave below when it is already low, and none under the upper drones
  }

  // ---- energy into sound
  colour(E, at) {
    const A = this.arr, sd = A ? A.st.drones : null; if (A) this.mixBand(E);
    const p = this.pal, k = this.sec.kind, g = this.wild, dark = this.mood[4] + [0, -0.08, 0.15][this.family], quick = this.kick > 0, s = (x) => (at ? 0.01 : quick ? Math.min(x, 0.35) : x), hs = (x, y) => (this.hurry > 0 ? Math.min(x, y) : x), hush = k === 'breath' || k === 'end' && E < 0.05;
    const T = this.tint, grit = T.grit + Math.max(0, this.mix.power - 0.5) * 0.7, oct = T.bright * 1.5 + (E - 0.4) * lerp(1.7, 2.6, g) + dark - this.dull * 1.6 - (hush ? 1.1 : 0), cut = 120 + clamp(p.f[0] * Math.pow(2, oct), 20, 6300);
    this.to('f1.cut', cut, s(3)); this.to('f2.cut', Math.min(7000, cut * 1.35), s(3)); const res = Math.min(0.55, p.f[1] * (1.1 - 0.45 * E)); this.to('f1.res', res, 4); this.to('f2.res', res * 0.95, 4);
    const dr = clamp(p.f[2] * (0.55 + E * (0.5 + 0.5 * g)) + grit * 0.3, 0, 0.8); this.to('f1.drive', dr, 4); this.to('f2.drive', dr, 4); this.to('dirt', Math.max(0, E - 0.82) * g * 0.9 + Math.max(0, grit) * 0.22, 3);
    const live = (i) => this.d[i].on && !hush, mb = this.part('bass') * (sd ? sd[0] : this.who('bass')), mc = this.part('chords') * (sd ? sd[1] : this.who('chords')), mm = this.part('melody'), bass = (0.5 + 0.2 * E) * (1 - this.thin * 0.45) * mb;
    for (const i of [0, 1]) this.to(`d${i + 1}.level`, live(i) ? bass : k === 'breath' && this.d[i].on ? 0.22 * mb : 0, live(i) ? hs(s(3), 0.8) : k === 'breath' ? 0.8 : hs(2.2, 0.6));
    this.to('d3.level', live(2) ? (0.3 + 0.26 * E) * mc : 0, live(2) ? hs(s(4), 0.8) : k === 'breath' ? 0.9 : hs(1.6, 0.35)); this.to('d4.level', live(3) ? (0.24 + 0.3 * E) * mc : 0, live(3) ? hs(s(5), 0.8) : k === 'breath' ? 0.9 : hs(1.6, 0.35));
    for (let i = 1; i <= 4; i++) { this.to(`d${i}.shape`, clamp(p.dr[0] * (i > 2 ? 0.7 : 1) + (E - 0.4) * 0.16, 0, 0.72), 6); this.to(`d${i}.spread`, clamp(Math.min(i > 2 ? 0.4 : 0.34, p.dr[1] * (0.85 + 0.3 * E)) + T.thick * 0.14, 0.02, 0.5), 6); this.to(`d${i}.drift`, clamp(Math.min(0.42, p.dr[2]) + T.move * 0.25, 0, 0.6), 6); }
    this.to('v1.level', k === 'prep' ? 0 : (0.5 + 0.16 * E) * mm, s(2)); this.to('v2.level', (this.you.keys ? (k === 'prep' ? 0 : 0.5 + 0.16 * E) : this.role === 'pulse' ? (0.16 + 0.26 * E) * this.who('lift') : this.role === 'double' ? 0.42 : 0.3) * mm, 2);
    // a bell-like overtone in the calm, and a breath of noise that climbs towards the peak
    this.now('d5.mode', 0); this.now('d6.mode', 3); const near = this.d[this.bass].note; if (near !== null && this.get('d5.level') < 0.02) { this.now('d5.pitch', near + 24); this.now('d5.ratio', p.ring); this.now('d5.cross', 0); }
    this.to('d5.tone', 0.34 + 0.16 * E, 4); this.to('d5.level', !hush && this.d[this.bass].on && near + 24 === this.get('d5.pitch') && E < 0.6 ? p.cl * 0.9 * mc : 0, 5);
    const up = k === 'rise' ? this.along * this.along : 0; if (this.get('d6.level') < 0.02) { this.now('d6.pitch', 101); this.now('d6.ratio', 0.37); this.now('d6.cross', 0.35); } this.to('d6.level', up * (0.16 + 0.16 * g), k === 'rise' ? 1.2 : 0.25); this.to('d6.tone', 0.2 + 0.42 * up, 1);
    const sp = Math.pow(3, T.move); this.to('l1.rate', p.w[0] * (1 + E) * sp, 8); this.to('l2.rate', p.w[1] * (1 + E) * sp, 8); this.to('width', clamp(0.72 + 0.23 * E + T.thick * 0.25, 0, 1), 6);
    const w1 = this.xq.some((q) => q.slot === 0) ? 0 : (this.x[0] === 9 ? 0.42 : this.x[0] === 7 || this.x[0] === 8 ? 0.36 : 0.3) * (1.1 - 0.35 * E) * (1 + T.space * 0.5), w2 = this.xq.some((q) => q.slot === 1) ? 0.05 : clamp(0.62 - 0.17 * E + T.space * (T.space > 0 ? 0.25 : 0.45), 0.05, 0.9); this.to('x1.mix', A ? w1 * A.st.x1 : w1, 3); this.to('x2.mix', (A ? clamp(w2 * A.st.air, 0.05, 0.75) : w2) + (hush ? 0.1 : 0), 3);
  }
  mixBand(E) {   // the band follows the energy too: how open its filters are, how rough, how loud each player is
    const b = this.e.band, s = this.arr.st, T = this.tint, k = this.sec.kind, m = this.part('melody'), [lo, hi] = s.sweep || [-1.1, 1.3], g = lerp(0.7, 1.15, this.wild); if (!b) return;
    const want = s.open + lerp(lo, hi, E) * g + T.bright * 1.3 - this.dull * 1.5 + this.mood[4] * 0.6, shut = want < b.open - 0.8; b.open += (want - b.open) * (shut ? 0.09 : 0.03);   // opens slowly, slams shut
    b.grit = clamp((s.grit || 0) * E + Math.max(0, T.grit) * 0.4 + Math.max(0, this.mix.power - 0.5) * 0.5, 0, 1); b.soft = Math.max(0, T.soft); b.throb = (s.throb || 0) * (k === 'peak' ? 0.4 : 1) * (1 + Math.max(0, T.move)); b.wave = 1 / this.bar;
    const p = { lead: m, seq: m * 0.9 * (1 - this.dull * 0.25), bells: m * 0.9 * (1 - this.dull * 0.45), chords: this.part('chords'), bass: this.part('bass') * (1 - this.thin * 0.45) }; for (const r in p) b.aim[r] = p[r];
  }

  morph() {   // a new voice, a new effect, sometimes a new key
    const was = this.pal; this.pal = this.blend(); this.text = this.pal.name; this.fx(0, this.pal); this.turns = (this.turns || 0) + 1; if (this.turns % 2 === 0 && this.pal.x2 !== was.x2) this.fx(1, this.pal); else this.pal.x2 = was.x2;
    this.dress(0, this.pal.lead); if (this.turns % 2 === 0 && !this.you.chords) this.modulate(); if (this.turns % 3 === 0) this.theme = this.makeTheme();
  }
  journey() { const ok = PROG.filter((p, i) => p.every((x) => this.fifthOK(x)) && !this.progs.includes(i)); this.prog = ok.length ? this.of(ok) : [0, 0, 0, 0]; this.progs = [PROG.indexOf(this.prog)].concat(this.progs).slice(0, 2); }   // a set of chords not heard lately
  next() {   // on to the next section
    this.e0 = this.energy; this.i++;
    if (this.i >= this.plan.length) { if (this.length) { this.done = true; return; } this.plan = []; this.i = 0; this.cycle++; this.makePlan(); }
    const s = this.sec, k = s.kind; s.at = this.t; s.len = s.bars * this.bar; this.secBar = 0; this.along = 0; this.text = KINDS[k];
    this.ev = this.ev.filter((e) => e.n === null && e.t < this.t + this.bar);
    const first = !this.begun; this.begun = true;
    if (k === 'drift') {
      if (!first) this.morph();   // the calm is where everything changes
      this.prog = [0]; this.role = ''; this.dress(1, { ...this.pal.lead, attack: 0.02, sustain: 0.2, shape: 0.05, sub: 0, glide: 0, release: 2.5 });
    } else if (k === 'gather') { const ok = [3, 5, 4, 6].filter((x) => this.fifthOK(x)); this.prog = ok.length ? [0, 0, this.of(ok), 0] : [0]; this.role = this.r() < 0.75 ? 'pulse' : ''; this.pat = this.of([[0, 2, 1, 2, 3, 2, 1, 2], [0, 1, 2, 3, 4, 3, 2, 1], [0, -1, 2, 1, -1, 3, 2, 1], [0, 2, -1, 1, 3, -1, 2, 1]]); if (this.role) this.dress(1, this.plucked()); }
    else if (k === 'rise') { if (!this.pat) this.pat = [0, 2, 1, 2, 3, 2, 1, 2]; if (!this.role) this.dress(1, this.plucked()); this.role = 'pulse'; }
    else if (k === 'breath') { this.rest(); this.role = ''; this.journey(); }
    else if (k === 'peak') { this.kick = 1.2 * this.sr; this.role = this.r() < 0.5 ? 'pulse' : 'double'; this.dress(1, this.role === 'pulse' ? this.plucked() : { ...this.pal.lead, sub: Math.max(0.2, this.pal.lead.sub) }); if (this.d[this.bass].note !== null) this.d[this.bass].on = true; }
    else if (k === 'release' || k === 'end') { this.prog = [0]; this.role = ''; if (k === 'end') this.rest(); }
    else if (k === 'bare') { if (!first && s.dice < 0.6) this.morph(); this.prog = this.pads().includes(5) && s.dice > 0.4 ? [0, 5] : [0]; this.role = ''; }
    else if (k === 'groove' || k === 'wave') { this.journey(); this.role = k === 'groove' || s.dice < 0.5 ? 'pulse' : ''; this.dress(1, this.role ? this.plucked() : this.pal.lead); }
    if (s.arc && k !== 'end') {   // a laid-out section: who plays, and to which figure
      const c = CASTS[s.cast]; if (k === 'peak' && (this.plan[this.i - 1] || {}).kind !== 'breath') this.journey(); if (!this.pat || k !== 'rise' && k !== 'peak') this.pat = FIGURES[Math.floor(s.dice * 997) % FIGURES.length];
      if (c && c.pulse !== undefined && !this.you.keys) { const p = c.pulse ? 'pulse' : ''; if (p !== this.role) { this.role = p; this.dress(1, p ? this.plucked() : { ...this.pal.lead, attack: 0.02, sustain: 0.2, shape: 0.05, sub: 0, glide: 0, release: 2.5 }); } }
    }
    if (this.arr) { if (!first && (k === 'drift' || k === 'bare' && s.dice < 0.6)) this.arr.morph(); this.role = ''; this.arr.section(k, s); }
    this.step = undefined; this.log.push({ t: this.t / this.sr, kind: k, text: this.text });
  }
  modulate() {   // a neighbouring key, chosen so what still rings belongs to it
    const have = new Set(this.scale().map((c) => (this.root + c / 100) % 12)), keep = [this.root, (this.root + 7) % 12], opts = [];
    for (const m of this.modes()) for (let r = 0; r < 12; r++) { if (r === this.root) continue; const s = new Set(SCALES[M[m]][1].map((c) => (r + c / 100) % 12)), same = [...s].filter((x) => have.has(x)).length; if (same >= 5 && keep.every((x) => s.has(x)) && !(M[m] === this.mode && r === this.root)) opts.push([r, M[m]]); }
    if (!opts.length) return; const [r, m] = this.of(opts); this.root = r; this.mode = m; this.now('root', r); this.now('scale', m); this.d[2].want = this.d[3].want = null; this.d[2].on = this.d[3].on = false; this.keyed = (this.keyed || 0) + 1;
  }
  big(what) { if (this.arr && this.i >= 0) this.arr.ask(what); }   // the page's buttons: a big moment on the next bar
  rest() { this.ev = []; for (const i of [0, 1]) this.e.note(i, null); }
  steer(t) { const s = this.tint.soft; for (const k in this.tint) if (Number.isFinite(t[k])) this.tint[k] = clamp(t[k], -1.5, 1.5); if (s !== this.tint.soft) for (const i of [0, 1]) if (!this.lead[i].to) this.lead[i].to = this.lead[i].look; }
  skip() { if (this.i < 0) return; if (this.sec.kind === 'breath') return; this.rest(); this.sec.len = this.t - this.sec.at; }

  onBar() {
    const k = this.sec.kind, b = this.secBar, left = this.sec.bars - b;
    if (this.arr) { this.arr.bar(b, left); this.last = this.step; this.secBar++; this.bars++; return; }
    if (this.you.chords) { if (this.step !== this.mystep) this.chord(this.mystep, 0); } else {
    const x = this.mix.change; this.since = (this.since || 0) + 1;
    if (Math.abs(x - 0.5) > 0.02) {   // Chord changes: held for good at the left, a new one every bar at the right
      const every = x < 0.03 ? Infinity : Math.max(1, Math.round((k === 'peak' ? 2 : 4) * Math.pow(2, (0.5 - x) * (x < 0.5 ? 8 : 4)))), new_ = this.step === undefined;
      if (new_ && this.d[2].want !== null && this.d[this.bass].note !== null && this.since < every) this.step = this.last;
      else if (new_ || this.since >= every) {
        let p = this.prog || [0]; if (x > 0.5 && new Set(p).size < 3) { const good = PROG.filter((q) => q.every((s) => this.fifthOK(s))), all = this.pads(); p = good.length ? good[this.i % good.length] : all; }
        for (let i = 0; i < p.length; i++) { this.at = ((this.at || 0) + 1) % p.length; if (p[this.at] !== this.last) break; }
        const st = k === 'peak' && left <= 2 || k === 'end' || x < 0.03 ? 0 : p[this.at]; this.since = 0; if (st !== this.last || new_) { if (every < 3) this.hurry = 2.5; this.chord(st, k === 'rise' ? 1 : this.energy); } }
      this.last = this.step;
    } else {
    const every = this.sec.every || (k === 'peak' ? 2 : 4); if (b % every === 0) { const st = this.prog ? this.prog[(b / every) % this.prog.length] : 0; if (st !== this.step || k === 'peak' && b % 8 === 0) { this.chord(k === 'peak' && left <= 2 ? 0 : st, k === 'rise' ? 1 : this.energy); this.since = 0; } }
    this.last = this.step; }
    }
    if (this.you.keys) { this.secBar++; this.bars++; return; }   // the melody is yours: it plays no notes of its own
    const room = left >= 2, quiet = this.t >= this.lastLead - this.beat;
    if (room && quiet && k !== 'breath' && this.held().length && (CASTS[this.sec.cast] || {}).melody !== 0) {
      const gap = this.t - this.lastLead, eager = { drift: 0.4, gather: 0.55, rise: 0.6, peak: 0.95, release: 0.45, end: b === 0 ? 1 : 0.2, groove: 0.5, wave: 0.7, bare: 0.8 }[k];
      const busy = this.mix.busy, keen = busy <= 0.5 ? eager * busy * 2 : lerp(eager, 1, busy * 2 - 1);
      if (b > 0 && (this.r() < keen || busy > 0.02 && gap > this.bar * (k === 'drift' ? 5 : 3) * Math.pow(4, 1 - busy * 2)) && !(k !== 'peak' && gap < this.bar * 0.9)) this.phrase(this.t, k);
    }
    if (this.role === 'pulse' && !this.lead[1].to && (k !== 'gather' || b >= 2)) this.pulse(this.t);
    this.secBar++; this.bars++;
  }

  // ---- called with every block of sound
  block(n) {
    if (this.done) { this.t += n; return; }
    if (this.i < 0) { this.wait -= n; this.control(n); if (this.wait <= 0) { this.setUp(); this.next(); this.nextBar = this.t; } this.t += n; return; }
    if (this.t >= this.nextBar) {
      if (this.t >= this.sec.at + this.sec.len - this.bar * 0.5 && this.secBar > 0) { this.next(); if (this.done) return; }
      this.onBar(); this.nextBar += this.bar;
      if (this.nextBar < this.t) this.nextBar = this.t + this.bar;
    }
    while (this.ev.length && this.ev[0].t <= this.t) { const e = this.ev.shift(); this.e.note(e.v, e.n); }
    this.control(n); this.t += n; if (this.kick > 0) this.kick -= n;
  }
  control(n) {
    this.ctl += n; if (this.ctl < 1024) return; const dt = this.ctl / this.sr; this.ctl = 0; this.ears.sum();
    if (this.i >= 0) {
      const s = this.sec, [a, b, z] = s.arc || ARC[s.kind], g = lerp(0.72, 1, this.wild); this.along = clamp((this.t - s.at) / s.len, 0, 1); const u = this.along, shape = s.kind === 'rise' ? Math.pow(u, 1.4) : u * u * (3 - 2 * u), hill = (x) => x * x * (3 - 2 * x), want = this.push((z === undefined ? lerp(a, b, shape) : u < 0.62 ? lerp(a, b, hill(u / 0.62)) : u < 0.74 ? b : lerp(b, z, hill((u - 0.74) / 0.26))) * (s.kind === 'drift' || s.kind === 'bare' ? 1 : g), s.kind);
      this.energy += (want - this.energy) * (1 - Math.exp(-dt / (this.kick > 0 ? 0.15 : s.kind === 'breath' ? 0.5 : 2.2)));
      if (this.hurry > 0) this.hurry -= dt; if (this.show > 0) this.show -= dt; this.handy(); this.drones(dt); this.colour(this.energy);
      for (const i of [0, 1]) if (this.lead[i].to && this.e.vo[i].env < 0.03) this.wear(i);
      const q = this.xq[0]; if (q) { const id = `x${q.slot + 1}`; q.t += dt; if (this.get(`${id}.mix`) < (q.slot ? 0.08 : 0.012) || q.t > 14) { this.now(`${id}.type`, q.type); 'abc'.split('').forEach((c, i) => this.now(`${id}.${c}`, clamp(q.k[i], 0, 1))); this.xq.shift(); } }
      // listening: hold the loudness to the curve, take the edge off harshness, thin out a boomy bass
      const lv = this.arr ? this.arr.st.level : [-19, 11], aim = lv[0] + lv[1] * this.energy, heard = this.ears.db + this.trim, quiet = s.kind === 'breath' || s.kind === 'end' || heard < -50; if (!quiet) this.trim = clamp(this.trim + clamp(aim - heard, -10, 5) * dt * (this.kick > 0 ? 0.45 : s.arc && this.t - s.at < 6 * this.sr ? (heard > aim ? 0.5 : 0.25) : this.t < 12 * this.sr ? 0.3 : 0.14), -16, 8);
      this.dull = clamp(this.dull + clamp((this.ears.harsh - 0.085) * 6, -0.25, 1) * dt * 0.35, 0, 1); this.thin = clamp(this.thin + clamp((this.ears.boom - 2.4) * 0.5, -0.3, 1) * dt * 0.25, 0, 1);
      if (s.kind === 'end') this.ending = clamp((this.along - 0.55) / 0.42, 0, 1); this.e.trimT = Math.pow(10, this.trim / 20) * (1 - (this.ending || 0) ** 2);
    }
    this.glide(dt);
  }
  read() {   // for the page: where we are, and which knobs moved
    const kept = this.raise; this.raise = null; const s = this.sec, out = { kind: s.kind, text: this.text, e: this.energy, along: this.along || 0, i: this.i, plan: this.plan.map((p) => (p.arc ? [p.kind, p.bars, p.kind === 'breath' ? 0.3 : p.kind === 'end' ? 0.16 : Math.max(...p.arc) * (p.kind === 'release' ? 0.7 : 1)] : [p.kind, p.bars])), form: this.sec.f || this.plan[0].f || 1, secs: this.t / this.sr, done: this.done, style: this.style, sound: this.pal.name, bpm: this.bpm, pads: this.pads().map((s) => { const c = this.scale(), n = c.length, at = (q) => c[q % n] + 1200 * Math.floor(q / n); return [s, (this.root + c[s] / 100) % 12, Math.round((at(s + 2) - at(s)) / 100) === 3 ? 1 : 0]; }), step: this.you.chords ? this.mystep : this.step, tones: [...new Set(this.held().map((n) => ((Math.round(n) % 12) + 12) % 12))] }; this.raise = kept;
    if (this.moved.size) { out.set = Object.fromEntries(this.moved); this.moved.clear(); } if (this.newCables) { out.cables = this.newCables; this.newCables = null; } return out;
  }
}
