// The Synth's guided first lesson (it watches what you do), four ready-made recipes, and what the words mean.
import { h, clear, icon, modal } from '../ui.js';

const STEPS = [   // at = what lights up, want = the thing to try ('' = just read)
  { t: 'Start here', b: 'You don’t need to know any music. The bright keys always fit together, and nothing here can break: Back undoes a sound change. Turn your speakers down a little, then press Next.', want: '' },
  { t: 'Turn it on', b: 'Press the round button. It may start humming right away. That steady note is called a drone. It’s the floor everything else stands on.', at: '.sy-power', want: 'power' },
  { t: 'Pick a sound', b: 'Click Cinematic. Each tile is a whole instrument, already set up.', at: '.sy-sounds', want: 'sound' },
  { t: 'Turn a knob', b: 'Press on Brightness and drag up, slowly. Then drag down. Up is clear and close, down is dark and far away. This one knob changes the mood the most.', at: '[data-m="bright"]', want: 'bright' },
  { t: 'Make the room bigger', b: 'Drag Space up. Now it sounds like a cathedral. Double-click any knob to put it back in the middle.', at: '[data-m="space"]', want: 'space' },
  { t: 'Play a note', b: 'Hold any bright key with the mouse, or press its letter on your keyboard. Count to three, let go, and listen to it fade. Then try another bright one. Always in tune shows only keys that fit. Slow is good. The gaps are part of the music.', at: '.sy-keys', want: 'key' },
  { t: 'Build it up', b: 'Hold the Build pad (or the B key) until it fills, then let go. Everything swells, then falls back. That rise and fall is what makes music feel like a film.', at: '.sy-build', want: 'build' },
  { t: 'Your first piece', b: 'Put it together. Hold a bright key. While it sounds, hold B for the build. Let go of both and wait for silence. Do it again, starting on a different bright key. That’s a real piece of ambient music.', at: '.sy-keys', want: '' },
  { t: 'Let it play by itself', b: 'Press Play a song. It writes a new one each time. The bar shows the journey: low parts are calm, tall parts are the peaks. Any layout means each song is built differently; pick one from that menu if you find a favourite.', at: '.sy-song', want: 'song' },
  { t: 'Steer the song', b: 'While it plays, turn any of the six knobs and the song follows. You can play keys along with it too. The bright ones change to match the song.', at: '.sy-macros', want: 'steer' },
  { t: 'Join in', b: 'Press I play the keys. The song stops playing notes and leaves that part to you, while the rest keeps changing. Lit keys fit best. I pick the chords lets you choose them with the big buttons above the keys. You can have both on. If your notes are hard to hear, turn up Key influence.', at: '.sy-hands', want: 'hands' },
  { t: 'Add drums', b: 'Press Drums off to turn them on. They stay soft in the calm parts and hit hard at the peak. Turn them off again whenever you like. You can also tap the pads yourself, or press My beat to draw where every drum goes.', at: '.sy-drums', want: 'drums' },
  { t: 'Keep it', b: 'Record saves what you hear as a sound file, ready for a video. Press it again to stop. Save keeps the sound itself, so it shows up as a tile.', at: '.sy-rec', want: '' },
  { t: 'That’s everything', b: 'Try a recipe, then change one knob at a time until you like it. The Everything button at the top shows every control, for when you get curious.', want: '', end: true },
];
export const RECIPES = [   // [name, sound, big knobs, how to play it]
  ['Movie opening', 'Long Shadow', { space: 0.6, soft: 0.3, bright: -0.3 }, 'Hold one key at a time, 5 seconds each. Use Build once, near the end.'],
  ['Calm background', 'First Light', { bright: -0.35, space: 0.5, move: 0.3 }, 'Don’t play anything. Let it breathe.'],
  ['Something’s wrong', 'Tidal Lock', { grit: 0.45, bright: -0.45, thick: 0.4, move: 0.3 }, 'Hold Build for a long time, then let go suddenly.'],
  ['Dream', 'Ice Choir', { soft: 0.6, space: 0.7, bright: -0.15 }, 'Play the higher keys, slowly, two at a time.'],
];
const WORDS = [
  ['Drone', 'A note that never stops. The four Drones and two Clashes are the background.'], ['Voice', 'The part you play with the keys. There are two.'],
  ['Oscillator', 'The thing that makes the raw tone. Each drone has five, and tuning them slightly apart makes it sound wide.'], ['Pitch', 'How high or low a note is.'],
  ['Filter and Cutoff', 'Takes away the bright part of a sound, like putting a blanket over a speaker. Cutoff is how thick the blanket is.'], ['Resonance', 'Makes the edge of the filter ring. High settings whistle.'],
  ['Attack and Release', 'How slowly a note fades in when you press, and out when you let go.'], ['Wave', 'A slow hand that turns a knob for you, back and forth.'],
  ['Sequencer', 'Plays up to eight notes in a loop.'], ['Reverb (Hall, Halo, Abyss)', 'The sound of a big room.'], ['Echo (Tape, Orbit)', 'Repeats what you play, quieter each time.'],
  ['Spectrogram', 'A picture of the sound. Low notes are at the bottom, high ones at the top, and brighter colours are louder. A steady note draws a flat line.'],
  ['My beat', 'A grid for drums. Each row is a drum, and time runs left to right through one bar of four beats, then starts again. Fill a box and that drum plays there. Add bar makes the beat longer, so it can change as it goes round. Save keeps a beat you like, and it’s in the Start from menu whenever you want it back.'], ['Snap to beat', 'Holds back each note you press until the next beat, so it always lands in time. Musicians call it quantize.'], ['Pedal', 'A box the whole sound runs through on its way out. Tidepool catches little pieces of what you play and gives them back changed. You can use several effects in a chain: the sound goes through them in order, so moving one changes the result.'], ['Loop', 'A short recording that plays round and round while you play on top.'],
  ['Patch cable', 'Lets one part move another. Wave 1 into Filter A cutoff makes the brightness rise and fall by itself.'], ['Patch', 'A saved set of all the controls. In the Simple view it’s one tile.'],
];
export const words = () => modal('What the words mean', h('dl.sy-words', WORDS.map(([a, b]) => [h('dt', a), h('dd', b)])), [{ label: 'Close', primary: true }], { wide: true });

export function lesson(root, { recipe, onEnd }) {
  let i = 0, ok = false, lit = null;
  const box = h('section.card.sy-coach', { role: 'region', 'aria-label': 'Lesson', 'aria-live': 'polite', dataset: { c: 'lime' } });
  const light = (el) => { if (lit) lit.classList.remove('sy-look'); lit = el; if (el) { el.classList.add('sy-look'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } };
  const close = () => { light(null); box.remove(); root.classList.remove('teaching'); }, stop = () => { close(); onEnd(); };
  const go = (n) => { i = n; ok = false; const s = STEPS[i]; light(s.at ? root.querySelector(s.at) : null); draw(); };
  function draw() {
    const s = STEPS[i], last = i === STEPS.length - 1; clear(box);
    box.append(...[h('div.sy-coach-t', h('span.mono.faint', `${i + 1}/${STEPS.length}`), h('b', s.t), ok ? h('span.sy-good', icon('check', 13), 'You did it') : null, h('button.btn.ghost.sm', { type: 'button', 'aria-label': 'Close the lesson', onclick: stop }, icon('x', 13))),
      h('p', s.b), s.end ? h('div.sy-recipes', RECIPES.map((r) => h('button.sy-recipe', { type: 'button', onclick: () => recipe(r) }, h('b', r[0]), h('span', r[3])))) : null,
      h('div.row', i ? h('button.btn.sm', { type: 'button', onclick: () => go(i - 1) }, 'Back a step') : null, last ? h('button.btn.sm', { type: 'button', onclick: words }, 'What the words mean') : null, h('span.grow'), h('button.btn.sm' + (ok || !s.want ? '.primary' : ''), { type: 'button', onclick: () => (last ? stop() : go(i + 1)) }, last ? 'Finish' : ok || !s.want ? 'Next' : 'Skip'))].filter(Boolean));
  }
  root.append(box); root.classList.add('teaching'); go(0);
  return { did(what) { if (!ok && STEPS[i].want === what) { ok = true; draw(); } }, stop, close };
}
