// Nix, the modular: separate boxes that only make a sound once cables join them. An original, simple design in the spirit of the first modular synths.
// Pure JS, no browser parts. engine.js runs mod.run() once per sample, after the Song's levelling and before the pedal.
// Saved sounds store menu choices as numbers and sockets by id: new entries in any menu go at the END, ids never change.
import { wave } from './engine.js';
import { makeFx, sat } from './fx.js';
import { stepToNote } from './spec.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const WAVES = [['Sine', 1, 0.5, 1], ['Triangle', 2, 0.5, 1], ['Saw', 3, 0.5, 0.8], ['Square', 4, 0.5, 0.8], ['Thin pulse', 4, 0.12, 0.8]];   // name, engine.js wave(), its width, loudness
export const SLOW = ['Sine', 'Triangle', 'Square', 'Falling', 'Random steps'], RATES = [['1 a beat', 1], ['2 a beat', 2], ['4 a beat', 4]];
export const STEPS = 8, MAXWIRES = 24;

// ---- the boxes: [id, name, what it's for, colour, knobs, sockets in, sockets out]
const k = (id, label, min, max, def, tip, o = {}) => ({ id, label, min, max, def, tip, ...o }), menu = (id, label, list, def, tip) => k(id, label, 0, list.length - 1, def, tip, { options: list });
const oscil = (n, c) => [`o${n}`, `Oscillator ${n}`, 'Makes the raw tone. On its own it never stops.', c, [
  menu(`o${n}.wave`, 'Wave', WAVES.map((w) => w[0]), 2, 'The kind of tone. Sine is pure and round, triangle soft, saw bright and buzzy, square hollow, thin pulse nasal.'),
  k(`o${n}.oct`, 'Octave', -3, 3, 0, 'Moves the tone up or down in big jumps. It stays the same note, only higher or deeper.', { step: 1, fmt: 'st' }),
  k(`o${n}.tune`, 'Tune', -12, 12, 0, 'Moves the tone one piano key at a time. 7 and 12 always fit well with the other oscillator.', { step: 1, fmt: 'st' }),
  k(`o${n}.fine`, 'Fine', -1, 1, n === 2 ? 0.08 : 0, 'A tiny change of pitch. Two oscillators just slightly apart sound wide and alive.', { fmt: 'st' }),
  k(`o${n}.mod`, 'Wobble', 0, 1, 0.2, 'How much the Wobble socket bends the pitch. Does nothing until something is plugged in there.')],
  [[`o${n}p`, 'Pitch', 'Tells it which note to play. Plug the keys or the steps in here.'], [`o${n}m`, 'Wobble', 'Bends the pitch up and down. Try the slow wave here, for vibrato or a siren.']], [[`o${n}`, 'Tone', 'The raw tone of this oscillator.']]];
const env = (n, name, what, a, d, s, r) => [`e${n}`, name, what, n === 1 ? 'lime' : 'yellow', [
  k(`e${n}.a`, 'Attack', 0.002, 5, a, 'How long it takes to rise after a key is pressed. Short is a hit, long is a swell.', { log: 1, fmt: 's' }),
  k(`e${n}.d`, 'Decay', 0.01, 8, d, 'After the rise, how long it takes to sink to the Sustain height.', { log: 1, fmt: 's' }),
  k(`e${n}.s`, 'Sustain', 0, 1, s, 'The height it stays at while you hold the key. At 0 every note dies away by itself, like a plucked string.'),
  k(`e${n}.r`, 'Release', 0.01, 10, r, 'How long it takes to fall after you let go of the key.', { log: 1, fmt: 's' })],
  [[`e${n}g`, 'Gate', 'Starts it. Plug a Gate from the keys or the steps in here.']], [[`e${n}`, 'Shape', 'Rises and falls once for every note. Plug it into Control on the filter or the amplifier.']]];

export const BOXES = [
  ['ky', 'Keys', 'Sends out what you play. It makes no sound itself.', 'orange', [k('ky.glide', 'Glide', 0, 2, 0, 'Slides from note to note instead of jumping.', { pow: 2.5, fmt: 's' })], [], [['kp', 'Pitch', 'Which key you’re pressing. Plug it into an oscillator’s Pitch.'], ['kg', 'Gate', 'On while a key is down. Plug it into an envelope’s Gate.']]],
  ['sq', 'Steps', 'Plays eight notes in a loop, in time with the beat.', 'pink', [
    k('sq.run', 'Run', 0, 1, 0, 'Starts and stops the loop.', { toggle: 1 }), menu('sq.rate', 'Speed', RATES.map((r) => r[0]), 1, 'How many steps in a beat. The metronome at the top sets the beat.'), k('sq.len', 'Length', 1, STEPS, STEPS, 'How many of the eight steps it plays before starting again.', { step: 1 }),
    ...[0, 0, 2, 0, 4, 0, 3, 1].flatMap((d, i) => [k(`s${i + 1}.step`, String(i + 1), -7, 14, d, `Which note step ${i + 1} plays. Every choice is in the scale, so none is wrong.`, { step: 1, fmt: 'step' }), k(`s${i + 1}.on`, `Step ${i + 1}`, 0, 1, 1, `Step ${i + 1} on, or a rest.`, { toggle: 1 })])],
    [], [['sp', 'Pitch', 'The note of the step that’s playing. Plug it into an oscillator’s Pitch.'], ['sg', 'Gate', 'On at the start of every step. Plug it into an envelope’s Gate.']]],
  oscil(1, 'orange'), oscil(2, 'amber'),
  ['nz', 'Noise', 'A hiss with no note in it, like wind or the sea.', 'white', [k('nz.tone', 'Tone', 0, 1, 0.8, 'From a deep rumble to a bright hiss.')], [], [['nz', 'Noise', 'The hiss itself. Plug it into the mixer or the filter.']]],
  ['mx', 'Mixer', 'Adds up to three sounds together.', 'cyan', [1, 2, 3].map((i) => k(`mx.${i}`, `Level ${i}`, 0, 1, 0.7, `How loud socket ${i} is in the mix.`)), [1, 2, 3].map((i) => [`m${i}`, `In ${i}`, 'Plug a tone or the noise in here.']), [['mx', 'Mix', 'The three sounds added together. Plug it into the filter.']]],
  ['fl', 'Filter', 'Takes away the bright part of a sound. This is where most of the character comes from.', 'red', [
    k('fl.cut', 'Cutoff', 30, 14000, 1200, 'How much brightness gets through. Down is dark and muffled, up is open and clear.', { log: 1, fmt: 'hz' }), k('fl.res', 'Resonance', 0, 1, 0.2, 'Makes the edge of the filter ring. High settings whistle by themselves.'),
    k('fl.amt', 'Control 1', -1, 1, 0.5, 'How far the Control 1 socket moves the cutoff. Right opens it, left closes it.'), k('fl.amt2', 'Control 2', -1, 1, 0.3, 'How far the Control 2 socket moves the cutoff.')],
    [['fi', 'Sound', 'The sound to be filtered.'], ['f1', 'Control 1', 'Moves the cutoff by itself. Plug in envelope 1 to make each note open and close.'], ['f2', 'Control 2', 'Moves the cutoff too. Good for the slow wave.']], [['fl', 'Filtered', 'The sound after the filter.']]],
  env(1, 'Envelope 1', 'Rises and falls once for every note. Usually moves the filter.', 0.005, 0.5, 0.3, 0.4),
  env(2, 'Envelope 2', 'A second one, the same. Usually shapes the loudness.', 0.005, 0.4, 0.8, 0.4),
  ['lf', 'Slow wave', 'Moves up and down by itself, like a slow hand on a knob.', 'violet', [k('lf.rate', 'Rate', 0.05, 30, 4, 'How fast it goes. Around 5 is vibrato, under 1 is a slow drift.', { log: 1, fmt: 'hz' }), menu('lf.wave', 'Shape', SLOW, 0, 'Sine is smooth, square jumps between two places, random steps jump anywhere.')], [], [['lf', 'Wave', 'Goes up and down. Plug it into Wobble or Control 2.']]],
  ['am', 'Amplifier', 'Opens and closes the loudness, so notes start and stop.', 'teal', [k('am.level', 'Level', 0, 1, 0.8, 'How loud it is when it’s fully open.')], [['ai', 'Sound', 'The sound to be made louder and quieter.'], ['ac', 'Control', 'Opens the amplifier. Plug in envelope 2 so you only hear it when a key is down. With nothing in here it’s always open.']], [['am', 'Out', 'Plug it into the output.']]],
  ['ot', 'Output', 'The way to your speakers. Nothing is heard until something is plugged in here.', 'white', [k('ot.level', 'Loudness', 0, 1, 0.7, 'How loud the modular is next to the other synths.'), k('ot.space', 'Space', 0, 1, 0.2, 'Adds the sound of a room.')], [['ot', 'Speakers', 'Whatever is plugged in here is what you hear.']], []],
];
export const KNOBS = Object.fromEntries(BOXES.flatMap((b) => b[4].map((p) => [p.id, p]))), OUTS = Object.fromEntries(BOXES.flatMap((b) => b[6].map((o) => [o[0], { box: b[1], label: o[1], tip: o[2] }]))), INS = Object.fromEntries(BOXES.flatMap((b) => b[5].map((o) => [o[0], { box: b[1], label: o[1], tip: o[2] }])));
const O = Object.fromEntries(Object.keys(OUTS).map((id, i) => [id, i])), I = Object.fromEntries(Object.keys(INS).map((id, i) => [id, i]));

// ---- ready-made sounds: only what differs from the knobs' own starting places
const CLASSIC = [['kp', 'o1p'], ['kp', 'o2p'], ['o1', 'm1'], ['o2', 'm2'], ['mx', 'fi'], ['kg', 'e1g'], ['kg', 'e2g'], ['e1', 'f1'], ['fl', 'ai'], ['e2', 'ac'], ['am', 'ot']], LOOP = CLASSIC.map(([a, b]) => [a === 'kg' ? 'sg' : a, b]).concat([['sp', 'o1p'], ['sp', 'o2p']]);
export const SOUNDS = [
  ['Warm bass', 'Deep and round. Play the low keys', { 'o1.oct': -1, 'o2.oct': -1, 'fl.cut': 260, 'fl.res': 0.25, 'fl.amt': 0.45, 'e1.d': 0.45, 'e1.s': 0.2, 'e2.s': 0.75, 'ot.space': 0.08 }, CLASSIC],
  ['Singing lead', 'Slides from note to note', { 'ky.glide': 0.12, 'o2.oct': 0, 'o2.fine': 0.07, 'fl.cut': 900, 'fl.res': 0.3, 'fl.amt': 0.4, 'e1.a': 0.06, 'e1.d': 1, 'e1.s': 0.6, 'e2.a': 0.02, 'e2.r': 0.5, 'lf.rate': 5.2, 'o1.mod': 0.12, 'o2.mod': 0.12, 'ot.space': 0.35 }, [...CLASSIC, ['lf', 'o1m'], ['lf', 'o2m']]],
  ['Pluck', 'Short notes that die away by themselves', { 'o1.wave': 3, 'o2.wave': 2, 'o2.oct': 1, 'mx.1': 0.9, 'mx.2': 0.5, 'fl.cut': 420, 'fl.res': 0.3, 'fl.amt': 0.65, 'ot.level': 0.85, 'e1.a': 0.002, 'e1.d': 0.28, 'e1.s': 0, 'e1.r': 0.3, 'e2.a': 0.002, 'e2.d': 1, 'e2.s': 0, 'e2.r': 0.6, 'ot.space': 0.35 }, CLASSIC],
  ['Soft strings', 'Swells in and out slowly', { 'o1.oct': 0, 'o2.oct': 1, 'o2.fine': 0.11, 'mx.2': 0.45, 'fl.cut': 700, 'fl.res': 0.1, 'fl.amt': 0.25, 'e1.a': 0.9, 'e1.d': 2, 'e1.s': 0.7, 'e1.r': 1.6, 'e2.a': 0.7, 'e2.s': 1, 'e2.r': 1.8, 'lf.rate': 0.25, 'fl.amt2': 0.08, 'ot.space': 0.6 }, [...CLASSIC, ['lf', 'f2']]],
  ['Running steps', 'Plays by itself. Hold keys to move it up and down', { 'sq.run': 1, 'sq.rate': 2, 'o1.oct': -1, 'o2.oct': 0, 'mx.2': 0.45, 'fl.cut': 320, 'fl.res': 0.5, 'fl.amt': 0.45, 'e1.a': 0.002, 'e1.d': 0.18, 'e1.s': 0.05, 'e1.r': 0.15, 'e2.a': 0.002, 'e2.d': 0.3, 'e2.s': 0.3, 'e2.r': 0.12, 'lf.rate': 0.07, 'fl.amt2': 0.2, 'ot.space': 0.25 }, [...LOOP, ['lf', 'f2']]],
  ['Wind', 'Noise through a wandering filter. Needs no keys', { 'nz.tone': 0.75, 'fl.cut': 500, 'fl.res': 0.72, 'fl.amt': 0.22, 'fl.amt2': 0.1, 'lf.rate': 0.13, 'e1.a': 0.5, 'ot.space': 0.5 }, [['nz', 'fi'], ['lf', 'f1'], ['fl', 'ot']]],
  ['Siren', 'One slow wave bending one tone. Needs no keys', { 'o1.wave': 1, 'o1.oct': 1, 'o1.mod': 0.75, 'lf.rate': 0.4, 'ot.space': 0.4, 'ot.level': 0.45 }, [['lf', 'o1m'], ['o1', 'ot']]],
  ['Bell', 'One oscillator shaking the other very fast', { 'o1.wave': 0, 'o1.oct': 1, 'o1.mod': 0.62, 'o2.wave': 0, 'o2.oct': 3, 'o2.tune': 7, 'o2.fine': 0.2, 'e2.a': 0.002, 'e2.d': 2.6, 'e2.s': 0, 'e2.r': 2.4, 'ot.space': 0.55 }, [['kp', 'o1p'], ['kp', 'o2p'], ['o2', 'o1m'], ['o1', 'ai'], ['kg', 'e2g'], ['e2', 'ac'], ['am', 'ot']]],
];
export function cleanMod(raw) {   // a saved setup, made safe
  const p = {}, q = (raw && raw.p) || {}, wires = []; for (const id in KNOBS) { const d = KNOBS[id], v = id in q ? Number(q[id]) : d.def; p[id] = Number.isFinite(v) ? clamp(v, d.min, d.max) : d.def; if (d.step || d.options || d.toggle) p[id] = Math.round(p[id]); }
  for (const w of Array.isArray(raw && raw.wires) ? raw.wires : []) if (Array.isArray(w) && w[0] in O && w[1] in I && wires.length < MAXWIRES && !wires.some((x) => x[0] === w[0] && x[1] === w[1])) wires.push([w[0], w[1]]);
  return { p, wires };
}
export const soundOf = (i) => cleanMod({ p: SOUNDS[i][2], wires: SOUNDS[i][3] });
export const bare = () => { const s = cleanMod({}); s.p['fl.cut'] = 14000; s.p['fl.res'] = 0; s.p['ot.space'] = 0; s.p['o2.fine'] = 0; return s; };   // nothing plugged in, and nothing in the way

class Shape {   // an envelope: up, down to a height, stay there, fall
  constructor() { this.v = 0; this.stage = 0; this.up = false; }
  run(g, a, d, s, r) {
    if (g !== this.up) { this.up = g; this.stage = g ? 1 : 3; }
    if (this.stage === 1) { this.v += (1.25 - this.v) * a; if (this.v >= 1) { this.v = 1; this.stage = 2; } } else if (this.stage === 2) this.v += (s - this.v) * d; else if (this.v > 1e-6) this.v -= this.v * r; else this.v = 0;
    return this.v;
  }
}
class Ladder {   // four soft steps in a row with the end fed back to the start, twice a sample
  constructor() { this.a = this.b = this.c = this.d = this.px = 0; }
  run(x, g, res) {
    const G = g / (1 + g), q = 1 / (1 + g), fb = res * 4.3; let o = 0; x *= 1 + fb * 0.32;   // some of the bass the feedback takes away is put back
    for (let i = 0; i < 2; i++) {
      const u0 = i ? x : (x + this.px) * 0.5, S = (((this.a * G + this.b) * G + this.c) * G + this.d) * q; let u = sat((u0 - fb * S) / (1 + fb * G * G * G * G)), v;
      v = (u - this.a) * G; u = v + this.a; this.a = u + v; v = (u - this.b) * G; u = v + this.b; this.b = u + v; v = (u - this.c) * G; u = v + this.c; this.c = u + v; v = (u - this.d) * G; u = v + this.d; this.d = u + v; o += u;
    }
    this.px = x; return o * 0.5;
  }
}
const bend = (x) => { const y = x * x; return x * (1 + y * (1 / 3 + y * (2 / 15 + y * 17 / 315))); };   // tan

const firm = (x) => { const a = x < 0 ? -x : x; if (!(a > 0.8)) return x; const y = 0.8 + (a - 0.8) / (1 + (a - 0.8) * 1.4); return x < 0 ? -y : y; };   // the loudest moments press against a ceiling

export class Mod {
  constructor(sr) {
    this.sr = sr; this.p = bare().p; this.s = { ...this.p }; this.wires = []; this.from = Object.keys(I).map(() => []); this.o = new Float64Array(Object.keys(O).length); this.held = []; this.note = 48; this.base = 48; this.scale = 2; this.root = 0;
    this.kp = this.sp = 0; this.dip = 0; this.ph = [0, 0.37]; this.lp = 0; this.lr = 0.3; this.seed = 88172645; this.n1 = this.n2 = 0; this.i = -1; this.k = null; this.wait = -1; this.gate = 0; this.next = 0; this.env = [new Shape(), new Shape()]; this.lad = new Ladder(); this.fx = makeFx(1, sr); this.fx.knobs(0.55, 0.5, 0.3);
    this.dc = 0; this.ag = 0; this.l = this.r = 0; this.on = 0; this.g = 0; this.pk = new Float64Array(6); this.n = 0; this.out = 0; this.quiet = 1e9; this.dirty = true;
  }
  rnd() { let s = this.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.seed = s; return (s >>> 0) / 2147483648 - 1; }
  set(o) { for (const id in o) if (id in KNOBS && Number.isFinite(o[id])) { const d = KNOBS[id], v = clamp(o[id], d.min, d.max); this.p[id] = d.step || d.options || d.toggle ? Math.round(v) : v; } if (o['sq.run'] === 0) { this.gate = 0; this.wait = -1; } this.dirty = true; }
  patch(wires) { this.wires = wires; this.from = Object.keys(I).map((id) => wires.filter((w) => w[1] === id).map((w) => O[w[0]])); }
  tune(scale, root) { if (scale === this.scale && root === this.root) return; this.scale = scale; this.root = root; this.base = 48 + root; this.goal(); if (this.i >= 0) this.sp = this.pitchOf(this.i); }
  goal() { this.kt = (this.note - this.base) / 12; }
  pitchOf(i) { return (stepToNote(this.scale, this.root, this.p[`s${i + 1}.step`]) - this.base) / 12; }
  press(id, note) { this.held = this.held.filter((x) => x[0] !== id); if (this.held.length) this.dip = Math.round(this.sr * 0.0015); this.held.push([id, note]); this.note = note; this.goal(); }   // the newest key wins, and always starts its note afresh
  lift(id) { this.held = this.held.filter((x) => x[0] !== id); if (this.held.length) { this.note = this.held[this.held.length - 1][1]; this.goal(); } }
  calm() { this.held = []; }
  block(n, c) {   // c = the beat at the end of this block (metro.js), null when nothing keeps time
    if (!this.p['sq.run'] || !c) { this.k = null; if (this.i >= 0 && !this.p['sq.run']) this.i = -1; return; }
    const rate = RATES[this.p['sq.rate']][1], x = c.phase * rate, k = Math.floor(x), step = c.beat / rate, fresh = this.k === null; if (k === this.k) return; this.k = k; const late = (x - k) * step; if (fresh && late > step * 0.2) return;   // joined between steps: wait for the next
    this.wait = clamp(Math.round(n - late), 0, n - 1); this.len = Math.round(step * 0.55);
  }
  step() { this.i = (this.i + 1) % this.p['sq.len']; if (!this.p[`s${this.i + 1}.on`]) { this.gate = 0; return; } this.sp = this.pitchOf(this.i); if (this.gate > 0) this.sdip = Math.round(this.sr * 0.0015); this.gate = this.len; }
  slow() {   // every 16 samples: the knobs
    const p = this.p, s = this.s, sr = this.sr, dt = 16 / sr; for (const id of ['o1.fine', 'o2.fine', 'o1.mod', 'o2.mod', 'nz.tone', 'mx.1', 'mx.2', 'mx.3', 'fl.res', 'fl.amt', 'fl.amt2', 'am.level', 'ot.level', 'ot.space']) s[id] += (p[id] - s[id]) * 0.03;
    s.cut = s.cut === undefined ? Math.log2(p['fl.cut']) : s.cut + (Math.log2(p['fl.cut']) - s.cut) * 0.03; this.kg = p['ky.glide'] < 0.002 ? 1 : 1 - Math.exp(-1 / sr / (p['ky.glide'] * 0.35));
    for (let j = 0; j < 2; j++) { const w = WAVES[p[`o${j + 1}.wave`]], m = s[`o${j + 1}.mod`]; this[`w${j}`] = w; this[`m${j}`] = m * m * m * 4; this[`t${j}`] = p[`o${j + 1}.oct`] + (p[`o${j + 1}.tune`] + s[`o${j + 1}.fine`]) / 12; }
    this.nk = 1 - Math.exp(-2 * Math.PI * 90 * Math.pow(150, s['nz.tone']) / sr); this.ng = 0.55 * Math.pow(0.9 / Math.sqrt(this.nk), 0.75); this.li = p['lf.rate'] / sr; this.lw = p['lf.wave'];
    for (let j = 0; j < 2; j++) { const e = `e${j + 1}`; this[`q${j}`] = [Math.min(1, 1.6 / (p[`${e}.a`] * sr)), Math.min(1, 4.6 / (p[`${e}.d`] * sr)), p[`${e}.s`], Math.min(1, 4.6 / (p[`${e}.r`] * sr))]; }
    this.lvl = s['ot.level'] * s['ot.level'] * 5.2; this.wet = s['ot.space'] * 0.9; this.f0 = hz0(this.base); this.g += ((this.on ? 1 : 0) - this.g) * (1 - Math.exp(-dt / 0.03)); if (Math.abs(this.g - this.on) < 1e-4) this.g = this.on;
  }
  sum(id) { const a = this.from[id], o = this.o; let x = 0; for (let j = 0; j < a.length; j++) x += o[a[j]]; return x; }
  osc(j, W, m, tune, pin, min) { const f = this.f0 * Math.pow(2, clamp(tune + this.sum(pin) + (this.from[min].length ? this.sum(min) * m : 0), -8, 8)), dt = clamp(f / this.sr, 0, 0.45); let q = this.ph[j] + dt; if (q >= 1) q -= 1; this.ph[j] = q; return wave(q, dt, W[1], W[2]) * W[3]; }
  run() {
    if (!this.on && !this.g) { if (this.wait >= 0) this.wait = -1; this.l = this.r = 0; return; }   // switched off
    if (this.n++ % 16 === 0) this.slow();
    const o = this.o, F = this.from, sr = this.sr, s = this.s, pk = this.pk; if (this.wait >= 0 && this.wait-- === 0) this.step();
    this.kp += ((this.kt || 0) - this.kp) * this.kg; o[O.kp] = this.kp; o[O.kg] = this.dip > 0 ? (this.dip--, 0) : this.held.length ? 1 : 0; o[O.sp] = this.sp; o[O.sg] = this.sdip > 0 ? (this.sdip--, 0) : this.gate > 0 ? (this.gate--, 1) : 0;
    this.lp += this.li; if (this.lp >= 1) { this.lp -= 1; this.lr = this.rnd(); } const t = this.lp, w = this.lw; let y = w === 0 ? Math.sin(2 * Math.PI * t) : w === 1 ? 1 - 4 * Math.abs(((t + 0.25) % 1) - 0.5) : w === 2 ? (t < 0.5 ? 1 : -1) : w === 3 ? 1 - 2 * t : this.lr; this.ls = (this.ls || 0) + (y - (this.ls || 0)) * 0.02; o[O.lf] = w < 2 ? y : this.ls;   // corners rounded, so jumps don't click
    o[O.e1] = this.env[0].run(this.sum(I.e1g) > 0.4, ...this.q0); o[O.e2] = this.env[1].run(this.sum(I.e2g) > 0.4, ...this.q1);
    if (F[I.o1m].includes(O.o2)) { o[O.o2] = this.osc(1, this.w1, this.m1, this.t1, I.o2p, I.o2m); o[O.o1] = this.osc(0, this.w0, this.m0, this.t0, I.o1p, I.o1m); } else { o[O.o1] = this.osc(0, this.w0, this.m0, this.t0, I.o1p, I.o1m); o[O.o2] = this.osc(1, this.w1, this.m1, this.t1, I.o2p, I.o2m); }
    this.n1 += (this.rnd() - this.n1) * this.nk; o[O.nz] = this.n1 * this.ng;
    o[O.mx] = this.sum(I.m1) * s['mx.1'] + this.sum(I.m2) * s['mx.2'] + this.sum(I.m3) * s['mx.3'];
    const c = s.cut + this.sum(I.f1) * s['fl.amt'] * 6 + this.sum(I.f2) * s['fl.amt2'] * 6; o[O.fl] = this.lad.run(this.sum(I.fi) * 0.75 + (this.rnd() * 1e-6), bend(Math.PI * clamp(Math.pow(2, clamp(c, 4, 15)), 16, sr * 0.42) / (2 * sr)), s['fl.res']) * 1.35;
    this.ag += ((F[I.ac].length ? clamp(this.sum(I.ac), 0, 1) : 1) - this.ag) * 0.03; o[O.am] = this.sum(I.ai) * this.ag * s['am.level'];
    let x = this.sum(I.ot); this.dc += (x - this.dc) * 0.0009; x = sat((x - this.dc) * 0.62) * this.lvl; if (!(x < 9 && x > -9)) { x = 0; this.rescue(); }
    this.fx.run(x * 0.6, x * 0.6); const d = x * (1 - this.wet * 0.3), g = this.g * 0.8; this.l = firm((d + this.fx.l * this.wet) * g); this.r = firm((d + this.fx.r * this.wet) * g); if (!(this.l < 9 && this.l > -9 && this.r < 9 && this.r > -9)) { this.l = this.r = 0; this.rescue(); }
    const a = x < 0 ? -x : x; if (a > pk[0]) pk[0] = a;
  }
  rescue() { this.o.fill(0); this.dc = 0; this.lad = new Ladder(); this.fx = makeFx(1, this.sr); this.fx.knobs(0.55, 0.5, 0.3); this.bad = (this.bad || 0) + 1; }
  read() { const o = this.o, r = { l: this.on ? this.pk[0] : 0, e: [o[O.e1], o[O.e2]], lf: o[O.lf], step: this.p['sq.run'] && this.on ? this.i : -1, key: this.held.length ? 1 : 0, sg: o[O.sg] }; this.pk[0] = 0; return r; }
}
function hz0(n) { return 440 * Math.pow(2, (n - 69) / 12); }
