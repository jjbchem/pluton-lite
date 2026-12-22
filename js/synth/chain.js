// The pedal's chain: up to MAXFX Tidepool effects (pedal.js), one after another in any order, each with its own settings. It looks like one
// Pedal to the engine. One effect alone sounds exactly as a single Pedal does. The looper sits after the last one.
import { Pedal, soft } from './pedal.js';
import { cleanPedal, cleanChain, SAVED } from './pedal_menu.js';

const ease = (x) => (x > 2 ? 2 + Math.tanh(x - 2) : x < -2 ? -2 + Math.tanh(x + 2) : x);   // from one effect to the next, so a very hot sound can't pile up

export class Chain {
  constructor(sr) { this.sr = sr; this.u = []; this.o = cleanPedal({}); this.chain = cleanChain(null); this.order = []; this.next = null; this.s = 1; this.l = this.r = 0; this.pin = this.pout = 1e-9; this.h = new Float64Array(4); this.g = this.gT = 1; this.pre = this.preT = 0; this.unit(0); this.set({}); }
  unit(i) { if (!this.u[i]) { const p = this.u[i] = new Pedal(this.sr); p.linked = true; p.seed += i * 77777; } return this.u[i]; }   // made when first needed
  busy(i) { const p = this.u[i]; return !!p && (p.tail > 0 || p.live > 0); }
  get lp() { return this.u[0].lp; }
  get bad() { return this.u.reduce((a, p) => a + (p && p.bad || 0), 0); }
  loop(cmd, v) { if (cmd === 'pre') this.preT = v ? 1 : 0; else this.u[0].loop(cmd, v); }   // pre: the looper sits before the effects, so they change the loop too

  set(o) {   // { chain: [{ id, on, ...settings }] } for the effects, the rest are switches for the whole pedal. Settings without a chain go to the first effect
    const o2 = this.o = cleanPedal({ ...this.o, ...o }); if (o.chain) this.chain = cleanChain(o.chain); else if (SAVED.some((k) => k in o)) { const c = { ...this.chain[0] }; for (const k of SAVED) if (k in o) c[k] = o2[k]; this.chain = cleanChain([c, ...this.chain.slice(1)]); }
    const want = this.chain.map((c) => c.id), old = this.next || this.order, res = [...want], busy = new Set(old.filter((i) => this.busy(i))), first = this.chain.find((c) => c.on), { on, match, follow, drums, tempo, only, trails } = o2;
    old.forEach((id, i) => { if (want.includes(id) || !busy.has(id)) return; let at = 0; for (let j = i - 1; j >= 0 && !at; j--) at = res.indexOf(old[j]) + 1; res.splice(at, 0, id); });   // one just taken out rings on where it was
    for (const c of this.chain) this.unit(c.id).set({ ...c, match, follow, drums, tempo, only, trails, on: on && c.on ? 1 : 0, hold: o2.hold && c === first ? 1 : 0 }); this.u.forEach((p, i) => { if (p && !want.includes(i)) p.set({ on: 0, hold: 0 }); });
    const loud = (a) => a.filter((i) => busy.has(i)).join(); if (this.next || loud(this.order) !== loud(res)) this.next = res; else this.order = res;   // only a change you could hear needs the fade
  }
  block(n, c) {
    this.u.forEach((p, i) => { if (p && (i === 0 || this.order.includes(i) || this.next && this.next.includes(i))) p.block(n, c); });
    const many = this.o.on && this.o.match && this.chain.filter((x) => x.on).length > 1 && this.chain.every((x) => x.gain === 0.5); this.gT = !many ? 1 : this.pin > 3e-7 && this.pin > this.pout * 0.04 ? Math.min(1.4, Math.max(0.3, Math.sqrt(this.pin / (this.pout + 1e-9)))) : this.gT;   // small differences add up along a chain: keep the whole of it as loud as what came in
    if (!this.next && this.order.length > this.chain.length) this.order = this.order.filter((i) => this.busy(i) || this.chain.some((x) => x.id === i));
  }
  run(l, r) {
    if (this.next) { this.s -= 40 / this.sr; if (this.s <= 0) { this.s = 0; this.order = this.next; this.next = null; } } else if (this.s < 1) this.s = Math.min(1, this.s + 40 / this.sr);   // a new order: 25 ms down, swap, 25 ms up
    const t = this.u[0].lp; if (this.pre !== this.preT) { this.pre += (this.preT - this.pre) * 0.001; if (Math.abs(this.preT - this.pre) < 1e-3) this.pre = this.preT; }
    if (this.preT && t.state) this.u[0].looper(l, r); if (this.pre && t.state) { l += t.l * this.pre; r += t.r * this.pre; }
    let a = l, b = r; const s = this.s, q = this.order, h = this.u[0]; if (s === 1) for (let i = 0; i < q.length; i++) { const p = this.u[q[i]]; if (i) { a = ease(a); b = ease(b); } p.run(a, b); a = p.l; b = p.r; }
    else { for (let i = 0; i < q.length; i++) { const p = this.u[q[i]]; if (i) { a = ease(a); b = ease(b); } p.run(a * s, b * s); a = p.l; b = p.r; } a = a * s + l * (1 - s); b = b * s + r * (1 - s); }
    if (q.length > 1 || this.g !== 1) {
      const z = this.h; z[0] += (l - z[0]) * 0.017; z[1] += (r - z[1]) * 0.017; z[2] += (a - z[2]) * 0.017; z[3] += (b - z[3]) * 0.017; this.pin += ((l - z[0]) ** 2 + (r - z[1]) ** 2 - this.pin) * 1.6e-5; this.pout += ((a - z[2]) ** 2 + (b - z[3]) ** 2 - this.pout) * 1.6e-5;
      this.g += (this.gT - this.g) * (this.gT < this.g ? 6e-5 : 2e-5); if (this.gT === 1 && Math.abs(this.g - 1) < 1e-4) this.g = 1; a *= this.g; b *= this.g;
    }
    if (t.state) { if (!this.preT) h.looper(a, b); a += t.l * (1 - this.pre); b += t.r * (1 - this.pre); } this.l = soft(a); this.r = soft(b); if (!Number.isFinite(this.l + this.r)) { this.l = l; this.r = r; this.h.fill(0); this.pin = this.pout = 1e-9; this.g = 1; }
  }
  read() {   // what it hears comes from the first in line; each piece says which effect it belongs to
    const m = this.u[this.order[0]].read(), t = this.u[0].read(), near = []; for (const i of this.order) for (const x of i === 0 ? t.near : this.u[i].read().near) if (near.length < 200) near.push([...x, i]);
    return { ...m, near, loop: t.loop, at: t.at, len: t.len, layer: t.layer };
  }
}
