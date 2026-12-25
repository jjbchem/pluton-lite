// Charon's built-in patches. Only what differs from the defaults is written down; spec.cleanPatch fills in the rest.
export const PATCH_KINDS = [['play', 'Play the keys'], ['self', 'Plays by itself'], ['drone', 'Big and slow']];   // how the sounds are grouped: every built-in has one
export const FACTORY = [
  { name: 'Long Shadow', kind: 'drone', d: 'Low fifths under one gliding lead, through tape echo and a vast hall. Play the keys slowly; slide down a key to brighten it. Light pads 3 and 4 bring in the choir.', p: {
    'd1.pitch': 26, 'd2.pitch': 38, 'd3.pitch': 50, 'd4.pitch': 57, 'd1.stack': 2, 'd2.stack': 1, 'd3.stack': 3, 'd4.stack': 1, 'd1.shape': 0.55, 'd2.shape': 0.45, 'd3.shape': 0.3, 'd4.shape': 0.15, 'd1.spread': 0.3, 'd2.spread': 0.35, 'd3.spread': 0.4, 'd4.spread': 0.4,
    'd1.level': 0.72, 'd2.level': 0.55, 'd3.level': 0.6, 'd4.level': 0.55, 'd3.hold': 0, 'd4.hold': 0, 'd3.fade': 4, 'd4.fade': 5, 'd1.route': 0.3, 'd2.route': 0.7, 'd3.route': 0.15, 'd4.route': 0.85,
    'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.5, 'v2.shape': 0.35, 'v1.detune': 0.12, 'v2.detune': 0.1, 'v1.sub': 0.15, 'v2.sub': 0, 'v2.tune': 12, 'v1.glide': 0.35, 'v2.glide': 0.5, 'v1.attack': 0.35, 'v2.attack': 0.9, 'v1.release': 3, 'v2.release': 4, 'v1.level': 0.68, 'v2.level': 0.4, 'v1.route': 0.45, 'v2.route': 0.6,
    scale: 6, root: 2, 'f1.cut': 420, 'f2.cut': 600, 'f1.res': 0.3, 'f2.res': 0.3, 'f1.drive': 0.4, 'f2.drive': 0.35, 'l1.rate': 0.045, 'l2.rate': 0.068, 'l2.shape': 0, width: 0.8,
    'x1.type': 4, 'x1.a': 0.62, 'x1.b': 0.45, 'x1.c': 0.45, 'x1.mix': 0.28, 'x2.type': 1, 'x2.a': 0.9, 'x2.b': 0.55, 'x2.c': 0.4, 'x2.mix': 0.6 },
    cables: [['l1', 'f1.cut', 0.35], ['l2', 'f2.cut', 0.4], ['keyy', 'f1.cut', 0.65], ['keyy', 'f2.cut', 0.65], ['e1', 'f2.cut', 0.4]] },
  { name: 'First Light', kind: 'drone', d: 'Two warm drones breathing through a hall. Start here.', p: {
    'd1.stack': 2, 'd2.stack': 3, 'd1.pitch': 33, 'd2.pitch': 45, 'd2.level': 0.55, 'f1.cut': 520, 'f2.cut': 800, 'x1.mix': 0.2, 'x2.mix': 0.55, 'x2.a': 0.8 },
    cables: [['l1', 'f1.cut', 0.45], ['l2', 'f2.cut', 0.5]] },
  { name: 'Tidal Lock', kind: 'drone', d: 'Fifths that lean on each other as two slow waves pull the filters apart.', p: {
    'd1.pitch': 38, 'd2.pitch': 38, 'd3.pitch': 50, 'd1.stack': 2, 'd2.stack': 1, 'd3.stack': 5, 'd1.shape': 0.55, 'd2.shape': 0.7, 'd3.level': 0.4, 'd1.route': 0, 'd2.route': 1, 'd3.route': 0.5,
    'f1.cut': 420, 'f2.cut': 420, 'f1.res': 0.6, 'f2.res': 0.6, 'l1.rate': 0.05, 'l2.rate': 0.071, 'l2.shape': 0, 'x1.type': 7, 'x1.a': 0.2, 'x1.b': 0.6, 'x1.c': 1, 'x1.mix': 0.5, width: 1 },
    cables: [['l1', 'f1.cut', 0.6], ['l2', 'f2.cut', 0.6], ['l1', 'd3.level', 0.4]] },
  { name: 'Ice Choir', kind: 'drone', d: 'High glassy swarms climbing into Halo.', p: {
    'd1.pitch': 57, 'd2.pitch': 64, 'd3.pitch': 69, 'd4.pitch': 76, 'd3.level': 0.5, 'd4.level': 0.4, 'd1.level': 0.55, 'd2.level': 0.5, 'd1.shape': 0.1, 'd2.shape': 0.05, 'd3.shape': 0, 'd4.shape': 0.1,
    'd1.stack': 1, 'd2.stack': 1, 'f1.cut': 2200, 'f2.cut': 3000, 'f1.res': 0.15, 'f2.res': 0.15, 'f1.drive': 0.1, 'f2.drive': 0.1, 'l1.rate': 0.06, 'l2.rate': 0.11,
    'x1.type': 7, 'x1.a': 0.25, 'x1.b': 0.5, 'x1.c': 1, 'x1.mix': 0.45, 'x2.type': 2, 'x2.a': 0.8, 'x2.b': 0.7, 'x2.c': 0.55, 'x2.mix': 0.65 },
    cables: [['l1', 'd2.level', 0.45], ['l2', 'd3.level', 0.5], ['wander', 'd4.level', 0.5]] },
  { name: 'Hydra', kind: 'self', d: 'A slow sequence in one voice, room for you to play the other.', p: {
    'd1.level': 0.45, 'd2.level': 0, 'd1.pitch': 33, 'd1.stack': 2, 'v1.src': 1, 'v2.src': 0, 'v1.attack': 0.01, 'v1.release': 0.5, 'v1.sustain': 0.4, 'v1.shape': 0.4, 'v2.attack': 0.4, 'v2.tune': 0,
    'seq.on': 1, 'seq.bpm': 110, 'f1.cut': 700, 'f2.cut': 1500, 'v1.route': 0.3, 'v2.route': 0.8, 'x1.type': 5, 'x1.a': 0.6, 'x1.b': 0.6, 'x1.c': 0.6, 'x1.mix': 0.4, 'x2.mix': 0.35 },
    cables: [['e1', 'f1.cut', 0.55]] },
  { name: 'Kuiper Drift', kind: 'drone', d: 'Drones ground into dust and sunk in the Abyss.', p: {
    'd1.stack': 6, 'd2.stack': 4, 'd1.pitch': 31, 'd2.pitch': 43, 'd3.pitch': 55, 'd3.level': 0.35, 'd1.drift': 0.6, 'd2.drift': 0.6, 'd3.drift': 0.8, 'f1.cut': 1100, 'f2.cut': 1700,
    'x1.type': 9, 'x1.a': 0.6, 'x1.b': 0.8, 'x1.c': 0.5, 'x1.mix': 0.7, 'x2.type': 3, 'x2.a': 0.85, 'x2.b': 0.35, 'x2.c': 0.4, 'x2.mix': 0.55 },
    cables: [['wander', 'f1.cut', 0.5], ['l1', 'f2.cut', 0.4]] },
  { name: 'Furnace', kind: 'drone', d: 'Loud, close and overheating.', p: {
    'd1.pitch': 28, 'd2.pitch': 28.06, 'd3.pitch': 40, 'd1.shape': 0.75, 'd2.shape': 0.6, 'd3.shape': 0.9, 'd3.level': 0.5, 'd1.stack': 1, 'd2.stack': 2, 'f1.cut': 650, 'f2.cut': 900, 'f1.drive': 0.8, 'f2.drive': 0.8, 'f1.res': 0.65, 'f2.res': 0.6,
    dirt: 0.45, 'x1.type': 4, 'x1.a': 0.35, 'x1.b': 0.35, 'x1.c': 0.7, 'x1.mix': 0.2, 'x2.mix': 0.25, 'l1.rate': 0.13 },
    cables: [['l1', 'f1.cut', 0.5], ['l2', 'f2.cut', 0.5], ['d3', 'f1.cut', 0.3]] },
  { name: 'Glass Rain', kind: 'self', d: 'A clash drone throws random notes at two bell voices.', p: {
    'd1.level': 0.35, 'd2.level': 0, 'd1.pitch': 40, 'd1.shape': 0.1, 'v1.src': 1, 'v2.src': 1, 'v1.tune': 12, 'v2.tune': 24, 'v1.shape': 0, 'v2.shape': 0, 'v1.sub': 0, 'v2.sub': 0, 'v1.attack': 0.002, 'v2.attack': 0.002, 'v1.release': 0.9, 'v2.release': 1.6, 'v1.sustain': 0, 'v2.sustain': 0,
    'v1.detune': 0, 'v2.detune': 0.9, 'seq.on': 1, 'seq.bpm': 150, 'seq.dir': 2, 's3.on': 0, 's6.on': 0, scale: 7, 'f1.cut': 3500, 'f2.cut': 5000, 'f1.res': 0.1, 'f2.res': 0.1,
    'x1.type': 5, 'x1.a': 0.5, 'x1.b': 0.5, 'x1.c': 0.8, 'x1.mix': 0.4, 'x2.type': 2, 'x2.a': 0.75, 'x2.b': 0.7, 'x2.c': 0.4, 'x2.mix': 0.55 },
    cables: [['wander', 'v2.level', 0.6]] },
  { name: 'Engine Room', kind: 'drone', d: 'Two clash drones slowed down until they become machinery.', p: {
    'd1.level': 0.45, 'd2.level': 0, 'd1.pitch': 28, 'd1.stack': 2, 'd5.level': 0.7, 'd6.level': 0.65, 'd5.pitch': 9, 'd5.ratio': 7.3, 'd5.mode': 1, 'd5.cross': 0.45, 'd5.tone': 0.35, 'd6.pitch': 21, 'd6.ratio': 0.11, 'd6.mode': 3, 'd6.cross': 0.6, 'd6.tone': 0.45,
    'f1.cut': 500, 'f2.cut': 900, 'f1.res': 0.7, 'f2.res': 0.6, 'x1.type': 4, 'x1.a': 0.55, 'x1.b': 0.5, 'x1.c': 0.6, 'x1.mix': 0.3, 'x2.mix': 0.3 },
    cables: [['l1', 'd5.pitch', 0.3], ['d6', 'f1.cut', 0.4], ['wander', 'f2.cut', 0.5]] },
  { name: 'Held Breath', kind: 'play', d: 'Silent until you touch it. Hold the light pads (or keys 1 to 6).', p: {
    'd1.level': 0.7, 'd2.level': 0.7, 'd3.level': 0.65, 'd4.level': 0.6, 'd5.level': 0.45, 'd6.level': 0.5, 'd1.hold': 0, 'd2.hold': 0, 'd3.hold': 0, 'd4.hold': 0, 'd5.hold': 0, 'd6.hold': 0,
    'd1.pitch': 33, 'd2.pitch': 40, 'd3.pitch': 45, 'd4.pitch': 52, 'd1.stack': 1, 'd2.stack': 1, 'd3.stack': 3, 'd4.stack': 3, 'd3.fade': 2.5, 'd4.fade': 3, 'd4.bend': 12, 'd5.bend': 7, 'd5.cross': 0.2, 'd6.mode': 0, 'd6.pitch': 57, 'd6.ratio': 2.01, 'd6.cross': 0.1,
    'f1.cut': 1000, 'f2.cut': 1400, 'x2.a': 0.85, 'x2.mix': 0.55 },
    cables: [['p1', 'f1.cut', 0.4], ['p2', 'f2.cut', 0.4]] },
  { name: 'Broken Relay', kind: 'self', d: 'A wandering wave clocks the sequencer, so it never keeps time.', p: {
    'd1.level': 0.5, 'd2.level': 0.3, 'd1.stack': 2, 'd2.stack': 8, 'd2.pitch': 57, 'v1.src': 1, 'v2.src': 1, 'v2.tune': -12, 'v1.attack': 0.01, 'v2.attack': 0.3, 'v1.release': 0.7, 'l1.rate': 1.6, 'l1.shape': 5, 'l2.rate': 0.2, 'l2.shape': 6, 'seq.dir': 1, 'seq.gate': 0.5, scale: 6,
    'f1.cut': 1200, 'f2.cut': 900, 'x1.type': 12, 'x1.a': 0.7, 'x1.b': 0.6, 'x1.c': 0.6, 'x1.mix': 0.5, 'x2.type': 6, 'x2.a': 0.5, 'x2.b': 0.4, 'x2.c': 0.6, 'x2.mix': 0.4 },
    cables: [['l1', 'clock', 1], ['l2', 'l1.rate', 0.7], ['e1', 'f1.cut', 0.5]] },
  { name: 'Slow Orbit', kind: 'self', d: 'Harmonic scale, long glides, everything turning.', p: {
    'd1.pitch': 33, 'd1.stack': 6, 'd2.level': 0, 'd1.level': 0.5, scale: 9, 'v1.src': 1, 'v2.src': 1, 'v1.glide': 0.9, 'v2.glide': 1.6, 'v2.tune': 12, 'v1.attack': 1.2, 'v2.attack': 2, 'v1.release': 4, 'v2.release': 5, 'v1.shape': 0.2, 'v2.shape': 0.1, 'seq.on': 1, 'seq.bpm': 22, 'seq.gate': 0.9,
    'x1.type': 8, 'x1.a': 0.12, 'x1.b': 0.8, 'x1.c': 0.6, 'x1.mix': 0.5, 'x2.a': 0.9, 'x2.mix': 0.6 },
    cables: [['l1', 'f1.cut', 0.4], ['l2', 'f2.cut', 0.45], ['seqcv', 'f2.cut', 0.6]] },
  { name: 'Alloy Bells', kind: 'play', d: 'Both voices through the ring modulator. Play the keys.', p: {
    'd1.level': 0.3, 'd2.level': 0, 'd1.stack': 7, 'd1.pitch': 40, 'd1.shape': 0, 'v1.src': 0, 'v2.src': 0, 'v1.attack': 0.002, 'v2.attack': 0.002, 'v1.sustain': 0.15, 'v2.sustain': 0.15, 'v1.release': 2.5, 'v2.release': 2.5, 'v2.tune': 12, 'v1.shape': 0.05, 'v2.shape': 0, 'f1.cut': 4000, 'f2.cut': 4000,
    'x1.type': 11, 'x1.a': 0.55, 'x1.b': 0.05, 'x1.c': 0.7, 'x1.mix': 0.4, 'x2.type': 1, 'x2.a': 0.75, 'x2.b': 0.6, 'x2.c': 0.4, 'x2.mix': 0.5 },
    cables: [['keyy', 'f1.cut', 0.5], ['keyy', 'x1.mix', 0.4]] },
  { name: 'Jay’s patch', kind: 'self', d: 'Huge slow chords that change by themselves, and the lead is yours: the lit keys all fit. Push the stick up, or turn Brightness up, to open the sound. Stop the sequencer to play the chords by hand on drones 1 to 4: E♭, A♭, D♭ and B.', p: {   // after a one-take drone performance: chords, tone and lead measured from it, a voice stands in for the hand on the drone keys
    'd1.pitch': 27, 'd1.shape': 0.5, 'd1.spread': 0.18, 'd1.drift': 0.16, 'd1.mask': 7, 'd1.level': 0.58, 'd1.hold': 0, 'd1.fade': 0.4, 'd1.rls': 1.8, 'd1.route': 0.35, 'd2.pitch': 32, 'd2.shape': 0.5, 'd2.spread': 0.18, 'd2.drift': 0.16, 'd2.mask': 15, 'd2.level': 0.58, 'd2.hold': 0, 'd2.fade': 0.4, 'd2.rls': 1.8, 'd2.route': 0.65, 'd3.pitch': 37, 'd3.shape': 0.5, 'd3.spread': 0.18, 'd3.drift': 0.16, 'd3.mask': 7, 'd3.level': 0.58, 'd3.hold': 0, 'd3.fade': 0.4, 'd3.rls': 1.8, 'd3.route': 0.4, 'd4.pitch': 35, 'd4.shape': 0.5, 'd4.spread': 0.18, 'd4.drift': 0.16, 'd4.mask': 15, 'd4.level': 0.58, 'd4.hold': 0, 'd4.fade': 0.4, 'd4.rls': 1.8, 'd4.route': 0.6, 'd1.t3': 12, 'd2.t3': 12, 'd3.t3': 7, 'd4.t3': 12,
    'v1.src': 1, 'v1.tune': -12, 'v1.shape': 0.5, 'v1.detune': 0.12, 'v1.sub': 0.5, 'v1.glide': 0, 'v1.attack': 0.5, 'v1.release': 2.5, 'v1.sustain': 1, 'v1.level': 0.62, 'v1.route': 0.45,
    'v2.src': 0, 'v2.tune': 24, 'v2.shape': 0.35, 'v2.detune': 0.08, 'v2.sub': 0.5, 'v2.glide': 0.14, 'v2.attack': 0.06, 'v2.release': 2, 'v2.sustain': 0.85, 'v2.level': 0.66, 'v2.route': 0.6,
    scale: 14, root: 3, 'keys.duo': 0, 'seq.on': 1, 'seq.bpm': 10.4, 'seq.len': 6, 'seq.gate': 0.94, 's1.step': 0, 's2.step': 6, 's3.step': 0, 's4.step': 6, 's5.step': 5, 's6.step': 3,
    'f1.cut': 520, 'f2.cut': 600, 'f1.res': 0.25, 'f2.res': 0.25, 'f1.drive': 0.45, 'f2.drive': 0.45, 'f.cv': 1, 'f.link': 1, 'l1.rate': 0.09, width: 1, dirt: 0.2, 'x1.type': 5, 'x1.a': 0.6, 'x1.b': 0.4, 'x1.c': 0.5, 'x1.mix': 0.25, 'x2.type': 1, 'x2.a': 0.85, 'x2.b': 0.5, 'x2.c': 0.4, 'x2.mix': 0.5 },
    cables: [['l1', 'f.cv', 0.12], ['jy', 'f.cv', 1]] },
  { name: 'Paper Harp', kind: 'play', d: 'Soft plucked strings. Play fast runs, or hold a key and turn on the arpeggio.', p: {
    'd1.level': 0, 'd2.level': 0, 'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.14, 'v2.shape': 0.05, 'v2.tune': 12, 'v1.detune': 0.03, 'v2.detune': 0, 'v1.sub': 0.3, 'v2.sub': 0, 'v1.glide': 0, 'v2.glide': 0,
    'v1.attack': 0.002, 'v2.attack': 0.002, 'v1.sustain': 0.1, 'v2.sustain': 0, 'v1.release': 2.4, 'v2.release': 1.2, 'v1.level': 1, 'v2.level': 0.8, 'f1.drive': 0.4, 'f2.drive': 0.4, scale: 4, root: 2, 'f1.cut': 1900,
    'f2.cut': 2600, 'f1.res': 0.15, 'f2.res': 0.1, 'x1.type': 5, 'x1.a': 0.42, 'x1.b': 0.4, 'x1.c': 0.6, 'x1.mix': 0.25, 'x2.type': 1, 'x2.a': 0.7, 'x2.b': 0.6, 'x2.c': 0.3, 'x2.mix': 0.35 },
    cables: [['e1', 'f1.cut', 0.35], ['l1', 'f2.cut', 0.15]] },
  { name: 'Velvet Organ', kind: 'play', d: 'A warm old organ. Hold two keys at once and it plays both.', p: {
    'd1.level': 0, 'd2.level': 0, 'v1.src': 0, 'v2.src': 0, 'v1.shape': 0.12, 'v2.shape': 0.12, 'v2.tune': 0, 'v1.detune': 0.02, 'v2.detune': 0.03, 'v1.sub': 0.65, 'v2.sub': 0.5, 'v1.glide': 0, 'v2.glide': 0, 'v1.attack': 0.02,
    'v2.attack': 0.02, 'v1.sustain': 1, 'v2.sustain': 1, 'v1.release': 0.3, 'v2.release': 0.3, 'v1.level': 0.6, 'v2.level': 0.6, scale: 1, root: 0, 'f1.cut': 1500, 'f2.cut': 1700, 'f1.res': 0.1, 'f2.res': 0.1, 'f1.drive': 0.4,
    'f2.drive': 0.4, 'x1.type': 7, 'x1.a': 0.55, 'x1.b': 0.45, 'x1.c': 1, 'x1.mix': 0.55, 'x2.type': 1, 'x2.a': 0.6, 'x2.b': 0.45, 'x2.c': 0.2, 'x2.mix': 0.3 },
    cables: [['l1', 'f1.cut', 0.1], ['l1', 'f2.cut', 0.1]] },
  { name: 'Brass Sunrise', kind: 'play', d: 'Big slow horns. Hold a key and let it open up.', p: {
    'd1.level': 0, 'd2.level': 0, 'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.5, 'v2.shape': 0.5, 'v2.tune': -12, 'v1.detune': 0.1, 'v2.detune': 0.08, 'v1.sub': 0.1, 'v2.sub': 0.2, 'v1.glide': 0.06, 'v2.glide': 0.09,
    'v1.attack': 0.45, 'v2.attack': 0.6, 'v1.sustain': 0.85, 'v2.sustain': 0.85, 'v1.release': 1, 'v2.release': 1.2, 'v1.level': 0.6, 'v2.level': 0.55, 'v1.route': 0.3, 'v2.route': 0.7, scale: 1, root: 10, 'f1.cut': 330,
    'f2.cut': 280, 'f1.res': 0.2, 'f2.res': 0.2, 'f1.drive': 0.5, 'f2.drive': 0.5, 'x1.type': 7, 'x1.a': 0.25, 'x1.b': 0.4, 'x1.c': 1, 'x1.mix': 0.3, 'x2.type': 1, 'x2.a': 0.8, 'x2.b': 0.5, 'x2.c': 0.3, 'x2.mix': 0.4 },
    cables: [['e1', 'f1.cut', 0.55], ['e2', 'f2.cut', 0.55]] },
  { name: 'Whale Song', kind: 'play', d: 'Every key slides into the next, deep under water. One key at a time, slowly.', p: {
    'd1.level': 0, 'd2.level': 0, 'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.03, 'v2.shape': 0.2, 'v1.tune': -12, 'v2.tune': 0, 'v1.detune': 0, 'v2.detune': 0.03, 'v1.sub': 0.1, 'v2.sub': 0, 'v1.glide': 0.9,
    'v2.glide': 1.3, 'v1.attack': 0.35, 'v2.attack': 0.9, 'v1.sustain': 0.9, 'v2.sustain': 0.7, 'v1.release': 3.5, 'v2.release': 4, 'v1.level': 0.62, 'v2.level': 0.35, scale: 3, root: 4, 'f1.cut': 900, 'f2.cut': 1300,
    'l2.rate': 0.35, 'l2.shape': 0, 'x1.type': 4, 'x1.a': 0.7, 'x1.b': 0.35, 'x1.c': 0.5, 'x1.mix': 0.25, 'x2.type': 3, 'x2.a': 0.7, 'x2.b': 0.45, 'x2.c': 0.2, 'x2.mix': 0.42 },
    cables: [['l2', 'f2.cut', 0.3], ['wander', 'f1.cut', 0.2]] },
  { name: 'Night Bass', kind: 'play', d: 'A tight, heavy bass. Good under drums.', p: {
    'd1.level': 0, 'd2.level': 0, 'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.5, 'v2.shape': 0.62, 'v1.tune': -12, 'v2.tune': -24, 'v1.detune': 0.04, 'v2.detune': 0, 'v1.sub': 0.5, 'v2.sub': 0.2, 'v1.glide': 0.02,
    'v2.glide': 0.02, 'v1.attack': 0.003, 'v2.attack': 0.003, 'v1.sustain': 0.55, 'v2.sustain': 0.6, 'v1.release': 0.3, 'v2.release': 0.35, 'v1.level': 0.65, 'v2.level': 0.6, scale: 3, root: 4, 'f1.cut': 260, 'f2.cut': 320,
    'f1.res': 0.4, 'f2.res': 0.35, 'f1.drive': 0.55, 'f2.drive': 0.55, width: 0.3, dirt: 0.12, 'x1.type': 4, 'x1.a': 0.4, 'x1.b': 0.3, 'x1.c': 0.3, 'x1.mix': 0.1, 'x2.type': 1, 'x2.a': 0.4, 'x2.b': 0.4, 'x2.c': 0.1, 'x2.mix': 0.12 },
    cables: [['e1', 'f1.cut', 0.5], ['e2', 'f2.cut', 0.4]] },
  { name: 'Music Box', kind: 'play', d: 'A small, slightly worn music box. Lovely high up.', p: {
    'd1.level': 0, 'd2.level': 0, 'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0, 'v2.shape': 0, 'v1.tune': 12, 'v2.tune': 24, 'v1.detune': 0, 'v2.detune': 0, 'v1.sub': 0.35, 'v2.sub': 0, 'v1.glide': 0, 'v2.glide': 0,
    'v1.attack': 0.002, 'v2.attack': 0.002, 'v1.sustain': 0.12, 'v2.sustain': 0, 'v1.release': 2.8, 'v2.release': 1.2, 'v1.level': 1, 'v2.level': 0.8, scale: 1, root: 7, 'f1.cut': 4000, 'f2.cut': 6000, 'f1.res': 0.1, 'f2.res': 0.1,
    'f1.drive': 0.45, 'f2.drive': 0.4, 'x1.type': 4, 'x1.a': 0.45, 'x1.b': 0.4, 'x1.c': 0.4, 'x1.mix': 0.3, 'x2.type': 1, 'x2.a': 0.55, 'x2.b': 0.75, 'x2.c': 0.3, 'x2.mix': 0.35 },
    cables: [['l1', 'f1.cut', 0.1]] },
  { name: 'Lone Voice', kind: 'play', d: 'One singing line with a gentle tremble. Good on top of a song or drums.', p: {
    'd1.level': 0, 'd2.level': 0, 'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.45, 'v2.shape': 0.1, 'v1.tune': 0, 'v2.tune': -12, 'v1.detune': 0, 'v2.detune': 0, 'v1.sub': 0, 'v2.sub': 0, 'v1.glide': 0.12,
    'v2.glide': 0.16, 'v1.attack': 0.14, 'v2.attack': 0.3, 'v1.sustain': 0.9, 'v2.sustain': 0.8, 'v1.release': 0.9, 'v2.release': 1.2, 'v1.level': 1, 'v2.level': 0.4, scale: 2, root: 9, 'f1.cut': 1500, 'f2.cut': 900,
    'f1.res': 0.45, 'l2.rate': 5.1, 'l2.shape': 0, 'x1.type': 4, 'x1.a': 0.55, 'x1.b': 0.35, 'x1.c': 0.25, 'x1.mix': 0.22, 'x2.type': 1, 'x2.a': 0.8, 'x2.b': 0.55, 'x2.c': 0.3, 'x2.mix': 0.4 },
    cables: [['l2', 'v1.pitch', 0.006], ['e1', 'f1.cut', 0.2]] },
  { name: 'Attic Piano', kind: 'play', d: 'An old upright through a worn-out recorder. Play gently, leave gaps.', p: {
    'd1.level': 0, 'd2.level': 0, 'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.22, 'v2.shape': 0.08, 'v1.tune': 0, 'v2.tune': 12, 'v1.detune': 0.02, 'v2.detune': 0, 'v1.sub': 0.4, 'v2.sub': 0, 'v1.glide': 0,
    'v2.glide': 0, 'v1.attack': 0.004, 'v2.attack': 0.004, 'v1.sustain': 0.16, 'v2.sustain': 0, 'v1.release': 3, 'v2.release': 1.5, 'v1.level': 1, 'v2.level': 0.75, 'f1.drive': 0.5, 'f2.drive': 0.45, scale: 2, root: 2,
    'f1.cut': 1000, 'f2.cut': 1600, 'f1.res': 0.1, 'f2.res': 0.1, 'x1.type': 12, 'x1.a': 0.72, 'x1.b': 0.7, 'x1.c': 0.06, 'x1.mix': 0.45, 'x2.type': 1, 'x2.a': 0.5, 'x2.b': 0.35, 'x2.c': 0.2, 'x2.mix': 0.3 },
    cables: [['e1', 'f1.cut', 0.35], ['wander', 'f2.cut', 0.15]] },
  { name: 'Night Drive', kind: 'self', d: 'A bass line that keeps rolling, with a lead for your keys. Add drums.', p: {
    'd1.level': 0.3, 'd2.level': 0.26, 'd1.pitch': 45, 'd2.pitch': 52, 'd1.stack': 2, 'd2.stack': 1, 'd1.route': 1, 'd2.route': 1, 'd1.shape': 0.45, 'v1.src': 1, 'v2.src': 0, 'v1.tune': -12, 'v2.tune': 12, 'v1.shape': 0.5,
    'v2.shape': 0.55, 'v1.detune': 0.05, 'v2.detune': 0.08, 'v1.sub': 0.5, 'v2.sub': 0.1, 'v1.glide': 0, 'v2.glide': 0.05, 'v1.attack': 0.003, 'v2.attack': 0.03, 'v1.sustain': 0.35, 'v1.release': 0.2, 'v2.release': 0.9,
    'v1.level': 0.75, 'v2.level': 0.85, 'v1.route': 0.05, 'v2.route': 0.75, scale: 2, root: 9, 's1.step': 0, 's2.step': 0, 's3.step': 7, 's4.step': 0, 's5.step': 0, 's6.step': 7, 's7.step': 4, 's8.step': 6, 'seq.on': 1,
    'seq.len': 8, 'seq.bpm': 220, 'seq.gate': 0.5, 'f1.cut': 460, 'f2.cut': 1500, 'f1.res': 0.4, 'f2.res': 0.2, 'f1.drive': 0.45, width: 0.6, 'l1.rate': 0.05, 'x1.type': 5, 'x1.a': 0.4, 'x1.b': 0.4, 'x1.c': 0.55, 'x1.mix': 0.22,
    'x2.type': 1, 'x2.a': 0.65, 'x2.b': 0.5, 'x2.c': 0.3, 'x2.mix': 0.25 },
    cables: [['e1', 'f1.cut', 0.45], ['l1', 'f1.cut', 0.3], ['l1', 'f2.cut', 0.2]] },
  { name: 'Clockwork Garden', kind: 'self', d: 'Two small melodies in chance order, always in tune. Leave it running.', p: {
    'd1.level': 0.36, 'd2.level': 0, 'd1.pitch': 36, 'd1.stack': 2, 'd1.shape': 0.2, 'v1.src': 1, 'v2.src': 0, 'v1.tune': 12, 'v2.tune': 12, 'v1.shape': 0.05, 'v2.shape': 0.12, 'v1.detune': 0, 'v2.detune': 0, 'v1.sub': 0.2,
    'v2.sub': 0, 'v1.glide': 0, 'v2.glide': 0, 'v1.attack': 0.002, 'v2.attack': 0.003, 'v1.sustain': 0.08, 'v2.sustain': 0.3, 'v1.release': 1.3, 'v2.release': 1.2, 'v1.level': 0.8, 'v2.level': 1, 'f1.drive': 0.4, 'f2.drive': 0.4,
    scale: 4, root: 0, 's1.step': 0, 's2.step': 4, 's3.on': 0, 's4.step': 2, 's5.step': 7, 's6.on': 0, 's7.step': 5, 's8.step': 9, 'seq.on': 1, 'seq.len': 8, 's3.step': 3, 's6.step': 1, 'seq.bpm': 190, 'seq.dir': 2, 'f1.cut': 2400,
    'f2.cut': 3000, 'f1.res': 0.15, 'f2.res': 0.15, 'x1.type': 5, 'x1.a': 0.52, 'x1.b': 0.45, 'x1.c': 0.65, 'x1.mix': 0.35, 'x2.type': 1, 'x2.a': 0.75, 'x2.b': 0.65, 'x2.c': 0.35, 'x2.mix': 0.4 },
    cables: [['wander', 'f1.cut', 0.3], ['l1', 'd1.level', 0.3]] },
  { name: 'Acid Drip', kind: 'self', d: 'A squelchy line that keeps opening and closing. Turn Brightness while it runs.', p: {
    'd1.level': 0, 'd2.level': 0, 'v1.src': 1, 'v2.src': 0, 'v1.tune': -12, 'v2.tune': 0, 'v1.shape': 0.5, 'v2.shape': 0.3, 'v1.detune': 0, 'v2.detune': 0.05, 'v1.sub': 0.1, 'v2.sub': 0.1, 'v1.glide': 0.05, 'v1.attack': 0.002,
    'v2.attack': 0.01, 'v1.sustain': 0.1, 'v2.sustain': 0.5, 'v1.release': 0.22, 'v2.release': 0.6, 'v1.level': 0.9, 'v2.level': 0.85, 'v1.route': 0.25, 'v2.route': 0.9, scale: 3, root: 9, 's1.step': 0, 's2.step': 0, 's3.step': 5,
    's4.step': 0, 's5.step': 2, 's6.step': 0, 's7.step': 5, 's8.step': 4, 'seq.on': 1, 'seq.len': 8, 'seq.bpm': 400, 'seq.gate': 0.55, 'f1.cut': 380, 'f2.cut': 1100, 'f1.res': 0.78, 'f2.res': 0.4, 'f1.drive': 0.55, dirt: 0.12,
    width: 0.4, 'l1.rate': 0.06, 'x1.type': 4, 'x1.a': 0.42, 'x1.b': 0.4, 'x1.c': 0.2, 'x1.mix': 0.2, 'x2.type': 1, 'x2.a': 0.5, 'x2.b': 0.5, 'x2.c': 0.2, 'x2.mix': 0.18 },
    cables: [['e1', 'f1.cut', 0.5], ['l1', 'f1.cut', 0.35], ['wander', 'f2.cut', 0.2]] },
  { name: 'Temple Bells', kind: 'self', d: 'Slow bells over a deep tone, in a Japanese scale. The keys play a flute.', p: {
    'd1.level': 0.32, 'd2.level': 0, 'd1.pitch': 28, 'd1.stack': 1, 'd1.shape': 0.25, 'd3.level': 0.55, 'd3.pitch': 52, 'd3.stack': 7, 'd3.shape': 0, 'd3.spread': 0.05, 'd3.drift': 0.05, 'd3.hold': 0, 'd3.fade': 0.01, 'd3.rls': 4,
    'd3.route': 0.6, 'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.03, 'v2.shape': 0, 'v1.tune': 12, 'v2.tune': 24, 'v1.detune': 0, 'v2.detune': 0, 'v1.sub': 0, 'v2.sub': 0, 'v1.attack': 0.09, 'v2.attack': 0.12,
    'v1.release': 1.4, 'v2.release': 1, 'v1.level': 1, 'v2.level': 0.35, scale: 7, root: 4, 's1.step': 0, 's2.step': 3, 's3.step': 1, 's4.step': 5, 's5.step': 4, 's6.step': 2, 'seq.on': 1, 'seq.len': 6, 'seq.bpm': 22,
    'seq.gate': 0.1, 'f1.cut': 900, 'f2.cut': 3800, 'f1.res': 0.15, 'f2.res': 0.1, 'x1.type': 4, 'x1.a': 0.75, 'x1.b': 0.35, 'x1.c': 0.3, 'x1.mix': 0.2, 'x2.type': 1, 'x2.a': 0.92, 'x2.b': 0.6, 'x2.c': 0.3, 'x2.mix': 0.5 },
    cables: [['seqgate', 'd3.gate', 1], ['seqcv', 'd3.pitch', 1], ['l1', 'f1.cut', 0.25]] },
  { name: 'Heartbeat', kind: 'self', d: 'A slow heartbeat under a warm, sad pad. Play something simple on top.', p: {
    'd1.level': 0.8, 'd1.pitch': 29, 'd1.stack': 0, 'd1.shape': 0.1, 'd1.spread': 0.03, 'd1.drift': 0.02, 'd1.hold': 0, 'd1.fade': 0.01, 'd1.rls': 0.35, 'd1.route': 0.05, 'd2.level': 0.38, 'd2.pitch': 41, 'd2.stack': 3,
    'd2.shape': 0.45, 'd2.route': 0.9, 'd3.level': 0.3, 'd3.pitch': 48, 'd3.stack': 1, 'd3.route': 0.8, 'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.15, 'v2.shape': 0.1, 'v2.tune': 12, 'v1.detune': 0.02, 'v2.detune': 0,
    'v1.sub': 0, 'v2.sub': 0, 'v1.attack': 0.02, 'v2.attack': 0.05, 'v1.release': 1.8, 'v2.release': 2, 'v1.level': 1, 'v2.level': 0.6, 'v1.route': 0.8, scale: 2, root: 5, 's1.step': 0, 's2.step': 0, 's3.on': 0, 's4.on': 0,
    's5.on': 0, 's6.on': 0, 'seq.on': 1, 'seq.len': 6, 'seq.bpm': 210, 'seq.gate': 0.3, 'f1.cut': 420, 'f2.cut': 760, 'f1.res': 0.2, 'f2.res': 0.2, 'f1.drive': 0.45, 'l2.rate': 0.07, 'l2.shape': 0, 'x1.type': 7, 'x1.a': 0.2,
    'x1.b': 0.5, 'x1.c': 1, 'x1.mix': 0.3, 'x2.type': 1, 'x2.a': 0.8, 'x2.b': 0.45, 'x2.c': 0.3, 'x2.mix': 0.35 },
    cables: [['seqgate', 'd1.gate', 1], ['l2', 'f2.cut', 0.35]] },
  { name: 'Northern Lights', kind: 'self', d: 'High curtains of sound fading in and out, with single notes falling through.', p: {
    'd1.pitch': 41, 'd2.pitch': 48, 'd3.pitch': 57, 'd4.pitch': 64, 'd1.stack': 2, 'd2.stack': 1, 'd3.stack': 1, 'd4.stack': 0, 'd1.shape': 0.2, 'd2.shape': 0.15, 'd3.shape': 0.05, 'd4.shape': 0, 'd1.level': 0.34, 'd2.level': 0.34,
    'd3.level': 0.35, 'd4.level': 0.3, 'd1.spread': 0.3, 'd2.spread': 0.3, 'v1.src': 1, 'v2.src': 0, 'v1.tune': 24, 'v2.tune': 12, 'v1.shape': 0, 'v2.shape': 0.15, 'v1.detune': 0, 'v2.detune': 0.02, 'v1.sub': 0, 'v2.sub': 0,
    'v1.attack': 0.01, 'v2.attack': 0.4, 'v1.sustain': 0, 'v1.release': 2.5, 'v2.release': 3, 'v1.level': 0.7, 'v2.level': 1, scale: 13, root: 5, 's1.step': 4, 's2.step': 0, 's3.step': 2, 's4.step': 6, 's5.on': 0, 's6.step': 1,
    's7.step': 4, 's8.step': 7, 'seq.on': 1, 'seq.len': 8, 'seq.bpm': 34, 'seq.dir': 2, 'f1.cut': 1300, 'f2.cut': 2300, 'f1.res': 0.15, 'f2.res': 0.15, 'f1.drive': 0.1, 'f2.drive': 0.1, 'l1.rate': 0.07, 'l2.rate': 0.11,
    'l2.shape': 0, 'x1.type': 7, 'x1.a': 0.2, 'x1.b': 0.5, 'x1.c': 1, 'x1.mix': 0.35, 'x2.type': 2, 'x2.a': 0.75, 'x2.b': 0.55, 'x2.c': 0.45, 'x2.mix': 0.5 },
    cables: [['l1', 'd2.level', 0.5], ['l1', 'd3.level', -0.5], ['l2', 'd4.level', 0.5], ['wander', 'f2.cut', 0.35]] },
  { name: 'Falling Stars', kind: 'self', d: 'Notes tumble down and break into sparkles. Slow it down with the sequencer’s Tempo.', p: {
    'd1.level': 0.3, 'd2.level': 0, 'd1.pitch': 38, 'd1.stack': 2, 'd1.shape': 0.3, 'v1.src': 1, 'v2.src': 0, 'v1.tune': 12, 'v2.tune': 0, 'v1.shape': 0.18, 'v2.shape': 0.25, 'v1.detune': 0.02, 'v2.detune': 0.05, 'v1.sub': 0,
    'v2.sub': 0.2, 'v1.attack': 0.002, 'v2.attack': 0.2, 'v1.sustain': 0.1, 'v1.release': 1, 'v2.release': 2, 'v1.level': 1, 'v2.level': 0.7, 'f1.drive': 0.4, 'f2.drive': 0.4, scale: 5, root: 2, 's1.step': 14, 's2.step': 11,
    's3.step': 9, 's4.step': 7, 's5.step': 4, 's6.step': 2, 's7.step': 0, 's8.on': 0, 'seq.on': 1, 'seq.len': 8, 'seq.bpm': 120, 'f1.cut': 1900, 'f2.cut': 2400, 'f1.res': 0.2, 'f2.res': 0.2, 'x1.type': 9, 'x1.a': 0.35, 'x1.b': 0.7,
    'x1.c': 0.75, 'x1.mix': 0.55, 'x2.type': 1, 'x2.a': 0.85, 'x2.b': 0.65, 'x2.c': 0.35, 'x2.mix': 0.45 },
    cables: [['l1', 'f1.cut', 0.3], ['wander', 'x1.b', 0.3]] },
  { name: 'Between the Notes', kind: 'self', d: 'Nineteen notes to the octave instead of twelve: pitches a piano doesn’t have.', p: {
    'd1.level': 0.35, 'd2.level': 0, 'd1.pitch': 36, 'd1.stack': 1, 'd1.shape': 0.3, 'v1.src': 1, 'v2.src': 0, 'v1.tune': 0, 'v2.tune': 0, 'v1.shape': 0.15, 'v2.shape': 0.4, 'v1.detune': 0.02, 'v2.detune': 0.03, 'v1.sub': 0.3,
    'v2.sub': 0.1, 'v1.glide': 0.03, 'v1.attack': 0.03, 'v2.attack': 0.1, 'v1.sustain': 0.6, 'v1.release': 1.2, 'v2.release': 1.5, 'v1.level': 0.62, 'v2.level': 0.95, scale: 11, root: 0, 's1.step': 0, 's2.step': 6, 's3.step': 11,
    's4.step': 14, 's5.step': 11, 's6.step': 8, 's7.step': 5, 's8.step': -3, 'seq.on': 1, 'seq.len': 8, 'seq.bpm': 62, 'seq.gate': 0.75, 'f1.cut': 1300, 'f2.cut': 1700, 'f1.res': 0.2, 'f2.res': 0.2, 'x1.type': 8, 'x1.a': 0.2,
    'x1.b': 0.55, 'x1.c': 0.4, 'x1.mix': 0.4, 'x2.type': 1, 'x2.a': 0.75, 'x2.b': 0.55, 'x2.c': 0.3, 'x2.mix': 0.4 },
    cables: [['e1', 'f1.cut', 0.25], ['l1', 'f2.cut', 0.2]] },
  { name: 'Golden Hour', kind: 'drone', d: 'A wide, sunny chord that breathes. The keys all fit.', p: {
    'd1.pitch': 36, 'd2.pitch': 43, 'd3.pitch': 52, 'd4.pitch': 60, 'd1.stack': 2, 'd2.stack': 1, 'd3.stack': 0, 'd4.stack': 1, 'd1.level': 0.5, 'd2.level': 0.42, 'd3.level': 0.42, 'd4.level': 0.3, 'd1.shape': 0.45,
    'd2.shape': 0.45, 'd3.shape': 0.4, 'd4.shape': 0.35, 'd1.spread': 0.3, 'd2.spread': 0.3, 'd3.spread': 0.35, 'd4.spread': 0.3, 'v1.src': 0, 'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.35, 'v2.shape': 0.2, 'v1.tune': 12,
    'v2.tune': 0, 'v1.attack': 0.08, 'v2.attack': 0.2, 'v1.release': 1.8, 'v2.release': 2, 'v1.level': 0.75, 'v2.level': 0.4, 'v1.detune': 0.06, 'v2.detune': 0.05, scale: 4, root: 0, 'f1.cut': 900, 'f2.cut': 1300, 'f1.res': 0.15,
    'f2.res': 0.15, 'l1.rate': 0.06, 'l2.rate': 0.09, 'l2.shape': 0, width: 0.9, 'x1.type': 7, 'x1.a': 0.3, 'x1.b': 0.55, 'x1.c': 1, 'x1.mix': 0.5, 'x2.type': 1, 'x2.a': 0.8, 'x2.b': 0.6, 'x2.c': 0.3, 'x2.mix': 0.4 },
    cables: [['l1', 'f1.cut', 0.3], ['l2', 'f2.cut', 0.3], ['l2', 'd4.level', 0.35]] },
  { name: 'Storm at Sea', kind: 'drone', d: 'Wind and waves made of hiss, over something very low. No notes needed.', p: {
    'd1.level': 0.22, 'd2.level': 0, 'd1.pitch': 24, 'd1.stack': 1, 'd1.shape': 0.5, 'd1.spread': 0.35, 'd1.drift': 0.5, 'd1.route': 0.5, 'd5.level': 0.4, 'd6.level': 0.4, 'd5.pitch': 24, 'd6.pitch': 19, 'd5.ratio': 1.01,
    'd6.ratio': 1.5, 'd5.cross': 0.1, 'd6.cross': 0.1, 'd5.mode': 4, 'd6.mode': 4, 'd5.tone': 0.6, 'd6.tone': 0.6, 'd5.noise': 1, 'd6.noise': 1, 'd5.route': 0, 'd6.route': 1, 'v1.src': 0, 'v2.src': 0, 'v1.shape': 0.05,
    'v1.attack': 0.6, 'v2.attack': 1, 'v1.release': 4, 'v2.release': 4, 'v1.level': 1, 'v2.level': 0.9, 'v1.tune': 12, 'v2.tune': 0, scale: 3, root: 0, 'f1.cut': 1000, 'f2.cut': 1600, 'f1.res': 0.45, 'f2.res': 0.45,
    'l1.rate': 0.07, 'l2.rate': 0.11, 'l2.shape': 0, width: 1, 'x1.type': 8, 'x1.a': 0.1, 'x1.b': 0.6, 'x1.c': 0.3, 'x1.mix': 0.25, 'x2.type': 3, 'x2.a': 0.8, 'x2.b': 0.4, 'x2.c': 0.3, 'x2.mix': 0.35 },
    cables: [['l1', 'f1.cut', 0.4], ['l2', 'f2.cut', 0.45], ['wander', 'f1.cut', 0.3], ['l1', 'd5.level', 0.5], ['l2', 'd6.level', 0.5]] },
  { name: 'Foghorn', kind: 'drone', d: 'Two far-off horns taking turns in the fog. The keys add a third.', p: {
    'd1.level': 0.66, 'd2.level': 0.62, 'd1.pitch': 34, 'd2.pitch': 41, 'd1.stack': 0, 'd2.stack': 0, 'd1.mask': 7, 'd2.mask': 7, 'd1.shape': 0.55, 'd2.shape': 0.5, 'd1.spread': 0.12, 'd2.spread': 0.12, 'd1.hold': 0, 'd2.hold': 0,
    'd1.fade': 0.5, 'd2.fade': 0.7, 'd1.rls': 1.6, 'd2.rls': 2, 'd1.route': 0.25, 'd2.route': 0.8, 'd5.level': 0.22, 'd5.noise': 0.7, 'd5.pitch': 22, 'd5.mode': 4, 'd5.ratio': 1, 'd5.cross': 0, 'd5.route': 0.5, 'v1.src': 0,
    'v2.src': 0, 'keys.duo': 0, 'v1.shape': 0.5, 'v2.shape': 0.3, 'v1.tune': -12, 'v2.tune': 0, 'v1.attack': 0.5, 'v2.attack': 0.8, 'v1.release': 2, 'v2.release': 2.5, 'v1.level': 0.9, 'v2.level': 0.6, scale: 3, root: 10,
    'f1.cut': 380, 'f2.cut': 460, 'f1.res': 0.35, 'f2.res': 0.35, 'l1.rate': 0.13, 'l1.shape': 4, 'l2.rate': 0.085, 'l2.shape': 4, 'x1.type': 4, 'x1.a': 0.8, 'x1.b': 0.4, 'x1.c': 0.4, 'x1.mix': 0.25, 'x2.type': 3, 'x2.a': 0.9,
    'x2.b': 0.4, 'x2.c': 0.25, 'x2.mix': 0.5 },
    cables: [['l1', 'd1.gate', 1], ['l2', 'd2.gate', 1], ['wander', 'f1.cut', 0.15], ['wander', 'f2.cut', 0.15]] },
];
