// The Afterburner: the look of Pluton Lite's full panel, in five colours. What sits where, what it's called and what it does is synth_machine.js, shared with Pluton;
// here are only the colours, the lettering, the art and the name, which are our own. Keep it that way: this is public.
import { machine } from './synth_machine.js';

const NAVY = '#01204E', TEAL = '#028391', CREAM = '#F6DCAC', PEACH = '#FAA968', FIRE = '#F85525', SEA = '#8cc3bb', SAND = '#fdeccb', RUST = '#8a1f04', BLUE = '#0b3470';
const C = { body: SAND, ink: NAVY, blue: FIRE, green: TEAL, orange: FIRE, red: FIRE, grey: CREAM, coal: NAVY, mark: RUST, gold: PEACH, white: CREAM, join: PEACH, pad: NAVY };
// the ground of each box, and what glows on it
const GLOW = { [SEA]: '#c93a10', [FIRE]: CREAM, [PEACH]: '#026f7c', [SAND]: FIRE }, grounds = [];
function box(x, y, w, z) { const f = x > 930 && x < 940 && y < 180 ? 'none' : y < 440 && w === 324 ? SEA : y > 736 ? (w === 227 || w === 311 ? SEA : w === 786 ? FIRE : SAND) : w === 324 ? FIRE : w === 654 ? (y < 300 ? SAND : SEA) : w === 34 ? 'none' : PEACH; if (f !== 'none') grounds.push([x, y, w, z, f]); return f; }
const glowAt = (x, y) => { const g = grounds.filter(([a, b, w, z]) => x >= a && x <= a + w && y >= b && y <= b + z).pop(); return GLOW[g ? g[4] : SAND]; };

// the spiral: blades that curl out of one point
function burst(s, x, y, r, n, curl, colours, from = 0) { const p = (a, q) => `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`, g = s('g', {}); for (let i = 0; i < n; i++) { const a = from + i / n * Math.PI * 2, b = from + (i + 1) / n * Math.PI * 2; g.append(s('path', { fill: colours[i % colours.length], d: `M${x} ${y}Q${p(a + curl * 0.15, r * 0.5)} ${p(a + curl, r)}L${p((a + b) / 2 + curl, r * 1.02)}L${p(b + curl, r)}Q${p(b + curl * 0.15, r * 0.5)} ${x} ${y}Z` })); } return g; }
const RAYS = [TEAL, '#7fb3a8', CREAM, PEACH, FIRE, '#02567a'];
const word = ({ base, s }, x, y, w, z, txt) => base(s('text', { x, y: y + z, textLength: w, lengthAdjust: 'spacingAndGlyphs', class: 'dk-word', 'font-size': z * 1.38, fill: y < 210 ? CREAM : NAVY }, txt));

function front({ base, s, svg }) {   // a navy band with the sunburst across it, down to where the boxes start
  const D = 'M1 5Q1 0 6 0H1994Q1999 0 1999 5V205H1338V143H664V205H1Z'; svg.querySelector('defs').append(s('clipPath', { id: 'dk-band' }, s('path', { d: D })));
  const band = s('g', { 'clip-path': 'url(#dk-band)' }, s('path', { d: D, fill: NAVY }), burst(s, 1660, 150, 1100, 42, 1.25, [NAVY, '#02567a', TEAL, '#7fb3a8', CREAM, PEACH, '#fd7a3c', FIRE], 0.25), s('path', { d: 'M0 0H1230Q1120 90 1240 210H0Z', fill: NAVY }), s('path', { d: 'M1700 0H2000V66H1790Q1740 60 1700 0Z', fill: NAVY })); base(band); const first = band.parentNode.querySelector('.so-top'); if (first) first.before(band);   // under the labels of the top row
  base(s('text', { x: 40, y: 176, class: 'dk-name', 'font-size': 116, textLength: 596, lengthAdjust: 'spacingAndGlyphs' }, 'AFTERBURNER')); [FIRE, PEACH, CREAM, TEAL].forEach((c, i) => base(s('rect', { x: 700 + i * 92, y: 100, width: 84, height: 12, rx: 6, fill: c })));
}
const figure = ({ base, s }) => base(s('circle', { cx: 150, cy: 1080, r: 99, fill: NAVY }), burst(s, 150, 1080, 92, 18, 1.1, RAYS), s('path', { d: 'M150 966V950M142 959L150 949L158 959M150 1194V1210M142 1201L150 1211L158 1201', fill: 'none', stroke: NAVY, 'stroke-width': 3 }));
const sun = ({ s }) => [s('circle', { r: 71, fill: CREAM }), s('circle', { r: 66, fill: NAVY }), burst(s, 0, 0, 60, 20, 1.3, [FIRE, PEACH, CREAM, '#7fb3a8', TEAL])];
const badge = ({ base, s }) => base(s('circle', { cx: 1000, cy: 682, r: 36, fill: NAVY }), burst(s, 1000, 682, 31, 15, 0.9, [CREAM, PEACH, FIRE, TEAL, '#7fb3a8']));

// a knob: a navy disc in a ring that fills up as you turn it
function knob({ g, dial, s, r, x, y, style, q, sweep }) {
  const small = r < 20, R = r + (small ? 4 : 5), w = small ? 3.4 : 5, mid = q.min < 0 && q.max > 0 || q.fmt === 'ab', end = sweep / 2, at = (d) => `${(Math.sin(d * Math.PI / 180) * R).toFixed(2)} ${(-Math.cos(d * Math.PI / 180) * R).toFixed(2)}`, arc = (a, b) => { if (Math.abs(b - a) < 0.5) return ''; const [m, n] = a < b ? [a, b] : [b, a]; return `M${at(m)}A${R} ${R} 0 ${n - m > 180 ? 1 : 0} 1 ${at(n)}`; };
  const ring = s('path', { class: 'dk-ring', stroke: glowAt(x, y), 'stroke-width': w }); g.append(s('path', { d: arc(-end, end), class: 'dk-ring', stroke: NAVY, opacity: 0.2, 'stroke-width': w }), ring, s('circle', { r, fill: NAVY }), s('circle', { r: r * 0.7, fill: BLUE })); dial.append(s('path', { d: `M0 ${-r * 0.28}V${-r + 3.4}`, stroke: CREAM, 'stroke-width': small ? 3.2 : 4.6, 'stroke-linecap': 'round' }));
  return (a) => ring.setAttribute('d', arc(mid ? 0 : -end, a));
}
const jack = (s, side) => [s('circle', { r: 17, fill: side === 'o' ? FIRE : NAVY, stroke: side === 'o' ? NAVY : CREAM, 'stroke-width': 2 }), s('circle', { r: 11.5, fill: CREAM }), s('circle', { r: 7.6, fill: '#040b18' })];

const SKIN = { label: 'Afterburner', cls: 'dk', real: 'a machine you can touch', extra: '', foot: 90, C, box, knob, jack, word, front, figure, sun, badge, sign: ({ word }) => word(1571, 893, 96, 13, 'AFTERBURNER'), cap: [TEAL, '#025f6c'], shell: [SAND, CREAM],
  grads: { ball: ['#3a5f95', BLUE, NAVY], push: ['#24508c', BLUE, NAVY], in: ['#ffd9a8', PEACH, FIRE], joy: ['#24508c', BLUE, NAVY], nut: ['#fff6e2', CREAM, '#c9a56a'], eye: ['#fff6e2', PEACH, FIRE], oct: ['#fff6e2', CREAM, PEACH] } };
export const solarPanel = (k) => { grounds.length = 0; return machine(k, SKIN); };
solarPanel.label = SKIN.label;
solarPanel.own = true;   // Lite's own look: synth.js leaves out what belongs to the private panel
