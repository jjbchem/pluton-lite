// What every instrument in the Synth shares: turning a knob, the reset buttons, and the popup that explains whatever you point at.
import { h } from '../ui.js';
import { toValue, toPos } from '../synth/spec.js';

// Makes el a knob for the value p describes: drag, wheel, arrows, double-click or Backspace to reset. home() = where reset puts it
export function turnable(el, p, get, put, { home = () => p.def, drag = () => {}, paint = () => {} } = {}) {
  let y0 = 0, x0 = 0, on = false, wh = 0; const whole = p.step || p.options || p.toggle, go = (x) => { put(toValue(p, x)); paint(); };
  el.setAttribute('role', 'slider'); el.setAttribute('tabindex', '0'); el.setAttribute('aria-valuemin', p.min); el.setAttribute('aria-valuemax', p.max);
  el.addEventListener('pointerdown', (e) => { if (e.button || onDot(e)) return; e.preventDefault(); el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); on = true; y0 = e.clientY; x0 = toPos(p, get()); drag(true); });
  el.addEventListener('pointermove', (e) => { if (!on) return; const f = e.shiftKey ? 1400 : 170; x0 = Math.min(1, Math.max(0, x0 + (y0 - e.clientY) / f)); y0 = e.clientY; go(x0); });
  const end = () => { if (on) { on = false; drag(false); } }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('wheel', (e) => { if (document.activeElement !== el) return; e.preventDefault(); wh -= e.deltaY; if (whole) { if (Math.abs(wh) < 30) return; put(get() + Math.sign(wh)); wh = 0; paint(); } else { go(toPos(p, get()) + wh / (e.shiftKey ? 12000 : 1600)); wh = 0; } }, { passive: false });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); el.reset(); return; }
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]; if (!d) return; e.preventDefault(); if (whole) put(get() + d); else go(toPos(p, get()) + d * (e.shiftKey ? 0.002 : 0.01)); paint();
  });
  el.reset = el.reset || (() => { put(home()); paint(); }); el.addEventListener('dblclick', (e) => { if (!e.target.closest('[data-reset]')) el.reset(); });
  el.moved = () => Math.abs(toPos(p, get()) - toPos(p, home())) > 0.004; el.dataset.rs = ''; return el;
}

// On a drawing, touch-action alone doesn't stop a finger on a control from scrolling the page. what = the controls that keep the finger to themselves; taps still work
export function keepTouch(el, what) { let mine = false; el.addEventListener('touchstart', (e) => { mine = !!e.target.closest?.(what); }, { passive: true }); el.addEventListener('touchmove', (e) => { if (mine && e.cancelable) e.preventDefault(); }, { passive: false }); }

// The little reset dot drawn on a knob. A phone gives a finger to the smallest thing near it: unless it's really on a dot that shows, it meant the knob
export function dotTouch(b, el) {
  b.addEventListener('pointerdown', (e) => { const r = b.firstChild.getBoundingClientRect(); b.missed = e.pointerType === 'touch' && (!(el.moved && el.moved()) || Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) > r.width / 2); if (b.missed) return; e.stopPropagation(); e.preventDefault(); });
  b.addEventListener('click', (e) => { e.stopPropagation(); if (!b.missed) el.reset(); });
}
export const onDot = (e) => { const b = e.target.closest('[data-reset]'); return !!b && !b.missed; };

// ---- resets. Anything with data-rs has reset(); a section or an instrument resets whatever is inside it
const ARROW = '↺';
export const resetDot = (el, what) => h('span.sy-rs', { 'aria-hidden': 'true', dataset: { reset: '' }, title: `Put ${what || 'this knob'} back`, onclick: (e) => { e.stopPropagation(); e.preventDefault(); el.reset(); } }, ARROW);
export const resetIn = (box) => box.querySelectorAll('[data-rs]').forEach((el) => el.reset && el.reset());
export const resetBtn = (label, tip, go) => h('button.btn.ghost.sm.sy-rsall', { type: 'button', title: tip, onclick: go }, h('span', { 'aria-hidden': 'true' }, ARROW), ' ' + label);
export function addSectionResets(root, before) {   // one button on every section that has knobs
  for (const card of root.querySelectorAll('section.sy-card')) {
    const head = card.querySelector('.card-h'); if (!head || head.querySelector('.sy-rsall') || card.dataset.noreset || !card.querySelector('[data-rs]')) continue; const name = head.querySelector('.t')?.textContent || 'this section'; let tools = head.querySelector('.tools'); if (!tools) head.append(tools = h('div.tools'));
    tools.append(resetBtn('Reset', `Puts every knob in ${name} back to where the sound started`, () => { before(name, card); resetIn(card); }));
  }
}

// ---- cables. The part of a drawn cable you can click: the curve without its ends, so the sockets and plugs keep theirs
export function reach([x0, y0], [x1, y1], [x2, y2], [x3, y3], gap) {
  const out = []; for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t, x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3; if (Math.hypot(x - x0, y - y0) > gap && Math.hypot(x - x3, y - y3) > gap) out.push(`${out.length ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`); }
  return out.length > 1 ? out.join('') : '';
}
// Makes one drawn cable something you can pick, with a cross to take it out. add = puts a node in the drawing, make = creates one there
export function grab({ curve, gap = 24, on, name, pick, cut, make, add, r = 11 }) {
  const d = reach(...curve, gap), halt = (e) => { e.preventDefault(); e.stopPropagation(); }; if (d) { const g = make('path', { d, class: 'wire-grab' }); g.addEventListener('pointerdown', (e) => { if (!e.button) { halt(e); const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); pick(); } }); g.help = { t: 'Cable', d: `${name}. Click it, then press Delete to take it out.` }; add(g); }
  if (!on) return; const [a, b, c, e1] = curve, x = (a[0] + 3 * b[0] + 3 * c[0] + e1[0]) / 8, y = (a[1] + 3 * b[1] + 3 * c[1] + e1[1]) / 8, w = r * 0.36, x1 = make('g', { class: 'wire-x', transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, role: 'button', 'aria-label': `Take out ${name}` });
  x1.append(make('circle', { r }), make('path', { d: `M${-w} ${-w}L${w} ${w}M${w} ${-w}L${-w} ${w}` })); x1.addEventListener('pointerdown', (e) => { halt(e); cut(); }); x1.help = { t: 'Take this cable out', d: 'Delete on your keyboard does the same.' }; add(x1);
}

// ---- the popup. el.help = { t: name, d: what it does, v: () => its value now }; anything with a title gets one too
export function popups(root, { on }) {
  const name = h('b'), val = h('span.mono'), text = h('p'), box = h('div.sy-pop', { role: 'tooltip', hidden: true }, h('div', name, val), text); document.body.append(box); let at = null, timer = 0, held = false, late = 0, live = 0;
  const find = (e) => { let n = e.target; while (n && n !== root && n !== document) { if (n.help) return n; if (n.title && n.namespaceURI !== 'http://www.w3.org/2000/svg') { n.dataset.say = n.title; n.setAttribute('aria-description', n.title); n.removeAttribute('title'); } if (n.dataset && n.dataset.say) return n; n = n.parentNode; } return null; };
  const about = (el) => { if (el.help) return el.help; const say = el.getAttribute('aria-label') || el.querySelector('option:checked')?.textContent || [...el.childNodes].map((x) => x.textContent).join(' ').trim(); return { t: say && say.length < 34 && say !== el.dataset.say ? say : '', d: el.dataset.say }; };
  function place() { const r = at.getBoundingClientRect(), w = box.offsetWidth, t = box.offsetHeight, x = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)), up = r.top - t - 14; box.style.left = `${x}px`; box.style.top = `${up > 60 ? up : Math.min(innerHeight - t - 8, r.bottom + 14)}px`; }
  function draw() { if (!at || !at.isConnected) return hide(); const a = about(at); name.textContent = a.t || ''; const v = a.v ? a.v() : ''; if (val.textContent !== v) val.textContent = v; const d = typeof a.d === 'function' ? a.d() : a.d || ''; if (text.textContent !== d) text.textContent = d; name.parentNode.hidden = !a.t && !v; text.hidden = !d; }
  function open(el) { at = el; draw(); if (!at) return; box.hidden = false; place(); clearInterval(live); live = setInterval(draw, 250); }
  function hide() { clearTimeout(timer); clearInterval(live); at = null; if (!box.hidden) late = performance.now(); box.hidden = true; }
  const over = (e) => { if (!on() || e.pointerType === 'touch' || held) return; const el = find(e); if (el === at) return; clearTimeout(timer); if (!el) return hide(); if (at) at = null; timer = setTimeout(() => open(el), !box.hidden || performance.now() - late < 250 ? 60 : 380); };
  const down = (e) => { const el = find(e); held = true; if (!on() || !el || !el.help || !el.help.v) return hide(); clearTimeout(timer); open(el); };
  const up = (e) => { held = false; if (e.pointerType === 'touch') { clearTimeout(timer); timer = setTimeout(hide, 1600); } else if (at && !at.contains(e.target)) hide(); };
  const move = () => { if (at && !box.hidden) draw(); }, off = () => { if (!held) hide(); }, focus = (e) => { if (on() && !held && e.target.matches?.(':focus-visible')) { const el = find(e); if (el) open(el); } };
  root.addEventListener('pointerover', over); root.addEventListener('pointerleave', off); root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('wheel', move, { passive: true }); root.addEventListener('keydown', move); root.addEventListener('focusin', focus); root.addEventListener('focusout', off); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); window.addEventListener('scroll', off, true); window.addEventListener('blur', off);
  return { hide, end() { hide(); box.remove(); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); window.removeEventListener('scroll', off, true); window.removeEventListener('blur', off); } };
}
