// The Simple view's big knobs. Each one turns many small knobs together, measured from the patch as it was loaded:
// in the middle (0) the patch is untouched, -1 and 1 are the ends. Pure functions, tested in tests/simple_test.mjs.
import { PARAMS, INDEX } from './spec.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const MACROS = [   // [id, name, left end, right end, colour, what it does]
  ['bright', 'Brightness', 'dark', 'bright', 'yellow', 'Like a lamp dimmer for sound. Left is muffled and far away, right is clear and close'],
  ['space', 'Space', 'close', 'vast', 'violet', 'The size of the room: left is right next to you, right is a cathedral'],
  ['move', 'Movement', 'still', 'alive', 'cyan', 'How much the sound drifts and changes by itself'],
  ['grit', 'Grit', 'clean', 'growling', 'orange', 'Adds growl and roughness'],
  ['thick', 'Thickness', 'thin', 'huge', 'pink', 'From one thin line to a wide wall of sound'],
  ['soft', 'Softness', 'plucked', 'slow swell', 'teal', 'How each key starts: right away like a harp, or fading in like strings'],
];
export const FLAT = Object.fromEntries(MACROS.map((m) => [m[0], 0]));
export const SOUNDS = [   // plain names for built-in patches, for people who don't know them yet: [patch, name, what to expect]
  ['Jay’s patch', 'Jay’s patch', 'Chords play, you lead'], ['Empty Cathedral', 'Empty Cathedral', 'Giant and sad'], ['First Snow', 'First Snow', 'Soft and bright'], ['Glass Planet', 'Glass Planet', 'Floats, never lands'], ['Iron Tide', 'Iron Tide', 'Dark and grinding'], ['Neon Rain', 'Neon Rain', 'Pulsing night drive'],
  ['Last Train Dub', 'Last Train Dub', 'Short chords, long echo'], ['Harbour Lights', 'Harbour Lights', 'One low note, moving chords'], ['Smoke Ring', 'Smoke Ring', 'Late-night jazz'], ['Goodbye Sky', 'Goodbye Sky', 'Happy turning sad'], ['Weather Vane', 'Weather Vane', 'Never the same order'],
  ['Long Shadow', 'Cinematic', 'Deep and epic'], ['First Light', 'Warm', 'Gentle, a good start'], ['Ice Choir', 'Icy', 'High and glassy'], ['Tidal Lock', 'Ocean', 'Slow waves'],
  ['Kuiper Drift', 'Dusty', 'Old and lonely'], ['Furnace', 'Heavy', 'Loud and burning'], ['Hydra', 'Pulse', 'A melody plays itself'], ['Alloy Bells', 'Bells', 'Metal, for the keys'],
  ['Paper Harp', 'Paper Harp', 'Soft plucked strings'], ['Velvet Organ', 'Velvet Organ', 'Warm and churchy'], ['Brass Sunrise', 'Brass Sunrise', 'Big horns that swell'], ['Whale Song', 'Whale Song', 'Slides between notes'], ['Night Bass', 'Night Bass', 'Deep and punchy'], ['Music Box', 'Music Box', 'Tiny and wobbly'], ['Lone Voice', 'Lone Voice', 'Sings, with a tremble'], ['Attic Piano', 'Attic Piano', 'Dusty and close'],
  ['Night Drive', 'Night Drive', 'A driving bass line'], ['Clockwork Garden', 'Clockwork Garden', 'Little notes, never the same'], ['Acid Drip', 'Acid Drip', 'Squelchy and moving'], ['Temple Bells', 'Temple Bells', 'Slow bells, wide space'], ['Heartbeat', 'Heartbeat', 'A pulse under a warm pad'], ['Northern Lights', 'Northern Lights', 'Colours that drift'], ['Falling Stars', 'Falling Stars', 'Notes that shatter'], ['Between the Notes', 'Between the Notes', 'Strange but sweet'],
  ['Golden Hour', 'Golden Hour', 'Bright and happy'], ['Storm at Sea', 'Storm at Sea', 'Wind, waves and dread'], ['Foghorn', 'Foghorn', 'A harbour at night'],
];
export const BUILD = { bright: 0.6, space: 0.15, move: 0.2, grit: 0.25, thick: 0.25, soft: 0 };   // what holding the Build pad adds at full

const up = (v, top, m) => (m > 0 ? Math.max(v, v + (top - v) * m) : v * (1 + m));   // towards a ceiling, or down to nothing
export function applyMacros(base, m) {
  const b = base.p, p = {}, on = (k) => m[k] || 0, set = (id, v) => { const q = PARAMS[INDEX[id]]; p[id] = clamp(v, q.min, q.max); };
  const br = on('bright'), sp = clamp(on('space'), -1, 1), mv = clamp(on('move'), -1, 1), gr = clamp(on('grit'), -1, 1), th = clamp(on('thick'), -1, 1), so = clamp(on('soft'), -1, 1);
  const quiet = 1 - 0.42 * Math.max(0, gr);   // growl is loud: turn down what goes in
  for (const i of [1, 2]) {
    set(`f${i}.cut`, clamp(b[`f${i}.cut`] * Math.pow(2, 2.2 * br), Math.min(110, b[`f${i}.cut`]), 14000));
    set(`f${i}.drive`, up(b[`f${i}.drive`], 0.75, gr)); set(`f${i}.res`, Math.min(Math.max(0.8, b[`f${i}.res`]), b[`f${i}.res`] * (1 + 0.35 * gr)));
    set(`l${i}.rate`, b[`l${i}.rate`] * Math.pow(b[`l${i}.rate`] > 3 ? 1.35 : 3.5, mv));   // a tremble stays a tremble
    set(`v${i}.sub`, up(b[`v${i}.sub`], 0.7, th)); set(`v${i}.detune`, th > 0 ? Math.max(b[`v${i}.detune`], b[`v${i}.detune`] + (0.24 - b[`v${i}.detune`]) * th) : b[`v${i}.detune`] * (1 + th));
    set(`v${i}.attack`, clamp(b[`v${i}.attack`] * Math.pow(so > 0 ? 14 : 30, so), Math.min(0.003, b[`v${i}.attack`]), Math.max(4, b[`v${i}.attack`]))); set(`v${i}.release`, clamp(b[`v${i}.release`] * Math.pow(2.5, so), Math.min(0.08, b[`v${i}.release`]), Math.max(9, b[`v${i}.release`]))); set(`v${i}.sustain`, so > 0 ? Math.max(b[`v${i}.sustain`], up(b[`v${i}.sustain`], 0.75, so)) : b[`v${i}.sustain`] * (1 + so * 0.75));
    set(`v${i}.level`, b[`v${i}.level`] * quiet * (1 - 0.35 * Math.max(0, so) * (1 - b[`v${i}.sustain`])));   // a held note is louder than a plucked one
  }
  for (let i = 1; i <= 4; i++) { set(`d${i}.shape`, b[`d${i}.shape`] + 0.12 * br); set(`d${i}.drift`, up(b[`d${i}.drift`], 0.6, mv)); set(`d${i}.spread`, up(b[`d${i}.spread`], 0.6, th)); set(`d${i}.tangle`, b[`d${i}.tangle`] + 0.12 * Math.max(0, gr)); }
  for (const i of [5, 6]) set(`d${i}.tone`, b[`d${i}.tone`] + 0.2 * br);
  for (let i = 1; i <= 6; i++) { set(`d${i}.fade`, b[`d${i}.fade`] * Math.pow(2.5, so)); set(`d${i}.level`, b[`d${i}.level`] * quiet); }
  set('dirt', gr > 0 ? up(b.dirt, 0.25, gr) : b.dirt * (1 + gr)); set('width', up(b.width, 1, th));
  set('x2.mix', sp > 0 ? up(b['x2.mix'], 0.85, sp) : b['x2.mix'] * (1 + 0.95 * sp)); if ([1, 2, 3].includes(b['x2.type'])) set('x2.a', sp > 0 ? up(b['x2.a'], 0.95, sp) : b['x2.a'] * (1 + 0.6 * sp));
  if (b['x1.type'] !== 7 && b['x1.type'] !== 8 && b['x1.type'] !== 11) set('x1.mix', sp > 0 ? up(b['x1.mix'], Math.max(0.5, b['x1.mix']), sp * 0.6) : b['x1.mix'] * (1 + 0.95 * sp));
  // movement: how deep the slow waves reach. A patch with none gets a gentle one
  const slow = (c) => ['l1', 'l2', 'wander'].includes(c[0]) && c[1] !== 'clock' && !c[1].endsWith('.rate');
  const cables = base.cables.map((c) => (mv && slow(c) ? [c[0], c[1], mv > 0 ? c[2] + (Math.sign(c[2]) * 0.8 - c[2]) * mv * 0.7 : c[2] * (1 + mv)] : c));
  if (mv > 0) for (const [a, z] of [['l1', 'f1.cut'], ['l2', 'f2.cut']]) if (!base.cables.some((c) => slow(c) && c[1] === z) && cables.length < 32) cables.push([a, z, 0.55 * mv]);
  return { p, cables };
}
