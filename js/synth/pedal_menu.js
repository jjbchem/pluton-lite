// Tidepool's menus and ready-made sounds, shared by the page and the engine (pedal.js). Saved as numbers: new entries go at the END.
export const FAMILIES = ['Little loops', 'Clouds', 'Glitches', 'Echoes'];
export const EFFECTS = [   // name, family, what it does, what More and Longer mean here, four versions
  { name: 'Tiles', fam: 0, tip: 'Small loops of what you just played, laid over each other', more: 'More loops at once', longer: 'Each loop stays longer', v: [['Up', 'Some play an octave higher'], ['Down', 'Some play an octave lower'], ['High', 'All an octave higher'], ['Wide', 'From one octave down to two up']] },
  { name: 'Shuffle', fam: 0, tip: 'Your last few beats, dealt out in a new order', more: 'More change', longer: 'Keeps the same order longer', v: [['Colours', 'Each piece darker or brighter'], ['Two speeds', 'Some pieces an octave down'], ['Layers', 'Pieces overlap and sweep'], ['Broken', 'Rough, with a low layer at the top']] },
  { name: 'Slide', fam: 0, tip: 'Loops that glide in pitch', more: 'Glides further', longer: 'More echoes', v: [['Rise', 'From an octave down up to normal'], ['Fall', 'From an octave up to an octave down'], ['Lift', 'From normal to an octave up'], ['Cross', 'Up and down together']] },
  { name: 'Fog', fam: 1, tip: 'Hundreds of tiny grains that blur into a cloud', more: 'Thicker and wider', longer: 'Reaches further back', v: [['Stretch', 'Time slowed down'], ['Scatter', 'Grains from anywhere recent'], ['Sparkle', 'With an octave above'], ['Deep', 'With an octave below']] },
  { name: 'Cave', fam: 1, tip: 'Catches a moment and keeps it humming', more: 'Changes more', longer: 'Hums longer', v: [['Breathe', 'The hum shortens and lengthens'], ['Under', 'An octave down, slowly opening'], ['Glass', 'Ringing tones move through it'], ['React', 'Tightens when you play']] },
  { name: 'Ripple', fam: 1, tip: 'The start of each note, repeated in patterns', more: 'Denser', longer: 'Goes on longer', v: [['Repeat', 'The last note, again and again'], ['Shimmer', 'Many copies almost together'], ['Cascade', 'Your last notes in a run'], ['Bright', 'The run, with an octave above']] },
  { name: 'Chop', fam: 2, tip: 'Cuts up what you play and rearranges it', more: 'Changes more', longer: 'More stutters', v: [['Runs', 'With quick bursts'], ['Octaves', 'Pieces jump an octave'], ['Soft', 'Rounded and overlapping'], ['Crunch', 'Octaves and grit']] },
  { name: 'Hiccup', fam: 2, tip: 'Leaves you alone, then interrupts', more: 'Wilder interruptions', longer: 'Interrupts more often', v: [['Remix', 'Bits of what you played'], ['Octaves', 'Up and down an octave'], ['Sweep', 'Swept, with an echo'], ['Crunch', 'Gritty and drastic']] },
  { name: 'Climb', fam: 2, tip: 'Turns your last notes into an arpeggio', more: 'More steps', longer: 'Keeps going longer', v: [['Plain', 'Your notes in order'], ['Octaves', 'Steps jump octaves'], ['Colours', 'Each step darker or brighter'], ['Crunch', 'With grit']] },
  { name: 'Taps', fam: 3, tip: 'Echoes in a rhythm', more: 'More echoes', longer: 'They repeat more', v: [['Straight', 'Even echoes'], ['Dotted', 'A rolling rhythm'], ['Push', 'A skipping rhythm'], ['Spread', 'Quick at first, then slower']] },
  { name: 'Prism', fam: 3, tip: 'Echoes that change colour', more: 'More echoes', longer: 'They repeat more', v: [['Open', 'Brighter when you play louder'], ['Ring', 'Each echo rings at its own tone'], ['Octaves', 'Echoes jump octaves'], ['Fade up', 'Turns into an octave above']] },
];
export const ROOMS = [['Bright room', 'Small and lively'], ['Dark room', 'Medium and warm'], ['Hall', 'Large and smooth'], ['Endless', 'Very long, with a shimmer']];
export const TIMES = [['¼', 0.25], ['½', 0.5], ['1', 1], ['2', 2], ['4', 4], ['8', 8]];   // steps in a beat
export const PEDAL = { on: 0, fx: 0, v: 0, act: 0.5, rep: 0.5, shape: 0.55, time: 3, filter: 1, res: 0.1, mix: 0.5, space: 0.35, room: 2, depth: 0.1, rate: 0.3, reverse: 0, hold: 0, match: 1, follow: 1, drums: 0, tempo: 66, gain: 0.5, only: 0, trails: 1 };   // gain: the effect's own loudness, 0.5 = as it is. only: just the loop, wobble, filter and room. trails: echoes ring on after you switch it off
export const SAVED = ['fx', 'v', 'act', 'rep', 'shape', 'time', 'filter', 'res', 'mix', 'space', 'room', 'depth', 'rate', 'reverse', 'gain'];   // what a sound is made of; the rest are your own switches
const s = (fx, v, act, rep, shape, time, filter, mix, space, room, depth, more = {}) => ({ fx, v, act, rep, shape, time, filter, mix, space, room, depth, rate: 0.25, res: 0.1, reverse: 0, gain: 0.5, ...more });
const pick = (o) => Object.fromEntries(SAVED.map((k) => [k, o[k]]));
export const setOf = (list) => (list.length === 1 && list[0].on ? pick(list[0]) : { ...pick(list[0]), chain: list.map((c) => ({ ...pick(c), on: c.on ? 1 : 0 })) });   // a chain as a sound to keep: one effect stays the plain old shape
const c = (...list) => setOf(list.map((x) => ({ ...x, on: 1 })));
export const GOOD = [   // [name, what it's like, settings, what it suits: n = separate notes, d = long held sounds, b = beats]
  ['Stardust', 'Little sparkles above', s(0, 0, 0.6, 0.6, 0.5, 3, 0.85, 0.42, 0.45, 2, 0.12), 'n d'],
  ['Slow clouds', 'Soft and floating', s(3, 0, 0.55, 0.5, 0.6, 2, 0.75, 0.55, 0.6, 3, 0.15), 'd n'],
  ['Underwater', 'Deep, dark, drifting', s(4, 1, 0.5, 0.7, 0.6, 2, 0.45, 0.5, 0.6, 1, 0.25), 'd n'],
  ['Music box', 'Your notes, climbing', s(8, 1, 0.55, 0.6, 0.3, 3, 0.85, 0.45, 0.4, 2, 0.06), 'n'],
  ['Falling leaves', 'Runs that trail away', s(5, 2, 0.5, 0.55, 0.36, 3, 0.8, 0.45, 0.5, 2, 0.1), 'n'],
  ['Cathedral', 'A held chord in stone', s(4, 0, 0.35, 0.85, 0.6, 1, 0.7, 0.5, 0.8, 3, 0.1), 'd'],
  ['Old memory', 'Backwards and faded', s(0, 1, 0.45, 0.5, 0.75, 2, 0.5, 0.5, 0.5, 1, 0.35, { reverse: 1 }), 'n d'],
  ['Rolling echoes', 'A gentle rhythm', s(9, 1, 0.5, 0.45, 0.6, 2, 0.7, 0.38, 0.3, 2, 0.08), 'n b'],
  ['Northern lights', 'Echoes that rise', s(10, 3, 0.6, 0.5, 0.6, 2, 0.75, 0.42, 0.55, 3, 0.15), 'n d'],
  ['Glass bells', 'Ringing, moving tones', s(4, 2, 0.6, 0.6, 0.6, 2, 0.8, 0.42, 0.55, 2, 0.1), 'd'],
  ['Skipping record', 'Surprises now and then', s(7, 0, 0.45, 0.35, 0.1, 3, 0.9, 0.7, 0.25, 0, 0), 'b n'],
  ['Shuffle beat', 'Your beat, dealt again', s(1, 0, 0.5, 0.5, 0.12, 4, 0.9, 0.4, 0.2, 0, 0), 'b'],
  ['Soft machine', 'Rounded little cuts', s(6, 2, 0.45, 0.35, 0.6, 3, 0.7, 0.4, 0.4, 1, 0.1), 'b d n'],
  ['Golden hour', 'Warm layers under you', s(3, 3, 0.5, 0.6, 0.6, 2, 0.6, 0.45, 0.55, 2, 0.2), 'd n'],
  ['Melting echoes', 'Echoes that turn into a cloud', c(s(9, 1, 0.5, 0.5, 0.6, 2, 0.8, 0.45, 0.1, 1, 0.05), s(3, 0, 0.5, 0.5, 0.6, 2, 0.75, 0.5, 0.55, 3, 0.12)), 'n d'],
  ['Glass rain', 'Falling notes, then bells', c(s(5, 2, 0.5, 0.5, 0.36, 3, 0.85, 0.45, 0.1, 0, 0.05), s(10, 3, 0.5, 0.45, 0.6, 2, 0.75, 0.4, 0.5, 2, 0.1)), 'n'],
  ['Sunken choir', 'A deep hum under a haze', c(s(4, 1, 0.45, 0.7, 0.6, 2, 0.5, 0.42, 0.15, 1, 0.2), s(3, 2, 0.45, 0.5, 0.6, 2, 0.7, 0.4, 0.6, 3, 0.15)), 'd'],
  ['Clockwork', 'Small cuts, rolling echoes, a dark room', c(s(6, 2, 0.4, 0.3, 0.6, 3, 0.75, 0.38, 0, 0, 0.05), s(9, 2, 0.45, 0.4, 0.6, 3, 0.65, 0.32, 0.1, 1, 0.05), s(4, 0, 0.3, 0.4, 0.6, 2, 0.55, 0.25, 0.4, 1, 0.1)), 'b n'],
];
// Pick a sound that suits what's playing. heard = { rate: note starts a second, bright: 0-1, bass: 0-1, drums }. seen = names not to repeat yet.
export function suggest(heard, seen = [], r = Math.random) {
  const kind = heard.drums ? 'b' : heard.rate > 0.45 ? 'n' : 'd', fit = GOOD.filter((g) => g[3].split(' ').includes(kind)), fresh = fit.filter((g) => !seen.includes(g[0])), from = fresh.length ? fresh : fit, g = from[Math.floor(r() * from.length)], list = chainOf(g[2]);
  for (const set of list) {
    if (set === list[list.length - 1]) if (heard.bright > 0.3) set.filter = Math.max(0.4, set.filter - 0.2); else if (heard.bright < 0.06) set.filter = Math.min(1, set.filter + 0.12);   // take the edge off a sharp sound, open up a dull one
    if (heard.bass > 0.75 && set.fx === 4 && set.v === 1) set.v = 0;   // no octave below when there's plenty of bass
    if (heard.bass > 0.75 && set.fx === 3 && set.v === 3) set.v = 2;
    if (heard.rate > 3) { set.mix = Math.max(0.28, set.mix - 0.1); set.act = Math.max(0.2, set.act - 0.12); }   // busy playing leaves less room
  }
  return { name: g[0], tip: g[1], set: setOf(list), kind };
}
// A chain: 1 to MAXFX effects in order, each { id (which of the engine's pedals plays it, unique), on, ...the SAVED settings }.
export const MAXFX = 6;
export function cleanChain(a) {
  const list = Array.isArray(a) ? a.filter((x) => x && typeof x === 'object').slice(0, MAXFX) : [], used = new Set(), out = (list.length ? list : [{}]).map((x) => { const id = Number.isInteger(x.id) && x.id >= 0 && x.id < MAXFX && !used.has(x.id) ? x.id : -1; used.add(id); return { id, on: x.on === undefined || x.on === null || +x.on ? 1 : 0, ...pick(cleanPedal(x)) }; });
  for (const x of out) if (x.id < 0) { let i = 0; while (used.has(i)) i++; used.add(i); x.id = i; } return out;
}
export const chainOf = (set) => cleanChain(set && Array.isArray(set.chain) && set.chain.length ? set.chain : [{ ...set, on: 1 }]);   // any saved sound, old or new, as a chain
export function cleanPedal(o) {
  const q = { ...PEDAL }, top = { fx: EFFECTS.length - 1, v: 3, time: TIMES.length - 1, room: ROOMS.length - 1 }; if (!o || typeof o !== 'object') return q;
  for (const k in PEDAL) { const x = Number(o[k]); if (o[k] === undefined || o[k] === null || !Number.isFinite(x)) continue; q[k] = k in top ? Math.min(top[k], Math.max(0, Math.round(x))) : k === 'tempo' ? Math.min(140, Math.max(40, x)) : ['on', 'reverse', 'hold', 'match', 'follow', 'drums', 'only', 'trails'].includes(k) ? (x ? 1 : 0) : Math.min(1, Math.max(0, x)); }
  return q;
}
