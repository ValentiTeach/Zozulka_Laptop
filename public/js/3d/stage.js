// Сцена: один WebGL-рендерер на весь сайт. Кожен «вид» (картка, велика сцена)
// має власний звичайний canvas, куди копіюється готовий кадр. Так на сторінці може бути
// скільки завгодно 3D-ноутбуків, а відеокарта працює лише з одним контекстом.
import * as T from '../../vendor/three.js';

export { T };
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

let R = null, buf = null, failed = false, env = null;
const views = new Set();
export const PIX = 2; // розмір пікселя для пташки й дрібниць на килимку. Самі ноутбуки завжди гладкі
let raf = 0, last = 0, slow = 0, quality = 1;

export function gl() {
  if (R || failed) return R;
  try {
    buf = document.createElement('canvas');
    R = new T.WebGLRenderer({ canvas: buf, antialias: true, alpha: true, powerPreference: 'high-performance' });
    R.setPixelRatio(1);
    R.setSize(64, 64, false);
    R.setClearColor(0x000000, 0);
    R.outputColorSpace = T.SRGBColorSpace;
    R.toneMapping = T.NeutralToneMapping;
    R.toneMappingExposure = 1.06;
    R.shadowMap.enabled = true;
    R.shadowMap.type = T.PCFShadowMap;
    R.setScissorTest(true);
    buf.addEventListener('webglcontextlost', e => e.preventDefault());
    buf.addEventListener('webglcontextrestored', () => { env = null; views.forEach(v => { v.dirty = true; }); kick(); });
  } catch (e) { failed = true; R = null; }
  return R;
}
export const has3d = () => !!gl();

// Студія для відблисків: дві м'які панелі, смуга збоку і синій килимок знизу.
export function studio() {
  if (env) return env;
  const s = new T.Scene();
  const card = (w, h, x, y, z, col, k) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  const room = new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.MeshBasicMaterial({ color: 0x515151, side: T.BackSide }));
  s.add(room);
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshBasicMaterial({ color: new T.Color(0x3f6f98).multiplyScalar(.42) }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -3; s.add(floor);
  card(16, 9, -5, 13, 5, 0xffffff, 5.2);
  card(7, 14, 15, 7, 4, 0xfff2dd, 3.2);
  card(20, 2.4, 0, 6, -17, 0xf4f6f8, 4.2);
  card(3, 12, -17, 4, -3, 0xf4f6f8, 3);
  const p = new T.PMREMGenerator(gl());
  env = p.fromScene(s, .035).texture;
  p.dispose();
  return env;
}

// звільнити пам'ять відеокарти: усе, що не позначено як спільне (див. once у laptop.js)
export function bin(root) {
  root.traverse(o => {
    if (o.isLight) { o.dispose?.(); return; }
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) { if (m.userData.shared) continue; for (const v of Object.values(m)) if (v?.isTexture && !v.userData.shared) v.dispose(); m.dispose(); }
  });
}

const size = new T.Vector2(), plain = new T.MeshBasicMaterial();
export class View {
  // box: елемент, який задає розмір; opts: {fov, frame(view,dt,t)->bool, maxDpr, shadow}
  constructor(box, opts = {}) {
    this.box = box; this.o = opts;
    this.cv = document.createElement('canvas');
    this.cv.setAttribute('aria-hidden', 'true');
    this.cx = this.cv.getContext('2d');
    box.prepend(this.cv);
    this.scene = new T.Scene();
    this.scene.environment = studio();
    this.scene.environmentIntensity = opts.env ?? .8;
    this.cam = new T.PerspectiveCamera(opts.fov || 28, 1, .1, 60);
    this.on = false; this.dirty = true; this.t = 0; this.w = this.h = 0;
    this.io = new IntersectionObserver(es => { this.on = es[es.length - 1].isIntersecting; if (this.on) { this.dirty = true; kick(); } }, { rootMargin: '60px' });
    this.io.observe(box);
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(box);
    views.add(this); this.fit();
  }
  fit() {
    const w = this.box.clientWidth, h = this.box.clientHeight;
    if (!w || !h) return;
    const d = Math.min(devicePixelRatio || 1, this.o.maxDpr || 2) * (this.o.big ? quality : 1);
    this.dpr = d; this.cw = w; this.ch = h;
    const pw = Math.round(w * d), ph = Math.round(h * d);
    if (pw !== this.w || ph !== this.h) { this.w = this.cv.width = pw; this.h = this.cv.height = ph; }
    // піксельний шар малюється дрібним кадром і збільшується без згладжування: один його піксель = PIX пікселів екрана
    this.rw = Math.max(1, Math.ceil(w / PIX)); this.rh = Math.max(1, Math.ceil(h / PIX)); this.k = PIX * d;
    this.cam.aspect = w / h; this.o.onfit?.(this, w, h); this.cam.updateProjectionMatrix();
    this.dirty = true; kick();
  }
  key(x, y, z, k = 2.2, size = 3.4, map = 1024) {
    const l = new T.DirectionalLight(0xffffff, k);
    l.position.set(x, y, z); l.castShadow = true;
    const c = l.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = .5; c.far = 24;
    l.shadow.mapSize.set(map, map); l.shadow.radius = 5; l.shadow.bias = -.0006; l.shadow.normalBias = .012;
    this.scene.add(l, l.target); return l;
  }
  // один прохід: кадр w×h у спільному буфері, потім на canvas виду зі збільшенням k
  pass(w, h, k = 1) {
    const r = gl(), s = r.getSize(size); if (s.x < w || s.y < h) r.setSize(Math.max(s.x, w), Math.max(s.y, h), false);
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.clear(); r.render(this.scene, this.cam);
    this.cx.imageSmoothingEnabled = k === 1; this.cx.drawImage(buf, 0, buf.height - h, w, h, 0, 0, w * k, h * k);
  }
  // pixel: { low: [...], high: [...], mask }. low малюється пікселями поверх гладкого high, mask ховає те, що за ноутбуком
  draw() {
    const r = gl(), p = this.pixel; if (!r || !this.w) return;
    this.cx.clearRect(0, 0, this.w, this.h);
    if (!p) this.pass(this.w, this.h);
    else {
      const show = (l, v) => l.forEach(o => { o.visible = v; }), was = p.low.map(o => o.visible);
      // тіні рахуємо раз для всієї сцени, обидва проходи беруть готові
      this.scene.overrideMaterial = plain; r.setViewport(0, 0, 1, 1); r.setScissor(0, 0, 1, 1); r.render(this.scene, this.cam); this.scene.overrideMaterial = null; r.shadowMap.autoUpdate = false;
      try {
        show(p.low, false); this.pass(this.w, this.h);
        p.low.forEach((o, i) => { o.visible = was[i]; }); show(p.high, false); p.mask.visible = true; this.pass(this.rw, this.rh, this.k);
      } finally { p.low.forEach((o, i) => { o.visible = was[i]; }); show(p.high, true); p.mask.visible = false; r.shadowMap.autoUpdate = true; }
    }
    this.o.after?.(this, this.cx);
  }
  // координата точки сцени у пікселях блоку
  at(v) { const p = v.clone().project(this.cam); return [(p.x + 1) / 2 * this.cw, (1 - p.y) / 2 * this.ch]; }
  end() {
    this.io.disconnect(); this.ro.disconnect(); views.delete(this);
    bin(this.scene);
    this.cv.remove();
  }
}

export function kick() { if (!raf && !document.hidden) raf = requestAnimationFrame(tick); }
document.addEventListener('visibilitychange', () => { last = 0; kick(); });

function tick(now) {
  raf = 0;
  const dt = last ? Math.min((now - last) / 1000, .05) : .016;
  let again = false, big = false;
  for (const v of views) {
    if (!v.on) continue;
    v.t += dt;
    const go = v.o.frame ? v.o.frame(v, dt, v.t) : false;
    if (go) { again = true; big = big || v.o.big; }
    if (go || v.dirty) { v.dirty = false; v.draw(); }
  }
  // якщо телефон не встигає, великі сцени малюємо дрібніше
  if (again && big && last && !window.__fullres) {
    slow = slow * .92 + (now - last) * .08;
    if (slow > 42 && quality > .55) { quality -= .15; slow = 20; views.forEach(v => v.o.big && v.fit()); }
  }
  last = again ? now : 0;
  if (again) kick();
}

export const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const out = t => 1 - Math.pow(1 - t, 3);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// пружинне наближення, не залежить від частоти кадрів
export const near = (a, b, k, dt) => Math.abs(b - a) < 1e-4 ? b : a + (b - a) * (1 - Math.exp(-k * dt));
