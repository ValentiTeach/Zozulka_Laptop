// Звукові ефекти. play('назва') звідусіль, а натискання клавіш, повзунків і полів слухаємо в одному місці.
import { sound, wake, tone, noise, duck, hz, bus, save } from './engine.js';
const N = (list, o) => { const t = wake().currentTime + .005; list.forEach(([n, at, len = .07]) => tone({ f: hz(n), at: t + at, len, v: .13, duty: .25, ...o })); };
const FX = {
  down: () => { noise({ len: .022, v: .22, hp: 1400, lp: 7000 }); tone({ f: 190, to: 120, len: .035, v: .2, type: 'triangle' }); }, // клавіша вниз
  up: () => noise({ len: .014, v: .1, hp: 2600 }),
  type: () => noise({ len: .016, v: .12, hp: 1800 + Math.random() * 1200 }),
  on: () => N([['A5', 0, .05], ['E6', .055, .08]]), off: () => N([['E5', 0, .05], ['A4', .055, .08]]),
  tick: k => tone({ f: 330 * 2 ** (k * 1.5), len: .025, v: .1, duty: .125 }), // k: положення повзунка 0..1
  page: () => { noise({ len: .09, v: .1, hp: 700, lp: 4200 }); N([['A4', .02, .04], ['C#5', .06, .06]], { v: .07 }); },
  open: () => N([['A4', 0, .04], ['C#5', .04, .04], ['E5', .08, .08]], { v: .09 }), close: () => N([['E5', 0, .04], ['C#5', .04, .04], ['A4', .08, .07]], { v: .08 }),
  note: () => N([['C#6', 0, .06], ['A5', .07, .1]], { v: .08 }), no: () => N([['A3', 0, .09], ['A3', .13, .14]], { duty: .5, v: .1 }),
  screw: () => { for (let i = 0; i < 6; i++) { const at = wake().currentTime + i * .045; noise({ len: .018, v: .1, hp: 2600, lp: 8000, at }); tone({ f: 240 + i * 26, len: .016, v: .05, type: 'triangle', at }); } }, // викрутка
  snap: () => { noise({ len: .03, v: .26, hp: 900, lp: 6000 }); tone({ f: 420, to: 150, len: .05, v: .16, type: 'triangle' }); }, // засувка, роз'єм
  wipe: () => noise({ len: .16, v: .07, hp: 1800, lp: 5200 }),
  win: () => N([['A4', 0, .08], ['C#5', .09, .08], ['E5', .18, .08], ['A5', .27, .3]], { v: .1, duty: .5 }),
  coin: () => N([['B5', 0, .06], ['E6', .06, .22]], { v: .1, duty: .5, hold: .1 }), // надіслано, скопійовано
};
export function play(name, x) { if (!sound.sfx || !sound.sv || !wake()) return; try { FX[name]?.(x); } catch { /* без звуку теж працює */ } }

/* ---------- голос зозулі: спадна мала терція ---------- */
export function cuckoo(part) {
  const ac = sound.sfx && wake(); if (!ac) return; if (!part) duck(1.1);
  const t = ac.currentTime + .01, f = part ? 554 : 659, len = part ? .3 : .19, out = ac.createGain(), lp = ac.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 2100; out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.22, t + .025); out.gain.setTargetAtTime(.15, t + .05, .06); out.gain.setTargetAtTime(0, t + len, .045);
  [[1, 1], [2, .13], [3, .035]].forEach(([k, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * k * .965, t); o.frequency.linearRampToValueAtTime(f * k, t + .04); g.gain.value = a; o.connect(g).connect(lp); o.start(t); o.stop(t + len + .35); });
  lp.connect(out).connect(bus('fx'));
}
export const setSfx = on => { sound.sfx = on; if (on && !sound.sv) sound.sv = .6; save(); if (on) play('on'); };

/* ---------- один слухач на весь сайт ---------- */
const KEYS = '.key, .chip, .mini, .pt, .mk, .deck a, .nav a, .kind, .toc-i, .topic, .hit, .cover, summary'; let mouse = false, tock = 0;
const target = e => { const k = e.target.closest?.(KEYS); return k && !k.disabled ? k : null; };
addEventListener('pointerdown', e => { mouse = e.pointerType === 'mouse' && !e.button; if (mouse && target(e)) play('down'); }, true);
addEventListener('pointerup', e => { if (mouse && target(e)) play('up'); }, true);
addEventListener('click', e => { // дотик і Enter звучать тут, щоб прокручування пальцем мовчало
  const k = target(e); if (!k) return; if (!mouse || !e.detail) play('down');
  const was = k.getAttribute('aria-pressed'); if (was !== null) setTimeout(() => { const now = k.getAttribute('aria-pressed'); if (now !== was) play(now === 'true' ? 'on' : 'off'); });
}, true);
addEventListener('input', e => {
  const i = e.target; if (i.type === 'range') { const n = performance.now(); if (n - tock > 45) { tock = n; play('tick', (i.value - i.min) / (i.max - i.min || 1)); } }
  else if (/^(text|search|number|password|textarea)$/.test(i.type) && e.isTrusted) play('type');
}, true);
addEventListener('change', e => { if (e.target.type === 'checkbox') play(e.target.checked ? 'on' : 'off'); }, true);
