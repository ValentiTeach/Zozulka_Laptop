// Програвач у шапці: музика, вибір мелодії, гучність. На екранчику зозулька кланяється в такт.
import { h, key, icon, press, slider } from './ui.js';
import { sound, save, subs, analyser } from './audio/engine.js';
import { SONGS, start, stop, choose, playing, beatAge } from './audio/music.js';
import { play } from './audio/sfx.js';
import { drawBird, BIRD_H } from './pixel.js';

export function mountPlayer(slot) {
  const cv = h('canvas', { width: 88, height: 28, class: 'pl-screen', 'aria-hidden': 'true' }), c = cv.getContext('2d'), bins = new Uint8Array(64), calm = matchMedia('(prefers-reduced-motion: reduce)'); let raf = 0;
  const go = key('Грати', { icon: 'play', kind: 'sun', onclick: () => (sound.music ? stop() : start()) });
  const T = SONGS.map((s, i) => key(s.name, { small: true, pressed: false, onclick: () => choose(i) }));
  const vol = (id, label, k, after) => { const o = h('output', { for: id }), show = v => { o.textContent = `${Math.round(v * 100)}%`; }, s = slider({ id, min: 0, max: 100, step: 5, value: sound[k] * 100, label, text: v => `${v}%`, oninput: v => { sound[k] = v / 100; after?.(); show(sound[k]); save(); } }); show(sound[k]); s.sync = () => { s.set(sound[k] * 100); show(sound[k]); }; return [h('label', { class: 'fl', for: id }, h('span', null, label, ' ', o), s), s]; };
  const [mv, ms] = vol('vol-m', 'Музика', 'mv'), [sv, ss] = vol('vol-s', 'Ефекти', 'sv', () => { sound.sfx = sound.sv > 0; });
  const box = h('div', { class: 'player', id: 'player', role: 'group', 'aria-label': 'Музика і звуки', hidden: true }, cv, h('div', { class: 'row' }, go), h('div', { class: 'row pl-tracks', role: 'group', 'aria-label': 'Мелодія' }, T), mv, sv);
  const btn = key('Музика і звуки', { icon: 'music', small: true, hide: true, title: 'Музика і звуки', onclick: () => open(box.hidden) }); btn.classList.add('pl-key'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'player');
  function open(on) { if (on !== box.hidden) return; box.hidden = !on; btn.setAttribute('aria-expanded', String(on)); play(on ? 'open' : 'close'); if (on) draw(); }
  function draw() {
    raf = 0; const W = cv.width, H = cv.height, on = playing(), an = analyser(); c.fillStyle = '#14181c'; c.fillRect(0, 0, W, H);
    if (an && on) an.getByteFrequencyData(bins); else bins.fill(0);
    for (let i = 0; i < 14; i++) { const n = 1 + Math.round(bins[1 + i * 2] / 255 * 7); for (let j = 0; j < 8; j++) { c.fillStyle = j < n ? (j > 5 ? '#ffffff' : '#ffc933') : '#26303a'; c.fillRect(3 + i * 4, H - 5 - j * 3, 3, 2); } }
    const bow = on && !calm.matches && beatAge() < .13; drawBird(c, 63, H - 5 - BIRD_H + (bow ? 1 : 0), bow); c.fillStyle = '#4190cd'; c.fillRect(61, H - 4, 25, 1);
    if (!box.hidden && on) raf = requestAnimationFrame(draw);
  }
  function sync() {
    const [a, b] = sound.music ? ['stop', 'Зупинити'] : ['play', 'Грати']; go.firstChild.replaceChildren(icon(a), h('span', null, b)); T.forEach((t, i) => press(t, sound.music && i === sound.track));
    btn.classList.toggle('live', sound.music); if (Math.abs(ms.value / 100 - sound.mv) > .01) ms.sync(); if (Math.abs(ss.value / 100 - sound.sv) > .01) ss.sync(); if (!box.hidden && !raf) draw();
  }
  subs.add(sync); sync(); slot.replaceWith(btn); btn.after(box);
  document.addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !btn.contains(e.target)) open(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) { open(false); btn.focus(); } });
}
