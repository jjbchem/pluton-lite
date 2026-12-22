// The spectrograms' maths, no browser parts: turns any window of time and pitch into columns of loudness (dBFS).
// It works out exactly what's on screen, at the screen's own detail, so zooming in always shows more, never bigger blocks.
export const WINDOWS = [   // [name, cosine terms, tip]
  ['Clean', [0.35875, 0.48829, 0.14128, 0.01168], 'Quiet parts stay visible right beside loud ones'],
  ['Sharp', [0.5, 0.5], 'Thinner lines, with a little haze around loud ones'],
];
export const SIZES = [512, 1024, 2048, 4096, 8192, 16384, 32768, 65536];
export const range = (scale, rate) => (scale === 'even' ? [0, rate / 2] : [20, rate / 2]);
export const hzAt = (scale, rate, u) => { const [a, b] = range(scale, rate); return scale === 'even' ? a + (b - a) * u : a * Math.pow(b / a, u); };
export const placeOf = (scale, rate, hz) => { const [a, b] = range(scale, rate); return scale === 'even' ? (hz - a) / (b - a) : Math.log(Math.max(hz, 1e-3) / a) / Math.log(b / a); };

export function makeFFT(n) {
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), rev = new Uint32Array(n), bits = Math.log2(n);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
  for (let i = 0; i < n; i++) rev[i] = (rev[i >> 1] >> 1) | ((i & 1) << (bits - 1));
  return (re, im) => {
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= n; len <<= 1) {
      const half = len >> 1, step = n / len;
      for (let i = 0; i < n; i += len) for (let k = 0, w = 0; k < half; k++, w += step) {
        const p = i + k, q = p + half, c = cos[w], s = sin[w], x = re[q] * c + im[q] * s, y = im[q] * c - re[q] * s;
        re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y;
      }
    }
  };
}

// Auto: long measurements for low notes (they need the pitch detail), short ones for high notes (they need the timing). [size at 48 kHz, up to Hz]
const AUTO = [[32768, 180], [16384, 480], [8192, 1400], [4096, 4500], [2048, 1e9]];
// Crisp: three measurements, short to long, and only what they agree on (their average in dB, leaning to the quietest). A drum hit is long in time only in the long one,
// a note is wide in pitch only in the short one, so both come out thin, and nothing is drawn that isn't in all three. [sizes at 48 kHz, up to Hz]
const CRISP = [[[4096, 8192, 32768], 180], [[2048, 4096, 16384], 480], [[1024, 4096, 8192], 1400], [[512, 2048, 8192], 4500], [[512, 1024, 4096], 1e9]];
const crispOf = (size, rate) => { if (size) return [[[8, 2, 1].map((d) => Math.max(256, size / d)), 1e9]]; const k = 2 ** Math.max(0, Math.round(Math.log2(rate / 48000))); return CRISP.map(([n, hz]) => [n.map((x) => x * k), hz]); };
export const bandsOf = (size, rate) => { if (size) return [[size, 1e9]]; const k = 2 ** Math.max(0, Math.round(Math.log2(rate / 48000))); return AUTO.map(([n, hz]) => [n * k, hz]); };
export const reach = (size, rate) => Math.max(bandsOf(size, rate)[0][0], ...crispOf(size, rate)[0][0]) / 2 / rate;   // seconds of sound needed after a moment before it can be drawn

// job: { size (0 = Auto), style, win, scale, u0, u1 (0 bottom .. 1 top of the pitch scale), H rows, cd (seconds per column) }
// Returns (first column, how many) -> loudness in dBFS, column by column, top row first. Column c is centred on (c + 0.5) * cd seconds.
// style: 'soft' = one measurement; 'crisp' = three, see above; 'lines' = every bin also measures the exact pitch of what's in it (from the phase, Auger and Flandrin's reassignment) and is drawn there, so a steady tone is a thin line, but drums and noise turn into false wiggles.
export function painter(read, rate, job) {
  const { size, style, win, scale, u0, u1, H, cd } = job, terms = WINDOWS[win][1], list = style === 'crisp' ? crispOf(size, rate) : bandsOf(size, rate).map(([n, hz]) => [[n], hz]), centre = Float64Array.from({ length: H }, (_, y) => hzAt(scale, rate, u0 + (u1 - u0) * (H - 0.5 - y) / H)), top = hzAt(scale, rate, u1), bottom = hzAt(scale, rate, u0);
  const fade = (hz, edge) => { const x = Math.min(1, Math.max(0, Math.log2(Math.max(hz, 1e-3) / edge) / 0.4 + 0.5)); return x * x * (3 - 2 * x); };   // 0 below the edge, 1 above
  const bands = list.map(([sizes, upTo], b) => {
    const from = b ? list[b - 1][1] : 0, weight = Float64Array.from(centre, (hz) => (b ? fade(hz, from) : 1) * (upTo < 1e9 ? 1 - fade(hz, upTo) : 1)); let ya = 0, yb = H; while (ya < H && weight[ya] <= 0) ya++; while (yb > ya && weight[yb - 1] <= 0) yb--;
    if (ya >= yb) return null; return { weight, ya, yb, parts: sizes.map((n) => part(n, ya, yb)) };
  }).filter(Boolean);
  function part(n, ya, yb) {
    const w = new Float64Array(n), dw = new Float64Array(n); let sum = 0, sq = 0;
    for (let i = 0; i < n; i++) { let v = 0, d = 0; for (let k = 0; k < terms.length; k++) { const a = (k % 2 ? -1 : 1) * terms[k], p = 2 * Math.PI * k / n; v += a * Math.cos(p * i); d -= a * p * Math.sin(p * i); } w[i] = v; dw[i] = d; sum += v; sq += v * v; }
    const per = rate / n, lo = new Float64Array(H), hi = new Float64Array(H); for (let y = ya; y < yb; y++) { lo[y] = hzAt(scale, rate, u0 + (u1 - u0) * (H - 1 - y) / H) / per; hi[y] = hzAt(scale, rate, u0 + (u1 - u0) * (H - y) / H) / per; }
    return { n, w, dw, ya, yb, lo, hi, per, norm: 4 / (sum * sum), spread: n * sq / (sum * sum), fft: makeFFT(n), re: new Float64Array(n), im: new Float64Array(n), pow: new Float64Array(n / 2 + 2), k0: Math.max(0, Math.floor(lo[yb - 1]) - 6), k1: Math.min(n / 2, Math.ceil(hi[ya]) + 6), shots: Math.max(1, Math.min(n > 2048 ? 6 : 16, Math.ceil(cd * rate / (n / 2)))) };
  }
  const line = new Float64Array(H), logLo = Math.log(Math.max(bottom, 1e-9)), logSpan = Math.log(top / Math.max(bottom, 1e-9)), rowOf = (hz) => H * (1 - (scale === 'even' ? (hz - bottom) / (top - bottom) : (Math.log(hz) - logLo) / logSpan)) - 0.5;
  const when = (c, s, shots) => Math.round((c + (s + 0.5) / shots) * cd * rate);
  function soft(b, c0, count, total) {   // plain spectrum. Two real frames ride in one transform
    const { n, w, fft, re, im, pow, norm, shots, k0, k1 } = b, F = count * shots; let cur = 0; pow.fill(0);
    const flush = (c) => { for (let y = b.ya; y < b.yb; y++) { let v; const a = b.lo[y], z = b.hi[y]; if (z - a < 1.5) { const m = Math.min(n / 2 - 1e-6, (a + z) / 2), i = Math.floor(m), p = pow[i], q = pow[i + 1]; v = p > 1e-20 && q > 1e-20 ? p * Math.pow(q / p, m - i) : p + (q - p) * (m - i); } else { v = 0; for (let i = Math.ceil(a), e = Math.min(n / 2, z); i <= e; i++) if (pow[i] > v) v = pow[i]; } total[c * H + y] = v; } };
    for (let f = 0; f < F; f += 2) {
      const two = f + 1 < F; read(re, when(c0 + Math.floor(f / shots), f % shots, shots) - n / 2, w); if (two) read(im, when(c0 + Math.floor((f + 1) / shots), (f + 1) % shots, shots) - n / 2, w); else im.fill(0); fft(re, im);
      for (let which = 0; which < (two ? 2 : 1); which++) { const c = Math.floor((f + which) / shots); if (c !== cur) { flush(cur); pow.fill(0); cur = c; } for (let k = k0; k <= k1; k++) { const m = (n - k) & (n - 1), x = which ? im[k] + im[m] : re[k] + re[m], y = which ? re[m] - re[k] : im[k] - im[m], p = (x * x + y * y) * norm / 4; if (p > pow[k]) pow[k] = p; } }
    }
    flush(cur);
  }
  function thin(b, c0, count, total) {   // each bin is drawn at the pitch its phase says it really is
    const { n, w, dw, fft, re, im, norm, shots, k0, k1, per } = b, bin = n / (2 * Math.PI), gain = norm / 4 / b.spread / shots;
    for (let c = 0; c < count; c++) {
      line.fill(0);
      for (let s = 0; s < shots; s++) {
        const at = when(c0 + c, s, shots) - n / 2; read(re, at, w); read(im, at, dw); fft(re, im);
        for (let k = Math.max(1, k0); k <= k1; k++) {
          const m = (n - k) & (n - 1), a = re[k] + re[m], e = im[k] - im[m], p = a * a + e * e; if (p * norm < 4e-14) continue; const d = im[k] + im[m], g = re[m] - re[k], off = (g * a - d * e) / p * bin, hz = (Math.abs(off) < 5 ? k - off : k) * per; if (hz <= 0) continue;
          const r = rowOf(hz), y0 = Math.round(r); for (let y = Math.max(0, y0 - 1); y <= y0 + 1 && y < H; y++) { const q = 1 - (y - r) * (y - r) / 2.25; if (q > 0) line[y] += p * gain * q; }
        }
      }
      for (let y = b.ya; y < b.yb; y++) total[c * H + y] = line[y];
    }
  }
  return (c0, count) => {
    const total = new Float64Array(count * H), out = new Float32Array(count * H), one = new Float64Array(count * H), sum = bands.some((b) => b.parts.length > 1) ? new Float64Array(count * H) : null, low = sum && new Float64Array(count * H);
    for (const { weight, ya, yb, parts } of bands) {
      if (sum) { sum.fill(0); low.fill(1e9); } for (const p of parts) { (style === 'lines' ? thin : soft)(p, c0, count, one); if (sum) for (let c = 0; c < count; c++) for (let i = c * H + ya, e = c * H + yb; i < e; i++) { const v = Math.log(one[i] + 1e-14); sum[i] += v; if (v < low[i]) low[i] = v; } }
      for (let c = 0; c < count; c++) for (let y = ya; y < yb; y++) { const i = c * H + y; total[i] += weight[y] * (sum ? Math.exp(sum[i] / parts.length * 0.4 + low[i] * 0.6) : one[i]); }
    }
    for (let i = 0; i < out.length; i++) out[i] = total[i] > (sum ? 1.1e-14 : 1e-19) ? 10 * Math.log10(total[i]) : -200; return out;
  };
}
export const fromArray = (sig) => (into, at, w) => { const n = into.length; for (let i = 0; i < n; i++) { const j = at + i; into[i] = j >= 0 && j < sig.length ? sig[j] * w[i] : 0; } };
export class Ring {   // the last stretch of live sound, in 16 bits to save memory
  constructor(cap) { this.a = new Int16Array(cap); this.end = 0; this.read = (into, at, w) => { const { a, end } = this, cap2 = a.length, from = end - cap2; for (let i = 0; i < into.length; i++) { const j = at + i; into[i] = j >= 0 && j >= from && j < end ? a[j % cap2] / 32767 * w[i] : 0; } }; }
  add(x) { const { a } = this; let i = this.end % a.length; for (let k = 0; k < x.length; k++) { a[i] = Math.max(-32767, Math.min(32767, Math.round(x[k] * 32767))); if (++i === a.length) i = 0; } this.end += x.length; }
}
export function fileRate(b) {   // the sample rate written in a WAV or FLAC file, so nothing is resampled; 0 if unknown
  const d = new DataView(b), t = (o, n) => { let s = ''; for (let i = 0; i < n && o + i < d.byteLength; i++) s += String.fromCharCode(d.getUint8(o + i)); return s; }; let r = 0;
  if (t(0, 4) === 'RIFF' && t(8, 4) === 'WAVE') { for (let o = 12; o + 16 < d.byteLength;) { const n = d.getUint32(o + 4, true); if (t(o, 4) === 'fmt ') { r = d.getUint32(o + 12, true); break; } o += 8 + n + (n & 1); } }
  else if (t(0, 4) === 'fLaC' && d.byteLength > 24) r = (d.getUint8(18) << 12) | (d.getUint8(19) << 4) | (d.getUint8(20) >> 4);
  return r >= 8000 && r <= 384000 ? r : 0;
}
