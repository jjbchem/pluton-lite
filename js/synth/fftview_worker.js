// Works out spectrogram columns off the page's own thread. The page runs a few of these side by side and hands each a few columns at a time.
import { painter, fromArray, Ring } from './fftview.js';
let read = null, ring = null, rate = 48000, key = '', paint = null;
onmessage = ({ data: d }) => {
  if (d.sig) { read = fromArray(d.sig); ring = null; rate = d.rate; key = ''; } else if (d.ring) { ring = new Ring(d.ring); read = ring.read; rate = d.rate; key = ''; } else if (d.add) ring.add(d.add);
  else { if (d.key !== key) { key = d.key; paint = painter(read, rate, d.job); } const db = paint(d.c, d.n); postMessage({ layer: d.layer, c: d.c, n: d.n, db }, [db.buffer]); }
};
