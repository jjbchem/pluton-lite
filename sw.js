// Opens the app without a connection. Always tries the network first, so updates arrive on the next open.
// Only the app's own files and the two libraries are kept here; live data is kept by js/data.js.
const CACHE = 'plite-8';
const SYNTH = ['js/pages/synth.js', 'js/pages/synth_learn.js', 'js/pages/synth_metro.js', 'js/pages/synth_pan.js', 'js/pages/synth_pedal.js', 'js/pages/synth_mod.js', 'js/pages/synth_file.js', 'js/pages/synth_kit.js', 'js/pages/synth_help.js', 'js/pages/synth_touch.js', 'js/pages/synth_full.js', 'js/pages/synth_tutor.js', 'js/pages/synth_machine.js', 'js/pages/synth_lessons.js', 'js/pages/analyzer.js', 'js/synth/ambient.js', 'js/synth/arp.js', 'js/synth/band.js', 'js/synth/chain.js', 'js/synth/chords.js', 'js/synth/drums.js', 'js/synth/engine.js', 'js/synth/fftview.js', 'js/synth/fftview_worker.js', 'js/synth/fx.js', 'js/synth/macros.js', 'js/synth/metro.js', 'js/synth/modular.js', 'js/synth/moods.js', 'js/synth/palettes.js', 'js/synth/pan.js', 'js/synth/patches.js', 'js/synth/pedal.js', 'js/synth/pedal_menu.js', 'js/synth/snap.js', 'js/synth/song.js', 'js/synth/spec.js', 'js/synth/specview.js', 'js/synth/styles.js', 'js/synth/worklet.js', 'js/pages/synth_gear.js', 'js/pages/synth_panel.js'];   // filled in by build.py
const SHELL = [...SYNTH, './', 'lite.css', 'js/app.js', 'js/data.js', 'js/sky.js', 'synth.html', 'synth.css', 'synthpage.css', 'js/synthpage.js', 'js/ui.js', 'cams.html', 'cams.css', 'js/campage.js', 'js/pages/cams.js', 'js/pages/camplay.js', 'js/pages/radarmap.js', 'img/icon-180.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('plite-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname === 'cdnjs.cloudflare.com' || u.hostname === 'cdn.jsdelivr.net') {      // fixed versions never change
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })));
  } else if (u.origin === location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try { const r = await fetch(e.request, { cache: 'no-cache' }); if (r.ok) c.put(e.request, r.clone()); return r; }
      catch (err) { return (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || Response.error(); }
    })());
  }
});
