// The arpeggiator: hold some keys and it plays them one at a time, in time with the beat. Pure JS; worklet.js runs it on the metronome's clock.
export const ARPS = [['Off', 'Keys play as you press them'], ['Up', 'Low to high'], ['Down', 'High to low'], ['Up and down', 'There and back'], ['Random', 'Any of them'], ['As played', 'In the order you pressed them']];   // new entries at the END
export class Arp {
  constructor(engine) { this.e = engine; this.mode = 0; this.rate = 2; this.held = new Map(); this.k = null; this.i = -1; this.on = null; this.left = 0; this.seed = 24036583; }
  rnd() { let s = this.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.seed = s; return (s >>> 0) / 4294967296; }
  set(o) { if (Number.isInteger(o.mode)) this.mode = ARPS[o.mode] ? o.mode : 0; if ([1, 2, 4].includes(o.rate)) this.rate = o.rate; if (!this.mode) this.clear(); }   // rate = notes in a beat
  clear() { this.held.clear(); this.stop(); this.k = null; this.i = -1; }
  stop() { if (this.on) { this.e.keyOff(this.on); this.on = null; } }
  press(id, note, only) { this.held.set(id, { note, only }); }
  lift(id) { this.held.delete(id); if (!this.held.size) { this.stop(); this.i = -1; } }
  block(n, c) {   // c = the clock at the end of this block
    if (!this.mode || !this.held.size) return; if (this.on && (this.left -= n) <= 0) this.stop(); if (!c) return;
    const k = Math.floor(c.phase * this.rate), go = this.k === null || k !== this.k; this.k = k; if (!go) return;
    const all = [...this.held.values()], a = this.mode === 5 ? all : all.sort((x, y) => x.note - y.note), m = a.length; this.i++;
    const j = this.mode === 2 ? m - 1 - this.i % m : this.mode === 3 && m > 1 ? ((t) => (t < m ? t : 2 * m - 2 - t))(this.i % (2 * m - 2)) : this.mode === 4 ? Math.floor(this.rnd() * m) : this.i % m;
    this.stop(); this.on = 'arp'; this.e.keyOn('arp', a[j].note, a[j].only); this.left = c.beat / this.rate * 0.7;
  }
}
