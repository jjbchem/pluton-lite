// Synth > Analyze a file: a spectrogram you can move around in. The file is read by the browser and never leaves the computer.
import { h, clear, icon, toast, seg } from '../ui.js';
import { specview, clockOf } from '../synth/specview.js';
import { fileRate } from '../synth/fftview.js';

const KEEP = 'pluton.analyzer.view', clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export default function analyzer(view) {
  const cfg = Object.assign({ vol: 0.7, follow: true }, (() => { try { return JSON.parse(localStorage.getItem(KEEP)) || {}; } catch (e) { return {}; } })()), keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(cfg)); } catch (e) { /* full */ } };
  let buf = null, title = '', dur = 0, alive = true, ac = null, src = null, vol = null, head = 0, started = 0, raf = 0;
  const now = () => (src ? Math.min(dur, head + Math.max(0, ac.currentTime - started)) : head);
  const sv = specview({ cfg, keep, name: () => title.replace(/\.[^.]+$/, ''), head: (moving) => (moving ? !!src : now()), seek, play: () => (src ? stop() : play()), moved: () => { if (src && cfg.follow) follow(false); } });
  const info = h('div.an-info'), clockEl = h('span.mono.an-clock', '0:00'), pickF = h('input', { type: 'file', accept: 'audio/*,video/mp4,video/quicktime,.wav,.mp3,.m4a,.aac,.flac,.ogg,.opus', hidden: true, onchange: () => { if (pickF.files[0]) open(pickF.files[0]); pickF.value = ''; } });

  const mono = (c) => { const n = buf.numberOfChannels, a = buf.getChannelData(0); if (c === 'left' || n === 1) return a.slice(); const r = buf.getChannelData(1); if (c === 'right') return r.slice(); const o = new Float32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = (a[i] + r[i]) / 2; return o; };
  async function open(f) {
    if (f.size > 1e9) { toast('That file is over 1 GB. Try a shorter piece of it.', 'err'); return; }
    info.textContent = `Reading ${f.name}…`;
    try {
      const bytes = await f.arrayBuffer(), b = await new OfflineAudioContext(1, 1, fileRate(bytes) || 48000).decodeAudioData(bytes); if (!alive) return; if (!b.length) throw new Error('empty');
      stop(); buf = b; title = f.name; dur = b.duration; head = 0; root.classList.add('has'); const sig = mono('mix'); sv.file(sig, b.sampleRate, 'mix', peaks(sig));
      info.textContent = `${title} · ${clockOf(dur)} · ${b.sampleRate / 1000} kHz · ${b.numberOfChannels === 1 ? 'mono' : b.numberOfChannels === 2 ? 'stereo' : `${b.numberOfChannels} channels, first two shown`}`; chSeg.hidden = b.numberOfChannels < 2; clear(chSeg); chSeg.append(seg([['mix', 'Both'], ['left', 'Left'], ['right', 'Right']], 'mix', (v) => sv.channel(mono(v), v)));
      playUI(); sv.cv.focus({ preventScroll: true });
    } catch (e) { info.textContent = buf ? title : ''; toast(`Couldn’t read ${f.name}. WAV, MP3, M4A, FLAC and OGG work.`, 'err'); }
  }
  function peaks(c) { const n = 1600, out = new Float32Array(n), k = c.length / n; for (let i = 0; i < n; i++) { const a = Math.floor(i * k), z = Math.max(a + 1, Math.floor((i + 1) * k)), hop = Math.max(1, Math.floor((z - a) / 400)); let m = 0; for (let j = a; j < z; j += hop) { const v = Math.abs(c[j]); if (v > m) m = v; } out[i] = m; } return out; }

  // ---------------------------------------------------------- listening
  function play() { if (!buf) return; if (!ac) { ac = new AudioContext(); vol = new GainNode(ac, { gain: cfg.vol * cfg.vol }); vol.connect(ac.destination); } ac.resume(); if (head >= dur - 0.02) head = 0; const s = src = new AudioBufferSourceNode(ac, { buffer: buf }); s.connect(vol); s.onended = () => { if (src === s) { src = null; head = 0; playUI(); } }; started = ac.currentTime; s.start(0, head); playUI(); }
  function stop() { if (src) { head = now(); const s = src; src = null; s.onended = null; s.stop(); } playUI(); }
  function seek(t) { const on = !!src; if (on) stop(); head = clamp(t, 0, dur); if (on) play(); else playUI(); }
  function playUI() { clear(playBtn); playBtn.append(icon(src ? 'pause' : 'play', 14), src ? 'Pause' : 'Play'); cancelAnimationFrame(raf); const tick = () => { const t = now(), V = sv.view; clockEl.textContent = `${clockOf(t, 0.1)} / ${clockOf(dur)}`; if (src && V && cfg.follow) sv.centre(t); sv.draw(); if (src && alive) raf = requestAnimationFrame(tick); }; tick(); }

  // ---------------------------------------------------------- the panel
  const followBtn = h('button.sy-flip', { type: 'button', title: 'The picture scrolls along while it plays. Zoom in to see it move. Dragging the picture turns this off', onclick: () => follow(!cfg.follow) }, h('span.led.off'), 'Follow playhead');
  function follow(on) { cfg.follow = on; keep(); followBtn.firstChild.className = 'led ' + (on ? 'c' : 'off'); followBtn.setAttribute('aria-pressed', String(on)); if (on && buf) sv.centre(now()); }
  const playBtn = h('button.btn.primary', { type: 'button', onclick: () => (src ? stop() : play()) }), openBtn = (big) => h('button.btn' + (big ? '.primary' : ''), { type: 'button', onclick: () => pickF.click() }, icon('folder', 14), big ? 'Choose a file' : 'Open another'), chSeg = h('span');
  const volVal = h('span.mono', String(Math.round(cfg.vol * 100))), volIn = h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: cfg.vol, 'aria-label': 'Volume', oninput: () => { cfg.vol = +volIn.value; volVal.textContent = String(Math.round(cfg.vol * 100)); keep(); if (vol) vol.gain.value = cfg.vol * cfg.vol; } });
  const root = h('div.sy.an', pickF,
    h('section.card.an-drop', { dataset: { c: 'magenta' } }, h('b', 'Drop a sound file here'), h('span.small.muted', 'WAV, MP3, M4A, FLAC, OGG, and the sound from most MP4 videos. It stays on this computer.'), openBtn(true)),
    h('section.card.sy-card.an-main', { dataset: { c: 'magenta' } },
      h('div.an-row', playBtn, followBtn, clockEl, info, h('span.grow'), h('label.an-s', { title: 'How loud it plays' }, h('span', 'Volume', volVal), volIn), openBtn(false)),
      h('div.an-row', sv.gainEl, sv.autoBtn, sv.rangeEl, sv.styleSeg, sv.sizeSel, sv.winSel, sv.scaleSeg, chSeg),
      h('div.an-row', sv.zoomers, h('span.grow'), sv.palRow, sv.picBtn, sv.fullBtn(() => root)),
      h('div.an-stage', sv.cv, sv.map, sv.under)));
  view.append(root); follow(cfg.follow); playUI();
  const over = (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); root.classList.add('over'); } }, out = (e) => { if (!e.relatedTarget) root.classList.remove('over'); }, drop = (e) => { root.classList.remove('over'); const f = e.dataTransfer?.files?.[0]; if (f) { e.preventDefault(); open(f); } };
  document.addEventListener('dragover', over); document.addEventListener('dragleave', out); document.addEventListener('drop', drop);
  return () => { alive = false; stop(); cancelAnimationFrame(raf); if (ac) ac.close(); sv.end(); document.removeEventListener('dragover', over); document.removeEventListener('dragleave', out); document.removeEventListener('drop', drop); };
}
