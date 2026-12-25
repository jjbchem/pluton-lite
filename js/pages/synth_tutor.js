// The interactive tutorial of the panel view: a list of short lessons, one thing to do at a time, with the place to do it lit up on the drawing.
// The lessons are data in synth_lessons.js. Your own sound is put aside when a lesson starts and comes back when you leave.
import { h, clear, icon } from '../ui.js';
import { PARAMS, EMPTY, toPos, toValue } from '../synth/spec.js';
import { LESSONS, made, done as isDone } from './synth_lessons.js';

const P = Object.fromEntries(PARAMS.map((p) => [p.id, p])), wait = (ms) => new Promise((r) => setTimeout(r, ms)), VIEW = ['full', 'zoom', 'pan', 'fit'];

// k = the page (get, set, plug...), x = the panel: views = two places to look at in full screen, foot = a bar at the bottom of the window, pad = room around a ring, s (makes drawing parts), svg, spots, the moves your hands make, and its settings
export function tutor(k, x) {
  const { T, s, svg, spots, frame, keepCfg } = x, U = T.tut = { on: 0, l: null, i: 0, done: {}, at: {}, ...T.tut }, lay = s('g', { class: 'so-rings' }); svg.append(lay);
  const el = h('section.so-tut', { role: 'region', 'aria-label': 'Tutorial', 'aria-live': 'polite', hidden: true }), btn = h('button.btn.sm', { type: 'button', title: 'Short lessons, from silence to your first piece', onclick: () => (U.on ? shut() : open()) }, icon('spark', 14), 'Learn it');
  const did = new Set(); let was = {}, ok = false, drawn = '', hint = false, busy = 0, moved = false, where = null, let1 = null;
  const halt = () => { busy++; if (let1) let1(); let1 = null; }, hold = async (on, off, ms) => { on(); let1 = off; await wait(ms); if (let1 === off) { let1 = null; off(); } };   // stop showing, and let go of what was held
  const lesson = () => LESSONS.find((l) => l.id === U.l), step = () => { const l = lesson(); return l && l.steps[Math.min(U.i, l.steps.length - 1)]; }, c = { get: k.get, cables: k.cables, kb: (n) => (n === 'saved' ? (did.has('saved') ? 1 : 0) : x.kb(n)), did };
  const keep = () => { if (U.l) U.at[U.l] = U.i; keepCfg(); };

  // ---- whose sound is on the machine
  const aside = () => { if (!T.mine) T.mine = { ...k.keepSound(), kb: x.allKb() }; };
  function back() { const m = T.mine; T.mine = null; if (m) { x.setKb(m.kb); k.loadSound({ p: m.S.p, cables: m.S.cables }, m.name, m.orig); } }
  function begin(id, i = 0) {
    halt(); x.release(); k.endSong(); aside(); const l = LESSONS.find((q) => q.id === id); U.on = 1; U.l = id; U.i = i; x.setKb({ kb: {}, oct: 0, arp: { mode: 0, rate: 2 } }); k.onlyThis();
    k.loadSound({ p: { ...EMPTY.p, ...(l.p || {}) }, cables: (l.cables || []).map((w) => [...w]) }, `Lesson: ${l.t}`); for (const st of l.steps.slice(0, i)) for (const m of st.do || []) quick(m); start();
  }
  function start() { was = { cables: k.cables().map((w) => [...w]) }; for (const p of PARAMS) was[p.id] = k.get(p.id); did.clear(); ok = false; hint = false; moved = false; drawn = ''; keep(); draw(); }
  const go = (n) => { halt(); const l = lesson(); if (n >= l.steps.length) { U.done[l.id] = 1; delete U.at[l.id]; U.i = 0; const next = LESSONS[LESSONS.indexOf(l) + 1]; U.l = null; U.fin = 1; U.next = next ? next.id : null; keep(); drawn = ''; draw(); return; } U.i = Math.max(0, n); start(); };
  function open() { U.on = 1; U.seen = 1; keepCfg(); drawn = ''; if (lesson()) start(); else draw(); }
  function shut() { halt(); U.on = 0; U.seen = 1; keep(); if (T.mine) { U.l = null; back(); } keepCfg(); drawn = ''; draw(); }

  // ---- making a move for you: at once, or slowly so you can watch
  const turnTo = (id, v) => { k.set(id, v); if (id === 'seq.bpm') k.set('seq.on', 1); if (id === 'x1.a' || id === 'x2.a') k.set(id === 'x1.a' ? 'x2.a' : 'x1.a', v); };
  function quick([m, a, b]) { if (m === 'set') turnTo(a, b); else if (m === 'plug') k.plug(a, b, 1); else if (m === 'cut') k.replug(k.cables().filter((w) => w[0] !== a || w[1] !== b)); else if (m === 'kb') x.oneKb(a, b); }
  async function showMe() {
    halt(); const st = step(), me = busy, on = () => me === busy && U.on; if (st.try) { hint = true; drawn = ''; draw(); } if (!k.isOn() && st.do[0][0] !== 'power') await k.power(true);
    for (const m of st.do) {
      if (!on()) return; const [what, a, b] = m; if (what === 'set' && Math.abs(c.get(a) - b) < 1e-6) continue;
      if (what === 'set') { const p = P[a]; if (p.options || p.toggle || p.bits || a === 'seq.len') { await wait(250); turnTo(a, b); } else { const from = toPos(p, k.get(a)), to = toPos(p, b); for (let i = 1; i <= 24 && on(); i++) { turnTo(a, toValue(p, from + (to - from) * i / 24)); await wait(34); } if (on()) turnTo(a, b); } }
      else if (what === 'plug') await x.showPlug(a, b, on); else if (what === 'cut') { x.pickWire([a, b]); await wait(700); if (on()) x.cutWire(); }
      else if (what === 'plate') { const all = st.play === undefined ? [0, 2, 4] : [].concat(st.play); if (Array.isArray(st.play)) await hold(() => all.forEach((i) => x.plate(i, true)), () => all.forEach((i) => x.plate(i, false)), 1800); else for (const i of all.length > 1 ? all : [all[0], all[0] + 2, all[0] + 4]) { if (!on()) return; await hold(() => x.plate(i, true), () => x.plate(i, false), 620); await wait(120); } }
      else if (what === 'drone') { await hold(() => x.drone(a, true), () => x.drone(a, false), 1300); await wait(150); } else if (what === 'drones') await hold(() => { x.drone(a, true); x.drone(b, true); }, () => { x.drone(a, false); x.drone(b, false); }, 2200); else if (what === 'light') await hold(() => x.light(a, 0.9), () => x.light(a, 0), 1300); else if (what === 'sun') for (let i = 0; i < 3; i++) { x.tap(); await wait(450); }
      else if (what === 'stick') { for (let i = 0; i <= 50 && on(); i++) { k.set('joy.x', Math.sin(i / 50 * 6.283) * 0.8); k.set('joy.y', (1 - Math.cos(i / 50 * 6.283)) * 0.4); await wait(40); } x.did('stick'); } else if (what === 'kb') { await wait(300); x.oneKb(a, b); } else if (what === 'oct') x.octave(b > 0 ? 1 : 0); else if (what === 'power') await k.power(true); else if (what === 'cart') x.cart(); else if (what === 'full') x.view().enter(); else if (VIEW.includes(what)) { const v = x.view(); if (!v.isOn()) { v.enter(); await wait(700); } if (what === 'fit') v.all(); else { const [p, q] = x.views ? x.views() : [[1790, 520], [1000, 1100]]; v.look(...p, 1.6); await wait(500); if (what === 'pan' && on()) { v.look(...q, 1.6); await wait(400); } } x.did(what); }
      await wait(200); tick();
    }
  }

  // ---- the rings on the drawing, and everything else a little darker
  const name = ([m, a, b]) => (m === 'set' ? [a] : m === 'plug' ? [`o:${a}`, `i:${b}`] : m === 'cut' ? [`i:${b}`] : m === 'plate' ? ['plate0'] : m === 'drone' ? [`key${a}`] : m === 'drones' ? [`key${a}`, `key${b}`] : m === 'light' ? [`ball${a}`] : m === 'oct' ? ['oct1'] : m === 'kb' ? [spots[`kb:${a}`] ? `kb:${a}` : 'enc'] : VIEW.includes(m) ? [] : [m]);
  const place = (id) => { const g = spots[id]; if (!g) return null; const m = svg.getScreenCTM(), r = (g.querySelector('.hit') || g).getBoundingClientRect(); return m && r.width ? { x: (r.x + r.width / 2 - m.e) / m.a, y: (r.y + r.height / 2 - m.f) / m.d, r: Math.max(24, Math.min(104, Math.max(r.width / m.a, r.height / m.d) / 2 + (x.pad ?? 9))) } : null; };
  function rings(st) {
    lay.replaceChildren(); const see = !st || ok || k.songOn() ? [] : (st.do || []).map((m) => m[0]).filter((m) => VIEW.includes(m) && !did.has(m)); x.view().glow(see.length && !x.view().isOn() ? ['full'] : see); where = null; if (see.length && !x.view().isOn() && !moved) { moved = true; x.view().find(); } if (!st || ok || k.songOn() || (st.try && !hint)) return; const list = st.at || (st.do || []).filter((m) => !made(m, c, was) || st.ok).flatMap(name), at = [...new Set(list)].map(place).filter(Boolean); if (!at.length) return; const b = svg.viewBox.baseVal;
    lay.append(s('path', { class: 'dim', 'fill-rule': 'evenodd', d: `M${b.x} ${b.y}H${b.x + b.width}V${b.y + b.height}H${b.x}Z` + at.map(({ x: a, y: b, r }) => `M${a - r} ${b}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join('') }), ...at.map(({ x: a, y: b, r }) => s('circle', { cx: a, cy: b, r }))); where = at; if (!moved) { moved = true; bring(at); }
  }
  function bring(at) {   // scroll so the rings sit in the space under the card
    if (x.view().show(at)) return; const m = svg.getScreenCTM(); if (!m) return; const pos = getComputedStyle(el).position, top = (pos === 'sticky' ? el.getBoundingClientRect().bottom : pos === 'fixed' ? 146 : 120) + 12, end = pos === 'fixed' ? el.getBoundingClientRect().top - 12 : innerHeight - (x.foot || (innerWidth < 760 ? 90 : 16)), edges = (l) => [Math.min(...l.map((q) => q.y - q.r)) * m.d + m.f, Math.max(...l.map((q) => q.y + q.r)) * m.d + m.f]; let [y1, y2] = edges(at); if (y2 - y1 > end - top) [y1, y2] = edges(at.slice(0, 1)); const by = y1 < top || y2 > end ? (y1 + y2) / 2 - (top + end) / 2 : 0, soft = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    if (Math.abs(by) > 8) scrollBy({ top: by, behavior: soft }); const f = frame.getBoundingClientRect(), x1 = (Math.min(...at.map((q) => q.x)) + Math.max(...at.map((q) => q.x))) / 2 * m.a + m.e; if (frame.scrollWidth > frame.clientWidth + 4) frame.scrollBy({ left: x1 - (f.x + f.width / 2), behavior: soft });
  }

  // ---- the card
  const b1 = (cls, txt, go1, more = {}) => h(`button.btn.sm${cls}`, { type: 'button', onclick: go1, ...more }, txt), n = LESSONS.length, count = () => LESSONS.filter((l) => U.done[l.id]).length;
  function menu() {
    const later = U.next && LESSONS.find((l) => l.id === U.next), first = LESSONS.find((l) => !U.done[l.id]) || LESSONS[0], pick = later || first;
    clear(el).append(h('div.so-tut-h', h('b', `Learn the ${x.label}`), h('span.mono.faint', `${count()} of ${n} done`), h('span.grow'), T.mine ? b1('', 'Back to my sound', () => { back(); shut(); }) : '', T.mine ? b1('.ghost', 'Keep this sound', () => { k.backTo(T.mine); T.mine = null; shut(); k.toast('Kept. Back brings your own sound back'); }) : '', h('button.btn.ghost.sm', { type: 'button', 'aria-label': 'Close the tutorial', onclick: shut }, icon('x', 14))),
      h('p', T.mine ? `${U.fin ? 'Lesson done.' : 'Your place is kept.'} Go on, or try things out yourself for as long as you like.` : 'Short lessons. You turn the real knobs, and it waits until you’ve done each step. Your own sound is put aside and comes back when you leave.'), h('div.row', b1('.primary', U.at[pick.id] ? `Go on with ${pick.t.toLowerCase()}` : count() ? `Next: ${pick.t.toLowerCase()}` : 'Start with the first one', () => begin(pick.id, U.at[pick.id] || 0))),
      h('div.so-tut-l', LESSONS.map((l, i) => h('button' + (U.done[l.id] ? '.done' : ''), { type: 'button', onclick: () => begin(l.id, U.at[l.id] || 0) }, h('span.mono', U.done[l.id] ? icon('check', 13) : String(i + 1)), h('b', l.t), h('small', U.at[l.id] ? `Step ${U.at[l.id] + 1} of ${l.steps.length}` : l.d)))));
  }
  function invite() { clear(el).append(h('div.so-tut-h', h('b', 'New here?'), h('span.grow'), h('button.btn.ghost.sm', { type: 'button', 'aria-label': 'No thanks', onclick: shut }, icon('x', 14))), h('p', `${n} short lessons take you from silence to your first piece. You turn the real knobs, one at a time.`), h('div.row', b1('.primary', 'Show me the lessons', open), b1('.ghost', 'Not now', shut))); }
  function card(l, st, lost) {
    const small = !x.view().isOn() && (st.do || []).some((m) => m[0] !== 'full' && VIEW.includes(m[0])), last = U.i === l.steps.length - 1, free = !st.do && !st.ok, off = !k.sounding() && !(st.do && st.do[0][0] === 'power') && U.i > 0;
    clear(el).append(h('div.so-tut-h', h('span.mono.faint', `Lesson ${LESSONS.indexOf(l) + 1}`), h('b', l.t), h('span.so-tut-d', { 'aria-label': `Step ${U.i + 1} of ${l.steps.length}` }, l.steps.map((q, i) => h('i' + (i < U.i || (i === U.i && (ok || free)) ? '.on' : '') + (i === U.i ? '.now' : '')))), h('span.grow'), b1('.ghost', 'All lessons', () => { halt(); keep(); U.next = l.id; U.l = null; U.fin = 0; keepCfg(); drawn = ''; draw(); }), h('button.btn.ghost.sm', { type: 'button', 'aria-label': 'Close the tutorial', title: 'Close. Your own sound comes back', onclick: shut }, icon('x', 14))),
      h('div.so-tut-b', h('div', h('b.so-tut-t', st.t), h('p', st.b), st.word ? h('p.so-tut-w', h('b', st.word[0]), ` ${st.word[1]}`) : ''), h('div.so-tut-s', k.songOn() ? h('p.so-tut-no', 'A song is playing and turning the knobs itself. The lesson goes on when it has ended.') : ok && st.hear ? h('p.so-tut-ok', icon('check', 15), h('span', st.hear)) : small ? h('p.so-tut-no', 'This one needs full screen. Press Full screen, just above the machine.') : off ? h('p.so-tut-no', 'The power is off. Click POWER in the top right corner.') : '',
        h('div.row', U.i ? b1('.ghost', 'Back a step', () => go(U.i - 1)) : '', h('span.grow'), lost ? b1('', 'Where is it?', () => { if (where) bring(where); }, { title: 'Goes to the lit-up spot' }) : '', st.do && !ok && !k.songOn() ? b1('', st.try ? (hint ? 'Do it for me' : 'Give me a hint') : 'Show me', () => { if (st.try && !hint) { hint = true; drawn = ''; draw(); } else showMe(); }) : '', b1(ok || free ? '.primary' : '.ghost', last ? 'Finish the lesson' : ok || free ? 'Next' : 'Skip', () => go(U.i + 1))))));
  }
  function draw() {
    const st = U.on ? step() : null, l = lesson(), asks = !U.on && !U.seen, lost = !!st && !!where && x.view().lost(where), sig = [U.on, U.l, U.i, ok, hint, asks, k.songOn(), k.sounding(), x.view().isOn(), lost, count(), !!T.mine].join(); btn.lastChild.textContent = U.on ? 'Close the lessons' : 'Learn it'; if (sig !== drawn) { drawn = sig; el.hidden = !U.on && !asks; el.classList.toggle('step', !!st); if (asks) invite(); else if (st) card(l, st, lost); else if (U.on) menu(); } rings(st);
  }
  function tick() { if (k.songOn()) { draw(); return; } if (!U.on || !step()) { if (!U.on && !U.seen) draw(); return; } const st = step(); if (k.sounding()) did.add('power'); if (x.view().isOn()) did.add('full'); if (!ok && (st.do || st.ok) && isDone(st, c, was)) ok = true; draw(); }
  if (U.on && U.l) { was = { cables: k.cables().map((w) => [...w]) }; for (const p of PARAMS) was[p.id] = k.get(p.id); }   // the page was closed in the middle of a lesson
  return { el, btn, tick, draw: () => { drawn = ''; draw(); }, open, shut, begin, did: (...w) => { w.forEach((q) => did.add(q)); if (U.on) tick(); }, stop: halt };
}
