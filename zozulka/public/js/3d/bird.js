// Зозулька: глазурована іграшка-свищик. Сіра спинка, біле черевце в темну смужку, жовті око, дзьоб і лапки.
import { T, near, clamp } from './stage.js';
import { once, std, canvasTex, mesh } from './laptop.js';

// «Лофт»: еліптичні перерізи вздовж кривої. pts: [x, y, півширина, піввисота]
function loft(pts, nu = 28, nv = 40) {
  const cr = (a, b, c, d, t) => .5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const at = v => { const f = v * (pts.length - 1), i = Math.min(Math.floor(f), pts.length - 2), t = f - i, p = k => pts[clamp(k, 0, pts.length - 1)]; return [0, 1, 2, 3].map(k => cr(p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k], t)); };
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, [x, y, rw, rh] = at(v), [xa, ya] = at(clamp(v - .01)), [xb, yb] = at(clamp(v + .01));
    const L = Math.hypot(xb - xa, yb - ya) || 1, nx = -(yb - ya) / L, ny = (xb - xa) / L;
    for (let i = 0; i <= nu; i++) { const a = i / nu * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); pos.push(x + nx * c * Math.max(rh, .001), y + ny * c * Math.max(rh, .001), s * Math.max(rw, .001)); uv.push(i / nu, v); }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; // шов згори згладжуємо
  for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
const BACK = '#5f7488', DEEP = '#40515f', PALE = '#f6f3ea', BAR = '#37434e', SUN = '#ffc933';

const skin = () => once('birdskin', () => canvasTex(512, 512, (c, w, h) => {
  // u: 0 і 1 - спина, .5 - черевце; v: 0 хвіст, 1 шия
  c.fillStyle = BACK; c.fillRect(0, 0, w, h);
  const edge = v => .27 + .05 * Math.sin(v * 3) + (v > .74 ? (v - .74) * 1.1 : 0); // де закінчується спина
  c.fillStyle = PALE; c.beginPath();
  for (let i = 0; i <= 60; i++) { const v = i / 60; c.lineTo(edge(v) * w, h - v * h); } for (let i = 60; i >= 0; i--) { const v = i / 60; c.lineTo((1 - edge(v)) * w, h - v * h); } c.fill();
  c.strokeStyle = BAR; c.lineCap = 'round';
  for (let k = 0; k < 13; k++) { const v = .06 + k * .053, a = edge(v) + .012; if (v > .76) break; c.lineWidth = 9 + (k % 2) * 2; c.beginPath(); for (let i = 0; i <= 24; i++) { const u = a + (1 - 2 * a) * i / 24; c.lineTo(u * w, h - (v + .018 * Math.sin(i / 24 * Math.PI)) * h); } c.stroke(); }
}));

export function makeBird() {
  const g = new T.Group(), gl = { coat: .75 }, M = c => std(c, .42, 0, gl);
  const body = new T.Group(); g.add(body);
  const bm = once('birdbody', () => { const m = new T.MeshPhysicalMaterial({ map: skin(), roughness: .42, clearcoat: .75, clearcoatRoughness: .25 }); return m; });
  body.add(mesh(once('bb', () => loft([[-.5, .13, .012, .012], [-.42, .125, .075, .062], [-.24, .1, .172, .155], [0, .1, .225, .205], [.2, .155, .205, .2], [.33, .27, .158, .158], [.39, .37, .138, .14], [.415, .45, .06, .06]])), bm));
  // хвіст: п'ять пір'їн із білими кінчиками
  const feather = once('fe', () => loft([[0, 0, .02, .008], [-.2, .0, .038, .012], [-.5, 0, .046, .012], [-.66, 0, .036, .01], [-.7, 0, .002, .002]], 12, 18));
  const tip = once('tp', () => loft([[-.61, 0, .043, .0135], [-.66, 0, .0385, .012], [-.705, 0, .003, .003]], 12, 8));
  const tail = new T.Group(); tail.position.set(-.42, .13, 0); body.add(tail);
  for (let i = -2; i <= 2; i++) { const f = new T.Group(); f.rotation.set(0, i * .13, 0); f.position.y = -Math.abs(i) * .012; f.add(mesh(feather, M(DEEP)), mesh(tip, M(PALE))); tail.add(f); }
  tail.rotation.z = -.22;
  // крила
  const wing = once('wg', () => loft([[.2, 0, .012, .05], [.12, -.005, .035, .125], [-.06, -.02, .04, .13], [-.3, -.035, .028, .085], [-.52, -.045, .012, .03], [-.6, -.05, .001, .002]], 18, 26));
  const wings = [1, -1].map(s => { const w = new T.Group(); w.position.set(.04, .16, s * .195); w.rotation.set(s * -.18, s * .1, .05); w.add(mesh(wing, M(DEEP))); body.add(w); return w; });
  // голова
  const head = new T.Group(); head.position.set(.385, .42, 0); body.add(head);
  const hs = mesh(once('hd', () => { const q = new T.SphereGeometry(.156, 32, 24); q.scale(1.08, .96, .94); return q; }), M(BACK), .035, .045, 0); head.add(hs);
  const upper = mesh(once('bu', () => { const q = new T.ConeGeometry(.052, .19, 20); q.rotateZ(-Math.PI / 2 - .09); q.scale(1, .78, .9); return q; }), M('#2d3843'), .275, .034, 0);
  const jaw = new T.Group(); jaw.position.set(.19, .016, 0); jaw.add(mesh(once('bl', () => { const q = new T.ConeGeometry(.036, .165, 18); q.rotateZ(-Math.PI / 2); q.scale(1, .62, .9); q.translate(.07, -.006, 0); return q; }), M(SUN)));
  head.add(upper, jaw);
  const eyes = [1, -1].map(s => {
    const e = new T.Group(); e.position.set(.105, .08, s * .126); e.rotation.y = s * -.38;
    e.add(mesh(once('er', () => new T.TorusGeometry(.036, .0125, 12, 26)), M(SUN), 0, 0, s * .004, false), mesh(once('ey', () => new T.SphereGeometry(.034, 18, 14)), std('#0c0f12', .08), 0, 0, 0, false), mesh(once('eg', () => new T.SphereGeometry(.0085, 8, 8)), once('glint', () => new T.MeshBasicMaterial({ color: 0xffffff })), .011, .014, s * .029, false)); head.add(e); return e;
  });
  // лапки
  const leg = M('#f2b21f');
  [.07, -.07].forEach(z => { g.add(mesh(once('lg', () => new T.CylinderGeometry(.016, .018, .16, 10)), leg, .02, -.1, z)); for (const [x, r] of [[.05, .5], [.05, -.35], [-.045, 0]]) { const t = mesh(once('to', () => { const q = new T.CylinderGeometry(.013, .009, .1, 8); q.rotateZ(Math.PI / 2); return q; }), leg, .02 + x, -.176, z + Math.sin(r) * .045); t.rotation.y = -r; g.add(t); } });
  g.scale.setScalar(1);

  let look = 0, lookT = 0, nextLook = 1.6, calls = 0, phase = -1, onCount = null, done = null;
  const CU = 1.02; // тривалість одного «ку-ку»
  const api = {
    group: g, head, foot: -.182,
    get busy() { return calls > 0; },
    call(n, count, end) { calls = n; phase = 0; onCount = count; done = end; api.said = 0; api.half = 0; },
    stop() { calls = 0; phase = -1; },
    // повертає true, доки птах рухається
    tick(dt, t, calm) {
      let bow = 0, jawA = 0, tl = 0, hop = 0;
      if (calls > 0) {
        phase += dt / CU;
        if (api.half === 0) { api.half = 1; onCount?.(api.said + 1, 0); }
        if (api.half === 1 && phase > .42) { api.half = 2; onCount?.(api.said + 1, 1); }
        const p = clamp(phase), hit = (c, w) => Math.exp(-(((p - c) / w) ** 2));
        bow = hit(.16, .12) * 1 + hit(.56, .14) * .8; jawA = hit(.15, .09) + hit(.55, .11) * .9; tl = bow; hop = hit(.16, .1) * .03;
        if (phase >= 1) { api.said++; api.half = 0; phase = 0; calls--; if (!calls) { phase = -1; done?.(api.said); } }
      }
      if (!calm && (nextLook -= dt) < 0) { nextLook = 1.4 + Math.random() * 3.4; lookT = (Math.random() - .5) * 1.5; }
      look = near(look, calls ? 0 : lookT, 9, dt);
      head.rotation.y = look; head.rotation.z = -bow * .34; jaw.rotation.z = -jawA * .5; upper.rotation.z = jawA * .12;
      body.rotation.z = -bow * .3; body.position.y = hop; tail.rotation.z = -.22 - tl * .32; wings.forEach((w, i) => { w.rotation.x = (i ? .18 : -.18) + (i ? 1 : -1) * bow * .14; });
      return calls > 0 || !calm;
    },
  };
  return api;
}

/* ---------- голос: спадна мала терція, лише після дотику ---------- */
let ac = null;
export const voice = { on: true };
// iPhone дозволяє звук лише просто під час натискання, тому «будимо» його одразу, а не з першим кадром
export const wake = () => { if (!voice.on) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch { /* без звуку теж працює */ } };
export function cuckoo(part) {
  if (!voice.on) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + .01, f = part ? 554 : 659, len = part ? .3 : .19, out = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2100; out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.26, t + .025); out.gain.setTargetAtTime(.17, t + .05, .06); out.gain.setTargetAtTime(0, t + len, .045);
    [[1, 1], [2, .13], [3, .035]].forEach(([k, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * k * .965, t); o.frequency.linearRampToValueAtTime(f * k, t + .04); g.gain.value = a; o.connect(g).connect(lp); o.start(t); o.stop(t + len + .35); });
    lp.connect(out).connect(ac.destination);
  } catch (e) { /* без звуку теж працює */ }
}
