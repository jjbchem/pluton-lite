// Plays notes with a Mac trackpad: click the box and the pointer is caught (Pointer Lock). A web page only hears one finger's movement, so it's one note
// at a time: across = which note, up and down = its tone, press = play. Two fingers up or down change Brightness, a pinch changes Space. Esc lets go.
import { h, seg } from '../ui.js';

export const canCatch = () => 'requestPointerLock' in HTMLElement.prototype && matchMedia('(any-pointer: fine)').matches;
export function trackpad({ cfg, keepCfg, noteAt, count, name, isRoot, play, stop, touch, turn, calm }) {
  const O = cfg.trackpad = { how: 'press', ...cfg.trackpad }; let x = 0.5, y = 0.5, on = false, free = false, now = null, idle = 0, trail = [], raf = 0;
  const cv = h('canvas.tp-cv', { width: 1200, height: 260, 'aria-hidden': 'true' }), say = h('span'), box = h('button.tp-box', { type: 'button', 'aria-label': 'Play with the trackpad', title: 'Click here, then use the trackpad to play. Esc brings the pointer back', onclick: () => { if (!on) catchIt(); } }, cv, say), g = cv.getContext('2d');
  const col = () => Math.min(count() - 1, Math.floor(x * count())), SAY = { press: 'Press to play. Hold and slide to glide', slide: 'Move your finger to play. Stop to let it fade' };
  // if the browser won't hand the pointer over, the box still plays while the pointer is on it
  async function catchIt() { try { await box.requestPointerLock(); } catch (e) { free = on = true; box.classList.add('on'); tell(); wake(); } }
  function start() { const c = col(); if (now === c) { touch(y); return; } const was = now; now = c; play(noteAt(c), y, c); if (was !== null) stop(was); }
  function end() { if (now === null) return; stop(now); now = null; }
  const move = (e) => { if (!on) return; if (free) { const r = box.getBoundingClientRect(), a = (e.clientX - r.left) / r.width, b = (e.clientY - r.top) / r.height; if (a < 0 || a > 1 || b < 0 || b > 1) { end(); return; } x = Math.min(0.9999, a); y = b; } else { x = Math.min(0.9999, Math.max(0, x + e.movementX / 620)); y = Math.min(1, Math.max(0, y + e.movementY / 330)); } trail.push([x, y, performance.now()]); if (trail.length > 40) trail.shift(); if (O.how === 'slide') { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) { start(); clearTimeout(idle); idle = setTimeout(end, 260); } } else if (now !== null) start(); wake(); };
  const down = (e) => { if (!on || e.button) return; if (free && !box.contains(e.target)) { letGo(); return; } e.preventDefault(); clearTimeout(idle); start(); wake(); }, up = () => { if (on && O.how === 'press') { end(); wake(); } };
  const wheel = (e) => { if (!on || free && !box.contains(e.target)) return; e.preventDefault(); turn(e.ctrlKey ? 'space' : 'bright', (e.ctrlKey ? -e.deltaY * 0.01 : e.deltaY * 0.0025) * (e.ctrlKey ? 1 : -1)); };
  const lock = () => { const was = on; on = document.pointerLockElement === box; box.classList.toggle('on', on); if (was && !on) { clearTimeout(idle); end(); } tell(); wake(); };
  const letGo = () => { if (!free) return; free = on = false; box.classList.remove('on'); clearTimeout(idle); end(); tell(); wake(); }, esc = (e) => { if (e.key === 'Escape') letGo(); }; document.addEventListener('keydown', esc);
  function tell() { say.textContent = on ? `${SAY[O.how]}. Two fingers up or down: brighter or darker. Esc: done` : 'Click here to play with your trackpad'; }
  document.addEventListener('pointerlockchange', lock); document.addEventListener('mousemove', move); document.addEventListener('mousedown', down); document.addEventListener('mouseup', up); document.addEventListener('wheel', wheel, { passive: false });
  function draw() {
    const w = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1)), t = Math.round(cv.clientHeight * Math.min(2, devicePixelRatio || 1)); if (!w) return; if (cv.width !== w || cv.height !== t) { cv.width = w; cv.height = t; } const n = count(), k = w / n, c0 = getComputedStyle(cv).getPropertyValue('--c').trim() || '#ff7a1a', at = performance.now(); g.clearRect(0, 0, w, t);
    for (let i = 0; i < n; i++) { g.fillStyle = now === i ? c0 : isRoot(i) ? 'rgba(255,255,255,.13)' : i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.07)'; g.globalAlpha = now === i ? 0.55 : 1; g.fillRect(i * k + 1, 0, k - 2, t); g.globalAlpha = 1; g.fillStyle = '#d3d0ca'; g.font = `600 ${Math.min(t * 0.12, k * 0.3)}px ui-sans-serif, system-ui`; g.textAlign = 'center'; g.fillText(name(i), (i + 0.5) * k, t - t * 0.08); }
    trail = trail.filter((q) => at - q[2] < 500); if (!calm) for (const [a, b, s] of trail) { g.globalAlpha = 0.4 * (1 - (at - s) / 500); g.fillStyle = c0; g.beginPath(); g.arc(a * w, b * t, t * 0.03, 0, 7); g.fill(); } g.globalAlpha = on ? 1 : 0.35; g.fillStyle = '#fff'; g.beginPath(); g.arc(x * w, y * t, t * (now === null ? 0.035 : 0.06), 0, 7); g.fill(); g.globalAlpha = 1;
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); if (trail.length) wake(); }); }, ro = new ResizeObserver(draw); ro.observe(cv); tell();
  const how = seg([['press', 'Press to play'], ['slide', 'Slide to play']], O.how, (v) => { O.how = v; keepCfg(); end(); tell(); }); how.title = 'Press: a note sounds while you hold the trackpad down. Slide: it sounds whenever your finger moves';
  return { box, how, redraw: wake, end() { if (document.pointerLockElement === box) document.exitPointerLock(); ro.disconnect(); document.removeEventListener('pointerlockchange', lock); document.removeEventListener('mousemove', move); document.removeEventListener('mousedown', down); document.removeEventListener('mouseup', up); document.removeEventListener('wheel', wheel); document.removeEventListener('keydown', esc); } };
}
