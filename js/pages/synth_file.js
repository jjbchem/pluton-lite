// Your own song: plays an audio file from this computer into the pedal, next to the synths (engine.js adds it just before the pedal).
// The file is read here and never sent anywhere or kept: pick it again after a reload. synth.js owns the audio.
import { h, icon, toast } from '../ui.js';

const clock = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
export function filePlayer({ cfg, keepCfg, power, audio, node, slide, alone, first, setTempo, wake, changed }) {
  const O = cfg.file = { level: 0.8, loop: 1, ...cfg.file }; let url = '', name = '', a = null, src = null, gain = null, home = null, at = 0, on = false, hold = false, taps = [];
  const g = () => O.level * O.level * 1.5;
  function drop() { if (a) { at = a.currentTime || at; a.pause(); a.removeAttribute('src'); a.load(); } if (src) { try { src.disconnect(); gain.disconnect(); } catch (e) { /* already gone */ } } a = src = gain = home = null; }
  function make(c) {   // the player belongs to one audio context, so it's made again after the power has been off
    if (home === c && a) return; drop(); home = c; const el = a = new Audio(); a.preload = 'auto'; a.loop = !!O.loop; a.src = url; if (at) a.currentTime = at; src = c.createMediaElementSource(a); gain = new GainNode(c, { gain: g() }); src.connect(gain);
    a.addEventListener('timeupdate', paintAt); a.addEventListener('loadedmetadata', paintAt); a.addEventListener('ended', () => { if (a === el) { on = false; at = 0; paint(); } }); a.addEventListener('error', () => { if (a !== el || !el.getAttribute('src')) return; toast('That file can’t be played here. MP3, M4A, WAV, FLAC and OGG work', 'err'); on = false; url = name = ''; drop(); paint(); });
  }
  async function play() {
    if (!url) { pickFile.click(); return; } if (!audio()) first(); on = true; paint(); const started = power(true), c = audio(); if (!c) { on = false; paint(); return; } make(c); const el = a; wake(); el.play().catch((e) => { if (a === el && e.name !== 'AbortError' && on && url) { on = false; paint(); toast('Press play once more to start it'); } });   // started inside the click, or a phone refuses
    await started; if (audio() === c && node() && a === el) gain.connect(node(), 0, 2);
  }
  function pause() { on = false; if (a) a.pause(); paint(); }
  function open(file) { if (!file) return; const was = url; drop(); at = 0; url = URL.createObjectURL(file); name = file.name.replace(/\.[^.]+$/, ''); if (was) URL.revokeObjectURL(was); taps = []; play(); }

  const pickFile = h('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.wav,.flac,.ogg', hidden: true, onchange: () => { open(pickFile.files[0]); pickFile.value = ''; } });
  const playIc = h('span'), playBtn = h('button.btn.primary', { type: 'button', onclick: () => (on ? pause() : play()) }, playIc, h('span')), title = h('b.pd-name'), t0 = h('span.mono.small'), t1 = h('span.mono.small'), bar = h('input.fp-bar', { type: 'range', min: 0, max: 1000, step: 1, 'aria-label': 'Place in the song', oninput: () => { hold = true; if (a && a.duration) { t0.textContent = clock(bar.value / 1000 * a.duration); } }, onchange: () => { hold = false; if (a && a.duration) { a.currentTime = at = bar.value / 1000 * a.duration; } } });
  const loopBtn = h('button.sy-flip', { type: 'button', title: 'Starts again when it ends', onclick: () => { O.loop = O.loop ? 0 : 1; keepCfg(); if (a) a.loop = !!O.loop; paint(); } }, h('span.led'), 'Repeat');
  const level = slide('Song loudness', 'quiet', 'loud', () => O.level, (v) => { O.level = v; keepCfg(); if (gain) gain.gain.setTargetAtTime(g(), home.currentTime, 0.03); }, 'How loud your song goes into the pedal', 0.8);
  const tapBtn = h('button.btn.sm', { type: 'button', title: 'Tap this in time with your song, at least four times. The pedal’s repeats then land on its beat', onclick: () => { const n = performance.now(); if (taps.length && n - taps[taps.length - 1] > 2000) taps = []; taps.push(n); if (taps.length > 9) taps.shift(); if (taps.length >= 4) { let b = 60000 / ((n - taps[0]) / (taps.length - 1)); while (b > 140) b /= 2; while (b < 40) b *= 2; setTempo(b); tapBtn.textContent = `Beat: ${Math.round(b)}`; } else tapBtn.textContent = `Tap ${4 - taps.length} more`; } }, 'Tap the beat');
  const onlyBtn = h('button.btn.sm', { type: 'button', title: 'Switches the synths and drums off, so you only hear your song and the pedal', onclick: () => { alone(); if (!on) play(); } }, 'Only my song'), other = h('button.btn.sm', { type: 'button', onclick: () => pickFile.click() }, 'Choose a file');
  const say = h('p.small.muted', 'Pick an MP3 or drop one here. It plays through the pedal, together with any synth that’s switched on. It stays on this computer.'), row = h('div.fp-row', playBtn, title, t0, bar, t1), more = h('div.fp-row', loopBtn, tapBtn, onlyBtn, level);
  const card = h('section.card.sy-card.fp', { dataset: { c: 'pink', noreset: '1' } }, h('div.card-h', h('div.t', 'Your own song'), h('div.tools', other)), pickFile, say, row, more);
  for (const e of ['dragenter', 'dragover']) card.addEventListener(e, (x) => { if (![...x.dataTransfer.types].includes('Files')) return; x.preventDefault(); card.classList.add('over'); }); card.addEventListener('dragleave', (x) => { if (!card.contains(x.relatedTarget)) card.classList.remove('over'); }); card.addEventListener('drop', (x) => { x.preventDefault(); card.classList.remove('over'); open(x.dataTransfer.files[0]); });
  function paintAt() { if (!a || hold) return; const d = a.duration; t0.textContent = clock(a.currentTime); t1.textContent = clock(d); bar.value = String(d ? a.currentTime / d * 1000 : 0); }
  function paint() { playIc.replaceChildren(icon(on ? 'pause' : 'play', 14)); playBtn.lastChild.textContent = on ? 'Pause' : 'Play'; title.textContent = name; say.hidden = !!url; row.hidden = more.hidden = !url; other.textContent = url ? 'Another file' : 'Choose a file'; loopBtn.firstChild.className = 'led ' + (O.loop ? 'c' : 'off'); loopBtn.setAttribute('aria-pressed', String(!!O.loop)); if (!url) tapBtn.textContent = 'Tap the beat'; changed(); }
  paint();
  return { card, toggle: () => (on ? pause() : play()), pause, isOn: () => on, loaded: () => !!url, off() { on = false; drop(); paint(); }, end() { drop(); if (url) URL.revokeObjectURL(url); url = ''; } };
}
