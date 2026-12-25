// The arpeggiator: hold some keys and it plays them one at a time, in time with the beat. It can also run a pattern of up to 16 steps, moved to
// the key you hold. Pure JS; worklet.js runs it on the metronome's clock, or on whatever is plugged into the arpeggio clock socket.
import { SCALES, INDEX, IN_INDEX, stepToNote } from './spec.js';

export const ARPS = [['Off', 'Keys play as you press them'], ['Up', 'Low to high'], ['Down', 'High to low'], ['Up and down', 'There and back'], ['Random', 'Any of them'], ['As played', 'In the order you pressed them']];   // new entries at the END
export const PATTERN = 16;
export const cleanSeq = (q) => ({ len: Math.min(PATTERN, Math.max(2, Math.round(Number(q && q.len)) || 8)), dir: [0, 1, 2, 3].includes(q && q.dir) ? q.dir : 0, free: q && q.free ? 1 : 0, st: Array.from({ length: PATTERN }, (_, i) => { const x = q && Array.isArray(q.st) && q.st[i]; return Array.isArray(x) ? [x[0] ? 1 : 0, Math.min(14, Math.max(-14, Math.round(Number(x[1])) || 0))] : [1, 0]; }) });
export function shift(scale, root, note, by) {   // a note, some steps of the scale away
  const c = SCALES[scale][1], n = c.length, x = (note - 48 - root) * 100, o = Math.floor(x / 1200), r = x - o * 1200; let j = 0; for (let i = 1; i < n; i++) if (Math.abs(c[i] - r) < Math.abs(c[j] - r)) j = i;
  return by ? stepToNote(scale, root, o * n + j + by) : note;
}
export class Arp {
  constructor(engine) { this.e = engine; this.mode = 0; this.rate = 2; this.hold = 0; this.vary = 0; this.by = 12; this.seq = null; this.held = new Map(); this.down = new Set(); this.k = null; this.i = -1; this.on = null; this.left = 0; this.seed = 24036583; this.last = null; this.at = -1; }
  get live() { return !!(this.mode || this.seq); }
  rnd() { let s = this.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.seed = s; return (s >>> 0) / 4294967296; }
  set(o) {   // rate = notes in a beat, vary = how many times it goes round again, each time moved up by `by` semitones, seq = the pattern or null
    if (Number.isInteger(o.mode)) this.mode = ARPS[o.mode] ? o.mode : 0; if ([0.5, 1, 2, 4, 8].includes(o.rate)) this.rate = o.rate; if ('vary' in o) this.vary = Math.min(3, Math.max(0, o.vary | 0)); if ('by' in o) this.by = Math.min(12, Math.max(1, o.by | 0));
    if ('hold' in o) { this.hold = o.hold ? 1 : 0; if (!this.hold) { for (const id of [...this.held.keys()]) if (!this.down.has(id)) this.held.delete(id); if (!this.held.size) { this.stop(); this.i = -1; } } }
    if ('seq' in o) { const was = !!this.seq; this.seq = o.seq ? cleanSeq(o.seq) : null; if (was !== !!this.seq) this.stop(); } if (!this.live) this.clear();
  }
  clear() { this.held.clear(); this.down.clear(); this.stop(); this.k = null; this.i = -1; this.last = null; this.at = -1; }
  stop() { if (this.on) { this.e.keyOff(this.on); this.on = null; } }
  press(id, note, only) { if (this.hold && !this.down.size) this.held.clear(); this.down.add(id); this.held.delete(id); this.held.set(id, { note, only }); this.last = { note, only }; }
  lift(id) { this.down.delete(id); if (this.hold) return; this.held.delete(id); if (!this.held.size && !(this.seq && this.seq.free)) { this.stop(); this.i = -1; } }
  block(n, c) {   // c = the clock at the end of this block
    const free = this.seq && this.seq.free && this.last; if (!this.live || !this.held.size && !free) return; if (this.on && (this.left -= n) <= 0) this.stop();
    const e = this.e, ext = e.patched && e.patched[IN_INDEX['kb.clk']]; this.wait = (this.wait || 0) + n; if (e.kr !== undefined && e.kr !== this.r0) { this.r0 = e.kr; this.i = -1; }
    if (!c && !ext) return; const k = ext ? e.kc : Math.floor(c.phase * this.rate), go = this.k === null && !ext || k !== this.k; this.k = k; if (!go) return;
    const len = ext ? Math.min(this.wait, 1.5 * 48000) : c.beat / this.rate; this.wait = 0; this.i++; this.stop();
    if (this.seq) {
      const q = this.seq, m = q.len, j = q.dir === 1 ? m - 1 - this.i % m : q.dir === 2 ? ((t) => (t < m ? t : 2 * m - 2 - t))(this.i % (2 * m - 2)) : q.dir === 3 ? Math.floor(this.rnd() * m) : this.i % m, [g, by] = q.st[j], a = [...this.held.values()].pop() || this.last; this.at = j;
      if (g) { this.on = 'arp'; e.keyOn('arp', shift(e.want[INDEX.scale], e.want[INDEX.root], a.note, by), a.only); this.left = len * 0.7; } return;
    }
    const all = [...this.held.values()], a = this.mode === 5 ? all : all.sort((x, y) => x.note - y.note), m = a.length, round = this.mode === 3 && m > 1 ? 2 * m - 2 : m;
    const j = this.mode === 2 ? m - 1 - this.i % m : this.mode === 3 && m > 1 ? ((t) => (t < m ? t : 2 * m - 2 - t))(this.i % (2 * m - 2)) : this.mode === 4 ? Math.floor(this.rnd() * m) : this.i % m;
    this.on = 'arp'; e.keyOn('arp', a[j].note + (this.vary ? Math.floor(this.i / round) % (this.vary + 1) * this.by : 0), a[j].only); this.left = len * 0.7;
  }
}
