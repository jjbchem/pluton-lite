// Full screen for the panel view: the machine fills the screen, you zoom with a pinch and move by scrolling or by dragging an empty spot.
import { h, icon } from '../ui.js';

const MAX = 3;   // the most screen points one unit of the drawing may get

// el = everything that goes full screen, bar = its row of buttons, blank(node) = nothing to turn or press there, tools() = buttons of the page to bring along, busy() = Esc has a cable to let go of first, before() = the screen is about to be filled
export function fullView({ el, svg, frame, bar, blank, did, tools, busy, normal, before }) {
  const box = () => svg.viewBox.baseVal;   // the drawing's own size, which may change with the shape of the screen
  let on = false, real = false, fitted = true, u = 1, homes = [], raf = 0, top = 0, far = 0; const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, fit = () => Math.max(0.05, Math.min(frame.clientWidth / box().width, frame.clientHeight / box().height));
  const middle = () => { const r = frame.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, pct = h('span.mono.so-pct'), stop = () => cancelAnimationFrame(raf);
  const under = (cx, cy) => { const r = svg.getBoundingClientRect(); return [Math.min(1, Math.max(0, (cx - r.x) / r.width)), Math.min(1, Math.max(0, (cy - r.y) / r.height))]; };   // which part of the drawing is there
  function size(v, cx, cy, [x, y] = under(cx, cy)) {   // zoom, keeping that part under this point of the screen
    const f = fit(); u = Math.min(MAX, Math.max(f, v)); fitted = u <= f * 1.01; if (fitted) u = f; svg.style.width = `${box().width * u}px`; svg.style.height = `${box().height * u}px`;
    const q = svg.getBoundingClientRect(); frame.scrollLeft += q.x + x * q.width - cx; frame.scrollTop += q.y + y * q.height - cy; pct.textContent = `${Math.round(u / f * 100)}%`; svg.classList.toggle('far', !fitted);
  }
  const said = () => { if (u > fit() * 1.4) did('zoom'); };
  function glide(step, after) { stop(); if (calm()) { step(1); if (after) after(); return; } const t0 = performance.now(); const go = (t) => { if (!on) return; const p = Math.min(1, Math.max(0, (t - t0) / 260)); step(1 - (1 - p) ** 3); if (p < 1) raf = requestAnimationFrame(go); else if (after) after(); }; raf = requestAnimationFrame(go); }
  const zoom = (by, at = middle()) => { const a = u, b = Math.min(MAX, Math.max(fit(), u * by)), w = under(...at); glide((p) => size(a * (b / a) ** p, ...at, w), said); };
  const all = () => { const a = u, b = fit(), at = middle(); glide((p) => size(a * (b / a) ** p, ...at), () => { size(0, ...at); did('fit'); }); };
  function look(x, y, v) {   // go to a place on the drawing
    const a = u, b = Math.min(MAX, Math.max(fit(), v)), x0 = (frame.scrollLeft + frame.clientWidth / 2) / u, y0 = (frame.scrollTop + frame.clientHeight / 2) / u; glide((p) => { size(a * (b / a) ** p, ...middle()); frame.scrollLeft = (x0 + (x - box().x - x0) * p) * u - frame.clientWidth / 2; frame.scrollTop = (y0 + (y - box().y - y0) * p) * u - frame.clientHeight / 2; });
  }
  const lost = (at) => { if (!on) return false; const m = svg.getScreenCTM(), r = frame.getBoundingClientRect(); return !at.some((q) => { const x = q.x * m.a + m.e, y = q.y * m.d + m.f; return x > r.x && x < r.right && y > r.y && y < r.bottom; }); };   // none of these can be seen
  function show(at) {   // the lesson's rings: only move if they can't be seen, or are too small to hit
    if (!on) return false; const pad = 26, x1 = Math.min(...at.map((q) => q.x - q.r)) - pad, x2 = Math.max(...at.map((q) => q.x + q.r)) + pad, y1 = Math.min(...at.map((q) => q.y - q.r)) - pad, y2 = Math.max(...at.map((q) => q.y + q.r)) + pad, most = Math.min(frame.clientWidth / (x2 - x1), frame.clientHeight / (y2 - y1)), v = Math.min(u < 0.4 ? 0.6 : u, Math.max(most, fit()));
    const m = svg.getScreenCTM(), r = frame.getBoundingClientRect(), seen = x1 * m.a + m.e >= r.x - 1 - pad * u && x2 * m.a + m.e <= r.right + 1 + pad * u && y1 * m.d + m.f >= r.y - 1 - pad * u && y2 * m.d + m.f <= r.bottom + 1 + pad * u; if (!seen || Math.abs(v - u) > 0.01) look((x1 + x2) / 2, (y1 + y2) / 2, v); return true;
  }

  // ---- your fingers and your mouse
  const moved = (d) => { far += Math.abs(d); if (far > 90 && !fitted) did('pan'); }; let last = 0, turning = false, pin = null;
  frame.addEventListener('wheel', (e) => {
    if (!on) return; if (e.ctrlKey || e.metaKey) { e.preventDefault(); e.stopPropagation(); stop(); const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; if (!pin || e.timeStamp - pin.t > 220 || Math.hypot(e.clientX - pin.x, e.clientY - pin.y) > 8) pin = { x: e.clientX, y: e.clientY, w: under(e.clientX, e.clientY) }; pin.t = e.timeStamp; size(u * Math.exp(-Math.min(40, Math.max(-40, d)) * 0.008), pin.x, pin.y, pin.w); said(); if (fitted && d > 0) did('fit'); return; }
    if (e.timeStamp - last > 180) { const a = document.activeElement; turning = a && a !== frame && svg.contains(a) && a.contains(e.target); } last = e.timeStamp; if (turning) return; e.stopPropagation(); stop(); moved(Math.abs(e.deltaX) + Math.abs(e.deltaY));   // sliding across a knob you turned before doesn't turn it
  }, { capture: true, passive: false });
  let hold = null; frame.addEventListener('pointerdown', (e) => {
    if (!on || e.pointerType === 'touch' || !(e.button === 1 || !e.button && blank(e.target))) return; e.preventDefault(); stop(); if (document.activeElement && svg.contains(document.activeElement)) document.activeElement.blur(); hold = { id: e.pointerId, x: e.clientX, y: e.clientY }; frame.setPointerCapture(e.pointerId); svg.classList.add('held');
  });
  frame.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; hold.x = e.clientX; hold.y = e.clientY; frame.scrollLeft -= dx; frame.scrollTop -= dy; moved(Math.hypot(dx, dy)); });
  for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) frame.addEventListener(q, () => { hold = null; svg.classList.remove('held'); });
  frame.addEventListener('dblclick', (e) => { if (!on || !blank(e.target) && e.target !== frame) return; e.preventDefault(); if (fitted) zoom(2.4, [e.clientX, e.clientY]); else all(); });
  let two = null, one = null; const span = (t) => [Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2];   // two fingers on a touch screen, unless both are playing something
  frame.addEventListener('touchstart', (e) => { if (!on) return; const t = [...e.touches]; one = t.length === 1 && blank(t[0].target) ? t[0] : null; two = t.length === 2 && t.some((q) => blank(q.target)) ? span(t) : null; if (two) { stop(); if (e.cancelable) e.preventDefault(); } }, { passive: false });
  frame.addEventListener('touchmove', (e) => {
    if (!on) return; const t = e.touches; if (two && t.length === 2) { if (e.cancelable) e.preventDefault(); const q = span(t); size(u * q[0] / Math.max(20, two[0]), q[1], q[2]); frame.scrollLeft -= q[1] - two[1]; frame.scrollTop -= q[2] - two[2]; moved(Math.hypot(q[1] - two[1], q[2] - two[2])); two = q; said(); } else if (one && t.length === 1) { moved(Math.hypot(t[0].clientX - one.clientX, t[0].clientY - one.clientY)); one = t[0]; }
  }, { passive: false }); for (const q of ['touchend', 'touchcancel']) frame.addEventListener(q, () => { if (two && fitted) did('fit'); two = null; one = null; });
  let pull = 0, ev = null, tell = null, then = 0; const drift = (t) => { if (!ev) return; const dt = Math.min(0.12, Math.max(0, (t - then) / 1000)) * 18; then = t; const r = frame.getBoundingClientRect(), z = 54, p = (a, lo, hi) => (a < lo + z ? a - lo - z : a > hi - z ? a - hi + z : 0), dx = p(ev.clientX, r.x, r.right), dy = p(ev.clientY, r.y, r.bottom), x = frame.scrollLeft, y = frame.scrollTop; frame.scrollLeft += dx * dt; frame.scrollTop += dy * dt; if (frame.scrollLeft !== x || frame.scrollTop !== y) tell(ev); pull = requestAnimationFrame(drift); };
  const edge = (e, fn) => { if (!on) return; const was = ev; ev = e; tell = fn; if (e && !was) { then = performance.now(); pull = requestAnimationFrame(drift); } else if (!e) cancelAnimationFrame(pull); };   // a cable held at the edge takes the picture along

  // ---- in and out
  const b1 = (txt, tip, go, ic) => h('button.btn.sm', { type: 'button', title: tip, onclick: go }, ic ? icon(ic, 14) : '', txt), less = b1('−', 'Zoom out', () => zoom(1 / 1.5)), more = b1('+', 'Zoom in. Or pinch, or hold ⌘ or Ctrl and turn the wheel', () => zoom(1.5)), fits = b1('Fit', 'See the whole machine', all), out = b1('Exit full screen', 'Back to the page. Esc does it too', () => leave(), 'x'), go = b1('Full screen', 'The machine fills your screen, and you can zoom in and move around', () => enter(), 'expand'); go.classList.add('so-off');
  const zoomer = h('div.so-zoomer', less, pct, more, fits, out); less.setAttribute('aria-label', 'Zoom out'); more.setAttribute('aria-label', 'Zoom in'); const ro = new ResizeObserver(() => { if (on) size(fitted ? 0 : u, ...middle()); });
  function enter() {
    if (on) return; on = true; fitted = true; far = 0; top = scrollY; document.activeElement?.blur?.(); homes = tools().map((q) => { const c = document.createComment(''); q.replaceWith(c); zoomer.before(q); return [q, c]; }); document.documentElement.classList.add('so-fullpage'); el.classList.add('so-big'); if (before) before(); size(0, ...middle()); ro.observe(frame);
    const page = document.documentElement; if (page.requestFullscreen) page.requestFullscreen({ navigationUI: 'hide' }).then(() => { real = true; if (!on) quit(); }).catch(() => {}); did('full');   // where the browser won't (an iPhone), it still fills the window
  }
  const quit = () => { real = false; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  function leave() { if (!on) return; on = false; stop(); edge(null); cancelAnimationFrame(pull); ev = null; hold = null; two = null; ro.disconnect(); for (const [q, c] of homes) c.replaceWith(q); homes = []; document.documentElement.classList.remove('so-fullpage'); el.classList.remove('so-big'); svg.classList.remove('far', 'held'); svg.style.height = ''; normal(); if (real) quit(); scrollTo(0, top); }
  const changed = () => { if (on && real && !document.fullscreenElement) { real = false; leave(); } }, esc = (e) => { if (e.key === 'Escape' && on && !busy() && !document.querySelector('.scrim')) leave(); }; document.addEventListener('fullscreenchange', changed); document.addEventListener('keydown', esc, true);
  bar.firstChild.after(go); bar.append(zoomer); const parts = { full: go, zoom: more, fit: fits };
  return { isOn: () => on, resized: () => { if (on) size(0, ...middle()); }, lost, find: () => go.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }), enter, leave, show, edge, look, all, glow: (list) => { for (const n in parts) parts[n].classList.toggle('so-here', list.includes(n)); },
    watch: () => { if (on && (!svg.isConnected || !el.getClientRects().length)) leave(); }, end: () => { leave(); document.removeEventListener('fullscreenchange', changed); document.removeEventListener('keydown', esc, true); } };
}
