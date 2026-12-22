// Kinds of song: what moods.js calls STYLES, written out. Each has its own tempo, chords, instruments and habits; song.js still shapes the energy, the sections and the drones.
// The Song calls section() when a part starts and bar() on every bar; the notes go to its band (band.js). All chance comes from the song's number.
//  - Chords are scale steps. '4+' = that chord made major by raising its third, the pull of film music and of Bach; '3-' = made minor.
//  - A role is one player. Every section draws who plays (cast), never the same group twice running, and everyone joins at the peak.
//  - Long notes land on the chord; nothing held ever sits a half-step from it. Runs and sequences are made of the chord itself.
import { SCALES } from './spec.js';
import { chance } from './moods.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t, mod12 = (x) => ((Math.round(x) % 12) + 12) % 12;
const P = (s) => s.split(' ');   // a progression, written short

// role: [what it does, how]. inst can be a list: each song picks one
const STYLE = [null, null,
  { // Cinematic: after the great one-take drone performances: a few enormous chords, each held for ages, that pull instead of rest
    bpm: [54, 70], modes: ['Minor', 'Dorian'], bars: [2, 2], drones: [0.85, 0.45], air: 1, x1: 0.8, open: 0.1, sweep: [-2.4, 2.6], throb: 0.55, lift: 0.35, level: [-14, 3.5],   // loudness hardly moves: the filter does the work
    progs: [P('4+ 3 4+ 0 2 4+ 4+ 0'), P('4+ 4+ 3 4+ 2 0 0 4+'), P('0 4+ 3+ 4+'), P('0 5 2 4+'), P('0 3+ 5 4+'), P('5 6 0 4+'), P('0 2 3 4+ 4+ 4+')],   // mostly home on the major fifth, so it always wants to go somewhere
    roles: { brass: ['chords', { inst: ['titan', 'titan', 'sweep'], n: 4, lo: 50, how: 'hold', dbl: 12 }], floor: ['bass', { inst: ['floor', 'growl'], pat: ['hold', 'drop'] }], hero: ['lead', { inst: ['hero', 'siren'], base: 64, dbl: 12, glide: 0.16, gait: 'long' }], glass: ['lead', { inst: ['voice', 'glass'], base: 62, gait: 'long', dbl: -12 }], bells: ['bells', { inst: ['bell', 'glass'], lo: 78, often: 0.22 }], strings: ['chords', { inst: 'strings', n: 3, lo: 58, how: 'hold' }], inhale: ['chords', { inst: ['titan', 'strings'], n: 4, lo: 52, how: 'ramp' }], thud: ['thud', { every: 2 }], pulse: ['bass', { inst: 'bass', pat: ['8ths', 'heart'] }] },
    cast: { drift: ['glass floor', 'strings floor bells', 'brass', 'inhale floor'], gather: ['brass floor glass', 'strings floor hero', 'brass bells floor', 'inhale floor glass'], rise: ['brass floor pulse inhale', 'strings pulse floor hero'], peak: ['brass floor hero thud', 'brass floor hero bells thud', 'brass floor thud pulse hero'], release: ['strings glass floor', 'brass floor', 'glass'], bare: ['glass', 'bells floor', 'inhale'], groove: ['brass pulse floor', 'strings pulse glass'], wave: ['brass floor glass', 'inhale floor hero'], end: ['strings floor bells', 'brass floor'] } },
  { // Voyager: running sequences that never quite repeat, over chords that hardly move
    bpm: [98, 124], modes: ['Minor', 'Dorian', 'Phrygian'], bars: [4, 8], drones: [0.45, 0.25], air: 0.55, x1: 0.35, open: -0.3, lift: 0.3, echo: 0.75, fb: 0.5, level: [-19, 10],
    progs: [P('0 5'), P('0 6 5 6'), P('0 3+'), P('0 2 6 0'), P('0 0 5 3')],
    roles: { seq: ['seq', { inst: ['pluck', 'square'], lo: 45, span: 5, lens: [8, 6, 7, 16, 12, 10], div: 4 }], high: ['seq', { inst: ['square', 'pluck', 'box'], lo: 62, span: 4, lens: [5, 3, 7, 9, 12], div: 4, pan: 0.5, quiet: 0.8 }], slow: ['seq', { inst: ['bell', 'glass'], lo: 69, span: 4, lens: [5, 7, 3], div: 1 }], pad: ['chords', { inst: ['sweep', 'strings'], n: 3, lo: 55, how: 'hold' }], bass: ['bass', { inst: 'bass', pat: ['8ths', 'octs', 'sync', 'gallop'] }], floor: ['bass', { inst: 'floor', pat: ['hold'] }], hero: ['lead', { inst: ['hero', 'voice', 'siren'], base: 67, glide: 0.12, gait: 'long' }], thud: ['thud', { every: 4 }] },
    cast: { drift: ['pad slow', 'seq', 'slow floor', 'high pad'], gather: ['seq pad', 'seq floor slow', 'seq high'], rise: ['seq high bass pad', 'seq bass high'], peak: ['seq high bass hero thud', 'seq high bass pad hero thud'], release: ['seq pad', 'high floor', 'slow pad'], bare: ['high', 'seq', 'slow pad'], groove: ['seq bass', 'seq bass high', 'seq floor hero', 'high bass pad'], wave: ['seq pad floor', 'seq high pad'], end: ['pad slow', 'high floor'] } },
  { // Starfield: bright, weightless, three against four. No low notes until the peak
    bpm: [60, 82], modes: ['Lydian', 'Major'], bars: [2, 2], drones: [0, 0.3], air: 1.15, x1: 1, open: 0.5, lift: 0.4, echo: 1, fb: 0.55, level: [-21, 9],
    progs: [P('0 1'), P('0 4 5 3'), P('0 2+ 3 3-'), P('3 0 4 5'), P('0 5 1 4'), P('0 2 3 4')],
    roles: { rain: ['bells', { inst: ['bell', 'box'], lo: 76, often: 0.5, div: 3, fall: 1 }], stars: ['bells', { inst: ['bell', 'glass'], lo: 81, often: 0.18 }], web: ['seq', { inst: ['box', 'bell'], lo: 67, span: 5, lens: [5, 7, 9, 6], div: 3 }], strings: ['chords', { inst: ['strings', 'glass'], n: 4, lo: 55, how: 'hold' }], voice: ['lead', { inst: ['voice', 'glass'], base: 69, gait: 'long', glide: 0.1 }], floor: ['bass', { inst: 'floor', pat: ['hold'] }], run: ['runs', { inst: ['bell', 'box'], lo: 65 }], inhale: ['chords', { inst: 'strings', n: 3, lo: 64, how: 'ramp' }] },
    cast: { drift: ['stars', 'strings stars', 'web', 'rain'], gather: ['web strings', 'rain strings', 'voice web'], rise: ['web strings inhale run', 'rain strings inhale'], peak: ['web strings voice floor run', 'rain strings voice floor'], release: ['strings stars', 'web', 'voice stars'], bare: ['voice', 'stars', 'web'], groove: ['web floor', 'web strings voice', 'rain floor'], wave: ['strings web', 'voice strings stars', 'strings run'], end: ['strings stars', 'stars'] } },
  { // Cathedral: an organ and voices in four parts, a new chord every bar, always walking somewhere
    bpm: [62, 80], modes: ['Minor', 'Major', 'Dorian'], bars: [1, 1], drones: [0, 0], air: 1.1, x1: 0.15, open: 0.3, lift: 0.5, level: [-18, 8],
    progs: [P('0 4+ 5 2 3 0 3 4+'), P('0 3 6 2 5 3 4+ 0'), P('0 6 5 4+'), P('0 4+ 0 3 0 5 4+ 0'), P('5 3 0 4+'), P('0 2 3 4+ 5 3 4+ 0')],
    roles: { organ: ['chords', { inst: 'organ', n: 4, lo: 52, how: 'hold' }], pedal: ['bass', { inst: ['organ', 'floor'], pat: ['hold', 'walk'], lo: 31 }], choir: ['chords', { inst: ['voice', 'strings'], n: 4, lo: 57, how: 'hold' }], walk: ['counter', { inst: ['organ', 'glass'], lo: 60, div: 1 }], quick: ['counter', { inst: ['organ', 'box'], lo: 69, div: 2 }], tune: ['lead', { inst: ['voice', 'hero', 'organ'], base: 67, gait: 'song', glide: 0.05 }], brass: ['chords', { inst: 'titan', n: 3, lo: 55, how: 'hold', dbl: 12 }], thud: ['thud', { every: 4 }] },
    cast: { drift: ['walk', 'choir', 'organ'], gather: ['organ pedal', 'choir walk', 'walk pedal tune'], rise: ['organ pedal quick', 'choir pedal quick'], peak: ['organ pedal tune brass thud', 'organ choir pedal quick tune thud'], release: ['choir pedal', 'organ tune'], bare: ['walk', 'tune', 'quick'], groove: ['organ pedal walk', 'choir pedal quick'], wave: ['choir pedal tune', 'organ pedal walk'], end: ['choir pedal', 'organ pedal'] } },
  { // Night drive: a bass that never stops, chords off the beat, a big tune
    bpm: [84, 108], modes: ['Minor', 'Dorian'], bars: [2, 1], drones: [0.3, 0.2], air: 0.5, x1: 0.4, open: 0, lift: 0.5, echo: 0.75, fb: 0.35, level: [-17, 8],
    progs: [P('0 5 2 6'), P('5 6 0 0'), P('0 2 6 3+'), P('0 6 5 4+'), P('3 5 0 6'), P('0 3 5 6')],
    roles: { bass: ['bass', { inst: ['bass', 'bass', 'growl'], pat: ['8ths', 'octs', 'gallop', 'sync'] }], stab: ['chords', { inst: 'stab', n: 3, lo: 57, how: ['x..x..x.', '..x...x...x...x.', 'x.....x..x......', '....x.......x...'] }], pad: ['chords', { inst: ['strings', 'sweep'], n: 3, lo: 57, how: 'hold' }], arp: ['seq', { inst: ['pluck', 'square', 'box'], lo: 64, span: 5, lens: [8, 6, 16, 12], div: 4, quiet: 0.85 }], hero: ['lead', { inst: ['hero', 'siren'], base: 67, gait: 'song', glide: 0.07, dbl: 0 }], bells: ['bells', { inst: 'bell', lo: 79, often: 0.15 }], thud: ['thud', { every: 4 }], floor: ['bass', { inst: 'floor', pat: ['hold'] }] },
    cast: { drift: ['pad bells', 'arp', 'pad arp', 'floor stab'], gather: ['bass pad', 'bass arp', 'bass stab'], rise: ['bass arp pad stab', 'bass stab pad'], peak: ['bass stab pad hero thud', 'bass arp stab hero thud'], release: ['bass pad', 'arp pad', 'pad hero'], bare: ['bass', 'arp', 'stab', 'hero pad'], groove: ['bass stab', 'bass arp stab', 'bass hero pad'], wave: ['bass pad arp', 'bass stab hero'], end: ['pad bells', 'arp'] } },
  { // Machine: low, heavy and patient, one riff turned over and over
    bpm: [66, 92], modes: ['Phrygian', 'Minor'], bars: [4, 2], drones: [0.6, 0.3], air: 0.7, x1: 0.7, open: -0.4, lift: 0.25, echo: 0.5, fb: 0.4, grit: 0.35, level: [-17, 8],
    progs: [P('0 1'), P('0 0 5 1'), P('0 5'), P('0 0 0 4+'), P('0 6 5 5')],
    roles: { riff: ['riff', { inst: ['growl', 'bass'], lo: 33 }], high: ['riff', { inst: ['square', 'pluck'], lo: 57, quiet: 0.8 }], stab: ['chords', { inst: ['stab', 'titan'], n: 3, lo: 50, how: ['x...............', 'x.....x.........', 'x..x............', '........x.....x.'] }], fog: ['chords', { inst: 'sweep', n: 2, lo: 48, how: 'hold' }], thud: ['thud', { every: 1 }], siren: ['siren', { inst: 'siren', lo: 62 }], far: ['bells', { inst: ['glass', 'bell'], lo: 70, often: 0.16 }], tick: ['seq', { inst: ['square', 'box'], lo: 74, span: 2, lens: [3, 5, 7], div: 4, quiet: 0.6 }] },
    cast: { drift: ['fog far', 'thud fog', 'tick fog'], gather: ['riff', 'riff thud', 'thud tick fog'], rise: ['riff thud tick siren', 'riff thud high siren'], peak: ['riff thud stab high', 'riff thud stab siren tick', 'riff stab thud fog high'], release: ['riff fog', 'thud far fog'], bare: ['tick far', 'riff', 'thud far'], groove: ['riff thud', 'riff thud tick', 'riff stab'], wave: ['fog riff', 'fog thud siren'], end: ['fog far', 'thud fog'] } },
  { // Carousel: a music box in threes, a little crooked
    bpm: [66, 92], modes: ['Minor', 'Major'], bars: [1, 1], drones: [0, 0], air: 0.9, x1: 0.6, open: 0.2, lift: 0.7, echo: 0.667, fb: 0.3, level: [-18, 7],
    progs: [P('0 4+ 0 3 0 4+ 4+ 0'), P('0 5 3 4+'), P('0 3 4+ 0 5 2 3 4+'), P('0 2+ 5 3 0 4+'), P('0 1+ 4+ 0')],
    roles: { box: ['lead', { inst: 'box', base: 76, gait: 'three' }], pah: ['chords', { inst: ['pluck', 'box', 'organ'], n: 3, lo: 57, how: ['.xx.xx.xx.xx', '.x..x..x..x.', '.xx.xx.x..xx'] }], oom: ['bass', { inst: ['floor', 'bass'], pat: ['oom'] }], strings: ['chords', { inst: 'strings', n: 3, lo: 60, how: 'hold' }], wheel: ['seq', { inst: ['box', 'pluck'], lo: 67, span: 6, lens: [6, 12, 9], div: 3, quiet: 0.85 }], tune: ['lead', { inst: ['voice', 'hero'], base: 67, gait: 'three', glide: 0.05 }], run: ['runs', { inst: 'box', lo: 67 }], thud: ['thud', { every: 4 }] },
    cast: { drift: ['box', 'wheel', 'strings box'], gather: ['box pah', 'wheel oom', 'box oom strings'], rise: ['wheel oom pah strings run', 'box oom pah strings'], peak: ['box oom pah strings tune thud', 'wheel oom pah tune run thud'], release: ['box strings', 'tune pah'], bare: ['box', 'wheel', 'tune'], groove: ['box oom pah', 'wheel oom pah tune'], wave: ['strings box oom', 'tune wheel strings'], end: ['box', 'strings box'] } },
  { // Storm: everything at once: sirens, thunder, wild runs, and keys that jump
    bpm: [52, 74], modes: ['Minor', 'Phrygian', 'Dorian'], bars: [2, 1], drones: [0.8, 0.5], air: 1, x1: 1, open: 0.3, lift: 1, jump: 0.45, echo: 0.75, fb: 0.55, grit: 0.25, level: [-20, 12],
    progs: [P('0 2 5 3+'), P('0 4+ 5 1'), P('0 5 1 4+'), P('0 3+ 0 4+'), P('5 2 3+ 4+')],
    roles: { siren: ['siren', { inst: ['siren', 'hero'], lo: 58, wild: 1 }], thunder: ['thud', { every: 1, wild: 1 }], brass: ['chords', { inst: ['titan', 'stab'], n: 4, lo: 50, how: ['hold', 'x..x............', 'x.....x...x.....'], dbl: 12 }], run: ['runs', { inst: ['pluck', 'bell', 'square'], lo: 52, wild: 1 }], fog: ['chords', { inst: 'sweep', n: 3, lo: 52, how: 'hold' }], low: ['bass', { inst: ['growl', 'floor'], pat: ['drop', 'heart', 'hold'] }], hero: ['lead', { inst: ['hero', 'siren'], base: 69, dbl: -12, glide: 0.22, gait: 'leap' }], gather: ['gather', { inst: ['sweep', 'strings'], n: 7 }], hail: ['bells', { inst: ['bell', 'square'], lo: 74, often: 0.45, div: 4, fall: 1 }] },
    cast: { drift: ['fog', 'gather', 'siren fog', 'hail'], gather: ['fog low thunder', 'gather low', 'siren low fog'], rise: ['fog low run siren', 'gather low thunder run'], peak: ['brass low hero thunder run', 'brass low thunder siren hail', 'brass low hero thunder gather'], release: ['fog hail', 'gather siren', 'low fog'], bare: ['hail', 'siren', 'hero'], groove: ['low brass', 'low thunder run', 'low hail siren'], wave: ['gather low hero', 'fog low run', 'gather thunder low'], end: ['fog hail', 'gather'] } },
];
export const styled = (i) => !!STYLE[i];
export const paceOf = (i) => STYLE[i].bpm;
export const modesOf = (i) => STYLE[i].modes;

const BASS = { '8ths': 'x.x.x.x.x.x.x.x.', octs: 'x.o.x.o.x.o.x.o.', gallop: 'x.xxx.xxx.xxx.xo', sync: 'x..x..x.x..x..o.', heart: 'x..x....x..x....', oom: 'x..5..x..5..', walk: 'x...5...o...5...' };
const GAITS = {   // one bar each, in beats
  long: [[4], [3, 1], [2, 2], [4], [2, 1, 1]], song: [[1, 1, 2], [1.5, 0.5, 2], [0.5, 0.5, 1, 2], [1, 0.5, 0.5, 2], [1.5, 0.5, 1, 1], [3, 1]], leap: [[1, 3], [2, 2], [0.5, 0.5, 3], [1, 1, 2]],
  three: [[2 / 3, 1 / 3, 1, 2 / 3, 1 / 3, 1], [1 / 3, 1 / 3, 1 / 3, 1, 1, 1], [1, 2 / 3, 1 / 3, 2], [2 / 3, 1 / 3, 2 / 3, 1 / 3, 2], [1, 1, 1 / 3, 1 / 3, 1 / 3, 1]],
};
const LINES = { arch: [0, 2, 4, 5, 4, 2, 1, 0], rise: [0, 1, 2, 4, 3, 5, 6, 7], fall: [7, 6, 4, 5, 3, 2, 1, 0], wave: [2, 4, 1, 3, 5, 2, 4, 0], leap: [0, 7, 6, 4, 5, 3, 7, 4], turn: [4, 5, 4, 2, 4, 7, 5, 4], call: [0, 0, 4, 4, 5, 4, 2, 0] };

export class Arranger {
  constructor(song, i) {
    this.s = song; this.i = i; this.st = STYLE[i]; this.r = chance((song.seed ^ 0x3c6ef372) + i * 7919); this.last = {}; this.play = {}; this.who = []; this.was = ''; this.tones = []; this.bars = 0; this.hang = 0; this.at = -1; this.low = null; this.moments = []; this.morph(); this.prog = this.of(this.fits(this.st.progs));
  }
  of(a) { return a[Math.floor(this.r() * a.length)]; }
  fits(list) {   // progressions this scale can carry: every chord needs a true fifth
    const ok = (c) => this.s.fifthOK(parseInt(c, 10)), good = list.filter((p) => p.every(ok)); if (good.length > 1) return good;
    const cut = list.map((p) => p.filter(ok)).filter((p) => new Set(p).size > 1); return good.concat(cut).length ? good.concat(cut) : [['0']];   // or leaves out the ones it can't
  }
  morph() {   // new players: instruments, patterns, tunes
    const one = (x) => (Array.isArray(x) ? this.of(x) : x), was = this.play; this.play = {}; const L = Object.keys(LINES);
    for (const k in this.st.roles) {
      const [type, o] = this.st.roles[k], q = { ...o, type, inst: one(o.inst), how: one(o.how), pat: one(o.pat), key: k }; if (was[k] && this.r() < 0.35) { this.play[k] = was[k]; continue; }
      if (type === 'seq') { q.len = this.of(o.lens); q.steps = Array.from({ length: q.len }, (_, i) => this.note(o.span, i)); q.p = 0; if (!q.steps.some((x) => x >= 0)) q.steps[0] = 0; }
      if (type === 'lead') { q.bars = Array.from({ length: 2 }, () => this.of(GAITS[o.gait])); q.line = LINES[this.of(L)]; q.follow = this.r() < 0.55; q.turn = this.r() < 0.5 ? 1 : -1; }
      if (type === 'riff') { q.cells = Array.from({ length: 16 }, (_, i) => (i === 0 ? 0 : this.r() < (i % 4 === 0 ? 0.65 : i % 2 === 0 ? 0.5 : 0.24) ? this.of([0, 0, 0, 12, 7, 3]) : -1)); }
      if (type === 'bells') { q.pat = Array.from({ length: 24 }, () => this.r()); q.pat[0] = q.pat[12] = 0; }
      this.play[k] = q;
    }
  }
  note(span, i) { return i && this.r() < 0.16 ? -1 : Math.floor(this.r() * this.r() * (span + 1) + (i % 4 === 2 ? 1 : 0) + this.r() * 1.5); }   // a sequence's step: which chord tone, -1 = a rest
  // ---- harmony
  chord(token) {
    const s = this.s, step = parseInt(token, 10), c = SCALES[s.mode][1], third = (step + 2) % 7, has = Math.round((c[(step + 2) % 7] + (step + 2 > 6 ? 1200 : 0) - c[step % 7]) / 100), want = token.includes('+') ? 4 : token.includes('-') ? 3 : has;
    s.raise = want === has ? null : c.map((x, i) => (i === third ? x + (want - has) * 100 : x)); s.hurry = 2.5; s.chord(step, 0, true); this.token = token; this.fresh = true;
    this.tones = [0, 2, 4].map((k) => mod12(s.pitch(step + k, s.root))); s.e.band.settle(this.tones); if (s.spy) s.spy({ t: s.t, settle: this.tones });
  }
  held() { if (!this.tones.length) return []; const lo = this.low === null ? this.up(this.tones[0], 29) : this.low; return [lo, ...this.tones.map((t) => this.up(t, 50))]; }
  up(pc, lo) { let n = Math.floor(lo / 12) * 12 + pc; while (n < lo) n += 12; while (n >= lo + 12) n -= 12; return n; }
  tone(i, lo) { const base = this.tones.map((t) => this.up(t, lo)).sort((a, b) => a - b); return base[((i % 3) + 3) % 3] + 12 * Math.floor(i / 3); }   // the chord's notes counted upwards from lo
  voices(key, n, lo) {   // n notes close together, whichever way up is nearest to the last chord
    const all = Array.from({ length: n + 6 }, (_, i) => this.tone(i, lo)), old = this.last[key], mid = (a) => a.reduce((x, y) => x + y, 0) / a.length; let best = null, top = 1e9;
    for (let i = 0; i < 5; i++) { const v = all.slice(i, i + n), c = Math.abs(mid(v) - (old === undefined ? lo + 7 : old)) + Math.abs(v[0] - lo - 3) * 0.25; if (c < top) { top = c; best = v; } } this.last[key] = mid(best); return best;
  }
  near(n) { let best = n, top = 1e9; for (const t of this.tones) for (let q = this.up(t, n - 11); q <= n + 7; q += 12) if (Math.abs(q - n) < top) { top = Math.abs(q - n); best = q; } return best; }
  safe(n, long) { return long || this.tones.some((t) => [1, 11].includes(mod12(n - t))) ? this.near(n) : n; }

  // ---- when things happen
  section(k, sec) {
    const s = this.s, st = this.st, b = s.e.band; b.cancel(); if (k !== 'breath') b.calm(); this.bars = 0; this.hang = 0; if (k !== 'breath') this.at = -1;
    const all = st.cast[k] || st.cast.gather, may = all.filter((c) => c !== this.was); this.was = this.of(may.length ? may : all); this.who = this.was.split(' '); this.prog = k === 'end' ? ['0'] : k === 'release' && this.r() < 0.4 ? this.prog : this.of(this.fits(st.progs)); this.leadBar = this.r() < 0.5 ? 0 : 1; this.up8 = k === 'peak' ? 1 : 0;
    if (k === 'peak' && !s.you.chords && this.peaks && this.r() < st.lift) this.jump(this.of([1, 2, 2, 3, 3])); else if (['drift', 'bare', 'wave'].includes(k) && !s.you.chords && this.r() < (st.jump || 0)) this.jump(this.of([3, 4, 8, 9, 6]));
    if (k === 'peak') { this.peaks = 1; if (!this.who.includes('thud') || this.r() < 0.7) this.boom(0, 0.95); }
    if (k === 'breath') { b.calm(true); const how = this.r(); if (how < 0.4) { this.fresh = true; const v = this.voices('in', 4, 55); v.forEach((n, i) => this.put('strings', n, 0, 3.9, 0.7, { ramp: 1, pan: i / 2 - 0.75, role: 'chords' })); } else if (how < 0.7 && !s.you.keys) this.put('voice', this.near(76), 0.5, 3, 0.55, { role: 'lead' }); }
  }
  jump(d) { const s = this.s; s.root = (s.root + d) % 12; s.now('root', s.root); s.keyed = (s.keyed || 0) + 1; this.last = {}; }   // a new key, taken at a run
  boom(beat, v) { this.s.e.band.hit(v * lerp(0.7, 1, this.s.wild) * this.s.part('bass'), this.up(this.tones.length ? this.tones[0] : this.s.root, 26), beat * this.s.beat + this.early); }
  get early() { return Math.max(0, this.s.nextBar - this.s.t); }
  put(inst, n, beat, beats, v, o = {}) { if (n < 21 || n > 104) return; const s = this.s; s.e.band.play(inst, n, { at: this.early + beat * s.beat, len: Math.max(400, beats * s.beat), v: clamp(v * (0.95 + this.r() * 0.1), 0.05, 1), ...o }); if (s.spy) s.spy({ t: s.t + this.early + beat * s.beat, inst, n, len: beats * s.beat, role: o.role, tones: this.tones, raise: s.raise }); }
  bar(b, left) {
    const s = this.s, st = this.st, k = s.sec.kind, E = s.energy, x = s.mix.change; this.fresh = false; this.E = E; this.k = k; this.b = b;
    if (k === 'breath') { this.bars++; return; }
    const base = st.bars[E > 0.6 ? 1 : 0], every = x < 0.03 ? Infinity : Math.max(1, Math.round(base * Math.pow(2, (0.5 - x) * 4)));
    if (s.you.chords) { if (b === 0 || s.step !== s.mystep || s.raise) this.chord(String(s.mystep)); } else if (b === 0 || this.hang >= every) { this.at = (this.at + 1) % this.prog.length; this.hang = 0; const t = k === 'end' ? '0' : k === 'peak' && left <= 1 && this.prog.length > 2 && this.fits([['4+']])[0][0] === '4+' ? '4+' : this.prog[this.at]; if (t !== this.token || b === 0) this.chord(t); }
    this.hang++; if (this.moments.length) this.now();
    for (const name of this.who) { const q = this.play[name]; if (!q || s.you.keys && ['lead', 'seq', 'bells', 'runs', 'counter', 'siren'].includes(q.type) || q.type === 'riff' && s.you.keys && q.lo > 50) continue; this[q.type](q, clamp(0.62 + 0.34 * E, 0, 1) * (q.quiet || 1)); }
    if (k === 'rise' && left <= Math.min(4, s.sec.bars) && !this.climbing) { this.climbing = true; s.e.band.climb(left * s.bar + this.early, lerp(0.35, 0.9, s.wild)); } if (k !== 'rise') this.climbing = false;
    if (k === 'end' && b === 0) this.boom(0, 0.5); this.bars++;
  }
  retouch() {   // the harmony changed under us (you picked a chord, or switched minor and major): what's held moves now, not at the next bar
    const s = this.s; this.chord(String(s.step || 0)); s.e.band.cancel(); s.e.band.calm(); const a = s.nextBar; s.nextBar = s.t; const left = clamp((a - s.t) / s.beat, 0.5, 4); this.fresh = true; for (const name of this.who) { const q = this.play[name]; if (q && q.type === 'chords') this.voices(name, q.n, q.lo).forEach((n, i) => this.put(q.inst, n, 0, left, 0.6, { pan: i / q.n - 0.4, role: 'chords' })); if (q && q.type === 'bass') this.put(q.inst, this.up(this.tones[0], q.lo || 33), 0, left, 0.7, { role: 'bass' }); } s.nextBar = a;
  }
  // ---- big moments, on the next bar: from the page's buttons
  ask(what) { if (this.moments.length < 3 && !this.moments.includes(what)) this.moments.push(what); }
  now() {
    const s = this.s; for (const m of this.moments.splice(0)) {
      if (m === 'boom') { this.boom(0, 1); this.voices('hit', 4, 50).concat(this.tone(0, 74)).forEach((n, i) => this.put('titan', n, 0, 3.5, 0.95, { pan: i / 3 - 0.6, role: 'chords' })); }
      if (m === 'rise') { s.e.band.climb(s.bar * 2, 1); for (let i = 0; i < 24; i++) this.put('pluck', this.tone(Math.floor(i / 2), 50), i / 3, 0.3, 0.4 + i / 45, { pan: (i % 3) - 1, role: 'seq' }); this.later = 2; }
      if (m === 'key') { this.jump(this.of([2, 3, 4, 8])); this.chord(s.you.chords ? String(s.mystep) : this.fits([[this.token || '0']])[0][0]); this.boom(0, 0.7); }
      if (m === 'run') this.flurry('bell', 58, 0, 3.6, 0.7);
    }
  }
  // ---- the players
  chords(q, v) {
    const s = this.s, soft = this.k === 'drift' || this.k === 'bare' ? 0.85 : 1; if (q.how === 'hold' || q.how === 'ramp') {
      if (!this.fresh) return; const bars = s.you.chords ? 64 : Math.min(this.stay(), s.sec.bars - this.b), n = this.voices(q.key, q.n, q.lo), all = q.dbl && this.E > 0.35 ? [...n, n[n.length - 1] + q.dbl, ...(this.E > 0.75 ? [n[0] - 12] : [])] : n;
      all.forEach((x, i) => this.put(q.inst, x, q.how === 'hold' && q.inst === 'titan' ? i * 0.06 : 0, bars * 4 - 0.12, v * soft, { ramp: q.how === 'ramp', pan: ((i % 2 ? 1 : -1) * (0.25 + i * 0.12)), role: 'chords' })); return;
    }
    const p = q.how, step = p.length === 12 ? 1 / 3 : 0.25, n = this.voices(q.key, q.n, q.lo); for (let i = 0; i < (p.length === 12 ? 12 : 16); i++) if (p[i % p.length] === 'x') n.forEach((x, j) => this.put(q.inst, x, i * step, step * (q.inst === 'titan' ? 6 : 1.4), v * (i ? 0.86 : 1), { pan: j / q.n - 0.35, role: 'chords' }));
  }
  stay() { const x = this.s.mix.change, base = this.st.bars[this.E > 0.6 ? 1 : 0], e = Math.max(1, Math.round(base * Math.pow(2, (0.5 - x) * 4))); let n = e; if (x < 0.03) return 64; for (let i = 1; i < 32 && this.prog[(this.at + i) % this.prog.length] === this.token; i++) n += e; return n; }
  bass(q, v) {
    const lo = q.lo || 31, root = this.up(this.tones[0], lo); this.low = root; const s = this.s, bars = s.you.chords ? 64 : Math.min(this.stay(), s.sec.bars - this.b);
    if (q.pat === 'hold') { if (this.fresh) this.put(q.inst, root, 0, bars * 4 - 0.1, v, { role: 'bass', line: q.key, glide: 0.05 }); return; }
    if (q.pat === 'drop') { if (this.fresh) { this.put(q.inst, root + 12, 0, 1.9, v * 0.9, { role: 'bass' }); this.put(q.inst, root, 2, bars * 4 - 2.1, v, { role: 'bass', from: root + 12, glide: 0.35 }); } return; }
    const p = BASS[q.pat], step = p.length === 12 ? 1 / 3 : 0.25, c = s.mix.busy * 2 - 1; for (let i = 0; i < p.length; i++) { const x = p[i]; if (x === '.' || i && c < 0 && this.r() < -c * 0.4) continue; const n = root + (x === 'o' ? 12 : x === '5' ? mod12(this.tones[2] - this.tones[0]) : 0); this.put(q.inst, n, i * step, step * (q.inst === 'floor' || q.inst === 'organ' ? 2.2 : 0.95), v * (i % 4 ? 0.86 : 1), { role: 'bass' }); }
  }
  seq(q, v) {
    const c = this.s.mix.busy * 2 - 1, per = q.div * 4, step = 1 / q.div; if (this.bars && this.bars % 2 === 0 && this.r() < 0.6) { const i = Math.floor(this.r() * q.len); q.steps[i] = this.note(q.span, i); }   // one step at a time, it becomes something else
    for (let i = 0; i < per; i++) { const j = q.p++ % q.len; let d = q.steps[j]; if (d < 0) { if (c > 0 && this.r() < c * 0.7) d = j % 3; else continue; } if (c < 0 && i && this.r() < -c * 0.75) continue; this.put(q.inst, this.tone(d + (this.up8 && this.r() < 0.12 ? 3 : 0), q.lo), i * step, step * 0.8, v * (j === 0 ? 1 : i % q.div === 0 ? 0.85 : 0.7), { pan: (q.pan || 0) * (i % 2 ? 1 : -1), role: 'seq' }); if (c > 0.05 && this.r() < c * 0.45) this.put(q.inst, this.tone(d + 2, q.lo), (i + 0.5) * step, step * 0.4, v * 0.55, { role: 'seq' }); }
  }
  riff(q, v) {   // the same bar again and again, with one thing changed now and then
    if (this.bars && this.bars % 4 === 0) { const i = 1 + Math.floor(this.r() * 15); q.cells[i] = q.cells[i] < 0 ? this.of([0, 12, 7]) : -1; }
    const root = this.up(this.tones[0], q.lo), third = mod12(this.tones[1] - this.tones[0]), c = this.s.mix.busy * 2 - 1; if (q.lo < 50) this.low = root; q.cells.forEach((d, i) => { if (d < 0 && !(c > 0 && i % 2 === 0 && this.r() < c * 0.6) || i && c < 0 && this.r() < -c * 0.7) return; const n = root + (d === 3 ? third : d < 0 ? 12 : d); let len = 1; while (i + len < 16 && q.cells[i + len] < 0 && len < 4) len++; this.put(q.inst, n, i / 4, len / 4 * 0.9, v * (i % 4 ? 0.85 : 1), { role: q.lo < 50 ? 'bass' : 'seq' }); });
  }
  lead(q, v) {   // a tune of two bars, answered, then varied; every fourth bar breathes
    const s = this.s, c = s.mix.busy * 2 - 1, pos = (this.bars + this.leadBar) % 4, rest = this.k === 'peak' ? 0.1 : 0.45; if (pos === 3 && this.r() < rest || this.k === 'drift' && pos === 2 && this.r() < 0.5 || c < 0 && this.r() < -c * 0.6) return;
    let g = q.bars[pos % 2]; if (c > 0 && this.r() < c * 0.8) g = g.flatMap((x) => (x >= 1 && this.r() < 0.7 ? [x / 2, x / 2] : [x])); if (pos === 3) g = [4];
    const top = q.base + (this.up8 && q.base < 70 && this.r() < 0.6 ? 12 : 0), base = s.home(top - 6), from = q.follow ? s.step || 0 : 0; let t = 0, i = pos * 3, prev = null; for (const d of g) {
      const u = q.line[i++ % q.line.length] * (pos === 2 && q.turn < 0 ? -1 : 1) + (pos === 2 ? 2 : 0), long = d >= 1; let n = this.safe(s.pitch(from + u, base), long); while (n > top + 17) n -= 12; while (n < top - 10) n += 12; if (n === prev && !long) n = this.near(n + 3);
      const o = { role: 'lead', line: q.glide ? q.key : '', glide: q.glide }; this.put(q.inst, n, t, q.glide ? d + 0.03 : d * 0.95, v, o); if (q.dbl && this.E > 0.5) this.put(q.inst, n + q.dbl, t, q.glide ? d + 0.03 : d * 0.95, v * 0.7, { ...o, line: q.glide ? q.key + '2' : '', pan: 0.4 }); prev = n; t += d;
    }
  }
  bells(q, v) {
    const div = q.div || 2, c = s01(q.often * Math.pow(4, this.s.mix.busy * 2 - 1)); let d = Math.floor(this.r() * 5) + 3; for (let i = 0; i < div * 4; i++) { const p = q.pat[(i + (this.bars % 2) * 12) % 24]; if (p > c) continue; d = q.fall ? (d <= 0 ? 6 : d - 1) : Math.floor(this.r() * 7); this.put(q.inst, this.tone(d, q.lo), i / div, 0.7, v * (0.6 + 0.4 * (1 - p)), { pan: this.r() * 1.6 - 0.8, role: 'bells' }); }
  }
  flurry(inst, lo, beat, beats, v) { const up = this.r() < 0.65, n = Math.round(beats * 6); for (let i = 0; i < n; i++) this.put(inst, this.tone(Math.floor((up ? i : n - i) * 0.55) + (i % 2), lo), beat + i / 6, 0.25, v * (0.55 + 0.45 * i / n), { pan: Math.sin(i * 0.5) * 0.8, role: 'seq' }); }
  runs(q, v) { if (this.r() < (q.wild ? 0.6 : 0.4) * lerp(0.4, 1.6, this.s.mix.busy)) this.flurry(q.inst, q.lo, this.of([0, 2, 2]), 2, v * 0.85); }
  counter(q, v) {   // a line that walks between the chord's notes, a step at a time, and never stops
    let i = this.last[q.key + 'p']; if (i === undefined) i = 3; const s = this.s, n = 4 * q.div, base = s.home(q.lo - 6); let dir = this.r() < 0.5 ? 1 : -1; for (let j = 0; j < n; j++) { if (i > 9) dir = -1; if (i < 0) dir = 1; else if (this.r() < 0.18) dir = -dir; const strong = j % q.div === 0, x = this.safe(s.pitch(i, base), strong && j % (2 * q.div) === 0); if (!(s.mix.busy < 0.5 && j && this.r() < 1 - s.mix.busy * 2)) this.put(q.inst, x, j / q.div, 0.95 / q.div, v * (strong ? 0.8 : 0.68), { role: 'lead' }); i += dir; } this.last[q.key + 'p'] = i;
  }
  siren(q, v) {   // one long note that bends all the way to another
    if (this.bars % 2) return; const a = this.tone(Math.floor(this.r() * 4), q.lo), b = this.near(a + this.of(q.wild ? [12, 19, -12, 24, 7] : [7, 12, -12, 5])); this.put(q.inst, b, this.of([0, 1]), 6, v * 0.8, { from: a, glide: lerp(1.2, 4, this.r()), pan: this.r() - 0.5, role: 'lead' });
  }
  thud(q, v) { if (this.b % q.every) return; this.boom(0, v * 0.8); if (q.wild && this.r() < 0.5) this.boom(this.of([1.5, 2.5, 3, 3.5]), v * 0.55); else if (q.every === 1 && this.r() < 0.6) this.boom(2.5, v * 0.45); }
  gather(q, v) {   // voices from everywhere slide until they are one chord
    if (!this.fresh) return; const s = this.s, slide = this.b === 0 || this.r() < 0.35, bars = Math.min(this.stay(), s.sec.bars - this.b); for (let i = 0; i < q.n; i++) { const n = this.tone(i * 2 - (i > 4 ? 3 : 0), 40); this.put(q.inst, n, 0, bars * 4 - 0.1, v * 0.7, { ...(slide ? { from: 45 + this.r() * 30, glide: lerp(1.5, 3.5, this.r()) * Math.min(1, bars / 2) } : {}), pan: i / q.n * 1.6 - 0.8, role: 'chords' }); }
  }
}
const s01 = (x) => clamp(x, 0.02, 0.95);
