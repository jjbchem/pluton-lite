// Chords without a song: press one and it plays, and the sound's own drones move to fit it. Pure JS; engine.js runs it before the cartridges,
// so a chord sits in the same room as the rest. Nothing pressed = the engine is untouched, bit for bit.
import { SCALES } from './spec.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), TAU = Math.PI * 2, mod = (x) => ((x % 12) + 12) % 12, hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
const SEVEN = { 0: 2, 3: 2, 4: 1, 7: 2, 8: 1, 9: 1, 10: 2, 11: 1, 12: 2 };   // scales that can't make ordinary chords borrow them from major or minor. Mixolydian ♭6 (14) makes its own, with a true fifth on its sixth step
export const CHORDSOUNDS = [['Warm', 'Soft and round'], ['Strings', 'Brighter, swells in slowly'], ['Organ', 'Plain and steady'], ['Choir', 'Like voices']];   // saved as numbers: new entries at the END
export const CHORDS = { sound: 0, level: 0.5 };
const LOOK = [{ a: 0.09, r: 0.7, det: 0.0035, cut: 3.2, base: 260, g: 1 }, { a: 0.4, r: 1.1, det: 0.005, cut: 7, base: 700, g: 0.8 }, { a: 0.02, r: 0.25, det: 0.0008, cut: 0, base: 0, g: 0.62 }, { a: 0.25, r: 0.9, det: 0.006, cut: 0, base: 0, g: 1.5 }];

const degrees = (scale) => SCALES[scale in SEVEN ? SEVEN[scale] : scale][1];
export function chordOf(scale, root, step) { const c = degrees(scale), at = (q) => c[q % 7] + 1200 * Math.floor(q / 7), up = scale === 14 && ((step % 7) + 7) % 7 === 5 ? -1 : 0; return [0, 2, 4].map((q) => root + at(step + q) / 100 + (q === 4 ? up : 0)); }   // root, third, fifth
export function padsOf(scale, root) {   // the chords with a true fifth, the ones that rest: [step, root, minor]
  const out = []; for (let s = 0; s < 7; s++) { const [a, b, c] = chordOf(scale, root, s); if (Math.abs(c - a - 7) < 0.1) out.push([s, mod(Math.round(a)), Math.round(b - a) === 3 ? 1 : 0]); } return out;
}
const near = (pc, to) => pc + 12 * Math.round((to - pc) / 12);

export class Chords {
  constructor(sr) { this.sr = sr; this.o = { ...CHORDS }; this.tones = null; this.root = 0; this.v = Array.from({ length: 12 }, () => ({ on: false, n: 0, e: 0, a: 0, b: 0, goal: 0, s: new Float64Array(8), look: LOOK[0], sound: 0, low: false })); this.dr = Array.from({ length: 6 }, () => ({ own: true, note: 0, g: 1 })); this.bg = 0; this.bx = 0; this.gain = 0; this.l = this.r = 0; this.done = true; }
  set(o) { if (Number.isFinite(o.level)) this.o.level = clamp(o.level, 0, 1); if (o.sound in LOOK && o.sound !== this.o.sound) { this.o.sound = +o.sound; if (this.tones) this.play(this.tones); } }
  play(tones) {   // [root, third, fifth] in semitones, or null to let go
    this.tones = tones && tones.length === 3 && tones.every(Number.isFinite) ? tones : null; this.v.forEach((v) => { v.goal = 0; }); if (!this.tones) return; this.done = false;
    const [r, t, f] = this.tones, notes = [near(r, 41), ...[r, t, f].map((x) => near(x, 59)), near(r, 66)];   // a root below, the chord close around middle C, whichever way up is nearest
    [...new Set(notes)].forEach((n, i) => {
      const same = this.v.find((v) => v.on && Math.abs(v.n - n) < 0.01 && v.sound === this.o.sound); if (same) { same.goal = 1; return; }   // notes both chords share keep ringing
      const v = this.v.find((q) => !q.on) || this.v.reduce((q, w) => (w.goal === 0 && w.e < q.e ? w : q)); v.on = true; v.n = n; v.e = 0; v.goal = 1; v.sound = this.o.sound; v.look = LOOK[v.sound]; v.a = (i * 0.37) % 1; v.b = (i * 0.61 + 0.3) % 1; v.s.fill(0); v.low = i === 0;
      const k = v.look, h = hz(n), w = (x) => Math.tan(Math.PI * Math.min(x, this.sr * 0.4) / this.sr); v.da = h * (1 - k.det) / this.sr; v.db = h * (1 + k.det) / this.sr; v.f = v.sound === 3 ? [w(640), w(1150)] : [w(k.base + h * k.cut)]; v.ka = 1 - Math.exp(-1 / this.sr / k.a); v.kr = 1 - Math.exp(-1 / this.sr / k.r);
    });
  }
  fit(i, own, stack) {   // where this drone belongs in the chord: root to root, fifth to fifth, third to third
    if (!this.tones) return null; const up = mod(Math.round(own) - this.root), [r, t, f] = this.tones, third = (up === 3 || up === 4) && own > 47 && stack < 2 && i < 4; return near(up === 7 ? f : third ? t : r, own) + own - Math.round(own);
  }
  block(n, engine) {   // the drones: fade, move, come back
    const { want, ids } = engine; let busy = !!this.tones; this.engineRoot = this.root;
    for (let i = 0; i < 6; i++) {
      const d = this.dr[i], own = want[ids.d[i].pitch], to = this.fit(i, own, i < 4 ? want[ids.d[i].stack] : 0), there = to === null || Math.abs(to - own) < 0.01 ? d.own || Math.abs(d.note - own) < 0.01 : !d.own && Math.abs(d.note - to) < 0.01 || d.own && Math.abs(own - to) < 0.01;
      if (!there) { d.g -= n / this.sr / 0.07; busy = true; if (d.g <= 0) { d.g = 0; d.own = to === null || Math.abs(to - own) < 0.01; d.note = to === null ? own : to; } } else if (d.g < 1) { d.g = Math.min(1, d.g + n / this.sr / 0.22); busy = true; }
    }
    const k = LOOK[this.o.sound]; this.aim = clamp(Math.sqrt(this.bg), 0.12, 0.3) * Math.pow(this.o.level * 2, 1.5) * k.g; this.done = !busy && !this.v.some((v) => v.on);
  }
  note(i, own) { const d = this.dr[i]; return d.own ? own : d.note; }
  run(l, r) {   // hears the rest of the sound first, so a chord is as loud as whatever it joins
    const q = (l + r) * 0.5; this.bx += (q - this.bx) * 0.017; this.bg += ((q - this.bx) * (q - this.bx) - this.bg) * 4e-5; this.gain += (this.aim - this.gain) * 0.0001; let x = 0, y = 0;
    for (const v of this.v) {
      if (!v.on) continue; v.e += (v.goal - v.e) * (v.goal ? v.ka : v.kr); if (!v.goal && v.e < 2e-4) { v.on = false; continue; }
      v.a += v.da; if (v.a >= 1) v.a -= 1; v.b += v.db; if (v.b >= 1) v.b -= 1; let a, b; const s = v.s;
      if (v.sound === 2) { a = Math.sin(TAU * v.a) + 0.5 * Math.sin(2 * TAU * v.a) + (v.low ? 0 : 0.28 * Math.sin(3 * TAU * v.a) + 0.16 * Math.sin(4 * TAU * v.a)); b = Math.sin(TAU * v.b) + 0.5 * Math.sin(2 * TAU * v.b) + (v.low ? 0 : 0.28 * Math.sin(3 * TAU * v.b) + 0.16 * Math.sin(4 * TAU * v.b)); }
      else {
        a = saw(v.a, v.da); b = saw(v.b, v.db);
        if (v.sound === 3) { let p = 0, z = 0; for (let j = 0; j < 2; j++) { const g = v.f[j], D = 1 / (1 + g * (g + 0.25)), o = j * 4; let h = (a - 0.25 * s[o] - g * s[o] - s[o + 1]) * D, bp = g * h + s[o], lp = g * bp + s[o + 1]; s[o] = g * h + bp; s[o + 1] = g * bp + lp; p += bp * (j ? 0.16 : 0.25); h = (b - 0.25 * s[o + 2] - g * s[o + 2] - s[o + 3]) * D; bp = g * h + s[o + 2]; lp = g * bp + s[o + 3]; s[o + 2] = g * h + bp; s[o + 3] = g * bp + lp; z += bp * (j ? 0.16 : 0.25); } a = p + Math.sin(TAU * v.a) * 0.35; b = z + Math.sin(TAU * v.b) * 0.35; }
        else { const g = v.f[0], D = 1 / (1 + g * (g + 1.5)); let h = (a - (1.5 + g) * s[0] - s[1]) * D, bp = g * h + s[0], lp = g * bp + s[1]; s[0] = g * h + bp; s[1] = g * bp + lp; a = lp; h = (b - (1.5 + g) * s[2] - s[3]) * D; bp = g * h + s[2]; lp = g * bp + s[3]; s[2] = g * h + bp; s[3] = g * bp + lp; b = lp; }
      }
      const e = v.e * (v.low ? 0.8 : 0.62); x += (a * 0.75 + b * 0.35) * e; y += (b * 0.75 + a * 0.35) * e;
    }
    this.l = x * this.gain; this.r = y * this.gain;
  }
}
function saw(t, d) { let y = 2 * t - 1; if (t < d) { const x = t / d; y -= x + x - x * x - 1; } else if (t > 1 - d) { const x = (t - 1) / d; y -= x * x + x + x + 1; } return y; }
