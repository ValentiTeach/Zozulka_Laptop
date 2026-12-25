// Звук сайту: один AudioContext на все. Музика й ефекти синтезуються тут же, звукових файлів немає.
// Браузер дозволяє звук лише після дотику, тому контекст створюється з першим натисканням.
const LS = 'zozulka-sound', load = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
// music: чи грає музика в нових відвідувачів (true - почне грати після першого натискання)
export const sound = { music: false, sfx: true, mv: .5, sv: .6, track: 0, ...load() };
export const subs = new Set();
let ac = null, out, mus, duckG, fx, an, noiseBuf = null; const waves = {};

export function save() {
  try { localStorage.setItem(LS, JSON.stringify(sound)); } catch { /* приватний режим */ }
  if (ac) { mus.gain.setTargetAtTime(sound.mv ** 2 * 1.5, ac.currentTime, .03); fx.gain.setTargetAtTime(sound.sv ** 2 * 3.2, ac.currentTime, .01); }
  subs.forEach(f => f());
}
export function wake() {
  try {
    if (!ac) {
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
      ac = new (window.AudioContext || window.webkitAudioContext)(); build(ac, ac.destination);
    }
    if (ac.state !== 'running') ac.resume().catch(() => {}); return ac;
  } catch { return null; } // без звуку сайт теж працює
}
function build(c, dest) {
  out = c.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 6; out.connect(dest);
  mus = c.createGain(); duckG = c.createGain(); an = c.createAnalyser(); an.fftSize = 128; an.smoothingTimeConstant = .72; an.minDecibels = -75; an.maxDecibels = -12; fx = c.createGain();
  mus.gain.value = sound.mv ** 2 * 1.5; fx.gain.value = sound.sv ** 2 * 3.2; duckG.connect(mus).connect(out); duckG.connect(an); fx.connect(out);
}
export const analyser = () => an;
export const bus = name => name === 'music' ? duckG : fx;
// коли зозуля кує, музика стишується
export function duck(sec = 1) { if (!ac) return; const g = duckG.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.28, t, .05); g.setTargetAtTime(1, t + sec, .3); }

export const hz = n => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * 2 ** ((({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[m[1]] + (m[2] ? 1 : 0) + (m[3] - 4) * 12 - 9) / 12); };
// прямокутна хвиля з різною шириною імпульсу, як у старих приставках
function pulse(duty) { return waves[duty] ||= (() => { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty); return ac.createPeriodicWave(re, im, { disableNormalization: true }); })(); }
// o: {f, to, len, v, duty | type, at, a (атака), hold (0..1), bus, vib}
export function tone({ f, to, len = .1, v = .2, duty = .5, type, at = 0, a = .004, hold = .5, bus: b = 'fx', vib }) {
  if (!ac) return; const t = Math.max(at || ac.currentTime, ac.currentTime), o = ac.createOscillator(), g = ac.createGain();
  if (type) o.type = type; else o.setPeriodicWave(pulse(duty)); o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  let l = null; if (vib && len > .3) { l = ac.createOscillator(); const d = ac.createGain(); l.frequency.value = 5.2; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(f * .006, t + len * .7); l.connect(d).connect(o.frequency); l.start(t); l.stop(t + len + .1); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, len * hold)); g.gain.linearRampToValueAtTime(0, t + len + .02);
  o.connect(g).connect(bus(b)); o.start(t); o.stop(t + len + .04);
}
export function noise({ len = .05, v = .2, at = 0, lp = 9000, hp = 200, bus: b = 'fx' }) {
  if (!ac) return; const t = Math.max(at || ac.currentTime, ac.currentTime);
  // «сходинковий» шум: кожен відлік тримається кілька тактів, тому шурхотить по-піксельному
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0, x = 0; i < d.length; i++) { if (i % 3 === 0) x = Math.random() * 2 - 1; d[i] = x; } }
  const s = ac.createBufferSource(), g = ac.createGain(), L = ac.createBiquadFilter(), H = ac.createBiquadFilter(); s.buffer = noiseBuf; L.type = 'lowpass'; L.frequency.value = lp; H.type = 'highpass'; H.frequency.value = hp;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(L).connect(H).connect(g).connect(bus(b)); s.start(t, Math.random() * .5); s.stop(t + len + .02);
}
