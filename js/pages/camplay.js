// Plays one camera: YouTube, live video (HLS), a short clip, or a still picture fetched again every few seconds.
import { h, icon, clear } from '../ui.js';

const HLS = 'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.20/hls.min.js';
const SUM = 'sha512-yQzohCknrQkYGB82MKUj2tk/XxXIH8jthzZpy89adgms47b9ydFW6UK2f3eEXIZm0pe3lbhrWfxZOHuIGHSJ0w==';
let loading = null;
function hlsLib() {
  if (window.Hls) return Promise.resolve(window.Hls);
  loading = loading || new Promise((res, rej) => {
    const s = h('script', { src: HLS, integrity: SUM, crossorigin: 'anonymous', referrerpolicy: 'no-referrer' });
    s.onload = () => res(window.Hls); s.onerror = () => { loading = null; rej(new Error('The video player didn’t load')); };
    document.head.append(s);
  });
  return loading;
}

export const every = (n) => (n < 60 ? `${n} seconds` : n === 60 ? 'minute' : `${Math.round(n / 60)} minutes`);

// cam = what /api/cams/one returns. say(text, led) tells the page what is showing. Returns { el, stop }.
export function player(cam, say = () => {}, { still = false } = {}) {
  const el = h('div.cam-media'); let alive = true, hls = null, timer = 0;
  const watch = (label) => h('a.btn.sm', { href: cam.page || cam.site, target: '_blank', rel: 'noopener' }, icon('link', 13), label);
  const message = (text, label) => { clear(el).append(h('div.cam-msg', h('div', text), label ? watch(label) : null)); };

  function picture() {
    if (!cam.img) { say('Off right now', 'r'); message('This camera isn’t sending anything right now.', 'Open its website'); return; }
    const secs = Math.max(5, cam.every || 60), img = h('img', { alt: cam.name, referrerpolicy: 'no-referrer' }); let ok = false, busy = false;
    const next = () => {
      if (!alive || busy || (ok && document.hidden)) return;
      busy = true; const n = new Image(); n.referrerPolicy = 'no-referrer';
      n.onload = () => { busy = false; if (!alive) return; img.src = n.src; if (!ok) { ok = true; clear(el).append(img); } say(`New picture every ${every(secs)}`, 'y'); };
      n.onerror = () => { busy = false; if (!alive) return; say(ok ? 'The last picture it sent' : 'Not answering', 'r'); if (!ok) message('This camera isn’t answering right now.', 'Open its website'); };
      n.src = cam.img + (cam.src === 'riv' ? '' : (cam.img.includes('?') ? '&' : '?') + 't=' + Date.now());
    };
    next(); timer = setInterval(next, secs * 1000);
  }

  async function stream() {
    const v = h('video', { muted: true, autoplay: true, playsinline: true, controls: true }); v.muted = true;
    clear(el).append(v); say('Connecting', 'y'); let done = false;
    const fail = () => { if (done || !alive) return; done = true; if (hls) { hls.destroy(); hls = null; } picture(); };
    v.addEventListener('playing', () => { clearTimeout(slow); say('Live video', 'g'); });
    const slow = setTimeout(fail, 15000);
    try {
      const Hls = await hlsLib(); if (!alive) return;
      if (Hls.isSupported()) {
        hls = new Hls({ liveSyncDurationCount: 2 }); let tries = 0;
        hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) { if (d.type === Hls.ErrorTypes.MEDIA_ERROR && tries++ < 2) hls.recoverMediaError(); else { clearTimeout(slow); fail(); } } });
        hls.loadSource(cam.video); hls.attachMedia(v);
      } else if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = cam.video; v.onerror = fail; } else fail();
      v.play().catch(() => {});
    } catch { fail(); }
  }

  if (still && !cam.img) message(cam.name);
  else if (still) picture();
  else if (cam.gone) { say('Not live any more', 'r'); message('This stream has stopped, or started again under a new address.', 'Look for it on YouTube'); }
  else if (cam.yt) {
    if (cam.embed === false) { say('Only plays on YouTube', 'y'); message('The owner only lets this one play on YouTube itself.', 'Watch on YouTube'); }
    else {
      say('Live on YouTube', 'g');
      el.append(h('iframe', { src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(cam.yt)}?autoplay=1&mute=1&playsinline=1&rel=0`, title: cam.name,
        allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' }));
    }
  } else if (cam.video) stream();
  else if (cam.clip) {
    const v = h('video', { muted: true, autoplay: true, playsinline: true, loop: true, controls: true }); v.muted = true;
    const go = () => { v.src = cam.clip + '?t=' + Date.now(); v.play().catch(() => {}); };
    v.onerror = () => { clearInterval(timer); picture(); };
    el.append(v); go(); timer = setInterval(() => { if (!document.hidden) go(); }, 300000); say('A few seconds of video, new every 5 minutes', 'g');
  } else picture();
  return { el, stop() { alive = false; clearInterval(timer); if (hls) hls.destroy(); clear(el); } };
}
