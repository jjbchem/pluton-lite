// Charon (the Synth tab): every control, scale and patch point, shared by the page and the sound engine.
// Saved patches store menu choices as numbers, so new entries in any menu here go at the END.

export const SCALES = [   // cents above the root, one octave
  ['Chromatic', [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100]],
  ['Major', [0, 200, 400, 500, 700, 900, 1100]],
  ['Minor', [0, 200, 300, 500, 700, 800, 1000]],
  ['Minor pentatonic', [0, 300, 500, 700, 1000]],
  ['Major pentatonic', [0, 200, 400, 700, 900]],
  ['Dorian', [0, 200, 300, 500, 700, 900, 1000]],
  ['Phrygian', [0, 100, 300, 500, 700, 800, 1000]],
  ['Hirajoshi', [0, 200, 300, 700, 800]],
  ['Just major', [0, 203.91, 386.31, 498.04, 701.96, 884.36, 1088.27]],
  ['Harmonics 8 to 16', [0, 203.91, 386.31, 551.32, 701.96, 840.53, 968.83, 1088.27]],
  ['Quarter tones', Array.from({ length: 24 }, (_, i) => i * 50)],
  ['19 equal', Array.from({ length: 19 }, (_, i) => i * 1200 / 19)],
  ['Five equal', [0, 240, 480, 720, 960]],
  ['Lydian', [0, 200, 400, 600, 700, 900, 1100]],
  ['Mixolydian ♭6', [0, 200, 400, 500, 700, 800, 1000]],   // major below, minor above: the great slow drone performances live here
];
export const ROOTS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

// Scale step (0 = the root, can be negative) to a pitch in semitones where 60 = middle C
export function stepToNote(scale, root, step) {
  const c = SCALES[scale][1], n = c.length;
  const oct = Math.floor(step / n);
  return 48 + root + oct * 12 + c[step - oct * n] / 100;
}
export const noteToHz = (n) => 440 * Math.pow(2, (n - 69) / 12);

export const STACKS = [   // the five oscillators of a swarm drone, as multiples of its pitch
  ['Unison', [1, 1, 1, 1, 1]],
  ['Octaves', [1, 0.5, 2, 1, 4]],
  ['Fifths', [1, 1.5, 0.5, 3, 2]],
  ['Minor', [1, 1.2, 1.5, 0.5, 2]],
  ['Major', [1, 1.25, 1.5, 0.5, 2]],
  ['Fourths', [1, 4 / 3, 16 / 9, 0.5, 2]],
  ['Harmonics', [1, 2, 3, 4, 5]],
  ['Bells', [1, 1.483, 2.09, 2.76, 0.5]],
  ['Cluster', [1, 1.0595, 1.1225, 1.1892, 0.9439]],
  ['Low to high', [0.5, 0.5, 1, 2, 2]],
];
export const CLASH_MODES = ['Ring', 'Gate', 'Pulse', 'Steps', 'Plain square'];
export const LFO_SHAPES = ['Sine', 'Triangle', 'Rise', 'Fall', 'Square', 'Random steps', 'Wander'];
export const FILTER_MODES = ['Low-pass', 'Band-pass', 'High-pass'];
export const VOICE_SRC = ['Keys', 'Sequencer', 'Both', 'Always on'];
export const OCTAVES = [['LO', -96], ["64'", -36], ["32'", -24], ["16'", -12], ["8'", 0], ["4'", 12], ["2'", 24], ["1'", 36]];   // semitones
export const VOICE_WAVES = ['Shape knob', 'Sine', 'Triangle', 'Saw', 'Pulse', 'Double saw', 'Folded', 'Saw to saw', 'Sine to triangle'];
export const SEQ_DIR = ['Forward', 'There and back', 'Random'];

// Effect cartridges: [name, [three knob labels], three starting values, what it does]
export const FX = [
  ['Empty', ['', '', ''], [0.5, 0.5, 0.5], 'No effect'],
  ['Hall', ['Size', 'Tone', 'Motion'], [0.7, 0.5, 0.3], 'A large, smooth reverb'],
  ['Halo', ['Size', 'Tone', 'Octave'], [0.75, 0.6, 0.5], 'Reverb whose tail climbs an octave with every pass'],
  ['Abyss', ['Size', 'Tone', 'Depth'], [0.9, 0.3, 0.4], 'A huge dark reverb that sinks an octave as it fades'],
  ['Tape', ['Time', 'Repeats', 'Wear'], [0.5, 0.5, 0.4], 'Echo with wobble; each repeat comes back duller'],
  ['Orbit', ['Time', 'Repeats', 'Tone'], [0.45, 0.55, 0.6], 'Echoes that swing from side to side'],
  ['Undertow', ['Length', 'Repeats', 'Tone'], [0.6, 0.35, 0.6], 'Plays slices of what it just heard backwards'],
  ['Ensemble', ['Rate', 'Depth', 'Width'], [0.3, 0.5, 1], 'Thick three-voice chorus'],
  ['Phase', ['Rate', 'Depth', 'Feedback'], [0.2, 0.7, 0.5], 'Six-stage phaser'],
  ['Cloud', ['Grain', 'Scatter', 'Pitch'], [0.5, 0.6, 0.5], 'Scatters tiny overlapping grains; Pitch at the middle is unchanged'],
  ['Freeze', ['Hold', 'Size', 'Tone'], [0, 0.8, 0.6], 'Reverb you can lock: turn Hold past halfway and it hangs there'],
  ['Alloy', ['Pitch', 'Drift', 'Tone'], [0.4, 0.1, 0.7], 'Ring modulator: metallic, bell-like'],
  ['Dust', ['Rate', 'Bits', 'Dropouts'], [0.6, 0.5, 0.2], 'Old sampler: low rate, few bits, missing pieces'],
];

const P = [];
const add = (id, label, min, max, def, o = {}) => P.push({ id, label, min, max, def, ...o });
const menu = (id, label, options, def, tip) => add(id, label, 0, options.length - 1, def, { options, tip });

const PITCH = [33, 40, 45, 52];
for (let i = 1; i <= 4; i++) {
  add(`d${i}.pitch`, 'Pitch', 12, 96, PITCH[i - 1], { fmt: 'note', tip: 'Free pitch, not tied to the scale' });
  add(`d${i}.spread`, 'Spread', 0, 1, 0.2, { tip: 'Detunes the five oscillators against each other' });
  add(`d${i}.shape`, 'Shape', 0, 1, 0.35, { tip: 'Triangle, through saw, to a narrowing pulse' });
  add(`d${i}.drift`, 'Drift', 0, 1, 0.25, { tip: 'Each oscillator wanders off slowly on its own' });
  menu(`d${i}.stack`, 'Stack', STACKS.map((s) => s[0]), 0);
  add(`d${i}.mask`, 'Oscillators', 0, 31, 31, { bits: 5 });
  add(`d${i}.tangle`, 'Tangle', 0, 1, 0, { tip: 'The oscillators bend each other: a little is rough, a lot is a storm' });
  for (let k = 1; k <= 5; k++) add(`d${i}.t${k}`, `Oscillator ${k}`, -12, 12, 0, { fmt: 'st' });
}
for (let i = 5; i <= 6; i++) {
  add(`d${i}.pitch`, 'Pitch', -12, 108, i === 5 ? 48 : 36, { fmt: 'note', tip: 'Goes low enough to become a rhythm' });
  add(`d${i}.ratio`, 'Ratio', 0.05, 8, i === 5 ? 1.5 : 0.37, { log: 1, fmt: 'x', tip: 'The second oscillator, against the first' });
  add(`d${i}.cross`, 'Cross', 0, 1, 0.3, { tip: 'How hard the two oscillators bend each other. High = chaos' });
  add(`d${i}.tone`, 'Tone', 0, 1, 0.5, { tip: 'Dark to bright' });
  menu(`d${i}.mode`, 'Mode', CLASH_MODES, i === 5 ? 0 : 3, 'How the two oscillators are combined');
}
for (let i = 1; i <= 6; i++) {
  add(`d${i}.level`, 'Level', 0, 1, i <= 2 ? 0.7 : 0);
  add(`d${i}.route`, 'Filter', 0, 1, [0.2, 0.8, 0.35, 0.65, 0.1, 0.9][i - 1], { fmt: 'ab', tip: 'Which filter it goes through. The middle feeds both' });
  add(`d${i}.hold`, 'Hold', 0, 1, 1, { toggle: 1, tip: 'On: always sounding. Off: only while you press its light pad' });
  add(`d${i}.bend`, 'Bend', -24, 24, 0, { fmt: 'st', tip: 'How far its light pad bends the pitch' });
  add(`d${i}.fade`, 'Fade', 0.01, 12, 1.2, { log: 1, fmt: 's', tip: 'How slowly it swells and dies away' });
}
for (let i = 1; i <= 2; i++) {
  add(`v${i}.tune`, 'Tune', -24, 24, i === 1 ? 0 : -12, { fmt: 'st', step: 1 });
  add(`v${i}.shape`, 'Shape', 0, 1, 0.5, { tip: 'Triangle, through saw, to a narrowing pulse' });
  add(`v${i}.detune`, 'Detune', 0, 1, 0.15, { tip: 'The second oscillator, up to a fifth away' });
  add(`v${i}.sub`, 'Sub', 0, 1, 0.3, { tip: 'Square wave an octave below' });
  add(`v${i}.glide`, 'Glide', 0, 4, 0.05, { pow: 3, fmt: 's' });
  add(`v${i}.attack`, 'Attack', 0.002, 10, i === 1 ? 0.05 : 0.6, { log: 1, fmt: 's' });
  add(`v${i}.release`, 'Release', 0.01, 20, 1.5, { log: 1, fmt: 's' });
  add(`v${i}.sustain`, 'Sustain', 0, 1, 0.8);
  add(`v${i}.level`, 'Level', 0, 1, 0.6);
  add(`v${i}.route`, 'Filter', 0, 1, i === 1 ? 0.35 : 0.65, { fmt: 'ab', tip: 'Which filter it goes through. The middle feeds both' });
  menu(`v${i}.src`, 'Played by', VOICE_SRC, i === 1 ? 2 : 0);
}
for (let i = 1; i <= 2; i++) {
  add(`f${i}.cut`, 'Cutoff', 20, 18000, i === 1 ? 900 : 1300, { log: 1, fmt: 'hz' });
  add(`f${i}.res`, 'Resonance', 0, 1, 0.35, { tip: 'Past about 90% it sings by itself' });
  add(`f${i}.drive`, 'Drive', 0, 1, 0.25, { tip: 'Pushes the filter until it growls' });
  menu(`f${i}.mode`, 'Type', FILTER_MODES, 0);
  add(`l${i}.rate`, 'Rate', 0.01, 60, i === 1 ? 0.08 : 0.31, { log: 1, fmt: 'hz' });
  menu(`l${i}.shape`, 'Wave', LFO_SHAPES, i === 1 ? 0 : 6);
}
for (let i = 1; i <= 2; i++) {
  menu(`x${i}.type`, 'Cartridge', FX.map((f) => f[0]), i === 1 ? 4 : 1);
  ['a', 'b', 'c'].forEach((k, j) => add(`x${i}.${k}`, k.toUpperCase(), 0, 1, FX[i === 1 ? 4 : 1][2][j]));
  add(`x${i}.mix`, 'Mix', 0, 1, i === 1 ? 0.25 : 0.45);
}
add('seq.on', 'Run', 0, 1, 0, { toggle: 1 });
add('seq.bpm', 'Tempo', 10, 400, 90, { log: 1, fmt: 'bpm' });
add('seq.len', 'Steps', 1, 8, 8, { step: 1 });
add('seq.gate', 'Gate', 0.05, 1, 0.6, { tip: 'How much of each step the note lasts' });
menu('seq.dir', 'Order', SEQ_DIR, 0);
[0, 4, 2, 5, 3, 7, 4, 1].forEach((s, i) => {
  add(`s${i + 1}.step`, `Step ${i + 1}`, -14, 14, s, { step: 1, fmt: 'step' });
  add(`s${i + 1}.on`, `Step ${i + 1}`, 0, 1, 1, { toggle: 1 });
});
menu('scale', 'Scale', SCALES.map((s) => s[0]), 3);
menu('root', 'Root', ROOTS, 9);
add('keys.duo', 'Duo', 0, 1, 1, { toggle: 1, tip: 'On: two keys play the two voices as a pair. Off: both play the same key' });
add('joy.x', 'Stick X', -1, 1, 0);
add('joy.y', 'Stick Y', -1, 1, 0);
add('width', 'Width', 0, 1, 0.7, { tip: 'Filter A to the left, filter B to the right' });
add('dirt', 'Dirt', 0, 1, 0, { tip: 'Stereo distortion after the filters' });
add('volume', 'Volume', 0, 1, 0.7);
// What the panel view (solar.js) adds. Every one starts where it changes nothing, so older sounds stay exactly as they were
const SAME = { pow: 2.5, fmt: 'same' };   // 0 = follows the older control
for (let i = 1; i <= 4; i++) {
  add(`d${i}.volt`, 'Volt', 0, 1, 0, { tip: 'Pulls all five oscillators down together; past halfway they also start bending each other' });
  add(`d${i}.mods`, 'Mod switches', 0, 31, 31, { bits: 5, tip: 'Which oscillators the light and the CV socket can bend' });
  add(`d${i}.cv`, 'CV amount', 0, 1, 1, { tip: 'How strongly a cable in the CV socket bends the pitch' });
}
for (let i = 5; i <= 6; i++) {
  add(`d${i}.rate`, 'Rate', 0.05, 60, 5, { log: 1, fmt: 'hz' });
  add(`d${i}.x10`, 'Rate x10', 0, 1, 0, { toggle: 1 });
  add(`d${i}.fm`, 'FM amount', 0, 1, 0.3);
  add(`d${i}.fmon`, 'FM', 0, 1, 0, { toggle: 1 });
  add(`d${i}.amon`, 'AM', 0, 1, 0, { toggle: 1 });
  add(`d${i}.div`, 'Divider', 1, 16, 1, { step: 1 });
  add(`d${i}.low`, 'Low range', 0, 1, 0, { toggle: 1 });
  add(`d${i}.noise`, 'Noise', 0, 1, 0);
}
for (let i = 1; i <= 6; i++) add(`d${i}.rls`, 'Release', 0, 20, 0, SAME);
for (let i = 1; i <= 2; i++) {
  menu(`v${i}.oct`, 'Octave', OCTAVES.map((o) => o[0]), 4);
  menu(`v${i}.wave`, 'Wave', VOICE_WAVES, 0);
  add(`v${i}.pw`, 'Pulse width', 0, 1, 0.5);
  add(`v${i}.fma`, 'FM amount', 0, 1, 1);
  add(`v${i}.sha`, 'Shape amount', 0, 1, 0.5);
  add(`v${i}.decay`, 'Decay', 0, 20, 0, SAME);
  add(`v${i}.ehold`, 'Hold', 0, 1, 0, { toggle: 1 });
  add(`v${i}.eloop`, 'Loop', 0, 1, 0, { toggle: 1 });
}
add('f.cv', 'CV frequency', 0, 1, 0.5); add('f.link', 'Link', 0, 1, 0, { toggle: 1 });
add('blend', 'Blend', 0, 1, 0.5); add('joy.ox', 'Offset X', -1, 1, 0); add('joy.oy', 'Offset Y', -1, 1, 0);
add('ext.route', 'Pan', 0, 1, 0.5, { fmt: 'ab' }); add('ext.level', 'Volume', 0, 1, 0.6);
add('pre.route', 'Pan', 0, 1, 0.5, { fmt: 'ab' }); add('pre.level', 'Volume', 0, 1, 0.6); add('pre.gain', 'Gain', 0, 1, 0.35);
add('ef.attack', 'Attack', 0.001, 1, 0.01, { log: 1, fmt: 's' }); add('ef.release', 'Release', 0.01, 4, 0.25, { log: 1, fmt: 's' });

// Wired inside like the machine the panel is drawn after (engine.js, R). All of them change nothing where they start
add('rig', 'Wired like the machine', 0, 1, 0, { toggle: 1 });
for (let i = 1; i <= 2; i++) {
  add(`v${i}.fine`, 'Tune', -6, 6, 0, { fmt: 'st' }); add(`v${i}.lin`, 'Straight CV', 0, 1, 0, { toggle: 1 });
  add(`x${i}.on`, 'Effect on', 0, 1, 1, { toggle: 1 }); add(`l${i}.tri`, 'Triangle to square', 0, 1, 0, { toggle: 1 }); add(`l${i}.sq`, 'Wave', 0, 1, 0);
}
add('dist', 'Distortion', 0, 1, 1);
for (let i = 1; i <= 8; i++) add(`s${i}.dr`, `Step ${i} drones`, 0, 63, 0, { bits: 6, tip: 'Which drones this step of the sequencer holds down' });   // a chord on each drone, changing by themselves

export const PARAMS = P;
export const INDEX = Object.fromEntries(P.map((p, i) => [p.id, i]));
export const DEFAULTS = Object.fromEntries(P.map((p) => [p.id, p.def]));

// Knob position 0..1 to value and back
export function toValue(p, x) {
  x = Math.min(1, Math.max(0, x));
  let v = p.log ? p.min * Math.pow(p.max / p.min, x) : p.min + (p.max - p.min) * (p.pow ? Math.pow(x, p.pow) : x);
  if (p.step || p.options || p.toggle || p.bits) v = Math.round(v);
  return v;
}
export function toPos(p, v) {
  if (p.log) return Math.log(v / p.min) / Math.log(p.max / p.min);
  const x = (v - p.min) / (p.max - p.min);
  return p.pow ? Math.pow(x, 1 / p.pow) : x;
}
export function clean(p, v) {   // a value from a saved patch, made safe
  v = Number(v);
  if (!Number.isFinite(v)) return p.def;
  v = Math.min(p.max, Math.max(p.min, v));
  return (p.step || p.options || p.toggle || p.bits) ? Math.round(v) : v;
}

// Patch points. Outputs: [id, label, tip]. Inputs: [id, label, tip].
export const OUTS = [
  ['l1', 'Wave 1', 'Slow wave 1'], ['l2', 'Wave 2', 'Slow wave 2'], ['wander', 'Wander', 'Slow random movement'],
  ['e1', 'Env 1', 'Voice 1’s envelope'], ['e2', 'Env 2', 'Voice 2’s envelope'],
  ['seqcv', 'Seq pitch', 'The sequencer’s current step'], ['seqgate', 'Seq gate', 'On while a step plays'],
  ['keyy', 'Key touch', 'How far down the key you’re touching'],
  ['p1', 'Light 1'], ['p2', 'Light 2'], ['p3', 'Light 3'], ['p4', 'Light 4'], ['p5', 'Light 5'], ['p6', 'Light 6'],
  ['d1', 'Drone 1', 'Its sound, before the filters'], ['d2', 'Drone 2'], ['d3', 'Drone 3'], ['d4', 'Drone 4'], ['d5', 'Clash 5'], ['d6', 'Clash 6'],
  ['v1', 'Voice 1'], ['v2', 'Voice 2'], ['f1', 'Filter A'], ['f2', 'Filter B'],
  ['jx', 'Stick X', 'The joystick, side to side'], ['jy', 'Stick Y', 'The joystick, up and down'], ['follow', 'Loudness', 'Follows how loud the whole instrument is, before the effects'],
  ...[1, 2, 3, 4, 5, 6].map((i) => [`ed${i}`, `${i > 4 ? 'Clash' : 'Drone'} ${i} envelope`, 'Rises and falls with it']), ['r5', 'Clash 5 rate'], ['r6', 'Clash 6 rate'], ['sh1', 'S&H 1', 'Steps to a new value on every clock'], ['sh2', 'S&H 2', 'Steps to a new value on every clock'],
  ['clk', 'Seq clock out'], ['trg', 'Key trigger', 'A short blip whenever a key starts'], ['kg1', 'Key gate 1', 'Up while a key holds voice 1'], ['kg2', 'Key gate 2', 'Up while a key holds voice 2'], ['kcv', 'Key pitch'], ['ef', 'Follower', 'How loud the preamp is'], ['efg', 'Follower gate', 'Up while the preamp hears something'],
  ['o2', 'Voice 2 oscillator', 'Its raw tone, sounding all the time'],
];
export const INS = [
  ['d1.pitch', 'Drone 1 pitch'], ['d2.pitch', 'Drone 2 pitch'], ['d3.pitch', 'Drone 3 pitch'], ['d4.pitch', 'Drone 4 pitch'],
  ['d5.pitch', 'Clash 5 pitch'], ['d6.pitch', 'Clash 6 pitch'], ['v1.pitch', 'Voice 1 pitch'], ['v2.pitch', 'Voice 2 pitch'],
  ['d1.level', 'Drone 1 level'], ['d2.level', 'Drone 2 level'], ['d3.level', 'Drone 3 level'], ['d4.level', 'Drone 4 level'],
  ['d5.level', 'Clash 5 level'], ['d6.level', 'Clash 6 level'], ['v1.level', 'Voice 1 level'], ['v2.level', 'Voice 2 level'],
  ['f1.cut', 'Filter A cutoff'], ['f2.cut', 'Filter B cutoff'], ['shape', 'All shapes'], ['cross', 'Clash cross'],
  ['l1.rate', 'Wave 1 rate'], ['l2.rate', 'Wave 2 rate'], ['clock', 'Seq clock', 'Each time this rises, the sequencer steps (its own tempo stops)'],
  ['v1.gate', 'Voice 1 gate', 'Plays while this is up'], ['v2.gate', 'Voice 2 gate', 'Plays while this is up'],
  ['x1.a', 'Effect 1 A'], ['x1.b', 'Effect 1 B'], ['x1.mix', 'Effect 1 mix'], ['x2.a', 'Effect 2 A'], ['x2.b', 'Effect 2 B'], ['x2.mix', 'Effect 2 mix'],
  ...[1, 2, 3, 4, 5, 6].map((i) => [`d${i}.gate`, `${i > 4 ? 'Clash' : 'Drone'} ${i} gate`, 'Sounds while this is up']), ['d5.fmi', 'Clash 5 FM'], ['d6.fmi', 'Clash 6 FM'], ['sh1.in', 'S&H 1 in'], ['sh1.clk', 'S&H 1 clock'], ['sh2.in', 'S&H 2 in'], ['sh2.clk', 'S&H 2 clock'],
  ['v1.volt', 'Voice 1 volt/octave', 'At full depth the sequencer plays it in tune'], ['v2.volt', 'Voice 2 volt/octave', 'At full depth the sequencer plays it in tune'], ['v1.shp', 'Voice 1 shape'], ['v2.shp', 'Voice 2 shape'], ['v2.sync', 'Voice 2 sync', 'Restarts its wave each time this rises'],
  ['f.cv', 'Both filters'], ['fx.x', 'Effects X'], ['fx.y', 'Effects Y'], ['fx.z', 'Effects Z'], ['seq.rst', 'Seq reset', 'Back to step 1'],
  ['v1.sync', 'Voice 1 sync', 'Restarts its wave each time this rises'], ['kb.clk', 'Arpeggio clock', 'Each time this rises, the arpeggio takes a step'], ['kb.rst', 'Arpeggio reset', 'Back to its first note'],
];
export const OUT_INDEX = Object.fromEntries(OUTS.map((o, i) => [o[0], i]));
export const IN_INDEX = Object.fromEntries(INS.map((o, i) => [o[0], i]));
export const MAX_CABLES = 32;

// A saved patch, made safe: unknown controls are dropped, missing ones take their default
export function cleanPatch(raw) {
  const p = (raw && raw.p) || {}, out = { p: {}, cables: [] };
  for (const q of PARAMS) out.p[q.id] = q.id in p ? clean(q, p[q.id]) : q.def;
  for (const c of Array.isArray(raw && raw.cables) ? raw.cables : []) {
    if (!Array.isArray(c) || !(c[0] in OUT_INDEX) || !(c[1] in IN_INDEX) || !Number.isFinite(Number(c[2]))) continue;
    if (out.cables.length < MAX_CABLES && !out.cables.some((d) => d[0] === c[0] && d[1] === c[1])) out.cables.push([c[0], c[1], Math.min(1, Math.max(-1, Number(c[2])))]);
  }
  return out;
}

// Everything at zero: every knob all the way down (the ones with a middle stand there), switches off, no cables. Silent, for learning from the start.
// Left as they are: volume, key and scale, and what only makes sense somewhere else than at the bottom
const STAY = /^(volume|scale|root|blend|width|keys\.duo|seq\.(len|gate|dir)|[sx]\d\.on|d[1-4]\.(pitch|mask)|d[56]\.(ratio|tone)|v\d\.(oct|pw|shape)|[dv]\d\.route|(ext|pre)\.route|f\d\.drive)$/;
export const EMPTY = { p: Object.fromEntries(P.filter((p) => !STAY.test(p.id)).map((p) => [p.id, p.min < 0 && p.fmt !== 'note' ? 0 : p.min])), cables: [] };
for (const id of ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'v1', 'v2']) EMPTY.p[`${id}.route`] = 0.5;
Object.assign(EMPTY.p, { 'x1.type': 4, 'x2.type': 1, 'x1.a': 0.5, 'x1.b': 0.5, 'x1.c': 0.5, 'x2.a': 0.5, 'x2.b': 0.5, 'x2.c': 0.5, blend: 0, 'seq.len': 5, rig: 1, 'keys.duo': 0, 'l1.tri': 1, 'l2.tri': 1, 'v1.wave': 1, 'v2.wave': 1, 'x1.mix': 0.5, 'x2.mix': 0.5, 'd5.mode': 4, 'd6.mode': 4, 'd5.tone': 0.85, 'd6.tone': 0.85 });
for (let i = 1; i <= 4; i++) Object.assign(EMPTY.p, { [`d${i}.shape`]: 0.5, [`d${i}.stack`]: STACKS.length - 1, [`d${i}.bend`]: 12 });
// Any other sound, wired the machine's way: it keeps sounding as it did
export function rigged(q) { const s = cleanPatch(q); if (s.p.rig) return s; s.p.rig = 1; if (!s.cables.some((c) => c[1] === 'v2.pitch')) s.p['v2.fma'] = 0;
  for (const v of ['v1', 'v2']) if (s.p[v + '.src'] === 1 && !s.cables.some((c) => c[1] === v + '.volt') && s.cables.length < MAX_CABLES) s.cables.push(['seqcv', v + '.volt', 1]);   // a voice the sequencer played by itself needs its cable here
  return s; }
