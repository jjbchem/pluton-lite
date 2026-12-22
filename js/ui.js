// The few helpers the Synth and Live Cams pages need, under the same names as in Pluton. Text always goes in with textContent; only these icons are markup.
// Pluton keeps saved sounds on the computer; here they stay in this phone's own storage and are never sent anywhere.
const ICONS = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 10.500a3.800 3.800 0 0 1-.500 7.500z"/>',
  rocket: '<path d="M12 3c3 2 4.500 5.500 4.500 9l-2 4h-5l-2-4C7.500 8.500 9 5 12 3z"/><circle cx="12" cy="10" r="1.600"/><path d="M7.500 13L5 16v3l3-1.500M16.500 13l2.500 3v3l-3-1.500M11 19l1 2.500 1-2.500"/>',
  sky: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',
  more: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  synth: '<circle cx="12" cy="12" r="9"/><path d="M6 12c1.2-4.2 2.8-4.2 4 0s2.8 4.2 4 0 2.4-3.4 4-1.2"/>',
  webcam: '<circle cx="12" cy="10" r="7"/><circle cx="12" cy="10" r="2.6"/><path d="M12 17v3M7.5 21h9"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  layers: '<path d="m12 3.5 9 4.5-9 4.5-9-4.5z"/><path d="m3 12 9 4.5 9-4.5M3 16l9 4.5 9-4.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/>',
  expand: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  spark: '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 8.5v7l6-3.5z"/>',
};
export function icon(name, size) {
  const t = document.createElement('template');
  const s = size ? ` width="${size}" height="${size}"` : '';
  t.innerHTML = `<svg viewBox="0 0 24 24"${s} fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  return t.content.firstChild;
}

export function h(spec, attrs, ...kids) {
  const [tag, ...classes] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
    kids.unshift(attrs);
    attrs = null;
  }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') {
      for (const [p, x] of Object.entries(v)) {   // CSS variables ('--fit') only stick through setProperty
        if (p.startsWith('--')) { if (x !== null && x !== undefined) el.style.setProperty(p, x); } else el.style[p] = x ?? '';
      }
    }
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k in el && k !== 'list' && k !== 'type' && typeof v !== 'string') el[k] = v;
    else if (k === 'value' || k === 'checked' || k === 'selected') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
function add(el, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) add(el, k);
    else el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}

export function clear(el) { while (el.firstChild) el.firstChild.remove(); return el; }

const PRE = 'plite.synth.';
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(PRE + k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(PRE + k, JSON.stringify(v)); } catch (e) { throw new Error('This phone has no room left to save that'); } },
};
// Live Cams: the lists build.py carried over. Everything about one camera sits in its network's own file, fetched when you first press one.
const files = {}, file = (name) => (files[name] = files[name] || fetch(`cams/${name}.json`).then((r) => { if (!r.ok) throw new Error('The camera list didn’t load'); return r.json(); }).catch((e) => { delete files[name]; throw navigator.onLine === false ? new Error('You’re offline, so the cameras can’t load') : e; }));
async function camera(q) {
  const src = q.get('src'), id = q.get('id'), [map, list] = await Promise.all([file('map'), file(src)]), s = map.sources[src];
  let r = list[id]; if (!r && src === 'yt') { const k = Object.keys(list).find((x) => list[x].name === q.get('name')); r = k && list[k]; }
  if (!r) throw new Error('This camera isn’t on the list any more');
  r = { name: q.get('name'), ...r, id, src, credit: r.by || s.credit, site: s.site, every: s.every };
  if (src === 'riv') {   // this network renames every picture: ask it for the newest
    const f = await fetch(`https://api.waterdata.usgs.gov/nims/v0/listFiles?camId=${encodeURIComponent(id)}&limit=1&recent=true`, { referrerPolicy: 'no-referrer' }).then((x) => x.json()).catch(() => []);
    if (f[0]) r.img = `https://usgs-nims-images.s3.amazonaws.com/720/${encodeURIComponent(id)}/${encodeURIComponent(f[0])}`; r.page = `https://apps.usgs.gov/hivis/camera/${encodeURIComponent(id)}`;
  }
  if (r.yt) {   // streams come and go: ask YouTube about this one first
    r.page = `https://www.youtube.com/watch?v=${r.yt}`; const ok = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(r.page)}`, { referrerPolicy: 'no-referrer' }).then((x) => x.status).catch(() => 200);
    if (ok === 401 || ok === 403) r.embed = false; else if (ok >= 400 && ok < 500) { r.gone = true; r.page = `https://www.youtube.com/results?search_query=${encodeURIComponent(r.name + ' live')}`; }
  }
  return r;
}
export const api = {
  get: async (url) => { const [p, q] = url.split('?'); return p.endsWith('/one') ? camera(new URLSearchParams(q)) : file('map'); },
  list: async (table) => store.get(table, []),
  save: async (table, row) => { const all = store.get(table, []), id = row.id || Date.now(); store.set(table, [...all.filter((x) => x.id !== id), { ...row, id }]); return { ...row, id }; },
  del: async (table, id) => store.set(table, store.get(table, []).filter((x) => x.id !== id)),
  post: async (url, body) => { for (const k in body) store.set(k, body[k]); },
};

let toastTimer;
export function toast(msg, kind = 'info') {
  const t = document.getElementById('toast');
  t.className = 'toast show ' + (kind === 'ok' ? 'ok' : kind === 'err' ? 'err' : '');
  t.querySelector('span').textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), kind === 'err' ? 6000 : 2400);
}

// Recordings and pictures: the share sheet on a phone (Save to Files, AirDrop, Messages), a download anywhere else
export async function saveFile(blob, name, said) {
  const file = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    const share = async () => { try { await navigator.share({ files: [file] }); return true; } catch (e) { return e.name === 'AbortError'; } };
    if (await share()) return;
    modal('Your file is ready', h('p.soft', name), [{ label: 'Close' }, { label: 'Save or share', primary: true, onclick: async () => { if (!(await share())) toast('The phone wouldn’t share it', 'err'); } }]); return;   // it took too long since your tap: ask for one more
  }
  const url = URL.createObjectURL(blob), a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); toast(said, 'ok');
}

export function modal(title, body, actions = [], opts = {}) {
  const close = () => { scrim.remove(); document.removeEventListener('keydown', onKey); if (opts.onClose) opts.onClose(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const acts = h('div.acts', actions.map((a) => h('button.btn' + (a.primary ? '.primary' : '') + (a.danger ? '.danger' : ''),
    { onclick: async (e) => { if (a.onclick) { const keep = await a.onclick(e, close); if (keep === true) return; } close(); } }, a.label)));
  const box = h('div.modal' + (opts.wide ? '.lg' : ''), h('h2', title), body, actions.length ? acts : null);
  const scrim = h('div.scrim', { onmousedown: (e) => { if (e.target === scrim) close(); } }, box);
  document.body.append(scrim);
  document.addEventListener('keydown', onKey);
  setTimeout(() => { const f = box.querySelector('input, textarea, select'); if (f) f.focus(); }, 30);
  return close;
}

export function confirmBox(title, text, yes = 'Delete', danger = true) {
  return new Promise((res) => {
    modal(title, h('p.soft', text), [
      { label: 'Cancel', onclick: () => res(false) },
      { label: yes, primary: !danger, danger, onclick: () => res(true) },
    ], { onClose: () => res(false) });
  });
}

export function empty(iconName, title, sub, action) { return h('div.empty', icon(iconName), h('div.t', title), sub ? h('div.small', sub) : null, action ? h('div.mt', action) : null); }

export function input(value, attrs = {}) { return h('input', { value: value ?? '', ...attrs }); }
export function seg(options, value, onchange) {
  const el = h('div.seg');
  const draw = (v) => {
    clear(el);
    options.forEach((o) => {
      const [val, lab] = Array.isArray(o) ? o : [o, o];
      el.append(h('button' + (val === v ? '.on' : ''), { type: 'button', onclick: () => { el.value = val; draw(val); onchange && onchange(val); } }, lab));
    });
  };
  el.value = value; draw(value);
  return el;
}
