// Colours for the spectrograms: quiet to loud. Saved by name, so the order here is free to change.
const clamp = (x) => Math.min(1, Math.max(0, x)), hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const ramp = (...stops) => { const c = stops.map(hex), n = c.length - 1; return (x) => { x = clamp(x) * n; const i = Math.min(n - 1, Math.floor(x)), f = x - i; return c[i].map((v, k) => Math.round(v + (c[i + 1][k] - v) * f)); }; };
function heat(x) {   // black, purple, red, orange, yellow, white
  x = clamp(x); const q = Math.PI / 2;
  return [x < 0.13 ? 0 : x < 0.73 ? Math.sin((x - 0.13) / 0.6 * q) : 1, x < 0.6 ? 0 : x < 0.91 ? Math.sin((x - 0.6) / 0.31 * q) : 1, x < 0.6 ? 0.5 * Math.sin(x / 0.6 * Math.PI) : x < 0.78 ? 0 : (x - 0.78) / 0.22].map((v) => Math.round(v * 255));
}
export const PALETTES = [   // [name, colour of 0..1, true if quiet is light]
  ['Heat', heat],
  ['Pluton', ramp('#000000', '#1c0538', '#5a0a9e', '#9302ff', '#dc01fe', '#fe01a2', '#ff7ac4', '#ffffff')],
  ['Magma', ramp('#000004', '#1c1044', '#4f127b', '#812581', '#b5367a', '#e55964', '#fb8761', '#fec287', '#fcfdbf')],
  ['Ember', ramp('#000000', '#1f0703', '#5c1206', '#a62a04', '#e8590c', '#ff9f1c', '#ffd97a', '#fffbe8')],
  ['Gold', ramp('#000000', '#1a1204', '#4a3208', '#8a6410', '#c99a24', '#f0cb5b', '#fff6d0')],
  ['Viridis', ramp('#0b0114', '#440154', '#46327e', '#365c8d', '#277f8e', '#1fa187', '#4ac16d', '#a0da39', '#fde725')],
  ['Aurora', ramp('#00030a', '#04203a', '#04505c', '#0a8f74', '#3ddc84', '#b4f58c', '#f6ffd9')],
  ['Night vision', ramp('#000000', '#031a08', '#075220', '#12a33c', '#54f27a', '#dcffe4')],
  ['Ice', ramp('#000000', '#06183f', '#0a3f8a', '#0a7fc2', '#28c8e6', '#a6f0fa', '#ffffff')],
  ['Rainbow', ramp('#000000', '#30123b', '#4662d7', '#36aaf9', '#1ae4b6', '#72fe5e', '#c8ef34', '#faba39', '#f66b19', '#ca2a04')],
  ['Cyberpunk', ramp('#020008', '#10104a', '#0a4fa8', '#00c8ff', '#7af6ff', '#ff4fd8', '#ff0f8a', '#fff36b')],
  ['Grey', ramp('#000000', '#ffffff')],
  ['Paper', ramp('#ffffff', '#dfe3ee', '#9fa9c6', '#56608a', '#1e2447', '#05060f'), true],
];
export const palette = (name) => PALETTES.find((p) => p[0] === name) || PALETTES[0];
