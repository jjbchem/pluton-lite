// The metronome: finds the beat, whoever is keeping it, says when each one lands, and can click. Pure JS, no browser parts (worklet.js runs it).
import { INDEX } from './spec.js';

export function clock(song, drums, engine) {   // where we are in the bar: the song's, the drums' or the step sequencer's. null = nobody is keeping time
  const s = song, d = drums, q = engine.seq, sr = engine.sr;
  if (s) return s.i >= 0 && s.nextBar ? { src: 'song', beat: s.beat, phase: (s.t - s.nextBar + s.bar) / s.beat, energy: s.energy, kind: s.sec.kind } : null;
  if (d && d.o.on && d.at !== null) return { src: 'drums', beat: d.bar / 4, phase: (d.now - d.at) / (d.bar / 4) };
  return q.run ? { src: 'seq', beat: 60 / engine.want[INDEX['seq.bpm']] * sr, phase: q.i + q.t } : null;
}

export class Metro {
  constructor(sr) { this.sr = sr; this.sound = 0; this.tempo = 66; this.ph = 0; this.k = -1; this.was = 0; this.n = 3; this.since = 1e9; this.src = ''; this.wait = -1; this.t = 1e9; this.hi = false; }
  set(o) { if ('sound' in o) this.sound = o.sound ? 1 : 0; if (Number.isFinite(o.tempo)) this.tempo = Math.min(140, Math.max(40, o.tempo)); }
  free(n) { const beat = 60 / this.tempo * this.sr; if (this.src !== 'free') this.ph = 0; else this.ph = (this.ph + n / beat) % 4; return { src: 'free', beat, phase: this.ph }; }   // its own time, when nobody else is keeping it
  block(n, c) {   // returns { n: 0-3, pos: samples into this block, beat, src } when a beat lands, else null
    if (!c) { this.src = ''; return null; }
    const seq = c.src === 'seq', whole = Math.floor(c.phase), k = seq ? whole : ((whole % 4) + 4) % 4, fresh = c.src !== this.src; this.since += n;   // the end of a bar and the start of the next are the same beat
    const hit = fresh || k !== this.k || seq && c.phase < this.was - 0.5, soon = !fresh && this.since < c.beat * 0.3; if (fresh) { this.src = c.src; this.n = seq ? 3 : this.n; }
    this.was = c.phase; this.k = k; if (soon || !hit) return null;
    const late = (c.phase - whole) * c.beat; if (fresh && late > c.beat * 0.1) { if (!seq) this.n = k; return null; }   // joined between beats: wait for the next
    this.since = late; this.n = seq ? (this.n + 1) % 4 : k; const pos = Math.max(0, Math.min(n - 1, Math.round(n - late))); if (this.sound) { this.wait = pos; this.hi = this.n === 0; }
    return { n: this.n, pos, beat: c.beat, src: c.src };
  }
  add(L, R, vol) {   // the click goes on last, so it's never in a recording. It follows Volume
    if (this.wait < 0 && this.t > this.sr * 0.09) return; const f = (this.hi ? 1760 : 1175) * 2 * Math.PI / this.sr, len = this.sr * 0.09, g = Math.min(1, vol) * (this.hi ? 0.62 : 0.46);
    for (let i = 0; i < L.length; i++) { if (this.wait >= 0 && this.wait-- === 0) this.t = 0; if (this.t > len) continue; const t = this.t++, y = g * Math.min(1, t / (this.sr * 0.0008)) * Math.exp(-t / (this.sr * 0.014)) * (Math.sin(f * t) + 0.35 * Math.sin(2.76 * f * t)), l = L[i] + y, r = R[i] + y; L[i] = l > 0.97 ? 0.97 : l < -0.97 ? -0.97 : l; if (R !== L) R[i] = r > 0.97 ? 0.97 : r < -0.97 ? -0.97 : r; }
  }
}
