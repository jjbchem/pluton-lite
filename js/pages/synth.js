// Synth: Charon, a drone and ambient synthesizer. This page is the panel; the sound is made in ../synth/engine.js,
// which runs in the browser's audio thread (../synth/worklet.js). Nothing leaves the computer.
import { h, icon, clear, api, toast, saveFile, modal, input, confirmBox, seg } from '../ui.js';
import { PARAMS, INDEX, OUTS, INS, FX, SCALES, ROOTS, MAX_CABLES, EMPTY, rigged, toValue, toPos, clean, cleanPatch, stepToNote, noteToHz } from '../synth/spec.js';
import { FACTORY, PATCH_KINDS } from '../synth/patches.js';
import { MOODS, LENGTHS, KINDS, KEYSOUNDS, MIX, FORMS, STYLES, MOMENTS, firstForm, styleOf } from '../synth/moods.js';
import { CHORDS, CHORDSOUNDS, chordOf, padsOf } from '../synth/chords.js';
import { PADS, KITS, BEATS, DRUMS, MAXBARS, cleanBeat } from '../synth/drums.js';
import { MACROS, FLAT, SOUNDS, BUILD, applyMacros } from '../synth/macros.js';
import { specview } from '../synth/specview.js';
import analyzer from './analyzer.js';
import { panPage } from './synth_pan.js';
import { modPage } from './synth_mod.js';
import { filePlayer } from './synth_file.js';
import { pedalPage } from './synth_pedal.js';
import { metroBar } from './synth_metro.js';
import { lesson, words } from './synth_learn.js';
import { turnable, resetDot, resetIn, resetBtn, addSectionResets, popups, grab } from './synth_kit.js';
import { explain } from './synth_help.js';
import { trackpad, canCatch } from './synth_touch.js';
import { solarPanel, microFace } from './synth_gear.js';
import { ARPS } from '../synth/arp.js';

const KEEP = 'pluton.synth', ZERO = 'Everything at zero', LOW = "asdfghjkl;'", HIGH = 'qwertyuiop[', PIANO = "awsedftgyhujkolp;'", BLACK = [1, 3, 6, 8, 10], DRUMKEYS = 'cvnm,.';   // PIANO: C to F, white keys on the home row, black ones above
const CABLE = ['#ff7a1a', '#00e5ff', '#fe01a2', '#b6ff3b', '#a855ff', '#fcee0a', '#2de2c8', '#ff2e63', '#4d9fff'];
const NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const par = (id) => PARAMS[INDEX[id]];

function noteName(n) { const r = Math.round(n), c = Math.round((n - r) * 100); return `${NOTES[((r % 12) + 12) % 12]}${Math.floor(r / 12) - 1}${c ? (c > 0 ? ' +' : ' −') + Math.abs(c) : ''}`; }
function show(p, v) {
  switch (p.fmt) {
    case 'note': return noteToHz(v) < 20 ? `${noteToHz(v).toFixed(1)} Hz` : noteName(v);
    case 'hz': return v < 1 ? `${v.toFixed(2)} Hz` : v < 1000 ? `${v.toFixed(v < 20 ? 1 : 0)} Hz` : `${(v / 1000).toFixed(1)} kHz`;
    case 's': return v < 1 ? `${Math.round(v * 1000)} ms` : `${v.toFixed(1)} s`;
    case 'st': return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(p.step ? 0 : 1)}`;
    case 'x': return `×${v.toFixed(2)}`;
    case 'ab': return v < 0.03 ? 'A' : v > 0.97 ? 'B' : Math.abs(v - 0.5) < 0.02 ? 'A+B' : v < 0.5 ? `A ${Math.round((1 - v) * 100)}` : `B ${Math.round(v * 100)}`;
    case 'bpm': return `${Math.round(v)}`;
    case 'step': return v > 0 ? `+${v}` : `${v}`.replace('-', '−');
    case 'same': return v <= 0 ? 'follows' : v < 1 ? `${Math.round(v * 1000)} ms` : `${v.toFixed(1)} s`;
    default: return p.step ? String(v) : String(Math.round(v * 100));
  }
}

const TABS = [{ href: '/synth', label: 'Play' }, { href: '/synth/modular', label: 'Modular' }, { href: '/synth/pedal', label: 'Pedal' }, { href: '/synth/handpan', label: 'Handpan' }, { href: '/synth/analyze', label: 'Analyze a file' }];
export default async function synth(view, ctx) {
  if (ctx.parts[1] === 'analyze') { ctx.head.set({ title: 'Synth', tabs: TABS }); ctx.onCleanup(analyzer(view)); return; }
  let kept = null; try { kept = JSON.parse(localStorage.getItem(KEEP)); } catch (e) { /* start fresh */ }
  let S = cleanPatch(kept || FACTORY[0]), name = kept ? (kept.name || '') : FACTORY[0].name, oct = 0, latch = false, orig = cleanPatch(kept ? kept.orig || FACTORY.find((f) => f.name === name) || kept : FACTORY[0]);   // orig = the sound as it was loaded: where the reset buttons go back to
  const yours = new Set();   // knobs you turned while a song plays
  const past = [], ctl = {}, lit = {};
  const cfg = Object.assign({ simple: true, learned: false, mood: 0, length: 300, wild: 0.5, pace: 0.5, specSpan: 10, handKeys: false, handChords: false }, (() => { try { return JSON.parse(localStorage.getItem(KEEP + '.view')) || {}; } catch (e) { return {}; } })());
  cfg.mix = { ...MIX, ...cfg.mix }; cfg.drums = { ...DRUMS, ...cfg.drums, on: 0, pat: cleanBeat(cfg.drums?.pat) }; cfg.chords = { ...CHORDS, ...cfg.chords }; cfg.arp = { mode: 0, rate: 2, ...cfg.arp }; if (!solarPanel) cfg.panel = false; if (cfg.panel) cfg.simple = false;   // drums wait for you to switch them on
  const keepCfg = () => { try { localStorage.setItem(KEEP + '.view', JSON.stringify(cfg)); } catch (e) { /* full */ } }, copy = (x) => JSON.parse(JSON.stringify(x));
  let M = { ...FLAT }, base = null, song = null, coach = null;   // big knobs, the patch they are measured from, the song playing
  if (kept && kept.M && kept.base) { base = cleanPatch(kept.base); for (const k in M) M[k] = Math.min(1, Math.max(-1, Number(kept.M[k]) || 0)); }
  // The drawn panel keeps a sound of its own, apart from Simple and Everything. It starts with everything at zero, to learn it from the beginning
  const zero = () => ({ name: ZERO, S: cleanPatch(EMPTY), orig: cleanPatch(EMPTY), M: { ...FLAT }, base: null }), away = (q) => (q && q.S ? { name: q.name || '', S: cleanPatch(q.S), orig: cleanPatch(q.orig || q.S), M: { ...FLAT, ...q.M }, base: q.base ? cleanPatch(q.base) : null } : null);
  // The panel is wired its own way inside (rig in spec.js). A sound from elsewhere is told so; an untouched zero becomes today's zero, and knobs you had turned stay
  const asMachine = (q) => { if (q.S.p.rig) return q; if (q.name !== ZERO) return { ...q, S: rigged(q.S), orig: rigged(q.orig) }; const z = cleanPatch(EMPTY), s = cleanPatch(q.S); for (const id in s.p) if (id !== 'volume' && s.p[id] === q.orig.p[id]) s.p[id] = z.p[id]; return { ...q, S: s, orig: z }; };
  let where = cfg.panel ? 'panel' : 'main', other = null; try { other = away(JSON.parse(localStorage.getItem(KEEP + '.other'))); } catch (e) { /* none yet */ } const keepOther = () => { try { localStorage.setItem(KEEP + '.other', JSON.stringify(other)); } catch (e) { /* full */ } };
  const firstZero = cfg.panel && !cfg.zeroed; if (firstZero) { other = { name, S, orig, M, base }; keepOther(); ({ name, S, orig, M, base } = zero()); S.p.volume = other.S.p.volume; } if (cfg.panel) { cfg.zeroed = true; keepCfg(); ({ name, S, orig, M, base } = asMachine({ name, S, orig, M, base })); }
  cfg.on = { drone: 1, mod: 0, pan: 0, ...cfg.on };   // which synths are switched on
  const did = (what) => coach && coach.did(what);
  let ac = null, node = null, out = null, starting = null, rec = null, alive = true, built = false, mine = null, saved = [], beats = [];   // built = the page is up; mine = the chord you're holding when no song plays

  // ---------------------------------------------------------- sound
  const send = (m) => node && node.port.postMessage(m);
  async function power(on) {
    if (on) {
      if (ac) return starting; if (!cfg.on.drone && !cfg.on.mod && !cfg.on.pan && !song && !player.isOn()) turn(HERE[root.dataset.at] || 'drone', 1);
      if (!window.AudioWorkletNode) { toast('This browser can’t run the synth. Open Pluton in Chrome, Edge or Safari on a secure address.', 'err'); return null; }
      starting = (async () => {
        const c = ac = new AudioContext({ latencyHint: 'interactive' });
        try {
          c.resume();
          await c.audioWorklet.addModule(new URL('../synth/worklet.js', import.meta.url).href);
          if (ac !== c) return;
          out = new GainNode(c, { gain: 0 });
          node = new AudioWorkletNode(c, 'charon', { numberOfInputs: 3, outputChannelCount: [2], processorOptions: { p: S.p, cables: S.cables, song: song && song.opts, drums: cfg.drums, pedal: cfg.pedal, metro: metro.init(), snap: snap(), chordset: cfg.chords, pan: steel.init(), arp: cfg.arp, ...(panel ? panel.init() : {}), nx: nix.init(), play: cfg.on } });
          node.port.onmessage = ({ data }) => { if (data.pcm) spec.add(data.pcm); else if (data.played) data.played.forEach((id) => keysEl.children[+id.slice(1)]?.classList.remove('wait')); else if (data.tick) { if (alive && ac) metro.tick(data.tick); } else if (data.m) { meter(data.m); if (data.m.hits) flash(data.m.hits); if (alive && ac) { tide.meter(data.m); steel.meter(data.m); nix.meter(data.m); } } else if (data.struck) { if (alive && ac) steel.struck(data.struck); } else if (data.rec) recAdd(data.rec); else if (data.recEnd) recSave(); else if ('loopOut' in data) tide.loopOut(data.loopOut); else if (data.songEnd) songOver(); };
          node.onprocessorerror = () => { toast('The synth’s audio stopped. Turn it off and on again.', 'err'); };
          node.connect(out).connect(c.destination); spec.listen(c.sampleRate);
          out.gain.setTargetAtTime(cfg.phones ?? 1, c.currentTime + 0.05, 0.15);
          powerBtn.classList.add('on'); powerBtn.setAttribute('aria-pressed', 'true'); powerTxt.textContent = 'On'; if (panel) panel.power(true); did('power'); ctx.power?.(true);
        } catch (e) { ac = node = null; c.close(); toast(`The synth could not start: ${e.message}`, 'err'); }
      })();
      return starting;
    }
    if (!ac) return null;
    if (rec) { send({ rec: false }); await new Promise((r) => setTimeout(r, 120)); }
    if (song) restore(); unplugAll();
    const c = ac, n = node, g = out; ac = node = out = null; setTimeout(() => { if (!ac) spec.pause(); }, 600);
    if (g) g.gain.setTargetAtTime(0, c.currentTime, 0.08);
    setTimeout(() => { if (n) n.port.postMessage({ stop: true }); c.close(); }, 500);
    powerBtn.classList.remove('on'); powerBtn.setAttribute('aria-pressed', 'false'); powerTxt.textContent = 'Off'; if (panel) panel.power(false); ctx.power?.(false); idle(); tide.off(); steel.off(); nix.off(); player.off(); metro.off(); mine = null; if (alive) chordUI();
    return null;
  }

  const wakeUp = () => { if (!document.hidden && ac && ac.state !== 'running') ac.resume(); }; document.addEventListener('visibilitychange', wakeUp);   // a phone call or the lock screen pauses the sound
  let keepT;
  const store = () => { const q = song ? song.before : { name, S, M, base, orig }; try { localStorage.setItem(KEEP, JSON.stringify({ name: q.name, ...q.S, orig: q.orig, ...(q.base ? { M: q.M, base: q.base } : {}) })); } catch (e) { /* full */ } };
  if (firstZero || cfg.panel) store();
  const keep = () => { clearTimeout(keepT); keepT = setTimeout(store, 250); };
  function set(id, v, from) {
    v = clean(par(id), v); if (S.p[id] === v) return;
    if (song) yours.add(id); if (id in OWN) fold(); S.p[id] = v; send({ set: { [id]: v } }); if (v && built && id.endsWith('.hold')) heard(); (ctl[id] || []).forEach((c) => c !== from && c(v)); keep();
  }
  const paintAll = () => { for (const id in ctl) ctl[id].forEach((c) => c(S.p[id])); };
  const keepUndo = () => { past.push({ name, S: copy(S), orig }); if (past.length > 30) past.shift(); undoBtn.disabled = false; };
  function load(patch, title, remember = true, from = null) {
    if (song) { send({ cut: true }); restore(); }
    if (remember) keepUndo(); if (built) heard();
    const vol = S.p.volume; S = cfg.panel ? rigged(patch) : cleanPatch(patch); S.p.volume = vol; orig = from || copy(S); name = title; base = null; M = { ...FLAT }; paintM();   // loudness is yours, not the patch's
    mine = null; send({ quiet: true }); send({ set: S.p }); send({ cables: S.cables });
    paintAll();
    held.clear(); drawKeys(); drawCables(); drawName(); chordUI(); keep();
  }
  const bind = (id, fn) => { (ctl[id] = ctl[id] || []).push(fn); fn(S.p[id]); };

  // ---------------------------------------------------------- controls
  function dial(p, get, put, { size = '', label = p.label, tip = p.tip, help, home } = {}) {   // a knob, with its reset button and its explanation
    const lab = h('span.sy-l', label), ring = h('i'), el = h('div.sy-k' + (size ? '.' + size : ''), { 'aria-label': label }, ring, lab); let drag = false, over = false;
    el.help = { t: (help && help.t) || label, d: (help && help.d) || tip || '', v: () => show(p, get()) }; let name0 = label;
    const text = () => { lab.textContent = drag || over ? show(p, get()) : name0; };
    const paint = () => { const v = get(), x = toPos(p, v), mid = p.min < 0 ? toPos(p, 0) : 0; el.style.setProperty('--x', x); el.style.setProperty('--a', Math.min(x, mid)); el.style.setProperty('--b', Math.max(x, mid)); el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', show(p, v)); el.classList.toggle('moved', el.moved()); text(); };
    turnable(el, p, get, put, { home, paint, drag: (on) => { drag = on; el.classList.toggle('drag', on); text(); } });
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { over = true; text(); } }); el.addEventListener('pointerleave', () => { over = false; text(); });
    el.append(resetDot(el, label)); el.rename = (l, t) => { name0 = l; el.help.t = l; el.setAttribute('aria-label', l); if (t !== undefined) el.help.d = t; text(); }; el.paint = paint; return el;
  }
  const homeOf = (id) => (id === 'volume' ? par(id).def : orig.p[id]), isMoved = (id) => (song ? yours.has(id) : S.p[id] !== homeOf(id)), putBack = (id) => { if (song) { yours.delete(id); send({ free: [id] }); (ctl[id] || []).forEach((c) => c(S.p[id])); } else set(id, homeOf(id)); };   // in a song, reset hands the control back to the song
  const own = (el, id, label) => { el.dataset.rs = ''; el.reset = () => putBack(id); el.moved = () => isMoved(id); const w = explain(id), p = par(id); el.help = { t: w ? w.t : label || p.label, d: w ? w.d : p.tip || '', v: () => (p.options ? p.options[S.p[id]] : p.toggle ? (S.p[id] ? 'On' : 'Off') : p.bits ? '' : show(p, S.p[id])) }; return el; };
  const knob = (id, o = {}) => { const w = explain(id) || {}, k = dial(par(id), () => S.p[id], (v) => set(id, v, k.sync), { help: { ...w, ...(o.tip ? { d: `${w.d || ''}` || o.tip } : {}) }, home: () => homeOf(id), ...o }); k.reset = () => { putBack(id); k.sync(); }; k.moved = () => isMoved(id); k.sync = () => k.paint(); bind(id, k.sync); return k; };
  const pick = (id, o = {}) => { const p = par(id), s = own(h('select.sy-sel', { 'aria-label': o.label || p.label }, p.options.map((x, i) => h('option', { value: String(i) }, x))), id, o.label); s.addEventListener('change', () => { set(id, +s.value); s.blur(); if (o.then) o.then(+s.value); }); bind(id, (v) => { s.value = String(v); if (o.show) o.show(v); }); return s; };
  const flip = (id, label) => { const p = par(id), b = own(h('button.sy-flip', { type: 'button', onclick: () => set(id, 1 - S.p[id]) }, h('span.led'), label || p.label), id, label); bind(id, (v) => { b.firstChild.className = 'led ' + (v ? 'c' : 'off'); b.setAttribute('aria-pressed', v ? 'true' : 'false'); }); return b; };
  const card = (title, c, tools, ...kids) => h('section.card.sy-card', { dataset: { c } }, h('div.card-h', h('div.t', title), h('div.tools', tools)), ...kids);

  // ---------------------------------------------------------- drones
  const pads = [], bars = [];
  const pressed = new Set();
  function press(i, v) { if (v > 0) heard(); if (v > 0) power(true).then(() => send({ light: [i, v] })); else send({ light: [i, 0] }); pads[i].style.setProperty('--v', v); pads[i].classList.toggle('on', v > 0); v > 0 ? pressed.add(i) : pressed.delete(i); }
  function pad(i) {
    const el = h('button.sy-pad', { type: 'button', title: `Light pad ${i + 1}: press and slide. Key ${i + 1} does the same`, 'aria-label': `Light pad ${i + 1}` }, h('span', String(i + 1)));
    const at = (e) => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0.08, (e.clientX - r.left) / r.width)); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.held = true; press(i, at(e)); });
    el.addEventListener('pointermove', (e) => { if (el.held) press(i, at(e)); });
    const end = () => { if (el.held) { el.held = false; press(i, 0); } };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    pads[i] = el; return el;
  }
  const level = (i) => (bars[i] = h('span.sy-bar'));
  const DC = ['orange', 'amber', 'pink', 'violet', 'cyan', 'teal'];
  const swarm = (i) => {
    const id = `d${i}`, leds = [1, 2, 3, 4, 5].map((k) => h('button.sy-osc', { type: 'button', 'aria-label': `Oscillator ${k} on or off`, title: `Oscillator ${k} on or off`, onclick: () => set(`${id}.mask`, S.p[`${id}.mask`] ^ (1 << (k - 1))) }));
    leds.forEach((l) => { l.help = explain(`${id}.mask`); }); own(leds[0], `${id}.mask`); bind(`${id}.mask`, (v) => leds.forEach((l, k) => l.classList.toggle('on', !!(v >> k & 1))));
    return card(`Drone ${i}`, DC[i - 1], [level(i - 1), flip(`${id}.hold`)],
      h('div.sy-oscs', leds.map((l, k) => h('div', knob(`${id}.t${k + 1}`, { size: 'xs', label: '', tip: `Tune oscillator ${k + 1}` }), l))),
      h('div.sy-knobs', knob(`${id}.pitch`, { size: 'lg' }), ...['spread', 'shape', 'drift', 'tangle', 'route', 'bend', 'fade'].map((k) => knob(`${id}.${k}`)), knob(`${id}.level`)),
      h('div.sy-foot', pick(`${id}.stack`), pad(i - 1)));
  };
  const clash = (i) => { const id = `d${i}`; return card(`Clash ${i}`, DC[i - 1], [level(i - 1), flip(`${id}.hold`)],
    h('div.sy-knobs', knob(`${id}.pitch`, { size: 'lg' }), ...['ratio', 'cross', 'tone', 'route', 'bend', 'fade', 'level'].map((k) => knob(`${id}.${k}`))),
    h('div.sy-foot', pick(`${id}.mode`), pad(i - 1))); };
  const voice = (i) => { const id = `v${i}`; return card(`Voice ${i}`, i === 1 ? 'magenta' : 'blue', [level(5 + i), pick(`${id}.src`)],
    h('div.sy-knobs', ...['tune', 'shape', 'detune', 'sub', 'glide', 'attack', 'sustain', 'release', 'route', 'level'].map((k) => knob(`${id}.${k}`)))); };
  const filt = (i) => card(`Filter ${i === 1 ? 'A' : 'B'}`, i === 1 ? 'yellow' : 'lime', pick(`f${i}.mode`),
    h('div.sy-knobs.wide', knob(`f${i}.cut`, { size: 'lg' }), knob(`f${i}.res`), knob(`f${i}.drive`)));
  const lfoLed = [h('span.sy-blink'), h('span.sy-blink')];
  const wave = (i) => h('div.sy-wave', h('div.row.between', h('span.lbl-x', `Wave ${i}`), lfoLed[i - 1]), h('div.row', knob(`l${i}.rate`), pick(`l${i}.shape`)));
  function stick() {
    const dot = h('i'), el = h('div.sy-stick', { title: 'Joystick: stays where you leave it. Patch Stick X and Stick Y to anything. Double-click to centre', role: 'img', 'aria-label': 'Joystick' }, dot);
    const at = (e) => { const r = el.getBoundingClientRect(); set('joy.x', (e.clientX - r.left) / r.width * 2 - 1); set('joy.y', 1 - (e.clientY - r.top) / r.height * 2); };
    let on = false; el.addEventListener('pointerdown', (e) => { e.preventDefault(); on = true; el.setPointerCapture(e.pointerId); at(e); }); el.addEventListener('pointermove', (e) => on && at(e)); el.addEventListener('pointerup', () => { on = false; }); el.addEventListener('pointercancel', () => { on = false; });
    el.dataset.rs = ''; el.reset = () => { putBack('joy.x'); putBack('joy.y'); }; el.moved = () => isMoved('joy.x') || isMoved('joy.y'); el.addEventListener('dblclick', el.reset);
    bind('joy.x', (v) => { dot.style.left = `${(v + 1) * 50}%`; }); bind('joy.y', (v) => { dot.style.top = `${(1 - v) * 50}%`; }); return el;
  }
  const fxCard = (i) => {
    const say = h('div.small.muted.sy-say'), ks = ['a', 'b', 'c'].map((k) => knob(`x${i}.${k}`)), mix = knob(`x${i}.mix`);
    const sel = pick(`x${i}.type`, { show: (t) => { say.textContent = FX[t][3]; ks.forEach((k, j) => { k.rename(FX[t][1][j] || '·'); k.classList.toggle('dead', !FX[t][1][j]); }); mix.classList.toggle('dead', !t); }, then: (t) => ['a', 'b', 'c'].forEach((k, j) => set(`x${i}.${k}`, FX[t][2][j])) });
    return card(`Effect ${i}`, i === 1 ? 'cyan' : 'violet', sel, h('div.sy-knobs', ks, mix), say);
  };

  // ---------------------------------------------------------- patch cables
  const jackO = {}, jackI = {}, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'sy-wires');
  const list = h('div.sy-cables'), bay = h('div.sy-bay');
  let from = null, ghost = null, cut = null;   // from = the socket you started at, [side, id]; cut = the cable you clicked
  const colour = (id) => CABLE[OUTS.findIndex((o) => o[0] === id) % CABLE.length], label = (a, id) => (panel && cfg.panel && panel.nameOf(a === OUTS ? 'o' : 'i', id)) || a.find((x) => x[0] === id)[1];
  function plug(a, b, depth = S.p.rig ? 1 : 0.5) {
    if (S.cables.some((c) => c[0] === a && c[1] === b)) return toast('Those two are already connected');
    if (S.cables.length >= MAX_CABLES) return toast(`That’s all ${MAX_CABLES} cables`);
    S.cables.push([a, b, depth]); recable(); return null;
  }
  const recable = () => { fold(); send({ cables: S.cables }); drawCables(); keep(); };
  const joined = (a, b) => S.cables.some((c) => c[0] === a && c[1] === b), isCut = (c) => cut && c[0] === cut[0] && c[1] === cut[1], pickWire = (c) => { if (!c && !cut) return; cut = c; wires(); };
  function cutWire() { if (!cut) return false; const left = S.cables.filter((c) => !isCut(c)); cut = null; if (left.length === S.cables.length) return false; if (!song) keepUndo(); S.cables = left; recable(); return true; }
  function choose(q) {   // lights up every socket it could go into
    from = q; if (q) pickWire(null); bay.classList.toggle('aim', !!q); for (const [side, all] of [['o', jackO], ['i', jackI]]) for (const k in all) { all[k].classList.toggle('sel', !!q && q[0] === side && q[1] === k); all[k].classList.toggle('may', !!q && q[0] !== side && !joined(...(side === 'i' ? [q[1], k] : [k, q[1]]))); all[k].classList.remove('here'); }
  }
  const nearJack = (x, y, side) => { let best = null, d = 40; const all = side === 'o' ? jackO : jackI; for (const k in all) { if (!all[k].offsetParent) continue; const r = all[k].firstChild.getBoundingClientRect(), z = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y); if (z < d) { d = z; best = k; } } return best; };
  const joinTo = (q, k) => (q[0] === 'o' ? plug(q[1], k, q[2]) : plug(k, q[1], q[2]));
  const jack = (side, [id, l, tip]) => {
    const el = h('button.sy-jack', { type: 'button', title: tip || l, 'aria-label': `${side === 'o' ? 'Output' : 'Input'}: ${l}` }, h('i'), h('span', l)); let at = null, went = false;
    (side === 'o' ? jackO : jackI)[id] = el; if (side === 'o') el.style.setProperty('--c', colour(id)); if (panel && panel.has(side, id)) el.classList.add('onpanel');
    const tapped = () => { const a = from; if (!a) return choose([side, id]); choose(null); if (a[0] !== side) return joinTo(a, id); if (a[1] !== id) choose([side, id]); return null; };
    el.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); el.setPointerCapture(e.pointerId); at = [e.clientX, e.clientY]; went = false; });
    el.addEventListener('pointermove', (e) => { if (!at) return; if (!went) { if (Math.hypot(e.clientX - at[0], e.clientY - at[1]) < 6) return; went = true; const w = side === 'i' && S.cables.filter((c) => c[1] === id).pop(); if (w) { if (!song) keepUndo(); S.cables = S.cables.filter((c) => c !== w); recable(); } choose(w ? ['o', w[0], w[2]] : [side, id]); } ghost = { q: from, x: e.clientX, y: e.clientY }; const to = from[0] === 'o' ? 'i' : 'o', n = nearJack(e.clientX, e.clientY, to); for (const k in (to === 'o' ? jackO : jackI)) (to === 'o' ? jackO : jackI)[k].classList.toggle('here', k === n); wires(); });
    el.addEventListener('pointerup', (e) => { if (!at) return; at = null; if (!went) { tapped(); return; } const q = from, k = nearJack(e.clientX, e.clientY, q[0] === 'o' ? 'i' : 'o'); ghost = null; choose(null); if (k) joinTo(q, k); wires(); });
    el.addEventListener('pointercancel', () => { at = null; ghost = null; choose(null); wires(); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapped(); } });
    return el;
  };
  const node1 = (tag, at) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
  function wires() {
    clear(svg); const b = bay.getBoundingClientRect(); if (!b.width) return; svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`); const tops = [];
    const mid = (el) => { const r = el.querySelector('i').getBoundingClientRect(); return [r.left + r.width / 2 - b.left, r.top + r.height / 2 - b.top]; };
    const line = (p, q, c, a, w) => { const sag = 24 + Math.hypot(p[0] - q[0], p[1] - q[1]) * 0.16, curve = [p, [p[0], p[1] + sag], [q[0], q[1] + sag], q], d = `M${p}C${curve.slice(1).join(' ')}`, on = w && isCut(w); if (on) svg.append(node1('path', { d, stroke: '#fff', 'stroke-width': 9 + Math.abs(a) * 2.6 })); svg.append(node1('path', { d, stroke: c, 'stroke-width': 1.6 + Math.abs(a) * 2.6 + (on ? 2 : 0) })); if (w) grab({ curve, on, name: `${label(OUTS, w[0])} into ${label(INS, w[1])}`, pick: () => pickWire(on ? null : w), cut: cutWire, make: node1, add: (n) => tops.push(n) }); };
    for (const c of S.cables) if (jackO[c[0]].offsetParent && jackI[c[1]].offsetParent) line(mid(jackO[c[0]]), mid(jackI[c[1]]), colour(c[0]), c[2], c); svg.append(...tops);
    if (ghost) line(mid((ghost.q[0] === 'o' ? jackO : jackI)[ghost.q[1]]), [ghost.x - b.left, ghost.y - b.top], ghost.q[0] === 'o' ? colour(ghost.q[1]) : '#aaa', 0.5);
  }
  bay.addEventListener('pointerdown', () => pickWire(null));
  const DEPTH = { label: 'Depth', min: -1, max: 1, def: 0.5 };
  list.dataset.rs = ''; list.reset = () => { if (song || JSON.stringify(S.cables) === JSON.stringify(orig.cables)) return; S.cables = copy(orig.cables); recable(); };
  function drawCables() {
    clear(list); if (panel) panel.wires();
    for (const c of S.cables) {
      const k = dial(DEPTH, () => c[2], (v) => { fold(); c[2] = Math.abs(v) < 0.015 ? 0 : v; send({ cables: S.cables }); wires(); keep(); }, { size: 'xs', label: '', help: { t: 'Cable strength', d: 'How strongly this cable moves what it’s plugged into. The middle is off, right pushes one way, left pushes the opposite way.' } }); delete k.dataset.rs; k.paint();
      list.append(h('div.sy-cable', { style: { '--c': colour(c[0]) } }, k, h('span', label(OUTS, c[0]), h('b', ' → '), label(INS, c[1])), h('button.btn.ghost.sm', { 'aria-label': `Unplug ${label(OUTS, c[0])} from ${label(INS, c[1])}`, onclick: () => { S.cables = S.cables.filter((x) => x !== c); recable(); } }, icon('x', 12))));
    }
    if (!S.cables.length) list.append(h('span.small.faint', 'No cables. Drag from an output to an input, or click one, then the other.'));
    for (const k in jackO) jackO[k].classList.toggle('used', S.cables.some((c) => c[0] === k)); for (const k in jackI) { const c = S.cables.find((x) => x[1] === k); jackI[k].classList.toggle('used', !!c); jackI[k].style.setProperty('--c', c ? colour(c[0]) : ''); }
    requestAnimationFrame(wires);
  }

  // ---------------------------------------------------------- sound from outside, and the panel (synth_gear.js: drawn after a real machine here, Pluton Lite has a design of its own)
  const plugged = { ext: null, mic: null }, unplugAll = () => { for (const k in plugged) unplug(k); };
  function unplug(k) { const q = plugged[k]; if (!q) return; plugged[k] = null; try { q.node.disconnect(); if (q.node.stop) q.node.stop(); } catch (e) { /* already gone */ } if (q.stream) q.stream.getTracks().forEach((t) => t.stop()); if (panel) panel.plugged(k, null); }
  async function plugIn(k) {   // ext = an audio file, over and over; mic = the microphone or whatever is plugged into the computer
    if (plugged[k]) { unplug(k); return; }
    if (k === 'ext') { const f = h('input', { type: 'file', accept: 'audio/*' }); f.addEventListener('change', async () => { const file = f.files[0]; if (!file) return; await power(true); if (!ac || !node) return; try { const c = ac, buf = await c.decodeAudioData(await file.arrayBuffer()); if (ac !== c) return; unplug(k); const s = new AudioBufferSourceNode(c, { buffer: buf, loop: true }); s.connect(node, 0, 0); s.start(); plugged[k] = { node: s }; panel.plugged(k, file.name); } catch (e) { toast('That file couldn’t be read as sound', 'err'); } }); f.click(); return; }
    await power(true); if (!ac || !node) return; const c = ac;
    try { const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (ac !== c) { stream.getTracks().forEach((t) => t.stop()); return; } const n = c.createMediaStreamSource(stream); n.connect(node, 0, 1); plugged[k] = { node: n, stream }; panel.plugged(k, 'Microphone'); toast('The microphone is on. Use headphones, or it can howl'); } catch (e) { toast('The microphone wasn’t allowed', 'err'); }
  }
  const panel = solarPanel ? solarPanel({ par, get: (id) => S.p[id], set, bind, show, homeOf, isMoved, putBack, press, gate: (i, on) => { if (on) { heard(); power(true).then(() => send({ gate: [i, 1] })); } else send({ gate: [i, 0] }); }, cables: () => S.cables, plug, replug: (list) => { S.cables = list; recable(); }, colour, send, power, isOn: () => !!ac, sounding: () => !!ac && !!(cfg.on.drone || song), cfg, keepCfg, plugIn,
    keyOn: (id, step, only, y, direct) => { heard(); power(true).then(() => send({ touch: y, on: [id, stepToNote(S.p.scale, S.p.root, step), only, direct] })); did('key'); }, toast, tempo: (v) => (v === undefined ? tempo.get() : tempo.set(v)), keyOff: (id) => send({ off: id }), arp: (o) => arpSet(o), undo: () => { if (!song) keepUndo(); }, songOn: () => !!song, endSong: () => { if (song) { send({ cut: true }); restore(); } }, keepSound: () => ({ S: copy(S), name, orig: copy(orig) }), loadSound: (p, title, was) => load(p, title, false, was || null), onlyThis: () => only('drone'), tools: () => [saveBtn, undoBtn, recBtn], backTo: (m) => { past.push({ name: m.name, S: m.S, orig: m.orig }); if (past.length > 30) past.shift(); undoBtn.disabled = false; }, noteName: (i) => noteName(stepToNote(S.p.scale, S.p.root, i)), wipe: () => resetAll.click(), isPressed: (i) => pressed.has(i),
    phones: (v) => { cfg.phones = v; keepCfg(); if (out && ac) out.gain.setTargetAtTime(v, ac.currentTime, 0.03); } }) : null;

  // ---------------------------------------------------------- sequencer + keys
  const steps = [];
  const stepEl = (i) => { const on = h('button.sy-osc', { type: 'button', 'aria-label': `Step ${i} on or off`, onclick: () => set(`s${i}.on`, 1 - S.p[`s${i}.on`]) }); bind(`s${i}.on`, (v) => on.classList.toggle('on', !!v)); const el = h('div.sy-step', knob(`s${i}.step`, { label: String(i), tip: `Step ${i}: how many scale steps from the root` }), on); steps.push(el); return el; };
  // which drones each step holds down: a chord on each drone, and they change by themselves. nums = [bit, the drone's number on this view]
  const lanes = [steps], holdGrid = (nums) => { const cols = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const id = `s${i}.dr`, bs = nums.map(([b, n]) => h('button.sy-hold', { type: 'button', 'aria-label': `Step ${i} holds drone ${n}`, onclick: () => set(id, S.p[id] ^ 1 << b) })), el = h('div.sy-step', h('span.mono.micro', String(i)), bs); bind(id, (v) => bs.forEach((x, j) => { const on = !!(v >> nums[j][0] & 1); x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); })); own(el, id); return el; }); lanes.push(cols);
    return h('div.sy-holds', h('div.sy-step', h('span.micro.faint', 'Step'), nums.map(([, n]) => h('span.mono.micro.sy-holdn', `Drone ${n}`))), cols); };
  bind('seq.len', (v) => lanes.forEach((l) => l.forEach((s, i) => s.classList.toggle('off', i >= v))));
  const keysEl = h('div.sy-keys'), held = new Map(), octL = h('span.mono.small', '');   // held: key index → how it's held
  // Two layouts: a piano, or 'tuned' = only notes of the scale, an octave on the A row and the rest on the Q row. Tunings a piano can't play
  // (19 equal, harmonics...) are always 'tuned'.
  const canPiano = () => SCALES[S.p.scale][1].every((c) => c % 100 === 0), piano = () => cfg.layout !== 'tuned' && canPiano(), rows = () => { const n = SCALES[S.p.scale][1].length; return n <= 8 ? n + HIGH.length : 16; }, fitsScale = (n) => SCALES[S.p.scale][1].includes(((n - S.p.root) % 12 + 12) % 12 * 100); let wasPiano = piano();
  const noteOf = (k) => piano() ? 48 + k + oct * 12 : stepToNote(S.p.scale, S.p.root, k + oct * SCALES[S.p.scale][1].length);
  const fixed = (n) => (!song || !cfg.fix || !piano() || fitsScale(n) ? n : fitsScale(n - 1) ? n - 1 : n + 1);   // Fix wrong notes: the nearest one that fits
  const heard = () => { if (!cfg.on.drone) turn('drone', 1); };   // playing a synth switches it on
  const toMod = () => root.dataset.at === 'mod', noteOn = (id, n, y) => { if (toMod()) { if (!cfg.on.mod) turn('mod', 1); power(true).then(() => nix.key(id, n)); return 'mod'; } heard(); power(true).then(() => send({ touch: y, on: [id, n] })); return 1; }, noteOff = (id, how) => (how === 'mod' ? nix.up(id) : send({ off: id }));   // on the Modular tab the keys play the modular
  function down(k, y) { const id = 'k' + k, mod = toMod(); if (mod) { if (!cfg.on.mod) turn('mod', 1); } else heard(); power(true).then(() => { if (held.has(k)) { if (mod) nix.key(id, fixed(noteOf(k))); else send({ touch: y, on: [id, fixed(noteOf(k))] }); did('key'); } }); held.set(k, mod ? 'mod' : 1); keysEl.children[k]?.classList.add('on'); keysEl.children[k]?.classList.toggle('wait', !!snap()); keysEl.children[k]?.style.setProperty('--y', y); }
  function up(k, force) { if (!held.has(k) || (latch && !force)) return; const how = held.get(k); held.delete(k); noteOff('k' + k, how); keysEl.children[k]?.classList.remove('on'); }
  const upAll = () => [...held.keys()].forEach((k) => up(k, true));
  const tap = (k, y) => { if (latch && held.has(k)) up(k, true); else down(k, y); };
  function drawKeys() {
    hintEl.textContent = hintAdv.textContent = canPiano() ? HINT[piano() ? 'piano' : 'tuned'] : 'This tuning has steps a piano doesn’t, one to a key.'; clear(keysEl); octL.textContent = oct > 0 ? `+${oct}` : String(oct).replace('-', '−');
    keysEl.classList.toggle('piano', piano());
    if (piano()) {
      for (let k = 0, w = 0; k < PIANO.length; k++) { const nt = noteOf(k), pc = k % 12, black = BLACK.includes(pc), el = h('button.sy-key' + (black ? '.black' : ''), { type: 'button', tabindex: '-1', dataset: { k }, title: fitsScale(nt) ? null : 'Outside this scale, so it may sound off', style: { '--w': w } }, h('span', noteName(nt)), h('small', PIANO[k].toUpperCase())); if (!black) w++; el.classList.toggle('root', (nt - S.p.root) % 12 === 0); el.classList.toggle('out', !fitsScale(nt)); el.classList.toggle('far', k > 12); if (held.has(k)) el.classList.add('on'); keysEl.append(el); }
      return;
    }
    const n = SCALES[S.p.scale][1].length, c = SCALES[S.p.scale][1];
    for (let k = 0; k < rows(); k++) { const nt = noteOf(k), el = h('button.sy-key' + (k % n === 0 ? '.root' : ''), { type: 'button', tabindex: '-1', dataset: { k } }, h('span', c.every((x) => x % 100 === 0) ? noteName(nt) : `${ROOTS[S.p.root]} ${Math.round(c[k % n])}`), h('small', (LOW[k] && k < n ? LOW[k] : HIGH[k - n] && k >= n ? HIGH[k - n] : '').toUpperCase())); if (held.has(k)) el.classList.add('on'); keysEl.append(el); }
  }
  const fingers = new Map(), keyAt = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.sy-key'); if (!el || el.parentNode !== keysEl) return null; const r = el.getBoundingClientRect(); return [+el.dataset.k, Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
  keysEl.addEventListener('pointerdown', (e) => { const a = keyAt(e); if (!a) return; e.preventDefault(); keysEl.setPointerCapture(e.pointerId); fingers.set(e.pointerId, a[0]); tap(a[0], a[1]); });
  keysEl.addEventListener('pointermove', (e) => { if (!fingers.has(e.pointerId)) return; const a = keyAt(e); if (!a) return; const was = fingers.get(e.pointerId); if (a[0] !== was) { fingers.set(e.pointerId, a[0]); down(a[0], a[1]); up(was, true); } else { send({ touch: a[1] }); keysEl.children[a[0]].style.setProperty('--y', a[1]); } });
  const lift = (e) => { if (fingers.has(e.pointerId)) { up(fingers.get(e.pointerId)); fingers.delete(e.pointerId); } }; keysEl.addEventListener('pointerup', lift); keysEl.addEventListener('pointercancel', lift);
  const HINT = { piano: 'A S D F G H J K L are the white keys, W E T Y U O P the black ones. Bright keys fit the sound.', tuned: 'Every key fits the sound, so nothing you press is wrong. A to J is the first octave, Q to U the next, I to [ goes higher still.' }, hintEl = h('span'), hintAdv = h('span'), layoutSeg = seg([['tuned', 'Always in tune'], ['piano', 'Piano']], cfg.layout || 'piano', (v) => { cfg.layout = v; keepCfg(); upAll(); wasPiano = piano(); drawKeys(); });
  const retune = () => { upAll(); drawKeys(); }; const shift = (d) => { oct = Math.min(2, Math.max(-2, oct + d)); retune(); };
  const rescale = () => { if (!piano() || !wasPiano) upAll(); wasPiano = piano(); drawKeys(); }; bind('scale', rescale); bind('root', rescale);   // on the piano a key keeps its note, so a change of key needn't cut you off
  const latchBtn = h('button.sy-flip', { type: 'button', title: 'Keys stay down until you press them again', 'aria-pressed': 'false', onclick: () => { latch = !latch; latchBtn.firstChild.className = 'led ' + (latch ? 'c' : 'off'); latchBtn.setAttribute('aria-pressed', String(latch)); if (!latch) upAll(); } }, h('span.led.off'), 'Latch');

  // ---- Snap to beat: your notes and drum hits wait for the next point on the beat (../synth/snap.js)
  cfg.snap = { on: 0, grid: 2, ...cfg.snap }; const snap = () => (cfg.snap.on ? cfg.snap.grid : 0);
  const snapSel = h('select.sy-sel', { 'aria-label': 'Snap to', title: 'How fine the beat is cut. Finer reacts sooner, coarser is steadier', onchange: () => { cfg.snap.grid = +snapSel.value; snapUI(); snapSel.blur(); } }, [[1, 'whole beats'], [2, 'half beats'], [4, 'quarter beats']].map(([v, l]) => h('option', { value: String(v) }, l)));
  const snapBtn = h('button.sy-flip', { type: 'button', title: 'Musicians call it quantize. Notes and drum pads you press wait for the beat, so they always land in time. The metronome at the top shows the beat', onclick: () => { cfg.snap.on = cfg.snap.on ? 0 : 1; snapUI(); } }, h('span.led'), 'Snap to beat'), snapBtn2 = h('button.sy-flip', { type: 'button', title: 'What you hit waits for the beat, so it always lands in time', onclick: () => snapBtn.click() }, h('span.led'), 'Snap to beat');
  function snapUI() { keepCfg(); send({ snap: snap() }); [snapBtn, snapBtn2].forEach((b) => { b.firstChild.className = 'led ' + (cfg.snap.on ? 'c' : 'off'); b.setAttribute('aria-pressed', String(!!cfg.snap.on)); }); snapSel.value = String(cfg.snap.grid); snapSel.hidden = !cfg.snap.on; if (!cfg.snap.on) [...keysEl.children].forEach((el) => el.classList.remove('wait')); } snapUI();

  const typing = (e) => e.target.closest?.('input:not([type=range]),select,textarea,[contenteditable]') || document.querySelector('.scrim') || e.ctrlKey || e.metaKey || e.altKey;
  const which = (e) => { const c = e.key.toLowerCase(), n = SCALES[S.p.scale][1].length; if (piano()) { const q = PIANO.indexOf(c); return q >= 0 ? q : null; } let k = LOW.indexOf(c); if (k >= 0) return k < Math.min(n, 16) ? k : null; k = HIGH.indexOf(c); return k >= 0 && k + n < rows() ? k + n : null; };
  const downKeys = new Map();   // physical key → what it plays, so letting go always matches
  const cutters = () => (toMod() ? nix : cfg.panel && panel && root.dataset.at === 'play' ? panel : { cutWire }), letGo = () => { choose(null); pickWire(null); nix.letGo(); if (panel) panel.letGo(); };
  const onDown = (e) => {
    if (e.defaultPrevented || typing(e)) return; if (e.key === 'Delete' || e.key === 'Backspace') { if (cutters().cutWire() || cutWire()) e.preventDefault(); return; } if (e.key === 'Escape') { letGo(); return; }
    if (panel && cfg.panel && root.dataset.at === 'play') {   // the drawn machine: your keyboard is its plates, drone keys and joystick
      if (!(song && cfg.handChords && /^Digit[1-7]$/.test(e.code)) && panel.key(e, true)) { e.preventDefault(); if (!e.repeat) downKeys.set(e.code, ['g', e.code]); return; }
      if (e.repeat) return; const c = e.key.toLowerCase(); if (c === 'b') { downKeys.set(e.code, ['b']); build(true); } else if (song && cfg.handChords && e.key >= '1' && e.key <= '7') pickChord(+e.key - 1); else if (DRUMKEYS.includes(c)) { e.preventDefault(); strike(DRUMKEYS.indexOf(c)); } return;
    }
    if (e.repeat) return; if (root.classList.contains('at-pan')) { const c = e.key.toLowerCase(); if (steel.press(c)) e.preventDefault(); else if (DRUMKEYS.includes(c)) { e.preventDefault(); strike(DRUMKEYS.indexOf(c)); } return; } const k = which(e);
    if (k !== null) { e.preventDefault(); downKeys.set(e.code, ['k', k]); tap(k, 0.3); } else if (toMod()) { const c = e.key.toLowerCase(); if (c === 'z' || c === 'x') shift(c === 'z' ? -1 : 1); else if (DRUMKEYS.includes(c)) { e.preventDefault(); strike(DRUMKEYS.indexOf(c)); } } else if (e.key.toLowerCase() === 'b') { downKeys.set(e.code, ['b']); build(true); } else if ((song ? cfg.handChords : cfg.simple) && e.key >= '1' && e.key <= '7') pickChord(+e.key - 1); else if (e.key >= '1' && e.key <= '6') { downKeys.set(e.code, ['p', +e.key - 1]); press(+e.key - 1, 1); } else if (DRUMKEYS.includes(e.key.toLowerCase())) { e.preventDefault(); strike(DRUMKEYS.indexOf(e.key.toLowerCase())); } else if (e.key.toLowerCase() === 'z') shift(-1); else if (e.key.toLowerCase() === 'x') shift(1);
  };
  const onUp = (e) => { const d = downKeys.get(e.code); if (!d) return; downKeys.delete(e.code); if (d[0] === 'k') up(d[1]); else if (d[0] === 'b') build(false); else if (d[0] === 'g') panel.key({ code: d[1] }, false); else press(d[1], 0); };
  const onBlur = () => { downKeys.clear(); build(false); if (!latch) upAll(); [...pressed].forEach((i) => press(i, 0)); if (panel) panel.release(); };
  document.addEventListener('keydown', onDown); document.addEventListener('keyup', onUp); window.addEventListener('blur', onBlur); window.addEventListener('resize', wires);

  // ---------------------------------------------------------- top bar: power, patches, recording, scope
  const powerTxt = h('span', 'Off'), powerBtn = h('button.sy-power', { type: 'button', 'aria-pressed': 'false', 'aria-label': 'Power', onclick: () => power(!ac) }, h('i'), powerTxt);
  const scope = h('canvas.sy-scope', { width: 640, height: 128, 'aria-hidden': 'true' }), sel = h('select.sy-sel', { 'aria-label': 'Patch' }), about = h('div.small.muted.sy-about'), peak = h('span.led.off', { title: 'Green: sounding. Yellow: the limiter is catching peaks' });
  const saveBtn = h('button.btn.sm', { type: 'button', title: 'Keep this sound', onclick: () => save() }, 'Save');
  const undoBtn = h('button.btn.sm', { type: 'button', disabled: true, title: 'Back to the patch before this one', onclick: () => { const q = past.pop(); if (q) { load(q.S, q.name, false, q.orig); undoBtn.disabled = !past.length; } } }, 'Back');
  function drawName() {
    clear(sel); const mine = saved.map((s) => h('option', { value: 'm' + s.id }, s.name)); if (mine.length) sel.append(h('optgroup', { label: 'My patches' }, mine));
    PATCH_KINDS.forEach(([k, t]) => sel.append(h('optgroup', { label: t }, FACTORY.map((f, i) => f.kind === k ? h('option', { value: 'f' + i }, f.name) : null))));
    const m = saved.find((s) => s.name === name), f = FACTORY.findIndex((x) => x.name === name);
    if (m) sel.value = 'm' + m.id; else if (f >= 0) sel.value = 'f' + f; else { sel.prepend(h('option', { value: '' }, name || 'Untitled')); sel.value = ''; }
    tilesNow(); about.textContent = song ? '' : m ? '' : f >= 0 ? FACTORY[f].d : name === ZERO ? 'Nothing sounds until you turn something up.' : name === 'Surprise' ? 'A chance patch. Save it if you like it.' : ''; delBtn.hidden = !m;
  }
  sel.addEventListener('change', () => { const v = sel.value; sel.blur(); if (v[0] === 'f') load(FACTORY[+v.slice(1)], FACTORY[+v.slice(1)].name); else if (v[0] === 'm') { const s = saved.find((x) => String(x.id) === v.slice(1)); if (s) load(s.params, s.name); } });
  const fetchSaved = async () => { try { const all = await api.list('patches', { limit: 500 }); saved = all.filter((x) => !x.params?.beat); beats = all.filter((x) => x.params?.beat).sort((a, b) => a.name.localeCompare(b.name)); } catch (e) { /* offline: built-ins still work */ } if (alive) { drawTiles(); drawName(); drawBeats(); } };   // saved beats live in the same table, marked by params.beat
  function save() {
    const was = saved.find((s) => s.name === name), box = input(was ? name : '', { placeholder: 'Patch name', maxlength: 60 });
    modal('Save patch', box, [{ label: 'Cancel' }, { label: 'Save', primary: true, onclick: async () => {
      const t = box.value.trim(); if (!t) { toast('Give it a name'); return true; } if (FACTORY.some((f) => f.name === t)) { toast('That name belongs to a built-in patch'); return true; }
      const same = saved.find((s) => s.name === t); try { await api.save('patches', { ...(same ? { id: same.id } : {}), name: t, params: { p: S.p, cables: S.cables } }); name = t; orig = copy(S); paintAll(); keep(); await fetchSaved(); toast(same ? 'Patch updated' : 'Patch saved', 'ok'); } catch (e) { toast(e.message, 'err'); return true; } return false; } }]);
  }
  const delBtn = h('button.btn.ghost.sm', { type: 'button', hidden: true, title: 'Delete this saved patch', 'aria-label': 'Delete this saved patch', onclick: async () => { const s = saved.find((x) => x.name === name); if (!s || !(await confirmBox('Delete patch', `Delete “${s.name}”? The sound stays on the panel until you load another.`))) return; try { await api.del('patches', s.id); await fetchSaved(); } catch (e) { toast(e.message, 'err'); } } }, icon('trash', 14));
  function surprise() {   // chance, kept inside ranges that sound good together
    const r = Math.random, p = {}, of = (a) => a[Math.floor(r() * a.length)], b = (a, c) => a + r() * (c - a);
    const root = Math.floor(r() * 12), low = 24 + root, chord = of([[0, 12, 19, 24], [0, 7, 12, 19], [0, 12, 15, 19], [0, 5, 12, 17], [0, 12, 14, 19]]);
    p.root = root; p.scale = of([1, 2, 3, 4, 5, 6, 7, 9]);
    for (let i = 1; i <= 4; i++) Object.assign(p, { [`d${i}.pitch`]: low + chord[i - 1] + (i > 2 ? of([0, 12]) : 0), [`d${i}.stack`]: of([0, 1, 1, 2, 2, 5, 6]), [`d${i}.shape`]: b(0, 0.8), [`d${i}.spread`]: b(0.05, 0.5), [`d${i}.drift`]: b(0.1, 0.6), [`d${i}.tangle`]: r() < 0.2 ? b(0.1, 0.4) : 0, [`d${i}.level`]: i < 3 || r() < 0.5 ? b(0.4, 0.7) : 0, [`d${i}.hold`]: i < 3 || r() < 0.6 ? 1 : 0, [`d${i}.fade`]: b(1, 6), [`d${i}.route`]: r() });
    for (const i of [5, 6]) Object.assign(p, { [`d${i}.pitch`]: low + of([-12, 0, 12, 24]), [`d${i}.ratio`]: of([0.25, 0.5, 1.5, 2, 3, b(0.1, 4)]), [`d${i}.mode`]: Math.floor(r() * 4), [`d${i}.cross`]: b(0, 0.6), [`d${i}.tone`]: b(0.2, 0.6), [`d${i}.level`]: r() < 0.35 ? b(0.25, 0.5) : 0 });
    for (const i of [1, 2]) Object.assign(p, { [`v${i}.shape`]: r(), [`v${i}.tune`]: of([-12, 0, 0, 12]), [`v${i}.detune`]: b(0, 0.3), [`v${i}.attack`]: 0.005 * 400 ** r(), [`v${i}.release`]: b(0.5, 6), [`v${i}.sustain`]: r(), [`v${i}.glide`]: r() < 0.4 ? b(0.1, 1) : 0.02, [`v${i}.src`]: of([0, 1, 2]), [`f${i}.cut`]: 250 * 14 ** r(), [`f${i}.res`]: b(0.1, 0.7), [`f${i}.drive`]: b(0, 0.6), [`l${i}.rate`]: 0.03 * 30 ** r(), [`l${i}.shape`]: of([0, 0, 1, 5, 6]) });
    const x1 = of([4, 5, 6, 7, 8, 9, 12]), x2 = of([1, 1, 2, 3]); [[1, x1], [2, x2]].forEach(([i, t]) => { p[`x${i}.type`] = t; ['a', 'b', 'c'].forEach((k, j) => { p[`x${i}.${k}`] = Math.min(1, Math.max(0, FX[t][2][j] + b(-0.2, 0.2))); }); p[`x${i}.mix`] = b(0.2, 0.6); });
    p['seq.on'] = r() < 0.5 ? 1 : 0; p['seq.bpm'] = 25 * 8 ** r(); p['seq.dir'] = of([0, 1, 2]); p['seq.len'] = of([3, 5, 7, 8]); for (let i = 1; i <= 8; i++) { p[`s${i}.step`] = Math.floor(b(-2, 9)); p[`s${i}.on`] = r() < 0.8 ? 1 : 0; }
    load({ p, cables: [['l1', 'f1.cut', b(0.2, 0.6)], ['l2', 'f2.cut', b(0.2, 0.6)], [of(['wander', 'l1', 'l2']), of(['d1.level', 'd2.level', 'shape', 'x1.mix', 'x1.a']), b(-0.5, 0.5)]] }, 'Surprise'); power(true);
  }

  const recBtn = h('button.btn.sm.sy-rec', { type: 'button', title: 'Record what you hear to a WAV file (stereo, 24-bit)', onclick: async () => { if (rec) { send({ rec: false }); return; } await power(true); if (!node) return; rec = { parts: [], n: 0, rate: ac.sampleRate, at: new Date(), title: song ? name : '' }; send({ rec: true }); recBtn.classList.add('on'); recTxt.textContent = '0:00'; } }), recTxt = h('span', 'Record'); recBtn.append(h('i'), recTxt);
  function recAdd([l, r]) {
    if (!rec) return; const b = new Uint8Array(l.length * 6), put = (o, x) => { const v = Math.round(Math.max(-1, Math.min(1, x)) * 8388607); b[o] = v & 255; b[o + 1] = v >> 8 & 255; b[o + 2] = v >> 16 & 255; };
    for (let i = 0; i < l.length; i++) { put(i * 6, l[i]); put(i * 6 + 3, r[i]); } rec.parts.push(new Blob([b])); rec.n += l.length;
    const s = Math.floor(rec.n / rec.rate); recTxt.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 1800 && !rec.end) { rec.end = true; send({ rec: false }); toast('Half an hour recorded: saving it'); }
  }
  function recSave() {
    const q = rec; rec = null; recBtn.classList.remove('on'); recTxt.textContent = 'Record'; if (!q || !q.n) return;
    const hd = new DataView(new ArrayBuffer(44)), t = (o, s) => [...s].forEach((c, i) => hd.setUint8(o + i, c.charCodeAt(0))), bytes = q.n * 6;
    t(0, 'RIFF'); hd.setUint32(4, 36 + bytes, true); t(8, 'WAVEfmt '); hd.setUint32(16, 16, true); hd.setUint16(20, 1, true); hd.setUint16(22, 2, true); hd.setUint32(24, q.rate, true); hd.setUint32(28, q.rate * 6, true); hd.setUint16(32, 6, true); hd.setUint16(34, 24, true); t(36, 'data'); hd.setUint32(40, bytes, true);
    const d = q.at, z = (x) => String(x).padStart(2, '0'), file = `Charon - ${(q.title || name || 'Untitled').replace(/[\\/:*?"<>|]/g, ' ')} - ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}.${z(d.getMinutes())}.${z(d.getSeconds())}.wav`;
    saveFile(new Blob([hd, ...q.parts], { type: 'audio/wav' }), file, 'Recording saved to Downloads');
  }

  const g = scope.getContext('2d'), grad = g.createLinearGradient(0, 0, 640, 0); grad.addColorStop(0, '#fe01a2'); grad.addColorStop(0.5, '#dc01fe'); grad.addColorStop(1, '#00e5ff');
  function trace(d, si) {
    g.clearRect(0, 0, 640, 128); g.strokeStyle = grad; g.lineWidth = 2; g.beginPath(); let st = 0; if (d) for (let i = 1; i < 160; i++) if (d[(si + i - 1) & 511] <= 0 && d[(si + i) & 511] > 0) { st = i; break; }   // start on a rising edge so it stands still
    for (let i = 0; i < 340; i++) { const y = 64 - (d ? d[(si + st + i) & 511] : 0) * 68; i ? g.lineTo(i / 339 * 640, y) : g.moveTo(0, y); } g.stroke();
  }
  function idle() { trace(null); if (panel) panel.meter(null); spotNow(-1); bars.forEach((b) => b.style.setProperty('--v', 0)); lanes.forEach((l) => l.forEach((s) => s.classList.remove('now'))); peak.className = 'led off'; lfoLed.forEach((l) => l.style.setProperty('--v', 0)); }
  let soft = 1;
  function meter(m) {
    if (!alive || !ac) return; trace(m.scope, m.si); if (panel && cfg.panel) panel.meter(m); if (m.song) songNow(m.song); m.v.forEach((v, i) => bars[i] && bars[i].style.setProperty('--v', Math.min(1, Math.sqrt(v) * 1.1).toFixed(3)));
    spotNow(m.spot ?? -1); lanes.forEach((l) => l.forEach((s, i) => s.classList.toggle('now', i === m.step))); m.lfo.forEach((v, i) => lfoLed[i].style.setProperty('--v', ((v + 1) / 2).toFixed(2))); soft = Math.min(m.cut, soft + 0.02); peak.className = 'led ' + (soft < 0.97 ? 'y' : Math.max(m.l, m.r) > 0.003 ? 'g' : 'off');
  }

  // ---------------------------------------------------------- the big knobs (Simple view)
  const OWN = applyMacros(S, FLAT).p, mk = {};
  const BIG = { label: '', min: -1, max: 1, def: 0 };
  function fold() { if (!base || song) return; base = null; M = { ...FLAT }; paintM(); }   // a small knob was turned by hand: the big ones start again from here
  function paintM() { for (const k in mk) mk[k].paint(); }
  function lean(m) {   // what the panel would be with the big knobs here
    const from = base || { p: S.p, cables: S.cables }, q = applyMacros(from, m), diff = {}; for (const k in q.p) if (Math.abs(q.p[k] - S.p[k]) > 1e-9) diff[k] = q.p[k]; return { diff, cables: q.cables };
  }
  function macro(id, v) {
    M[id] = Math.abs(v) < 0.02 ? 0 : v; if (Math.abs(v) > 0.15) did(id);
    if (song) { send({ steer: M }); did('steer'); return; }
    if (!base) base = copy(S); const q = lean(M); Object.assign(S.p, q.diff); S.cables = q.cables.map((c) => [...c]); send({ set: q.diff }); send({ cables: S.cables }); keep();
  }
  const big = ([id, label, lo, hi, c, tip]) => { const k = mk[id] = dial(BIG, () => M[id], (v) => macro(id, v), { size: 'xl', label, tip }); k.paint(); return h('div.sy-big', { dataset: { c, m: id } }, k, h('div.sy-ends', h('span', lo), h('span', hi))); };
  let buildT = null, b = 0, rising = false, leant = {};
  function build(on) {   // hold to swell, let go to fall. Nothing on the panel moves, so it always lands where it began
    if (on === rising || (on && !cfg.simple && !song && !ac)) return; rising = on; buildEl.classList.toggle('on', on); if (on) power(true); if (buildT) return;
    buildT = setInterval(() => {
      b = Math.min(1, Math.max(0, b + (rising ? 0.05 / 4 : -0.05 / 2.5))); buildEl.style.setProperty('--v', b.toFixed(3)); if (b > 0.5) did('build'); const e = b * b * (3 - 2 * b), m = {}; for (const k in M) m[k] = M[k] + BUILD[k] * e;
      if (song) send({ steer: m });
      else { const q = lean(m).diff, back = {}; for (const k in leant) if (!(k in q)) back[k] = S.p[k]; leant = q; send({ set: { ...back, ...q } }); for (let i = 0; i < 6; i++) if (!pressed.has(i)) send({ light: [i, e] }); }
      if (b === 0 && !rising) { clearInterval(buildT); buildT = null; if (song) send({ steer: M }); else { const back = {}; for (const k in leant) back[k] = S.p[k]; send({ set: back }); } leant = {}; }
    }, 50);
  }
  const buildEl = h('button.sy-build', { type: 'button', 'aria-label': 'Build: hold to swell', title: 'Hold it and everything swells. Let go and it falls back' }, h('b', 'Build'), h('span', 'Hold, then let go'));
  buildEl.addEventListener('pointerdown', (e) => { e.preventDefault(); buildEl.setPointerCapture(e.pointerId); build(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) buildEl.addEventListener(t, () => build(false));
  const tiles = h('div.sy-sounds');
  function drawTiles() {
    clear(tiles); const tile = (key, t, d, go) => h('button.sy-tile', { type: 'button', dataset: { key }, onclick: () => { go(); power(true); did('sound'); } }, h('b', t), h('span', d));
    const part = (t, list) => { if (list.length) tiles.append(h('div.sy-kind', t), h('div.sy-tiles', list)); }, of = (p) => FACTORY.find((f) => f.name === p);
    part('Yours', saved.map((s) => tile(s.name, s.name, 'Saved by you', () => load(s.params, s.name)))); PATCH_KINDS.forEach(([k, t]) => part(t, SOUNDS.filter(([p]) => of(p).kind === k).map(([p, n, d]) => tile(p, n, d, () => load(of(p), p))))); tilesNow();
  }
  function tilesNow() { tiles.querySelectorAll('.sy-tile').forEach((t) => { const on = !song && t.dataset.key === name; t.classList.toggle('on', on); t.setAttribute('aria-pressed', String(on)); }); }

  // ---------------------------------------------------------- the song that writes itself
  const HIGHT = { drift: 0.22, gather: 0.42, rise: 0.7, breath: 0.3, peak: 1, release: 0.5, end: 0.16, groove: 0.6, bare: 0.24, wave: 0.65 };
  const arc = h('div.sy-arc'), songSay = h('div.sy-songsay'), songTxt = h('span'), songBtn = h('button.btn.primary.sy-play1', { type: 'button', onclick: () => (song && !song.ending ? songStop() : songStart()) }), numEl = input('', { type: 'text', inputmode: 'numeric', maxlength: 9, class: 'sy-num', 'aria-label': 'Song number', title: 'Every song has a number. Type one and press Enter to hear that song again, with the same mood, length, Drama and Pace' });
  numEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const n = parseInt(numEl.value, 10); if (n > 0) { numEl.blur(); songStart(n); } } });
  const skipBtn = h('button.btn.sm', { type: 'button', title: 'Move on to the next part', onclick: () => send({ skip: true }) }, 'Next part'), newBtn = h('button.btn.sm', { type: 'button', title: 'Fade into a different song', onclick: () => songStart() }, 'New song');
  const lenSel = h('select.sy-sel', { 'aria-label': 'Length', title: 'How long the song is', onchange: () => { cfg.length = +lenSel.value; keepCfg(); lenSel.blur(); } }, LENGTHS.map(([l, v]) => h('option', { value: String(v) }, l))); lenSel.value = String(cfg.length);
  const moodSel = h('select.sy-sel', { 'aria-label': 'Mood', title: 'Changing it while a song plays starts a new one', onchange: () => { cfg.mood = +moodSel.value; keepCfg(); moodSel.blur(); moodTip(); if (song && !song.ending) songStart(); } }, MOODS.map((m, i) => h('option', { value: String(i) }, m[0]))); moodSel.value = String(cfg.mood in MOODS ? cfg.mood : 0);
  const famSeg = seg([[0, 'Mixed'], [1, 'Minor'], [2, 'Major']], cfg.family || 0, (v) => { cfg.family = v; keepCfg(); send({ family: v }); if (song) song.opts.family = v; }); famSeg.title = 'Minor sounds darker and sadder, major brighter and happier. Works while a song plays'; famSeg.setAttribute('aria-label', 'Minor or major');
  const formSel = h('select.sy-sel', { 'aria-label': 'Layout', title: 'How the song is laid out: where it builds, peaks and rests. Changing it while a song plays starts a new one', onchange: () => { cfg.form = +formSel.value; keepCfg(); formSel.blur(); moodTip(); if (song && !song.ending) songStart(); } }, FORMS.map(([n, d], i) => h('option', { value: String(i), title: d }, n))); formSel.value = String(cfg.form in FORMS ? cfg.form : 0);
  const kindSel = h('select.sy-sel', { 'aria-label': 'Kind of song', title: 'What kind of song it plays. Changing it while a song plays starts a new one', onchange: () => { cfg.style = +kindSel.value; keepCfg(); kindSel.blur(); moodTip(); if (song && !song.ending) songStart(); } }, STYLES.map(([n, d], i) => h('option', { value: String(i), title: d }, n))); kindSel.value = String(cfg.style in STYLES ? cfg.style : 0);
  const moodTip = () => { if (!song) songTxt.textContent = +kindSel.value ? `${STYLES[+kindSel.value][0]}: ${STYLES[+kindSel.value][1]}.` : `${MOODS[+moodSel.value][5]}. ${STYLES[0][1]}.`; };
  const bigEl = h('div.sy-hands.sy-moments', h('span.lbl-x', 'Big moments'), MOMENTS.map(([id, label, tip]) => h('button.btn.sm', { type: 'button', title: tip, onclick: (e) => { send({ big: id }); const b = e.currentTarget; b.classList.add('on'); clearTimeout(b.t); b.t = setTimeout(() => b.classList.remove('on'), 900); did('big'); } }, label)));
  const feel = (k, label, tip) => { const d = dial({ label, min: 0, max: 1, def: 0.5 }, () => cfg[k], (v) => { cfg[k] = v; keepCfg(); send({ feel: [cfg.wild, cfg.pace] }); }, { label, tip }); d.paint(); return d; };
  // ---- options: your keys, and how much of each part the song uses
  const slide = (label, lo, hi, get, put, tip, def) => {   // a slider with words at its ends, and its reset button
    const val = h('span.mono'), i = h('input', { type: 'range', min: 0, max: 100, step: 1, 'aria-label': label, oninput: () => { put(+i.value / 100); el.paint(); }, ondblclick: () => el.reset() }), el = h('label.sy-slide', h('span', label, val), i, h('small', h('span', lo), h('span', hi))); el.help = { t: label, d: tip, v: () => String(Math.round(get() * 100)) }; el.dataset.rs = ''; el.reset = () => { put(def); el.paint(); }; el.moved = () => Math.abs(get() - def) > 0.004; el.firstChild.insertBefore(resetDot(el, label), val);
    el.paint = () => { const v = Math.round(get() * 100); i.value = String(v); val.textContent = String(v); el.classList.toggle('moved', el.moved()); }; el.paint(); return el;
  };
  const mixer = (k, ...a) => { const el = slide(...a.slice(0, 3), () => cfg.mix[k], (v) => { cfg.mix[k] = v; keepCfg(); send({ mix: cfg.mix }); did('mix'); }, a[3], MIX[k]); opts.push(el); return el; };
  const opts = [], opt = (k, label, tip) => { const d = dial({ label, min: 0, max: 1, def: MIX[k] }, () => cfg.mix[k], (v) => { cfg.mix[k] = v; keepCfg(); send({ mix: cfg.mix }); did('mix'); }, { label, tip }); d.paint(); opts.push(d); return d; };
  const soundSel = h('select.sy-sel', { 'aria-label': 'What your keys sound like', title: 'What your keys sound like in a song', onchange: () => { cfg.mix.sound = +soundSel.value; keepCfg(); send({ mix: cfg.mix }); soundSel.blur(); } }, KEYSOUNDS.map(([n], i) => h('option', { value: String(i) }, n))); soundSel.value = String(cfg.mix.sound);
  const fixBtn = h('button.sy-flip', { type: 'button', title: 'In a song, a faded key plays the nearest note that fits', onclick: () => { cfg.fix = !cfg.fix; keepCfg(); upAll(); fixUI(); } }, h('span.led.off'), 'Fix wrong notes'), fixUI = () => { fixBtn.firstChild.className = 'led ' + (cfg.fix ? 'c' : 'off'); fixBtn.setAttribute('aria-pressed', String(!!cfg.fix)); }; fixUI();
  const optBox = h('div.sy-opts', { hidden: !cfg.more }, h('div', h('div.lbl-x', 'Your keys'), h('div.sy-feel', opt('room', 'Make room', 'How far the song steps back while you play'), opt('tone', 'Tone', 'Darker or brighter notes'), opt('ring', 'Ring out', 'How long a note lasts after you let go')), h('div.row', soundSel, fixBtn)),
    h('div', h('div.lbl-x', 'The song'), h('div.sy-feel', opt('melody', 'Melody', 'How loud the song’s own notes are'), opt('chords', 'Chords', 'How loud the chords are'), opt('bass', 'Bass', 'How loud the low notes are')), h('div.row', h('button.btn.sm', { type: 'button', title: 'Every option back to where it started', onclick: () => { Object.assign(cfg.mix, MIX); cfg.fix = false; keepCfg(); send({ mix: cfg.mix }); opts.forEach((d) => d.paint()); soundSel.value = '0'; fixUI(); } }, 'Reset options'))));
  const cplx = mixer('busy', 'Key complexity', 'few, simple', 'many, complex', 'The notes the song plays: how often, and how elaborate. In the middle it’s as composed'), chg = mixer('change', 'Chord changes', 'hold one', 'every bar', 'How often the song moves to another chord');
  const slides = h('div.sy-slides', mixer('power', 'Intensity', 'calm', 'intense', 'The whole song softer and darker, or bigger, brighter and grittier. It still builds and falls'), cplx, chg, mixer('keys', 'Key influence', 'quiet', 'loud', 'How loud your own keys are against the song'));
  const moreBtn = h('button.btn.sm', { type: 'button', 'aria-expanded': String(!!cfg.more), onclick: () => { cfg.more = !cfg.more; keepCfg(); optBox.hidden = !cfg.more; moreBtn.setAttribute('aria-expanded', String(cfg.more)); moreBtn.textContent = cfg.more ? 'Fewer options' : 'More options'; } }, cfg.more ? 'Fewer options' : 'More options');
  // ---- drums: with the song they follow its calm parts and peaks; without one they keep their own beat
  const beatOn = (o) => { Object.assign(cfg.drums, o); keepCfg(); send({ drums: cfg.drums }); };
  const drumBtn = h('button.sy-flip.sy-drumon', { type: 'button', title: 'On or off at any time, also while a song plays', onclick: () => { beatOn({ on: cfg.drums.on ? 0 : 1 }); drumUI(); if (cfg.drums.on) { power(true); did('drums'); } } }, h('span.led.off'), h('span', 'Drums'));
  function drumUI() { const on = !!cfg.drums.on; drumBtn.firstChild.className = 'led ' + (on ? 'c' : 'off'); drumBtn.lastChild.textContent = on ? 'Drums on' : 'Drums off'; drumBtn.setAttribute('aria-pressed', String(on)); tempoEl.classList.toggle('dead', !!song); tempoEl.setAttribute('aria-disabled', String(!!song)); restBtn.hidden = !song || !cfg.drums.mine; swUI(); }
  const drumSel = (k, list, label) => { const el = h('select.sy-sel', { 'aria-label': label, title: list[cfg.drums[k]]?.tip, onchange: () => { beatOn({ [k]: +el.value }); el.title = list[+el.value].tip; el.blur(); } }, list.map((x, i) => h('option', { value: String(i) }, x.name))); el.value = String(cfg.drums[k]); return el; };
  const drumDial = (k, label, tip, p = {}) => { const d = dial({ label, min: 0, max: 1, def: DRUMS[k], ...p }, () => cfg.drums[k], (v) => beatOn({ [k]: v }), { label, tip }); d.paint(); return d; };
  const tempoEl = dial({ label: 'Speed', min: 40, max: 140, def: DRUMS.tempo, fmt: 'bpm' }, () => cfg.drums.tempo, (v) => setTempo(v), { label: 'Speed', tip: 'Beats a minute, for the drums, the pedal and the metronome. A song keeps its own time' }); tempoEl.paint();
  // ---- one speed for everything that isn't a song
  const setTempo = (v) => { if (S.p['seq.on'] && !cfg.drums.on && !song) { set('seq.bpm', v); return; } v = Math.min(140, Math.max(40, Math.round(v))); beatOn({ tempo: v }); send({ metro: { tempo: v } }); tide.tempo(v); tempoEl.paint(); metro.paint(); };
  const tempo = { set: setTempo, get: () => (S.p['seq.on'] && !cfg.drums.on && !song ? S.p['seq.bpm'] : cfg.drums.tempo) }, metro = metroBar({ cfg, keepCfg, send, power, audio: () => ac, tempo });
  const strike = (i) => { power(true).then(() => send({ hit: [i, 0.9] })); }, padEls = PADS.map((p, i) => h('button.sy-pad', { type: 'button', tabindex: '-1', onpointerdown: (e) => { if (e.button) return; e.preventDefault(); strike(i); } }, h('b', p), h('small', DRUMKEYS[i].toUpperCase())));
  // ---- your own beat: 6 drums by 16 steps a bar, 1 to 8 bars, one bar on screen at a time. Each hit is a digit: 3 soft, 6 normal, 9 hard, . = nothing
  const LOUD = [[3, 'Soft'], [6, 'Normal'], [9, 'Hard']], tier = (c) => (c === '.' ? '.' : +c < 5 ? '3' : +c < 8 ? '6' : '9'), undo = []; let brush = '6', stroke = null, spot = -1, litAt = -1, barAt = 0; const barsN = () => cfg.drums.pat[0].length / 16; cfg.drums.pat = cfg.drums.pat.map((l) => [...l].map(tier).join(''));
  const cells = PADS.map((p, d) => Array.from({ length: 16 }, (_, i) => h('button.sy-cell' + (i % 4 ? '' : '.b'), { type: 'button', tabindex: d || i ? '-1' : '0', dataset: { d, i } })));
  const paintCell = (d, i) => { const c = cfg.drums.pat[d][barAt * 16 + i], el = cells[d][i]; el.style.setProperty('--h', c === '.' ? 0 : +c / 9); el.classList.toggle('on', c !== '.'); el.setAttribute('aria-label', `${PADS[d]}, ${barsN() > 1 ? `bar ${barAt + 1}, ` : ''}beat ${(i >> 2) + 1}, step ${i % 4 + 1}: ${c === '.' ? 'empty' : LOUD.find((x) => x[0] === +c)[1].toLowerCase()}`); };
  const paintGrid = () => { barAt = Math.min(barAt, barsN() - 1); barUI(); cells.forEach((r, d) => r.forEach((_, i) => paintCell(d, i))); undoBeat.disabled = !undo.length; };
  const remember = (pat) => { undo.push([pat, cfg.beatName || '']); if (undo.length > 60) undo.shift(); };
  const newBeat = (pat, called = '', keepOld = true) => { if (keepOld) remember(cfg.drums.pat); cfg.beatName = called; beatOn({ pat }); paintGrid(); drawBeats(); };
  const put = (d, at, c) => { const i = barAt * 16 + at; if (cfg.drums.pat[d][i] === c) return; const pat = [...cfg.drums.pat]; pat[d] = pat[d].slice(0, i) + c + pat[d].slice(i + 1); beatOn({ pat }); paintCell(d, at); if (c !== '.' && ac && !cfg.drums.on) send({ hit: [d, +c / 9 * 0.84] }); };
  const begin = (d, i) => { stroke = { c: cfg.drums.pat[d][barAt * 16 + i] === brush ? '.' : brush, was: cfg.drums.pat, at: [d, i] }; put(d, i, stroke.c); }, end = () => { if (stroke && stroke.was !== cfg.drums.pat) { remember(stroke.was); undoBeat.disabled = false; } stroke = null; };
  const undoBeat = h('button.btn.sm', { type: 'button', disabled: true, title: 'Take back the last change to your beat', onclick: () => { if (undo.length) newBeat(...undo.pop(), false); } }, 'Undo');
  const startSel = h('select.sy-sel', { 'aria-label': 'Your saved beats and ready-made ones', title: 'Your saved beats, or a ready-made one for the bar on screen. Undo brings the last one back', onchange: () => { const v = startSel.value, b = v[0] === 'm' && beats.find((x) => 'm' + x.id === v); if (b) barAt = 0; if (b) newBeat(cleanBeat(b.params.beat).map((l) => [...l].map(tier).join('')), b.name); else if (BEATS[+v]?.p) fillBar(BEATS[+v].p.map((l) => [...l].map(tier).join(''))); startSel.blur(); } });
  const fillBar = (p) => newBeat(cfg.drums.pat.map((l, d) => l.slice(0, barAt * 16) + p[d] + l.slice(barAt * 16 + 16)), barsN() > 1 ? cfg.beatName : '');   // only the bar on screen
  const look = (n) => { barAt = n; const s = spot; paintGrid(); spot = -2; spotNow(s); };
  const barNos = Array.from({ length: MAXBARS }, (_, n) => h('button.sy-barno', { type: 'button', title: `Show bar ${n + 1}`, onclick: () => look(n) }, String(n + 1)));
  const moreBar = h('button.btn.sm', { type: 'button', title: 'Adds a copy of this bar after it, for you to change', onclick: () => { if (barsN() >= MAXBARS) return; const at = barAt * 16; barAt++; newBeat(cfg.drums.pat.map((l) => l.slice(0, at + 16) + l.slice(at)), cfg.beatName); look(barAt); } }, '+ Add bar');
  const lessBar = h('button.btn.ghost.sm', { type: 'button', title: 'Takes this bar out. Undo brings it back', onclick: () => { if (barsN() < 2) return; const at = barAt * 16; newBeat(cfg.drums.pat.map((l) => l.slice(0, at) + l.slice(at + 16)), cfg.beatName); look(barAt); } }, 'Remove bar');
  function barUI() { const n = barsN(); barNos.forEach((b, i) => { b.hidden = i >= n; b.classList.toggle('on', i === barAt); b.setAttribute('aria-pressed', String(i === barAt)); }); moreBar.disabled = n >= MAXBARS; lessBar.hidden = n < 2; }
  const mineNow = () => beats.find((b) => b.name === cfg.beatName);   // the saved beat you're working on
  function drawBeats() {
    clear(startSel); startSel.append(h('option', { value: '' }, 'Start from…')); if (beats.length) startSel.append(h('optgroup', { label: 'My beats' }, beats.map((b) => h('option', { value: 'm' + b.id }, b.name))));
    startSel.append(h('optgroup', { label: 'Ready-made' }, BEATS.map((b, i) => (b.p ? h('option', { value: String(i), title: b.tip }, b.name) : null)))); const b = mineNow(); startSel.value = b ? 'm' + b.id : ''; dropBeat.hidden = !b;
  }
  const saveBeat = h('button.btn.sm', { type: 'button', title: 'Keep this beat with a name', onclick: () => {
    if (cfg.drums.pat.every((l) => !/\d/.test(l))) { toast('The grid is empty'); return; }
    const pat = cfg.drums.pat, was = mineNow(), box = input(was ? was.name : '', { placeholder: 'Beat name', maxlength: 60 }); box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); box.closest('.modal').querySelector('.btn.primary').click(); } });
    modal('Save beat', box, [{ label: 'Cancel' }, { label: 'Save', primary: true, onclick: async () => {
      const t = box.value.trim(); if (!t) { toast('Give it a name'); return true; } await fetchSaved(); const same = beats.find((b) => b.name.toLowerCase() === t.toLowerCase());
      if (same && same.name !== was?.name) { toast(`You already have a beat called “${same.name}”. Pick another name`); return true; }
      try { await api.save('patches', { ...(same ? { id: same.id } : {}), name: t, params: { beat: pat } }); cfg.beatName = t; keepCfg(); await fetchSaved(); toast(same ? 'Beat updated' : 'Beat saved', 'ok'); } catch (e) { toast(e.message, 'err'); return true; } return false; } }]);
  } }, 'Save');
  const dropBeat = h('button.btn.ghost.sm', { type: 'button', hidden: true, title: 'Delete this saved beat', 'aria-label': 'Delete this saved beat', onclick: async () => { const b = mineNow(); if (!b || !(await confirmBox('Delete beat', `Delete “${b.name}”? It stays on the grid until you load another.`))) return; try { await api.del('patches', b.id); cfg.beatName = ''; keepCfg(); await fetchSaved(); } catch (e) { toast(e.message, 'err'); } } }, icon('trash', 14));
  const restBtn = h('button.sy-flip', { type: 'button', title: 'The song goes quiet for a moment before its peak. On: your beat stops for that too. Off: it plays right through', onclick: () => { beatOn({ rest: cfg.drums.rest ? 0 : 1 }); restUI(); } }, h('span.led'), 'Pause before the peak'), restUI = () => { restBtn.firstChild.className = 'led ' + (cfg.drums.rest ? 'c' : 'off'); restBtn.setAttribute('aria-pressed', String(!!cfg.drums.rest)); }; restUI();
  const nameEls = PADS.map((p, d) => h('button.sy-rowname', { type: 'button', tabindex: '-1', title: `Hear the ${p.toLowerCase()}`, onpointerdown: (e) => { if (e.button) return; e.preventDefault(); strike(d); } }, p, h('small', DRUMKEYS[d].toUpperCase())));
  const gridEl = h('div.sy-grid', { role: 'group', 'aria-label': 'Your beat, one bar at a time: 16 steps' }, h('i'), Array.from({ length: 16 }, (_, i) => h('span.sy-beatno' + (i % 4 ? '' : '.b'), i % 4 ? '' : String((i >> 2) + 1))), PADS.map((_, d) => [nameEls[d], cells[d]]));
  const cellAt = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.sy-cell'); return el && el.parentNode === gridEl ? [+el.dataset.d, +el.dataset.i] : null; };
  gridEl.addEventListener('pointerdown', (e) => { if (e.button || stroke) return; const a = cellAt(e); if (!a) return; e.preventDefault(); gridEl.setPointerCapture(e.pointerId); begin(...a); });
  gridEl.addEventListener('pointermove', (e) => { if (!stroke) return; const a = cellAt(e); if (!a) return; const [d, i] = stroke.at, s = Math.sign(a[1] - i); if (a[0] === d) for (let j = i; j !== a[1]; j += s) put(d, j, stroke.c); put(...a, stroke.c); stroke.at = a; }); gridEl.addEventListener('pointerup', end);
  gridEl.addEventListener('pointercancel', () => { if (stroke) { newBeat(stroke.was, cfg.beatName, false); stroke = null; } });   // it was a scroll, not a drawing
  gridEl.addEventListener('click', (e) => { const el = e.target.closest('.sy-cell'); if (el && !e.detail) { begin(+el.dataset.d, +el.dataset.i); end(); } });   // Enter or Space
  gridEl.addEventListener('keydown', (e) => { const el = e.target.closest('.sy-cell'), go = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!el || !go) return; e.preventDefault(); const to = cells[(+el.dataset.d + go[0] + 6) % 6][(+el.dataset.i + go[1] + 16) % 16]; el.tabIndex = -1; to.tabIndex = 0; to.focus(); });
  function spotNow(i) { if (i === spot) return; const a = i < 0 ? -1 : i - barAt * 16; cells.forEach((r) => { r[litAt]?.classList.remove('now'); r[a]?.classList.add('now'); }); barNos.forEach((b, n) => b.classList.toggle('now', n === i >> 4)); litAt = a; spot = i; }
  const mineEl = h('div.sy-mine', h('div.sy-minebar', h('span.small.muted', 'Press or drag'), seg(LOUD.map(([v, l]) => [String(v), l]), brush, (v) => { brush = v; }), startSel, saveBeat, dropBeat, undoBeat, h('button.btn.sm', { type: 'button', title: 'Empty the bar on screen', onclick: () => fillBar(PADS.map(() => '.'.repeat(16))) }, 'Clear'), restBtn), h('div.sy-bars', { role: 'group', 'aria-label': 'Bars' }, h('span.small.muted', 'Bars'), barNos, moreBar, lessBar), gridEl);
  const modeSeg = seg([['0', 'Plays itself'], ['1', 'My beat']], String(cfg.drums.mine), (v) => { beatOn({ mine: +v }); mineUI(); if (+v) did('mybeat'); }); modeSeg.title = 'A drummer that makes it up for you, or your own beat, drawn on a grid';
  function mineUI() { root.classList.toggle('mybeat', !!cfg.drums.mine); drumUI(); }
  const flash = (bits) => [...padEls, ...nameEls].forEach((el, j) => { const i = j % 6; if (!(bits >> i & 1)) return; el.classList.add('on'); clearTimeout(el.t); el.t = setTimeout(() => el.classList.remove('on'), 110); });
  const auto = (el) => { el.classList.add('sy-auto'); return el; };   // only while the drummer plays by itself
  const drumCard = () => card('Drums', 'cyan', [modeSeg, drumSel('kit', KITS, 'Drum kit'), auto(drumSel('beat', BEATS, 'Beat'))], h('div.sy-drums', h('div.sy-drumset', drumBtn, h('div.sy-feel', drumDial('level', 'Loudness', 'How loud the drums are'), drumDial('verb', 'Reverb', 'The room around the drums. All the way down is dry and close, all the way up is a huge hall'), tempoEl)), auto(h('div.sy-beatside', slide('Drum complexity', 'simple', 'complex', () => cfg.drums.busy, (v) => beatOn({ busy: v }), 'Fewer, plainer hits, or more hits, ghost notes and fills', DRUMS.busy), h('div.sy-pads', { role: 'group', 'aria-label': 'Drum pads' }, padEls)))), mineEl);
  function songStart(seed) {
    const form = +formSel.value, kind = +kindSel.value, late = (cfg.lately || []).slice(-4), kinds = (cfg.latelyKinds || []).slice(-5), what = (q) => kind || styleOf(q), roll = () => 1 + Math.floor(Math.random() * 99999); let n = seed || roll();
    if (!seed) for (let i = 0; i < 200 && (!form && late.includes(firstForm(n, what(n))) || !kind && kinds.includes(styleOf(n))); i++) n = roll();   // not a kind or a layout you just heard
    if (!form) cfg.lately = [...late, firstForm(n, what(n))]; if (!kind) cfg.latelyKinds = [...kinds, styleOf(n)]; keepCfg();
    const opts = { form, style: what(n), seed: n, mood: +moodSel.value, length: cfg.length, wild: cfg.wild, pace: cfg.pace, hands: hands(), mix: cfg.mix, family: cfg.family || 0 };
    if (!song) { build(false); clearInterval(buildT); buildT = null; b = 0; leant = {}; buildEl.style.setProperty('--v', 0); song = { before: { name, S: copy(S), M: { ...M }, base, orig } }; }
    yours.clear();
    song.opts = opts; song.ending = false; song.plan = ''; M = { ...FLAT }; base = null; paintM(); name = `Song ${n}`; numEl.value = String(n); if (rec) rec.title = name; upAll();
    if (node) send({ song: opts }); else power(true); songUI(); drawName(); did('song');
  }
  function songStop() { if (!song) return; if (!node) { restore(); return; } song.ending = true; songTxt.textContent = 'Fading out'; send({ song: null }); songUI(); }
  function songOver() { if (!song) return; if (song.ending === false && !alive) return; const on = cfg.pan.play && cfg.on.pan && !cfg.on.drone; power(false); if (on && alive) steel.ambient(true); }   // power(false) puts your own sound back on the panel; a handpan playing by itself carries on
  function restore() { const q = song.before; song = null; yours.clear(); ({ name, S, M, base, orig } = q); held.clear(); paintAll(); paintM(); drawCables(); songUI(); drawKeys(); drawName(); keep(); swap(); }
  // ---- your hands on the song: play the melody yourself, choose the chords yourself, or both
  const hands = () => ({ keys: cfg.handKeys, chords: cfg.handChords }), FEEL = ['bright', 'dark'];
  const handBtn = (k, label, tip) => { const el = h('button.sy-flip', { type: 'button', title: tip, onclick: () => { cfg[k] = !cfg[k]; keepCfg(); upAll(); send({ hands: hands() }); if (song) song.opts.hands = hands(); handUI(); did('hands'); } }, h('span.led.off'), label); el.k = k; return el; };
  const handBtns = [handBtn('handKeys', 'I play the keys', 'The song stops playing notes of its own. It keeps the drones, the build-ups and the changing sounds going under you'), handBtn('handChords', 'I pick the chords', 'The song follows the chords you press. It stays in one key while you do')], chordEl = h('div.sy-chords', { role: 'group', 'aria-label': 'Chords' }), handSay = h('div.micro.faint.sy-hint'); let padKey = '', padSteps = [];
  const pickChord = async (i) => {
    const p = padSteps[i]; if (p === undefined || song && song.ending) return; heard();
    if (!song) { mine = mine === p ? null : p; const c = mine; chordUI(); await power(true); if (!node || song || mine !== c) return; send({ chord: c === null ? null : chordOf(S.p.scale, S.p.root, c) }); did('chord'); return; }   // your own sound: press again to let go
    if (!node) return; if (!cfg.handChords) handBtns[1].click(); send({ pick: p }); [...chordEl.children].forEach((x, j) => { x.classList.toggle('on', i === j); x.setAttribute('aria-pressed', String(i === j)); }); did('chord'); };
  function handUI() { cplx.classList.toggle('dead', cfg.handKeys); chg.classList.toggle('dead', cfg.handChords); cplx.querySelector('input').disabled = cfg.handKeys; chg.querySelector('input').disabled = cfg.handChords; handBtns.forEach((el) => { const on = !!cfg[el.k]; el.firstChild.className = 'led ' + (on ? 'c' : 'off'); el.setAttribute('aria-pressed', String(on)); }); root.classList.toggle('handchords', cfg.handChords); root.classList.toggle('handkeys', cfg.handKeys && !!song); handSay.textContent = [cfg.handKeys && song ? 'The lit keys fit the chord best. Other bright keys work too, just don’t stay on them long.' : ''].filter(Boolean).join(' '); handSay.hidden = !handSay.textContent; chordUI(); }
  const chordSay = h('span.small.muted'), chordSel = h('select.sy-sel', { 'aria-label': 'Chord sound', title: 'What your chords sound like', onchange: () => { cfg.chords.sound = +chordSel.value; keepCfg(); send({ chordset: cfg.chords }); chordSel.blur(); } }, CHORDSOUNDS.map(([n, t], i) => h('option', { value: String(i), title: t }, n))); chordSel.value = String(cfg.chords.sound);
  const chordVol = dial({ label: 'Loudness', min: 0, max: 1, def: CHORDS.level }, () => cfg.chords.level, (v) => { cfg.chords.level = v; keepCfg(); send({ chordset: cfg.chords }); }, { label: 'Loudness', tip: 'How loud your chords are against the rest' }); chordVol.paint();
  function chordUI() {
    if (!built) return; chordSel.hidden = !!song; chordVol.classList.toggle('dead', !!song); padKey = '';
    chordSay.textContent = !song ? (mine === null ? 'Press one to hear it' : 'Press it again to stop') : cfg.handChords ? 'The song follows you. Each one takes about half a second to arrive' : 'The song picks its own. Press one to take over'; if (song) return;
    const pads = padsOf(S.p.scale, S.p.root); if (mine !== null && !pads.some((p) => p[0] === mine)) { mine = null; send({ chord: null }); } drawPads(pads, mine); fitKeys(mine === null ? null : chordOf(S.p.scale, S.p.root, mine).map((n) => ((Math.round(n) % 12) + 12) % 12));
  }
  const rechord = () => { if (song || !built) return; if (mine !== null) send({ chord: chordOf(S.p.scale, S.p.root, mine) }); chordUI(); }; bind('scale', rechord); bind('root', rechord);   // a new key or scale takes the chord with it
  function drawPads(pads, step) {
    const key = JSON.stringify(pads); if (key !== padKey) { padKey = key; padSteps = pads.map((p) => p[0]); clear(chordEl); (pads.length ? pads : [null]).forEach((p, i) => chordEl.append(p ? h('button.sy-chord', { type: 'button', onclick: () => pickChord(i) }, h('b', ROOTS[Math.round(p[1]) % 12] + (p[2] ? 'm' : '')), h('span', i ? FEEL[p[2]] : 'home'), h('small.mono', String(i + 1))) : h('div.small.muted', 'The chords appear when the song starts.'))); }
    [...chordEl.children].forEach((x, i) => { if (x.tagName !== 'BUTTON') return; const on = padSteps[i] === step; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
  }
  const fitKeys = (tones) => { const on = !!tones; [...keysEl.children].forEach((el, k) => el.classList.toggle('fits', on && tones.includes(((Math.round(noteOf(k)) % 12) + 12) % 12))); };
  function songUI() {
    handUI(); drumUI(); if (!song) fitKeys(null);
    const on = !!song; clear(songBtn); songBtn.append(icon(on && !song.ending ? 'pause' : 'play', 14), on ? (song.ending ? 'Play a song' : 'Stop') : 'Play a song'); [songBtn2, songBtn3, songBtn4].forEach((b) => b.replaceChildren(...[...songBtn.childNodes].map((x) => x.cloneNode(true)))); steel.retune(); root.classList.toggle('songing', on);
    bigEl.hidden = !on || song.ending || song.opts.style < 2; skipBtn.disabled = newBtn.disabled = !on || song.ending; lenSel.disabled = on; [rootSel, scaleSel, panKey].forEach((s) => { s.disabled = on; }); if (!on) { clear(arc); arc.append(...['drift', 'gather', 'rise', 'peak', 'release'].map((k) => h('i', { style: { '--w': 1, '--h': HIGHT[k] } }))); moodTip(); }
  }
  function songNow(m) {
    if (!song || song.ending) return;
    if (m.set) { for (const id in m.set) { S.p[id] = m.set[id]; if (!cfg.simple || id === 'scale' || id === 'root') (ctl[id] || []).forEach((c) => c(m.set[id])); } }
    if (m.cables) { S.cables = m.cables.map((c) => [...c]); if (!cfg.simple) drawCables(); }
    const plan = JSON.stringify(m.plan); if (plan !== song.plan) { song.plan = plan; clear(arc); m.plan.forEach(([k, bars, high]) => arc.append(h('i', { title: KINDS[k], style: { '--w': bars, '--h': (high || HIGHT[k]).toFixed(2) } }))); }
    [...arc.children].forEach((el, i) => { el.className = i < m.i ? 'past' : i === m.i ? 'now' : ''; el.style.setProperty('--p', i < m.i ? 1 : i === m.i ? m.along.toFixed(3) : 0); });
    drawPads(m.pads, m.step); fitKeys(cfg.handKeys ? m.tones : null);
    const s = Math.floor(m.secs), t = `${m.style > 1 ? STYLES[m.style][0] + ' · ' : ''}${FORMS[m.form][0]} · ${KINDS[m.kind]} · ${m.style > 1 ? '' : m.sound + ' · '}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (songTxt.textContent !== t) songTxt.textContent = t;
  }
  const rootSel = pick('root'), scaleSel = pick('scale');
  const adv = (el) => { el.classList.add('adv'); return el; }, full = (el) => { el.classList.add('adv', 'full'); return el; }, easy = (el) => { el.classList.add('easy'); return el; };
  function swap() {   // the panel's own sound and the other views' change places. A song that's playing finishes first
    const to = cfg.panel ? 'panel' : 'main'; if (to === where || song) return; const vol = S.p.volume, q = other || (to === 'panel' ? zero() : { name: FACTORY[0].name, S: cleanPatch(FACTORY[0]), orig: cleanPatch(FACTORY[0]), M: { ...FLAT }, base: null }); if (to === 'panel') Object.assign(q, asMachine(q)); build(false); clearInterval(buildT); buildT = null; b = 0; leant = {}; buildEl.style.setProperty('--v', 0);
    other = { name, S, orig, M, base }; where = to; if (to === 'panel') cfg.zeroed = true; keepCfg(); keepOther(); ({ name, S, orig, M, base } = q); S.p.volume = vol; past.length = 0; undoBtn.disabled = true; mine = null; send({ quiet: true }); send({ set: S.p }); send({ cables: S.cables }); held.clear(); paintAll(); paintM(); drawKeys(); drawCables(); drawName(); chordUI(); store();
  }
  function setView(v) { const simple = v === 'simple'; cfg.simple = simple; cfg.panel = v === 'panel'; keepCfg(); swap(); swUI(); upAll(); if (panel) panel.release(); root.classList.toggle('simple', simple); root.classList.toggle('panel', cfg.panel); if (coach && !simple) coach.stop(); drawKeys(); if (!simple) { paintAll(); drawCables(); } if (panel) panel.show(cfg.panel); drawKeys(); }
  function teach() { if (root.dataset.at !== 'play') ctx.go('/synth'); if (cfg.panel && panel) return panel.learn(); if (!cfg.simple) { setView('simple'); views.replaceWith(views = viewSeg()); } if (coach) coach.close(); coach = lesson(root, { recipe: ([, p, m]) => { load(FACTORY.find((f) => f.name === p), p); for (const k in m) macro(k, m[k]); paintM(); power(true); }, onEnd: () => { coach = null; cfg.learned = true; keepCfg(); } }); }
  // ---------------------------------------------------------- the spectrogram
  const specCfg = cfg.spec = Object.assign({ gain: -10, range: 90 }, cfg.spec), spec = specview({ live: true, cfg: specCfg, keep: keepCfg, name: () => `Charon - ${name || 'Untitled'}`, home: { notes: [27.5, 14080], even: [0, 10000] } });
  const specCard = h('section.card.sy-card.sy-spec', { dataset: { c: 'magenta' } }, h('div.card-h', h('div.t', 'Spectrogram'), h('div.tools', spec.liveBtn, seg([[10, '10 s'], [30, '30 s'], [120, '2 min']], cfg.specSpan, (v) => { cfg.specSpan = v; keepCfg(); spec.span(v); }), spec.picBtn, spec.fullBtn(() => specCard))),
    h('div.an-row', spec.zoomers, spec.scaleSeg, spec.styleSeg, spec.sizeSel, spec.gainEl, spec.rangeEl), spec.cv, spec.map, spec.under, spec.palRow);
  // ---------------------------------------------------------- the pedal: its own tab on this same page, so the sound never stops while you move between them
  const songBtn2 = h('button.btn.sm', { type: 'button', onclick: () => songBtn.click() });
  const tide = pedalPage({ setTempo, cfg, keepCfg, raw: () => node, send, power, dial, slide, card, adv, settings: ctx.state.settings, songBtn: songBtn2, songOn: () => !!song && !song.ending, face: microFace });
  const songBtn3 = h('button.btn.sm', { type: 'button', onclick: () => songBtn.click() }), panKey = pick('root', { label: 'Key' });
  const steel = panPage({ cfg, keepCfg, send, power, dial, audio: () => ac, key: () => [S.p.scale, S.p.root], keySel: panKey, snapBtn: snapBtn2, songBtn: songBtn3, songOn: () => !!song, open: () => ctx.go('/synth/handpan'), wake: () => { if (!cfg.on.pan) turn('pan', 1); } });
  const songBtn4 = h('button.btn.sm', { type: 'button', onclick: () => songBtn.click() }), nix = modPage({ cfg, keepCfg, send, power, dial, settings: ctx.state.settings, songBtn: songBtn4, wake: () => { if (!cfg.on.mod) turn('mod', 1); } });
  // ---------------------------------------------------------- the switches: each synth on or off by itself
  const HERE = { play: 'drone', mod: 'mod', pan: 'pan' }, SWITCH = [['drone', 'Drone synth', 'The synth on the Play tab'], ['mod', 'Modular', 'The one with cables, on the Modular tab'], ['pan', 'Handpan', 'The steel drum on the Handpan tab'], ['drums', 'Drums', 'The drum kit on the Play tab']];
  const swBtns = SWITCH.map(([k, l, d]) => { const el = h('button.sy-flip.sy-sw', { type: 'button', onclick: () => { if (k === 'drums') { drumBtn.click(); return; } if (k === 'drone' && song) { toast('The song plays on this synth. Stop the song first'); return; } const on = !cfg.on[k]; turn(k, on ? 1 : 0); if (on) power(true); } }, h('span.led'), h('span', l)); el.help = { t: l, d: `${d}. Switched off, it’s silent and the others carry on.`, v: () => (isOn(k) ? 'On' : 'Off') }; return el; }), isOn = (k) => (k === 'drums' ? !!cfg.drums.on : k === 'drone' && song ? true : !!cfg.on[k]);
  const onlyBtn = h('button.btn.sm.sy-only', { type: 'button', title: 'Switches the others off, so you only hear the synth on this tab', onclick: () => { only(HERE[root.dataset.at]); power(true); } }, 'Only this one');
  function swUI() { SWITCH.forEach(([k], i) => { const on = isOn(k), b = swBtns[i]; b.firstChild.className = 'led ' + (on ? 'c' : 'off'); b.setAttribute('aria-pressed', String(on)); if (k === 'drone') { b.lastChild.textContent = cfg.panel && solarPanel ? solarPanel.label : 'Drone synth'; b.help.t = b.lastChild.textContent; } }); }
  function turn(k, v) { if (k === 'pan' && !v && cfg.pan.play) steel.ambient(false); if (k === 'mod' && !v || k === 'drone' && !v) upAll(); if (k === 'drone' && !v && mine !== null) { mine = null; send({ chord: null }); chordUI(); } cfg.on[k] = v ? 1 : 0; keepCfg(); send({ play: { [k]: cfg.on[k] } }); swUI(); }
  function only(k) { for (const q of ['drone', 'mod', 'pan']) if (!!cfg.on[q] !== (q === k)) turn(q, q === k ? 1 : 0); if (cfg.drums.on) drumBtn.click(); if (player.isOn()) player.pause(); }
  const quietAll = () => { for (const q of ['drone', 'mod', 'pan']) if (cfg.on[q]) turn(q, 0); };
  const mineSw = h('button.sy-flip.sy-sw', { type: 'button', hidden: true, onclick: () => player.toggle() }, h('span.led.off'), h('span', 'My song')); mineSw.help = { t: 'My song', d: 'The file you picked on the Pedal tab. Pauses and plays it.', v: () => (player.isOn() ? 'Playing' : 'Paused') };
  const player = filePlayer({ cfg, keepCfg, power, audio: () => ac, node: () => node, slide, setTempo: (v) => setTempo(v), wake: () => tide.wake(), first: () => quietAll(), alone: () => { if (song) songStop(); quietAll(); if (cfg.drums.on) drumBtn.click(); }, changed: () => { if (!built) return; mineSw.hidden = !player.loaded(); mineSw.firstChild.className = 'led ' + (player.isOn() ? 'c' : 'off'); mineSw.setAttribute('aria-pressed', String(player.isOn())); } });
  const plate = h('div.sy-plate', { 'aria-hidden': 'true' }, h('b', 'CHARON'), h('span', 'Drone synthesizer'));
  const swBar = h('div.sy-on.both', { role: 'group', 'aria-label': 'Which synths are on' }, h('span.lbl-x', 'Synths on'), swBtns, mineSw, onlyBtn);
  ['scale', 'root'].forEach((k) => bind(k, () => steel.retune()));
  const tipBtn = h('button.sy-flip', { type: 'button', onclick: () => { cfg.tips = cfg.tips === false; keepCfg(); tipUI(); } }, h('span.led'), 'Explain things'), tipUI = () => { const on = cfg.tips !== false; tipBtn.firstChild.className = 'led ' + (on ? 'c' : 'off'); tipBtn.setAttribute('aria-pressed', String(on)); }; tipBtn.title = 'Point at anything to see what it does, in plain words'; tipUI();
  const TITLE = { '/synth': 'play', '/synth/modular': 'mod', '/synth/pedal': 'pedal', '/synth/handpan': 'pan' };
  function tab(path) { if (!(path in TITLE)) return false; const on = TITLE[path], was = root.dataset.at; root.dataset.at = on; root.classList.toggle('at-pedal', on === 'pedal'); root.classList.toggle('at-pan', on === 'pan'); root.classList.toggle('at-mod', on === 'mod'); if (was !== on) upAll(); if (HERE[on] && !cfg.on[HERE[on]] && !(ac && on === 'play')) { if (ac) turn(HERE[on], 1); else only(HERE[on]); } onlyBtn.hidden = !HERE[on]; nix.show(on === 'mod'); plate.firstChild.textContent = on === 'mod' ? 'NIX' : 'CHARON'; plate.lastChild.textContent = on === 'mod' ? 'Modular synthesizer' : 'Drone synthesizer'; tide.show(on === 'pedal'); steel.show(on === 'pan'); ctx.head.set({ title: 'Synth', tabs: TABS }); if (was && on !== was) window.scrollTo(0, 0); return true; }
  const viewSeg = () => seg([['simple', 'Simple'], ['all', 'Everything'], ...(solarPanel ? [['panel', solarPanel.label]] : [])], cfg.simple ? 'simple' : cfg.panel ? 'panel' : 'all', setView);
  let views = viewSeg();

  // ---------------------------------------------------------- the reset for the whole synth, the trackpad, the arpeggiator
  const resetAll = resetBtn('Reset synth', 'Puts every knob, switch and cable back to how this sound was when you loaded it. Back undoes it', () => { if (panel) panel.resetTouch(); if (song) { send({ free: [...yours] }); yours.clear(); M = { ...FLAT }; paintM(); send({ steer: M }); paintAll(); return; } load(orig, name); toast('Back to how the sound started', 'ok'); });
  const nTouch = () => SCALES[S.p.scale][1].length * 2 + 1 <= 26 ? SCALES[S.p.scale][1].length * 2 + 1 : 25, noteAt = (i) => stepToNote(S.p.scale, S.p.root, i + oct * SCALES[S.p.scale][1].length);
  const tpHow = {}, pad1 = canCatch() ? trackpad({ cfg, keepCfg, count: nTouch, noteAt, name: (i) => noteName(noteAt(i)).replace(/ .*/, ''), isRoot: (i) => i % SCALES[S.p.scale][1].length === 0, calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
    play: (n, y, i) => { tpHow[i] = noteOn('tp' + i, n, y); did('key'); }, stop: (i) => noteOff('tp' + i, tpHow[i]), touch: (y) => send({ touch: y }), turn: (id, d) => { macro(id, Math.min(1, Math.max(-1, M[id] + d))); paintM(); if (!cfg.simple) paintAll(); } }) : null; if (pad1) ['scale', 'root'].forEach((k) => bind(k, () => pad1.redraw()));
  const arpSet = (o) => { Object.assign(cfg.arp, o); keepCfg(); upAll(); if (panel && cfg.panel) panel.tell(); else send({ arp: cfg.arp }); arpUI(); }, arpSel = h('select.sy-sel', { 'aria-label': 'Arpeggiator', title: 'Hold some keys and they play one after another, in time with the beat', onchange: () => { arpSet({ mode: +arpSel.value }); arpSel.blur(); } }, ARPS.map(([n, d], i) => h('option', { value: String(i), title: d }, i ? `Arpeggio: ${n.toLowerCase()}` : 'No arpeggio'))), arpRate = h('select.sy-sel', { 'aria-label': 'Arpeggio speed', title: 'How many notes in a beat', onchange: () => { arpSet({ rate: +arpRate.value }); arpRate.blur(); } }, [[0.5, '1 in 2 beats'], [1, '1 a beat'], [2, '2 a beat'], [4, '4 a beat'], [8, '8 a beat']].map(([v, l]) => h('option', { value: String(v) }, l))), arpUI = () => { arpSel.value = String(cfg.arp.mode); arpRate.value = String(cfg.arp.rate); arpRate.hidden = !cfg.arp.mode; if (panel) panel.touchUI(); };
  const holdSay = () => h('p.small.muted', 'Tune a chord on each drone and switch its Hold off. Then light the drones each step should hold down, and press Run.'), mine1 = solarPanel && solarPanel.own, side = panel ? h('div.gr-side', h('div.lbl-x', mine1 ? 'Extras: not on the panel' : 'Extras: not on the real machine', ctx.host || mine1 ? null : h('a.sy-get', { href: '/colorlab#solar', title: 'The same panel as an instrument in Ableton Live, on the Mac' }, 'Get it as an Ableton plugin')),
    card('Chords on the drones', 'pink', [flip('seq.on')], holdSay(), holdGrid([[0, 1], [1, 2], [4, 3], [2, 4], [3, 5], [5, 6]])),
    ...[[1, 1], [2, 2], [3, 4], [4, 5]].map(([i, n]) => card(`Drone ${n}`, DC[i - 1], null, h('div.sy-knobs', ['pitch', 'spread', 'shape', 'drift', 'tangle', 'bend'].map((k) => knob(`d${i}.${k}`))), pick(`d${i}.stack`))),
    ...[[5, 3], [6, 6]].map(([i, n]) => card(`Drone ${n}`, DC[i - 1], null, h('div.sy-knobs', ['ratio', 'cross', 'tone', 'bend'].map((k) => knob(`d${i}.${k}`))), pick(`d${i}.mode`))),
    ...[[1, 'A'], [2, 'B']].map(([i, n]) => card(`VCO ${n}`, i === 1 ? 'magenta' : 'blue', pick(`v${i}.src`), h('div.sy-knobs', ['shape', 'detune', 'sub', 'glide'].map((k) => knob(`v${i}.${k}`))))),
    card('Filters', 'yellow', null, h('div.sy-knobs', knob('f1.drive', { label: 'Drive L' }), knob('f2.drive', { label: 'Drive R' }), knob('width'), knob('dirt')), h('div.row', pick('f1.mode', { label: 'Left filter type' }), pick('f2.mode', { label: 'Right filter type' }))),
    card('Sequencer', 'pink', [flip('seq.on'), pick('seq.dir')], h('div.sy-knobs', knob('seq.gate'), knob('seq.len'), ...[6, 7, 8].map((i) => knob(`s${i}.step`))))) : null;

  // ---------------------------------------------------------- the panel
  const root = h('div.sy' + (cfg.simple ? '.simple' : '') + (cfg.panel ? '.panel' : ''));
  root.append(
    metro.el, swBar, h('div.sy-bar1.both', views, h('button.btn.sm.sy-teach', { type: 'button', onclick: teach }, icon('spark', 14), 'Teach me'), steel.chip, tipBtn, adv(h('button.btn.sm.ghost', { type: 'button', onclick: words }, 'What the words mean')), plate),
    h('section.card.sy-top.both', { dataset: { noreset: '1' } }, powerBtn, h('div.sy-patch', h('div.row', adv(sel), saveBtn, undoBtn, panel ? h('button.btn.sm.only-panel', { type: 'button', title: 'Every knob down, every switch off, no cables. Back undoes it', onclick: () => load(EMPTY, ZERO) }, 'All to zero') : '', h('button.btn.sm', { type: 'button', title: 'Rolls a new patch', onclick: surprise }, icon('spark', 14), 'Surprise me'), delBtn), about), h('div.sy-out', scope, peak), knob('volume', { size: 'lg' }), recBtn, resetAll),
    panel ? h('div.gr-wrap', panel.el, side) : '',
    h('section.card.sy-card.sy-song', { dataset: { c: 'violet' } }, h('div.card-h', h('div.t', 'Song'), h('div.tools', kindSel, famSeg, moodSel, formSel, lenSel, adv(numEl))), h('div.sy-songrow', songBtn, h('div.sy-journey', arc, songSay), h('div.row', skipBtn, newBtn), h('div.sy-feel', feel('wild', 'Drama', 'How far the peaks rise above the calm'), feel('pace', 'Pace', 'Long slow parts, or quicker changes'))), bigEl, slides, h('div.sy-hands', h('span.lbl-x', 'You take over'), handBtns, moreBtn), handSay, optBox),
    drumCard(), tide.mini, h('div.pd.pd-file', { dataset: { c: 'pink' } }, player.card), tide.cards, steel.cards, nix.cards,
    easy(card('Sounds', 'orange', null, tiles)),
    easy(h('section.card.sy-card', { dataset: { c: 'pink' } }, h('div.card-h', h('div.t', 'Shape it')), h('div.sy-shape', h('div.sy-macros', MACROS.map(big)), buildEl))),
    h('div.sy-play.both', h('section.card.sy-card.sy-chordcard', { dataset: { c: 'violet' } }, h('div.card-h', h('div.t', 'Chords'), h('div.tools', chordSay, chordSel)), h('div.sy-chordrow', chordEl, chordVol)), card('Keys', 'orange', [snapBtn, snapSel, arpSel, arpRate, layoutSeg, latchBtn, adv(flip('keys.duo')), adv(rootSel), adv(scaleSel), h('button.btn.sm', { type: 'button', title: 'Octave down (Z)', 'aria-label': 'Octave down', onclick: () => shift(-1) }, '−'), octL, h('button.btn.sm', { type: 'button', title: 'Octave up (X)', 'aria-label': 'Octave up', onclick: () => shift(1) }, '+')], keysEl, easy(h('div.micro.faint.sy-hint', hintEl, ' Slide down a key for more expression. B is Build, Z and X go lower and higher. C V N M , . are the drums.')), adv(h('div.micro.faint.sy-hint', h('span.on-all', hintAdv, ' Slide down a key for more Key touch. 1–6 are the light pads, Z and X change octave, C V N M , . are the drums.'), h('span.on-panel', 'In this view your computer’s keys play the machine above; click these to play them. C V N M are the drums, B is Build.')))),
      pad1 ? card('Trackpad', 'lime', pad1.how, pad1.box) : ''),
    specCard,
    full(h('div.sy-g4', [1, 2, 3, 4].map(swarm))),
    full(h('div.sy-g4', clash(5), clash(6), voice(1), voice(2))),
    full(h('div.sy-g4', filt(1), filt(2), card('Movement', 'white', null, h('div.sy-move', h('div.stack', wave(1), wave(2)), stick())), card('Output', 'white', null, h('div.sy-knobs', knob('width'), knob('dirt'))))),
    full(h('div.sy-g2', card('Sequencer', 'pink', [flip('seq.on'), pick('seq.dir')], h('div.sy-seq', h('div.sy-steps', [1, 2, 3, 4, 5, 6, 7, 8].map(stepEl)), h('div.sy-knobs', knob('seq.bpm'), knob('seq.len'), knob('seq.gate')), h('div.lbl-x', 'Chords on the drones'), holdSay(), holdGrid([1, 2, 3, 4, 5, 6].map((n) => [n - 1, n])))), h('div.sy-g2', fxCard(1), fxCard(2)))),
    adv(card('Patch cables', 'teal', h('button.btn.sm', { type: 'button', onclick: () => { if (S.cables.length) { keepUndo(); S.cables = []; recable(); } } }, 'Unplug all'), bay, list)));
  view.append(root); songSay.append(songTxt); built = true; addSectionResets(root, (t, card) => { if (!song && card.closest('.sy > .adv, .sy > .gr-wrap')) keepUndo(); }); paintGrid(); drawBeats(); mineUI();
  bay.append(h('div', h('div.lbl-x', 'Outputs'), h('div.sy-jacks', OUTS.map((o) => jack('o', o)))), h('div', h('div.lbl-x', 'Inputs'), h('div.sy-jacks', INS.map((o) => jack('i', o)))), svg);
  ctl['seq.len'].forEach((c) => c(S.p['seq.len']));
  arpUI(); if (panel) panel.show(cfg.panel); const pop = popups(root, { on: () => cfg.tips !== false }); tab(ctx.path); ctx.onStay(tab); drawTiles(); drawName(); drawCables(); songUI(); idle(); spec.span(cfg.specSpan); fetchSaved(); if (!cfg.learned && cfg.simple && root.dataset.at === 'play') teach();
  ctx.host?.({ power, load: (n) => { const f = FACTORY.find((x) => x.name === n); if (f) load(f, f.name); }, tempo: (v) => tempo.set(v), follow: (p) => { for (const id in p) if (id in S.p && S.p[id] !== p[id]) { S.p[id] = clean(par(id), p[id]); (ctl[id] || []).forEach((c) => c(S.p[id])); } keep(); } });   // inside the plugin (plugin/solar), the music program turns the knobs too
  metro.paint(); const unfollow = metro.follow(), ro = new ResizeObserver(wires); ro.observe(bay);
  ctx.onCleanup(() => { alive = false; if (panel) panel.end(); spec.end(); pop.end(); player.end(); if (pad1) pad1.end(); clearTimeout(keepT); store(); clearInterval(buildT); if (coach) coach.close(); document.removeEventListener('keydown', onDown); document.removeEventListener('keyup', onUp); document.removeEventListener('visibilitychange', wakeUp); window.removeEventListener('blur', onBlur); window.removeEventListener('resize', wires); ro.disconnect(); unfollow(); power(false); });
}
