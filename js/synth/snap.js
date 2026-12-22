// Snap to beat (quantize): what you play waits for the next point on the beat, so it always lands in time. Pure JS; worklet.js runs it
// with the same clock as the metronome. Pressed a touch late = plays at once. Let go early = still plays, for as long as you held it.
export class Snap {
  constructor(sr, engine) { this.sr = sr; this.e = engine; this.grid = 0; this.now = 0; this.clear(); this.k = null; this.played = []; }
  set(grid) { this.grid = [1, 2, 4].includes(grid) ? grid : 0; if (!this.grid) this.flush(); }   // points in a beat, 0 = off
  clear() { this.wait = []; this.ends = []; this.live = new Map(); }
  flush() { this.wait.splice(0).forEach((x) => this.play(x, 0)); this.ends.splice(0).forEach((x) => this.e.keyOff(x.id)); this.live.clear(); }
  on(id, note, only) { if (!this.grid) { this.e.keyOn(id, note, only); return; } this.wait = this.wait.filter((x) => x.id !== id); this.wait.push({ id, note, only, at: this.now, fresh: true, held: 0 }); }
  hit(i, vel) { if (!this.grid) { this.e.kit.hit(i, vel); return; } if (!this.wait.some((x) => x.i === i)) this.wait.push({ i, vel, at: this.now, fresh: true }); }
  act(name, fn) { if (!this.grid) { fn(); return; } this.wait = this.wait.filter((x) => x.name !== name); this.wait.push({ name, fn, at: this.now, fresh: true }); }   // anything else that should land on the beat
  off(id) {
    const w = this.wait.find((x) => x.id === id); if (w) { w.held = Math.max(1, this.now - w.at); return; }
    const n = this.live.get(id); this.live.delete(id); if (n) { const end = n.from + Math.min(this.now - n.at, n.step); if (end > this.now) { this.ends.push({ id, at: end }); return; } } this.e.keyOff(id);
  }
  play(x, step, pos = 0) {
    if (x.fn) { x.fn(); return; }
    if (x.i !== undefined) { this.e.kit.hit(x.i, x.vel, pos); return; }
    this.ends = this.ends.filter((q) => q.id !== x.id); this.e.keyOn(x.id, x.note, x.only); this.played.push(x.id);
    if (x.held) this.ends.push({ id: x.id, at: this.now + Math.max(this.sr * 0.12, Math.min(x.held, step)) }); else this.live.set(x.id, { at: x.at, from: this.now, step });
  }
  block(n, c) {   // c = the clock at the end of this block, or null when nothing keeps time
    if (this.ends.length) this.ends = this.ends.filter((x) => { if (x.at > this.now) return true; this.e.keyOff(x.id); return false; });
    if (this.grid) {
      if (!c) { this.k = null; if (this.wait.length) this.wait.splice(0).forEach((x) => this.play(x, this.sr * 0.2)); }
      else {
        const p = c.phase * this.grid, k = Math.floor(p), step = c.beat / this.grid, into = (p - k) * step, there = this.k !== null && k !== this.k; this.k = k;
        if (this.wait.length) { const go = this.wait.filter((x) => there || x.fresh && into < Math.min(this.sr * 0.07, step * 0.3)); this.wait = this.wait.filter((x) => !go.includes(x)); this.wait.forEach((x) => { x.fresh = false; }); go.forEach((x) => this.play(x, step, there ? Math.max(0, Math.min(n - 1, Math.round(n - into))) : 0)); }
      }
    }
    this.now += n;
  }
}
