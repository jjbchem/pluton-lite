// Charon's built-in patches. Only what differs from the defaults is written down; spec.cleanPatch fills in the rest.
export const FACTORY = [
  { name: 'Long Shadow', d: 'Low fifths under one gliding lead, through tape echo and a vast hall. Play the keys slowly; slide down a key to brighten it. Light pads 3 and 4 bring in the choir.', p: {
    'd1.pitch': 26, 'd2.pitch': 38, 'd3.pitch': 50, 'd4.pitch': 57, 'd1.stack': 2, 'd2.stack': 1, 'd3.stack': 3, 'd4.stack': 1, 'd1.shape': 0.55, 'd2.shape': 0.45, 'd3.shape': 0.3, 'd4.shape': 0.15, 'd1.spread': 0.3, 'd2.spread': 0.35, 'd3.spread': 0.4, 'd4.spread': 0.4,
    'd1.level': 0.72, 'd2.level': 0.55, 'd3.level': 0.6, 'd4.level': 0.55, 'd3.hold': 0, 'd4.hold': 0, 'd3.fade': 4, 'd4.fade': 5, 'd1.route': 0.3, 'd2.route': 0.7, 'd3.route': 0.15, 'd4.route': 0.85,
    'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.5, 'v2.shape': 0.35, 'v1.detune': 0.12, 'v2.detune': 0.1, 'v1.sub': 0.15, 'v2.sub': 0, 'v2.tune': 12, 'v1.glide': 0.35, 'v2.glide': 0.5, 'v1.attack': 0.35, 'v2.attack': 0.9, 'v1.release': 3, 'v2.release': 4, 'v1.level': 0.68, 'v2.level': 0.4, 'v1.route': 0.45, 'v2.route': 0.6,
    scale: 6, root: 2, 'f1.cut': 420, 'f2.cut': 600, 'f1.res': 0.3, 'f2.res': 0.3, 'f1.drive': 0.4, 'f2.drive': 0.35, 'l1.rate': 0.045, 'l2.rate': 0.068, 'l2.shape': 0, width: 0.8,
    'x1.type': 4, 'x1.a': 0.62, 'x1.b': 0.45, 'x1.c': 0.45, 'x1.mix': 0.28, 'x2.type': 1, 'x2.a': 0.9, 'x2.b': 0.55, 'x2.c': 0.4, 'x2.mix': 0.6 },
    cables: [['l1', 'f1.cut', 0.35], ['l2', 'f2.cut', 0.4], ['keyy', 'f1.cut', 0.65], ['keyy', 'f2.cut', 0.65], ['e1', 'f2.cut', 0.4]] },
  { name: 'First Light', d: 'Two warm drones breathing through a hall. Start here.', p: {
    'd1.stack': 2, 'd2.stack': 3, 'd1.pitch': 33, 'd2.pitch': 45, 'd2.level': 0.55, 'f1.cut': 520, 'f2.cut': 800, 'x1.mix': 0.2, 'x2.mix': 0.55, 'x2.a': 0.8 },
    cables: [['l1', 'f1.cut', 0.45], ['l2', 'f2.cut', 0.5]] },
  { name: 'Tidal Lock', d: 'Fifths that lean on each other as two slow waves pull the filters apart.', p: {
    'd1.pitch': 38, 'd2.pitch': 38, 'd3.pitch': 50, 'd1.stack': 2, 'd2.stack': 1, 'd3.stack': 5, 'd1.shape': 0.55, 'd2.shape': 0.7, 'd3.level': 0.4, 'd1.route': 0, 'd2.route': 1, 'd3.route': 0.5,
    'f1.cut': 420, 'f2.cut': 420, 'f1.res': 0.6, 'f2.res': 0.6, 'l1.rate': 0.05, 'l2.rate': 0.071, 'l2.shape': 0, 'x1.type': 7, 'x1.a': 0.2, 'x1.b': 0.6, 'x1.c': 1, 'x1.mix': 0.5, width: 1 },
    cables: [['l1', 'f1.cut', 0.6], ['l2', 'f2.cut', 0.6], ['l1', 'd3.level', 0.4]] },
  { name: 'Ice Choir', d: 'High glassy swarms climbing into Halo.', p: {
    'd1.pitch': 57, 'd2.pitch': 64, 'd3.pitch': 69, 'd4.pitch': 76, 'd3.level': 0.5, 'd4.level': 0.4, 'd1.level': 0.55, 'd2.level': 0.5, 'd1.shape': 0.1, 'd2.shape': 0.05, 'd3.shape': 0, 'd4.shape': 0.1,
    'd1.stack': 1, 'd2.stack': 1, 'f1.cut': 2200, 'f2.cut': 3000, 'f1.res': 0.15, 'f2.res': 0.15, 'f1.drive': 0.1, 'f2.drive': 0.1, 'l1.rate': 0.06, 'l2.rate': 0.11,
    'x1.type': 7, 'x1.a': 0.25, 'x1.b': 0.5, 'x1.c': 1, 'x1.mix': 0.45, 'x2.type': 2, 'x2.a': 0.8, 'x2.b': 0.7, 'x2.c': 0.55, 'x2.mix': 0.65 },
    cables: [['l1', 'd2.level', 0.45], ['l2', 'd3.level', 0.5], ['wander', 'd4.level', 0.5]] },
  { name: 'Hydra', d: 'A slow sequence in one voice, room for you to play the other.', p: {
    'd1.level': 0.45, 'd2.level': 0, 'd1.pitch': 33, 'd1.stack': 2, 'v1.src': 1, 'v2.src': 0, 'v1.attack': 0.01, 'v1.release': 0.5, 'v1.sustain': 0.4, 'v1.shape': 0.4, 'v2.attack': 0.4, 'v2.tune': 0,
    'seq.on': 1, 'seq.bpm': 110, 'f1.cut': 700, 'f2.cut': 1500, 'v1.route': 0.3, 'v2.route': 0.8, 'x1.type': 5, 'x1.a': 0.6, 'x1.b': 0.6, 'x1.c': 0.6, 'x1.mix': 0.4, 'x2.mix': 0.35 },
    cables: [['e1', 'f1.cut', 0.55]] },
  { name: 'Kuiper Drift', d: 'Drones ground into dust and sunk in the Abyss.', p: {
    'd1.stack': 6, 'd2.stack': 4, 'd1.pitch': 31, 'd2.pitch': 43, 'd3.pitch': 55, 'd3.level': 0.35, 'd1.drift': 0.6, 'd2.drift': 0.6, 'd3.drift': 0.8, 'f1.cut': 1100, 'f2.cut': 1700,
    'x1.type': 9, 'x1.a': 0.6, 'x1.b': 0.8, 'x1.c': 0.5, 'x1.mix': 0.7, 'x2.type': 3, 'x2.a': 0.85, 'x2.b': 0.35, 'x2.c': 0.4, 'x2.mix': 0.55 },
    cables: [['wander', 'f1.cut', 0.5], ['l1', 'f2.cut', 0.4]] },
  { name: 'Furnace', d: 'Loud, close and overheating.', p: {
    'd1.pitch': 28, 'd2.pitch': 28.06, 'd3.pitch': 40, 'd1.shape': 0.75, 'd2.shape': 0.6, 'd3.shape': 0.9, 'd3.level': 0.5, 'd1.stack': 1, 'd2.stack': 2, 'f1.cut': 650, 'f2.cut': 900, 'f1.drive': 0.8, 'f2.drive': 0.8, 'f1.res': 0.65, 'f2.res': 0.6,
    dirt: 0.45, 'x1.type': 4, 'x1.a': 0.35, 'x1.b': 0.35, 'x1.c': 0.7, 'x1.mix': 0.2, 'x2.mix': 0.25, 'l1.rate': 0.13 },
    cables: [['l1', 'f1.cut', 0.5], ['l2', 'f2.cut', 0.5], ['d3', 'f1.cut', 0.3]] },
  { name: 'Glass Rain', d: 'A clash drone throws random notes at two bell voices.', p: {
    'd1.level': 0.35, 'd2.level': 0, 'd1.pitch': 40, 'd1.shape': 0.1, 'v1.src': 1, 'v2.src': 1, 'v1.tune': 12, 'v2.tune': 24, 'v1.shape': 0, 'v2.shape': 0, 'v1.sub': 0, 'v2.sub': 0, 'v1.attack': 0.002, 'v2.attack': 0.002, 'v1.release': 0.9, 'v2.release': 1.6, 'v1.sustain': 0, 'v2.sustain': 0,
    'v1.detune': 0, 'v2.detune': 0.9, 'seq.on': 1, 'seq.bpm': 150, 'seq.dir': 2, 's3.on': 0, 's6.on': 0, scale: 7, 'f1.cut': 3500, 'f2.cut': 5000, 'f1.res': 0.1, 'f2.res': 0.1,
    'x1.type': 5, 'x1.a': 0.5, 'x1.b': 0.5, 'x1.c': 0.8, 'x1.mix': 0.4, 'x2.type': 2, 'x2.a': 0.75, 'x2.b': 0.7, 'x2.c': 0.4, 'x2.mix': 0.55 },
    cables: [['wander', 'v2.level', 0.6]] },
  { name: 'Engine Room', d: 'Two clash drones slowed down until they become machinery.', p: {
    'd1.level': 0.45, 'd2.level': 0, 'd1.pitch': 28, 'd1.stack': 2, 'd5.level': 0.7, 'd6.level': 0.65, 'd5.pitch': 9, 'd5.ratio': 7.3, 'd5.mode': 1, 'd5.cross': 0.45, 'd5.tone': 0.35, 'd6.pitch': 21, 'd6.ratio': 0.11, 'd6.mode': 3, 'd6.cross': 0.6, 'd6.tone': 0.45,
    'f1.cut': 500, 'f2.cut': 900, 'f1.res': 0.7, 'f2.res': 0.6, 'x1.type': 4, 'x1.a': 0.55, 'x1.b': 0.5, 'x1.c': 0.6, 'x1.mix': 0.3, 'x2.mix': 0.3 },
    cables: [['l1', 'd5.pitch', 0.3], ['d6', 'f1.cut', 0.4], ['wander', 'f2.cut', 0.5]] },
  { name: 'Held Breath', d: 'Silent until you touch it. Hold the light pads (or keys 1 to 6).', p: {
    'd1.level': 0.7, 'd2.level': 0.7, 'd3.level': 0.65, 'd4.level': 0.6, 'd5.level': 0.45, 'd6.level': 0.5, 'd1.hold': 0, 'd2.hold': 0, 'd3.hold': 0, 'd4.hold': 0, 'd5.hold': 0, 'd6.hold': 0,
    'd1.pitch': 33, 'd2.pitch': 40, 'd3.pitch': 45, 'd4.pitch': 52, 'd1.stack': 1, 'd2.stack': 1, 'd3.stack': 3, 'd4.stack': 3, 'd3.fade': 2.5, 'd4.fade': 3, 'd4.bend': 12, 'd5.bend': 7, 'd5.cross': 0.2, 'd6.mode': 0, 'd6.pitch': 57, 'd6.ratio': 2.01, 'd6.cross': 0.1,
    'f1.cut': 1000, 'f2.cut': 1400, 'x2.a': 0.85, 'x2.mix': 0.55 },
    cables: [['p1', 'f1.cut', 0.4], ['p2', 'f2.cut', 0.4]] },
  { name: 'Broken Relay', d: 'A wandering wave clocks the sequencer, so it never keeps time.', p: {
    'd1.level': 0.5, 'd2.level': 0.3, 'd1.stack': 2, 'd2.stack': 8, 'd2.pitch': 57, 'v1.src': 1, 'v2.src': 1, 'v2.tune': -12, 'v1.attack': 0.01, 'v2.attack': 0.3, 'v1.release': 0.7, 'l1.rate': 1.6, 'l1.shape': 5, 'l2.rate': 0.2, 'l2.shape': 6, 'seq.dir': 1, 'seq.gate': 0.5, scale: 6,
    'f1.cut': 1200, 'f2.cut': 900, 'x1.type': 12, 'x1.a': 0.7, 'x1.b': 0.6, 'x1.c': 0.6, 'x1.mix': 0.5, 'x2.type': 6, 'x2.a': 0.5, 'x2.b': 0.4, 'x2.c': 0.6, 'x2.mix': 0.4 },
    cables: [['l1', 'clock', 1], ['l2', 'l1.rate', 0.7], ['e1', 'f1.cut', 0.5]] },
  { name: 'Slow Orbit', d: 'Harmonic scale, long glides, everything turning.', p: {
    'd1.pitch': 33, 'd1.stack': 6, 'd2.level': 0, 'd1.level': 0.5, scale: 9, 'v1.src': 1, 'v2.src': 1, 'v1.glide': 0.9, 'v2.glide': 1.6, 'v2.tune': 12, 'v1.attack': 1.2, 'v2.attack': 2, 'v1.release': 4, 'v2.release': 5, 'v1.shape': 0.2, 'v2.shape': 0.1, 'seq.on': 1, 'seq.bpm': 22, 'seq.gate': 0.9,
    'x1.type': 8, 'x1.a': 0.12, 'x1.b': 0.8, 'x1.c': 0.6, 'x1.mix': 0.5, 'x2.a': 0.9, 'x2.mix': 0.6 },
    cables: [['l1', 'f1.cut', 0.4], ['l2', 'f2.cut', 0.45], ['seqcv', 'f2.cut', 0.6]] },
  { name: 'Alloy Bells', d: 'Both voices through the ring modulator. Play the keys.', p: {
    'd1.level': 0.3, 'd2.level': 0, 'd1.stack': 7, 'd1.pitch': 40, 'd1.shape': 0, 'v1.src': 0, 'v2.src': 0, 'v1.attack': 0.002, 'v2.attack': 0.002, 'v1.sustain': 0.15, 'v2.sustain': 0.15, 'v1.release': 2.5, 'v2.release': 2.5, 'v2.tune': 12, 'v1.shape': 0.05, 'v2.shape': 0, 'f1.cut': 4000, 'f2.cut': 4000,
    'x1.type': 11, 'x1.a': 0.55, 'x1.b': 0.05, 'x1.c': 0.7, 'x1.mix': 0.4, 'x2.type': 1, 'x2.a': 0.75, 'x2.b': 0.6, 'x2.c': 0.4, 'x2.mix': 0.5 },
    cables: [['keyy', 'f1.cut', 0.5], ['keyy', 'x1.mix', 0.4]] },
];
