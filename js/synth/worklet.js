// The audio thread: runs the engine, answers the page, and keeps a recording when asked.
import { Engine } from './engine.js';
import { Song } from './song.js';
import { Kit, Drummer } from './drums.js';
import { Chain } from './chain.js';
import { Metro, clock } from './metro.js';
import { Snap } from './snap.js';
import { Chords } from './chords.js';
import { Pan } from './pan.js';
import { Ambient } from './ambient.js';
import { Arp } from './arp.js';
import { Mod } from './modular.js';
import { INDEX } from './spec.js';

class Charon extends AudioWorkletProcessor {
  constructor(opts) {
    super();
    this.e = new Engine(sampleRate); this.t = 0; this.scope = new Float32Array(512); this.si = 0; this.rec = null; this.song = null; this.fade = 0; this.beat = 0; this.pcm = new Float32Array(1024); this.pn = 0; this.metro = new Metro(sampleRate); this.snap = new Snap(sampleRate, this.e); this.ch = new Chords(sampleRate); this.arp = new Arp(this.e); this.onn = { drone: 1, mod: 0, pan: 1 };
    const to = { keyOn: (id, note) => this.e.mod.press(id, note), keyOff: (id) => this.e.mod.lift(id) }; this.snap2 = new Snap(sampleRate, to); this.arp2 = new Arp(to);   // the keys while the Modular tab is open
    this.port.onmessage = ({ data: d }) => {
      const e = this.e;
      if (d.set) for (const k in d.set) { e.set(k, d.set[k], d.now); if (this.song && k !== 'volume') this.song.touch(k); }
      if (d.cables) e.patch(d.cables);
      if (d.light) e.press(d.light[0], d.light[1]);
      if ('snap' in d) { this.snap.set(d.snap); this.snap2.set(d.snap); }
      if (d.nx) this.modular(d.nx);
      if (d.play) this.play(d.play);
      if (d.chordset) this.ch.set(d.chordset);
      if ('chord' in d && !this.song) { const c = d.chord; this.snap.act('chord', () => { if (this.song) return; this.ch.root = this.e.want[INDEX.root]; this.ch.play(c); if (c) this.e.chords = this.ch; }); }   // a Song has its own
      if (d.arp) { this.arp.set(d.arp); this.arp2.set(d.arp); }
      if (d.on) { if (this.arp.live && !d.on[3]) this.arp.press(...d.on); else this.snap.on(...d.on); }
      if ('off' in d) { if (this.arp.held.has(d.off)) this.arp.lift(d.off); this.snap.off(d.off); }
      if (d.gate) e.gate(d.gate[0], d.gate[1]);
      if ('tc' in d) { e.tc = d.tc; if (!d.tc) e.vibA = 0; }
      if (d.knock) e.knock(d.knock[0], d.knock[1]);
      if ('vib' in d) e.vibT = d.vib;
      if ('fxReset' in d && e.slot[d.fxReset]) e.slot[d.fxReset].reset = true;
      if (d.free && this.song) for (const k of d.free) this.song.mine.delete(k);   // Reset gives a knob back to the song
      if ('touch' in d) e.touch = d.touch;
      if (d.quiet) { if (e.mod) { this.snap2.clear(); this.arp2.clear(); e.mod.calm(); } this.snap.clear(); this.arp.clear(); this.ch.play(null); e.allOff(); }
      if (d.song) { this.ch.play(null); this.fade = 0; this.over = false; if (this.dr) this.dr.set({}); this.song = new Song(e, d.song); }
      if (d.song === null && this.song) { this.song = null; this.snap.clear(); e.allOff(); e.trimT = 0; this.fade = sampleRate * 1.6; }   // fade out, then say so
      if (d.cut) { this.song = null; this.fade = 0; e.ears = null; e.hand = null; e.band = null; this.snap.clear(); e.allOff(); e.trimT = 1; }
      if (d.steer && this.song) this.song.steer(d.steer);
      if (d.feel && this.song) { this.song.wild = d.feel[0]; this.song.pace = d.feel[1]; }
      if (d.hands && this.song) this.song.hands(d.hands);
      if (d.mix && this.song) this.song.options(d.mix);
      if (Number.isInteger(d.pick) && this.song) this.song.pick(d.pick);
      if (Number.isInteger(d.family) && this.song) this.song.turn(d.family);
      if (d.drums) { this.drummer(); this.dr.set(d.drums); }
      if (d.hit) { this.drummer(); e.kit.root = e.want[INDEX.root]; this.snap.hit(d.hit[0], d.hit[1]); }
      if (d.pedal) { this.tide(); e.pedal.set(d.pedal); }
      if (d.loop) { this.tide(); e.pedal.loop(d.loop[0], d.loop[1]); }
      if (d.loopGet) { this.tide(); const q = e.pedal.u[0].dump(); this.port.postMessage({ loopOut: q }, q ? q.parts.map((a) => a.buffer) : []); }
      if (d.pan) { this.steel(); e.pan.set(d.pan); this.am.set(d.pan); }
      if (d.strike) { this.steel(); const [i, v, edge] = d.strike; this.snap.act('pan' + i, () => e.pan.hit(i, v, edge)); }
      if (d.metro) this.metro.set(d.metro);
      if (d.skip && this.song) this.song.skip();
      if (d.big && this.song) this.song.big(d.big);
      if (d.rec === true) this.rec = { l: new Float32Array(16384), r: new Float32Array(16384), n: 0 };
      if (d.rec === false && this.rec) { this.flush(); this.rec = null; this.port.postMessage({ recEnd: true }); }
      if (d.stop) this.dead = true;
    };
    if (opts.processorOptions) { const { p, cables, tc, song, drums, pedal, metro, snap, chordset, pan, arp, nx, play } = opts.processorOptions; for (const k in p) this.e.set(k, p[k], true); this.e.patch(cables); this.e.n = 0; if (tc) this.e.tc = tc; if (song) this.song = new Song(this.e, { ...song, fresh: true }); if (drums) { this.drummer(); this.dr.set(drums); } if (pedal) { this.tide(); this.e.pedal.set(pedal); } if (pan) { this.steel(); this.e.pan.set(pan); this.am.set(pan); this.e.pan.back = this.e.pan.backT = this.song || !pan.alone ? 1 : 0; } if (metro) this.metro.set(metro); if (snap) this.snap.set(snap); if (arp) this.arp.set(arp); if (chordset) this.ch.set(chordset); if (nx) { if (snap) this.snap2.set(snap); if (arp) this.arp2.set(arp); this.modular(nx); } if (play) this.play(play, true); }
  }
  nix() { if (!this.e.mod) this.e.mod = new Mod(sampleRate); }
  modular(q) {   // set = knobs, wires = cables, key = [id, note] down, up = id
    this.nix(); const m = this.e.mod; if (q.set) m.set(q.set); if (q.wires) m.patch(q.wires);
    if (q.key) { if (this.arp2.live) this.arp2.press(...q.key); else this.snap2.on(...q.key); } if ('up' in q) { if (this.arp2.held.has(q.up)) this.arp2.lift(q.up); this.snap2.off(q.up); }
  }
  play(o, now) { Object.assign(this.onn, o); if (o.mod) this.nix(); if (this.e.mod) { this.e.mod.on = this.onn.mod ? 1 : 0; if (!this.onn.mod) { this.snap2.clear(); this.arp2.clear(); this.e.mod.calm(); } } this.e.panT = this.onn.pan ? 1 : 0; if (now) { this.e.own = this.onn.drone || this.song ? 1 : 0; this.e.panG = this.e.panT; } }   // which synths are switched on
  tide() { if (!this.e.pedal) this.e.pedal = new Chain(sampleRate); }
  steel() { if (!this.e.pan) { this.e.pan = new Pan(sampleRate); this.am = new Ambient(sampleRate, this.e.pan, Math.floor(Math.random() * 4e9)); } }
  drummer() { if (!this.dr) { this.e.kit = new Kit(sampleRate); this.dr = new Drummer(this.e.kit, this.e, { root: INDEX.root, bpm: INDEX['seq.bpm'] }); } }
  flush() { const r = this.rec; if (r.n) this.port.postMessage({ rec: [r.l.slice(0, r.n), r.r.slice(0, r.n)] }); r.n = 0; }
  process(inp, out) {
    if (this.dead) return false;
    const ext = inp[0], pre = inp[1], own = inp[2]; this.e.file = own && own.length ? [own[0], own[1] || own[0]] : null; this.e.x = ext && ext.length || pre && pre.length ? { ext: ext && ext.length ? [ext[0], ext[1] || ext[0]] : null, pre: pre && pre.length ? pre[0] : null } : null;
    const L = out[0][0], R = out[0][1] || L, n = L.length;
    if (this.song) { this.song.block(n); if (this.song.done) { this.song = null; this.over = true; this.port.postMessage({ songEnd: true }); } }
    if (this.dr) { if (this.fade > 0) { this.dr.kit.gainT = 0; this.dr.kit.clear(); } else if (!this.over) this.dr.block(n, this.song); }
    if (this.fade > 0 && (this.fade -= n) <= 0) this.port.postMessage({ songEnd: true });
    const ending = this.fade > 0 || this.over, now = clock(this.song, this.dr, this.e) || (this.song || ending ? null : this.metro.free(n)); if (this.e.pedal) this.e.pedal.block(n, now);
    this.snap.block(n, ending ? null : now); this.arp.block(n, ending ? null : now); if (this.snap.played.length) { this.port.postMessage({ played: this.snap.played }); this.snap.played = []; }
    if (this.e.mod) { const m = this.e.mod, c = ending ? null : now; m.tune(this.e.want[INDEX.scale], this.e.want[INDEX.root]); this.snap2.block(n, c); this.arp2.block(n, c); m.block(n, c); if (this.snap2.played.length) { this.port.postMessage({ played: this.snap2.played }); this.snap2.played = []; } }
    this.e.ownT = this.onn.drone || this.song || this.fade > 0 ? 1 : 0;   // a Song plays on the drone synth, so it always sounds
    if (this.e.chords) { this.ch.block(n, this.e); if (this.ch.done) this.e.chords = null; }
    if (this.e.pan) { const p = this.e.pan, e = this.e; p.tune(e.want[INDEX.scale], e.want[INDEX.root], !!this.song); p.backT = this.song || this.fade > 0 || !p.o.alone ? 1 : 0; this.am.block(n, ending ? null : now, this.song ? this.song.ringing() : p.backT && this.ch.tones || []); }
    const b = this.metro.block(n, ending ? null : now); if (b) this.port.postMessage({ tick: { n: b.n, at: currentTime + b.pos / sampleRate, secs: b.beat / sampleRate, src: b.src } });
    const t0 = this.e.pan ? this.e.pan.now : 0; this.e.process(L, R, n);
    if (this.e.pan && this.e.pan.struck.length) { this.port.postMessage({ struck: this.e.pan.struck.map((x) => ({ ...x, at: currentTime + (x.at - t0) / sampleRate })) }); this.e.pan.struck = []; }
    if (this.rec) { const r = this.rec; r.l.set(L, r.n); r.r.set(R, r.n); r.n += n; if (r.n + n > r.l.length) this.flush(); }
    for (let i = 0; i < n; i++) this.pcm[this.pn++] = (L[i] + R[i]) * 0.5;
    if (this.pn >= 1024) { this.port.postMessage({ pcm: this.pcm }, [this.pcm.buffer]); this.pcm = new Float32Array(1024); this.pn = 0; }   // for the spectrogram
    for (let i = 0; i < n; i += 2) { this.scope[this.si] = (L[i] + R[i]) * 0.5; this.si = (this.si + 1) & 511; }
    this.metro.add(L, R, this.e.vol);
    this.t += n;
    if (this.t >= sampleRate / 30) { this.t = 0; const m = this.e.read(); if (this.dr) { m.hits = this.dr.kit.hits; m.spot = this.over ? -1 : this.dr.spot; this.dr.kit.hits = 0; } if (this.e.pedal) m.ped = this.e.pedal.read(); if (this.e.mod) m.nx = this.e.mod.read(); if (this.e.pan) { m.pan = this.am.read(); m.pan.glow = this.e.pan.read(); } m.at = this.arp.at; m.scope = this.scope.slice(); m.si = this.si; if (this.song && ++this.beat % 3 === 0) m.song = this.song.read(); this.port.postMessage({ m }); }
    return true;
  }
}
registerProcessor('charon', Charon);
