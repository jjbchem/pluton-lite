// The Song's menus, shared by the page and the composer (song.js). Saved as numbers: new entries go at the END.
export const MOODS = [   // [name, scales it may use, slowest and fastest beat, how dark, what it is]
  ['Anywhere', ['Minor', 'Dorian', 'Phrygian', 'Lydian', 'Major'], 54, 74, 0, 'Travels between all of them'],
  ['Desert', ['Phrygian', 'Minor'], 52, 66, -0.25, 'Dark, wide and ancient'],
  ['Night', ['Minor', 'Dorian'], 58, 76, -0.1, 'Neon and rain'],
  ['Glacier', ['Lydian', 'Major'], 50, 64, 0.3, 'Bright, cold and slow'],
  ['Embers', ['Dorian', 'Major'], 54, 70, 0, 'Warm and close'],
];
export const KEYSOUNDS = [   // what your own keys sound like in a song: [name, voice] (no voice = the song's current one)
  ['Follows the song', null],
  ['Soft pad', { shape: 0.2, detune: 0.2, sub: 0.1, attack: 0.25, release: 3, sustain: 0.95, glide: 0 }],
  ['Bell', { shape: 0.05, detune: 0.04, sub: 0, attack: 0.006, release: 2.6, sustain: 0.3, glide: 0 }],
  ['Pluck', { shape: 0.4, detune: 0.08, sub: 0.1, attack: 0.006, release: 1, sustain: 0.25, glide: 0 }],
  ['Brass', { shape: 0.52, detune: 0.14, sub: 0.2, attack: 0.09, release: 1.4, sustain: 0.9, glide: 0.04 }],
  ['Whistle', { shape: 0, detune: 0.02, sub: 0, attack: 0.05, release: 1.2, sustain: 1, glide: 0.1 }],
];
export const MIX = { keys: 0.6, room: 0.4, tone: 0.5, ring: 0.5, sound: 0, melody: 0.5, busy: 0.5, chords: 0.5, bass: 0.5, power: 0.5, change: 0.5 };   // the song's options; keys = Key influence, busy = Key complexity, power = Intensity, change = Chord changes; for the song's own, 0.5 = as composed
export const LENGTHS = [['Endless', 0], ['3 minutes', 180], ['5 minutes', 300], ['10 minutes', 600], ['20 minutes', 1200]];
export const KINDS = { drift: 'Drifting', gather: 'Gathering', rise: 'Rising', breath: 'Holding its breath', peak: 'Peak', release: 'Letting go', end: 'Going home', prep: 'Clearing the air', groove: 'Settling in', bare: 'Stripped back', wave: 'A wave' };
export const FORMS = [   // how a song is laid out: [name, what it is]. The steps are in song.js SHAPES
  ['Any layout', 'A different one each time'],
  ['Classic', 'Calm, one build, one peak and down again. Older song numbers play exactly as they did'],
  ['Two peaks', 'A first peak, then it strips right back and climbs higher'],
  ['Slow burn', 'One very long climb, with the peak close to the end'],
  ['Starts big', 'Opens loud, falls away, then fights its way back'],
  ['Waves', 'Swells and falls like the sea, each wave bigger'],
  ['False summit', 'Builds up, then holds back, and lands the second time'],
  ['Steady', 'Finds a groove and keeps adding to it'],
  ['Downhill', 'Peaks early, then slowly comes apart'],
  ['Never loud', 'Gentle all the way, no peak'],
];
const BAG = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9];   // how often each comes up under Any layout
export const chance = (seed) => { let s = (Math.imul(seed >>> 0 || 1, 2654435761) ^ 0x5bd1e995) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const drawForm = (r, recent = []) => { const bag = BAG.filter((f) => !recent.includes(f)); return bag[Math.floor(r() * bag.length)]; };
export const firstForm = (seed) => drawForm(chance(seed));   // the layout a song's number starts with
