// Готові 3D-сцени сайту: головна, картка, перегляд моделі, розбір на деталі, порівняння.
import { T, View, calm, ease, out, lerp, clamp, near, kick, has3d } from './stage.js';
import { makeLaptop, blob, slab, mesh, std, once, canvasTex, FONT } from './laptop.js';
import { makeBird } from './bird.js';
import { cuckoo } from '../audio/sfx.js';
import { wake } from '../audio/engine.js';
import { makeParts, stick, ssdBox, coin, frame, steel, merge, label } from './parts.js';
export { has3d };
export { workshop } from './workshop.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
export const floor = (k = .3, y = 0) => { const f = new T.Mesh(once('floor', () => new T.PlaneGeometry(40, 40)), new T.ShadowMaterial({ opacity: k, color: 0x02101f })); f.rotation.x = -Math.PI / 2; f.position.y = y; f.receiveShadow = true; return f; };
export const sky = (k = .7) => new T.HemisphereLight(0xffffff, 0xaebdc9, k);

/* ---------- дрібниці на килимку ---------- */
export function screwdriver() {
  const g = new T.Group(), prof = [[0, 0], [.055, .01], [.07, .06], [.062, .2], [.074, .34], [.07, .62], [.05, .72], [.034, .78], [.034, .82], [0, .82]].map(p => new T.Vector2(...p));
  const h = mesh(once('sdh', () => { const q = new T.LatheGeometry(prof, 22); q.rotateZ(-Math.PI / 2); return q; }), std('#ffc933', .45)); const c = mesh(once('sdc', () => { const q = new T.CylinderGeometry(.073, .073, .1, 22); q.rotateZ(Math.PI / 2); return q; }), std('#17181b', .6), .26, 0, 0);
  const s = mesh(once('sds', () => { const q = new T.CylinderGeometry(.018, .018, .95, 12); q.rotateZ(Math.PI / 2); return q; }), steel(), 1.28, 0, 0), t = mesh(once('sdt', () => { const q = new T.ConeGeometry(.018, .07, 6); q.rotateZ(-Math.PI / 2); return q; }), steel(), 1.79, 0, 0); g.add(h, c, s, t); return g;
}
export function screw() { return once('screwg', () => merge([new T.CylinderGeometry(.036, .036, .02, 14).translate(0, .06, 0), new T.CylinderGeometry(.015, .015, .06, 8).translate(0, .03, 0)])); }
export function syringe() {
  const g = new T.Group(), cyl = (r, l, m, x) => { const q = new T.CylinderGeometry(r, r, l, 20); q.rotateZ(Math.PI / 2); const o = mesh(q, m, x, 0, 0); g.add(o); };
  cyl(.075, .74, std('#e8ecef', .35), 0); cyl(.077, .34, std('#ffc933', .5), .04); cyl(.02, .12, std('#17181b', .5), .43); cyl(.034, .28, std('#c9ced2', .4), -.5); cyl(.07, .02, std('#c9ced2', .4), -.64); cyl(.1, .02, std('#e8ecef', .35), -.37); return g;
}
export const tray = (w, d, x, z, m) => mesh(once(['tray', w, d].join(), () => frame(w, d, .05, .12, [[0, 0, w - .09, d - .09, .09]])), m, x, 0, z);

function ruler() { // лінійка килимка: 0-40 см
  const w = 2484 / 600, h = .34, t = once('rul', () => canvasTex(2484, 204, (c, W, H) => { c.fillStyle = '#fff'; c.textAlign = 'center'; for (let i = 0; i <= 400; i += 2) { const x = 12 + i * 6, a = i % 100 === 0 ? 62 : i % 50 === 0 ? 50 : i % 10 === 0 ? 38 : 20; c.globalAlpha = i % 10 ? .55 : .95; c.fillRect(x - (i % 10 ? 1 : 1.6), 0, i % 10 ? 2 : 3.2, a); if (i % 50 === 0) { c.font = `700 72px ${FONT}`; c.fillText(i / 10, x + (i ? 0 : 14), 134); } } }, 8));
  const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.geometry.translate(w / 2 - .02, -h / 2, 0); return o;
}

/* ---------- головна і «Спитай зозульку»: ноутбук, на кришці якого сидить птах ---------- */
export function perch(box, o = {}) {
  let view_wide = true, dist = 12, cur = null, next = null, phase = 1, ang = 1.86, px = 0, py = 0, tx = 0, ty = 0, intro = calm.matches ? 1 : 0, nap = 0;
  const mask = new T.Group(); // невидимий ноутбук, що закриває собою піксельну пташку й деталі
  const rig = new T.Group(), bird = makeBird(), sy = syringe(), rul = ruler(), band = new T.Mesh(new T.PlaneGeometry(1, .035), new T.MeshBasicMaterial({ color: 0xffc933, toneMapped: false }));
  band.rotation.x = -Math.PI / 2; bird.group.scale.setScalar(.72);
  const view = new View(box, {
    fov: 25, big: true, maxDpr: 2, env: .85, onfit(v, w, h) {
      const wide = w / h > 1.12, c = v.cam, mid = typeof o.center === 'function' ? o.center() : o.center; view_wide = wide; sy.visible = mid || !wide;
      if (mid) { dist = Math.max(o.tight ? 10.3 : 11.3, 4.9 / (.4434 * w / h)); c.setViewOffset(w, h, 0, -h * .015, w, h); }
      else if (wide) { const z = clamp(w / h, 1.12, 2); dist = lerp(16.4, 12.2, (z - 1.12) / .88); c.setViewOffset(w, h, -w * .195, -h * .035, w, h); }
      else { dist = Math.max(11.5, 4.5 / (.4434 * w / h)); c.setViewOffset(w, h, 0, -h * (o.drop ?? .25), w, h); }
    },
    frame(v, dt, t) {
      let live = false;
      if (intro < 1) { intro = Math.min(1, intro + dt / 1.15); live = true; }
      if (phase < 1) { // кришка закривається, з'являється інша машина, кришка відкривається
        phase = Math.min(1, phase + dt / (calm.matches ? .02 : .85)); live = true;
        if (phase >= .42 && next) { swap(next); next = null; }
      }
      const shut = phase < 1 ? (phase < .42 ? 1 - ease(phase / .42) : ease((phase - .42) / .58)) : 1;
      cur?.open(ang * Math.max(.0, shut * out(intro)));
      const nx = near(px, tx, 5, dt), ny = near(py, ty, 5, dt); if (Math.abs(nx - px) + Math.abs(ny - py) > 1e-4) live = true; px = nx; py = ny;
      if (cur) { // птах їде на кришці
        const a = -cur.lid.rotation.x, L = cur.dl, q = bird.group; q.position.set(cur.W / 2 - .78, cur.hb + L * Math.sin(a) + .131 + (a < .4 ? .05 : 0), -cur.D / 2 + L * Math.cos(a) - .02 + (Math.sin(a) * .0));
      }
      place(v); if (bird.tick(dt, t, calm.matches)) live = true;
      clearTimeout(nap); if (!live && !calm.matches) nap = setTimeout(kick, bird.rest); // поки птах не ворухнеться, відеокарта відпочиває
      if (cur) { const b = mask.children[0], l = mask.children[1]; b.scale.set(cur.W - .02, cur.hb, cur.D - .02); b.position.y = cur.hb / 2; l.position.copy(cur.lid.position); l.rotation.x = cur.lid.rotation.x; l.children[0].scale.set(cur.W - .02, .05, cur.dl - .02); l.children[0].position.set(0, .03, cur.dl / 2); }
      return live;
    },
  });
  { const m = new T.MeshBasicMaterial({ colorWrite: false }), q = new T.BoxGeometry(1, 1, 1), l = new T.Group(); l.add(new T.Mesh(q, m)); mask.add(new T.Mesh(q, m), l); mask.visible = false; }
  const s = view.scene, ground = floor(.32); view.key(-3.2, 8, 4.4, 2.35, 4.4, 1536); s.add(sky(), ground, rig); rig.add(bird.group, mask);
  const matB = std('#2a7dc3', .75), g = new T.Group(); rig.add(g);
  // килимок: відсіки з деталями
  g.add(tray(1.36, 1.0, -2.72, -1.95, matB), tray(1.0, .95, -2.62, -.86, matB), tray(1.75, .86, 2.95, -1.5, matB));
  const r1 = stick(0), r2 = stick(1); r1.position.set(-2.8, .015, -2.14); r1.rotation.y = .16; r2.position.set(-2.62, .03, -1.76); r2.rotation.y = -.1; g.add(r1, r2);
  [[-2.88, -1.06], [-2.7, -.72], [-2.42, -1.08], [-2.86, -.6], [-2.36, -.66], [-2.58, -.9]].forEach(([x, z], i) => { const q = mesh(screw(), steel(), x, .012, z); q.rotation.set(i % 2 ? 1.35 : 0, i, i % 3 ? .2 : 0); if (i % 2) q.position.y = .036; g.add(q); });
  const sd = ssdBox(); sd.position.set(2.72, .012, -1.5); sd.rotation.y = -.06; const cn = coin(); cn.position.set(3.44, .012, -1.5); g.add(sd, cn);
  const dr = screwdriver(); dr.position.set(2.3, .075, .55); dr.rotation.y = .62; dr.visible = !o.tight; sy.position.set(-2.55, .078, .52); sy.rotation.y = -.5; g.add(dr, sy);
  rul.position.y = .002; band.position.y = .003; rig.add(rul, band); view.pixel = { low: [bird.group, g, rul, band], high: [ground], mask }; if (o.tight) rig.scale.setScalar(.92);

  function swap(m) {
    if (cur) { rig.remove(cur.group); cur.free(); }
    cur = makeLaptop(m.spec); cur.show({ ...m.info, paint: m.paint }, 1024); rig.add(cur.group); view.pixel.high = [ground, cur.group];
    const z = cur.D / 2 + .1; rul.position.set(-cur.W / 2, .002, z); band.scale.x = cur.W; band.position.set(0, .003, z - .022);
  }
  function place(v) {
    rig.rotation.y = (view_wide ? -.36 : -.3) + px * .16; const e = .37 + py * .05, r = dist;
    v.cam.position.set(0, Math.sin(e) * r + .5, Math.cos(e) * r); v.cam.lookAt(0, .72, 0);
  }
  if (matchMedia('(hover:hover)').matches) box.addEventListener('pointermove', e => { const b = box.getBoundingClientRect(); tx = (e.clientX - b.left) / b.width * 2 - 1; ty = (e.clientY - b.top) / b.height * 2 - 1; kick(); });
  const ray = new T.Raycaster(), hits = e => { const b = box.getBoundingClientRect(), p = new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(p, view.cam); return ray.intersectObject(bird.group, true).length ? 'bird' : cur && ray.intersectObject(cur.group, true).length ? 'laptop' : ''; };
  box.addEventListener('click', e => { if (e.target !== view.cv) return; const h = hits(e); if (h) o.onpick?.(h); });
  return {
    view, bird, get model() { return cur; },
    set(m, now) { if (!cur || now) { swap(m); phase = 1; } else { next = m; if (phase >= 1) phase = 0; else if (phase > .42) phase = lerp(.42, 0, (phase - .42) / .58); } view.dirty = true; kick(); },
    paint(info) { cur?.show(info, 1024); view.dirty = true; kick(); },
    call(n, count, end) { if (calm.matches) { count?.(n, 1); end?.(n); return; } wake(); bird.call(n, (i, half) => { cuckoo(half); if (!half) count?.(i); }, end); kick(); },
    stop() { bird.stop(); },
    birdAt() { return view.at(bird.group.localToWorld(V(.2, .75, 0))); },
    end() { clearTimeout(nap); cur?.free(); view.end(); },
  };
}

/* ---------- картка каталогу: кришка відкривається, коли картка заїжджає на екран ---------- */
const cards = new Set(); let bound = false;
function bindScroll() { if (bound) return; bound = true; addEventListener('scroll', () => { cards.forEach(c => { c.moved = true; }); kick(); }, { passive: true, capture: true }); }
export function card(box, m, o = {}) {
  let p = calm.matches ? 1 : 0, goal = p, rot = 0, rotT = 0, lap = null; const hot = o.hot || box;
  const state = { moved: true };
  const view = new View(box, {
    fov: 22, maxDpr: 2, env: .95, onfit(v, w, h) { const r = w / h; const q = Math.max(1, 1.13 / r); v.cam.position.set(0, 4.5 * (q > 1 ? .5 + q * .5 : 1), 11.2 * q); v.cam.lookAt(0, .86, 0); },
    frame(v, dt) {
      if (state.moved && !calm.matches) { state.moved = false; const b = box.getBoundingClientRect(), H = innerHeight; goal = clamp((H * 1.0 - b.top) / (H * .34)); }
      const a = near(p, goal, 7, dt), r = near(rot, rotT, 8, dt), go = Math.abs(a - p) > .0008 || Math.abs(r - rot) > .0008; p = a; rot = r;
      lap.open(1.88 * ease(clamp(p))); lap.group.rotation.y = lerp(-.95, -.46, out(p)) + rot; return go;
    },
  });
  lap = makeLaptop(m.spec, 1); lap.show(m.info, 512); const g = lap.group; view.scene.add(g); g.add(blob(lap.W, lap.D, .6));
  const l = new T.DirectionalLight(0xffffff, 1.9); l.position.set(-3, 7, 5); view.scene.add(l, sky(.7));
  cards.add(state); bindScroll();
  const mv = e => { if (e.pointerType === 'touch') return; const b = hot.getBoundingClientRect(); rotT = ((e.clientX - b.left) / b.width - .5) * 1.1; kick(); }, lv = () => { rotT = 0; kick(); };
  hot.addEventListener('pointermove', mv); hot.addEventListener('pointerleave', lv);
  return { view, end() { cards.delete(state); hot.removeEventListener('pointermove', mv); hot.removeEventListener('pointerleave', lv); lap.free(); view.end(); } };
}

/* ---------- перегляд моделі: крутити пальцем, кришка, розміри, аркуш A4 ---------- */
export function drag(el, on) {
  let id = null, x = 0, y = 0;
  el.style.touchAction = 'pan-y'; el.style.cursor = 'grab';
  el.addEventListener('pointerdown', e => { if (e.target.closest('button,a')) return; id = e.pointerId; x = e.clientX; y = e.clientY; el.setPointerCapture(id); el.style.cursor = 'grabbing'; });
  el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; on(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; });
  const up = e => { if (e.pointerId === id) { id = null; el.style.cursor = 'grab'; } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
const a4 = () => label(2.97, 2.1, 160, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#14181c'; c.font = `700 44px ${FONT}`; c.fillText('Аркуш A4', 34, 70); c.font = `500 26px ${FONT}`; c.fillText('297 × 210 мм', 34, 108); });
export function viewer(box, m) {
  let base = 9, yaw = -.62, yawT = -.62, tilt = .42, tiltT = .42, lidA = 0, lidT = 1.88, dims = false, sheet = false, sk = 0, zoom = 1, zoomT = 1;
  const lap = makeLaptop(m.spec), rig = new T.Group(), paper = a4();
  const view = new View(box, {
    fov: 24, big: true, env: .95, onfit(v, w, h) { const k = Math.max(1, lap.W / 3.36); base = clamp(10.4 * k * Math.max(1, 1.34 / (w / h)), 10.4, 17.5); },
    frame(v, dt) {
      const o = [yaw, tilt, lidA, sk, zoom]; yaw = near(yaw, yawT, 9, dt); tilt = near(tilt, tiltT, 9, dt); lidA = near(lidA, lidT, 5, dt); sk = near(sk, sheet ? 1 : 0, 7, dt); zoom = near(zoom, zoomT, 7, dt);
      if (calm.matches) { yaw = yawT; tilt = tiltT; lidA = lidT; sk = sheet ? 1 : 0; zoom = zoomT; }
      lap.open(lidA); rig.rotation.y = yaw; paper.visible = sk > .01; paper.position.x = lerp(lap.W * .2, lap.W / 2 + 1.75, sk); lap.group.position.x = -sk * 1.25; paper.position.x -= sk * 1.25;
      const r = base * zoom; v.cam.position.set(0, Math.sin(tilt) * r + .45, Math.cos(tilt) * r); v.cam.lookAt(0, lerp(.35, .95, clamp(lidA / 1.5)), 0);
      return o.some((q, i) => Math.abs(q - [yaw, tilt, lidA, sk, zoom][i]) > 3e-4);
    },
    after(v, c) { if (dims) drawDims(v, c); },
  });
  paper.position.set(0, .004, 0); paper.receiveShadow = true;
  lap.show(m.info, 1024); view.key(-3, 8, 4.4, 2.35, 4.4, 1024); { const f = new T.DirectionalLight(0xffffff, 1.9); f.position.set(1.5, -1.2, 7); view.scene.add(f); } view.scene.add(sky(), floor(.32), rig); rig.add(lap.group, paper);
  drag(box, (dx, dy) => { yawT += dx * .0095; tiltT = clamp(tiltT + dy * .005, .04, 1.42); kick(); });
  function drawDims(v, c) {
    const { W, D, H } = lap, w3 = (x, y, z) => { const p = view.at(lap.group.localToWorld(V(x, y, z))); return [p[0] * v.dpr, p[1] * v.dpr]; }, d = v.dpr, s = m.spec.mm;
    const y = .0, flip = Math.cos(yaw) < 0 ? -1 : 1, side = Math.sin(yaw) * flip > 0 ? -1 : 1;
    const L = [[w3(-W / 2, y, flip * (D / 2 + .22)), w3(W / 2, y, flip * (D / 2 + .22)), `${s[0]} мм`], [w3(side * flip * (W / 2 + .22), y, -D / 2), w3(side * flip * (W / 2 + .22), y, D / 2), `${s[1]} мм`], [w3(-side * flip * (W / 2 + .1), 0, flip * D / 2), w3(-side * flip * (W / 2 + .1), H, flip * D / 2), `${s[2]} мм`]];
    c.save(); c.lineWidth = 1.6 * d; c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.font = `700 ${15 * d}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [a, b, t] of L) {
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, e = 6 * d; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.moveTo(a[0] + nx * e, a[1] + ny * e); c.lineTo(a[0] - nx * e, a[1] - ny * e); c.moveTo(b[0] + nx * e, b[1] + ny * e); c.lineTo(b[0] - nx * e, b[1] - ny * e); c.stroke();
      const tw = c.measureText(t).width + 14 * d, mx = (a[0] + b[0]) / 2 + (l < 50 * d ? (a[0] > v.w / 2 ? 1 : -1) * (tw / 2 + 8 * d) : 0), my = (a[1] + b[1]) / 2; c.fillStyle = '#14181c'; c.beginPath(); c.roundRect(mx - tw / 2, my - 13 * d, tw, 26 * d, 6 * d); c.fill(); c.fillStyle = '#fff'; c.fillText(t, mx, my + d);
    } c.restore();
  }
  const redraw = () => { view.dirty = true; kick(); };
  return {
    view, lid(open) { lidT = open ? 1.88 : 0; kick(); }, get isOpen() { return lidT > 0; }, dims(v) { dims = v; redraw(); }, sheet(v) { sheet = v; zoomT = v ? 1.28 : 1; kick(); },
    face(k) { const q = { front: [-.62, .42], side: [-1.45, .1], top: [0, 1.3], back: [2.5, .34] }[k]; if (q) { const turns = Math.round((yaw - q[0]) / (Math.PI * 2)); yawT = q[0] + turns * Math.PI * 2; tiltT = q[1]; kick(); } },
    turn(d) { yawT += d; kick(); }, end() { lap.free(); view.end(); },
  };
}

/* ---------- розбір на деталі ---------- */
export function anatomy(box, m, o = {}) {
  const A = makeParts(m), rig = new T.Group(); let k = 0, kT = 1, yaw = -.5, yawT = -.42, tilt = .5, tiltT = .5, sel = null, f = 0, wide = true, base = 12, midY = .4, spin = 0; const tmp = V(0, 0, 0), keep = new Map();
  const sg = floor(.26, -1.32);
  const view = new View(box, {
    fov: 24, big: true, env: .95, onfit(v, w, h) { wide = w / h > 1.05; base = Math.max(16.3, 4.9 / (.425 * w / h)) * (o.far || 1) * Math.max(.92, A.W / 3.37); },
    frame(v, dt) {
      const b = [k, yaw, tilt, f]; k = calm.matches ? kT : near(k, kT, 3.6, dt); yaw = near(yaw, yawT, 9, dt); tilt = near(tilt, tiltT, 9, dt); f = near(f, sel ? 1 : 0, 7, dt); if (calm.matches) { yaw = yawT; tilt = tiltT; f = sel ? 1 : 0; }
      A.set(k); rig.rotation.y = yaw; sg.position.y = lerp(-.02, -1.32, k);
      if (sel === 'cooler' && !calm.matches) { spin = Math.min(9, spin + dt * 7); A.rotors.forEach(q => { q.rotation.y += spin * dt; }); }
      const r = base * lerp(.84, 1, k); v.cam.position.set(0, Math.sin(tilt) * r + midY, Math.cos(tilt) * r); v.cam.lookAt(0, lerp(.62, 1.04, k), 0);
      return b.some((q, i) => Math.abs(q - [k, yaw, tilt, f][i]) > 3e-4) || (sel === 'cooler' && !calm.matches);
    },
    after(v, c) { if (sel && f > .01) ghost(v, c); o.onframe?.(tags(), k); },
  });
  view.key(-2.4, 9, 4.4, 2.3, 4.6, 1536); view.scene.add(sky(.75), sg, rig); rig.add(A.root);
  // решту деталей «втоплюємо» в колір килимка, вибрану малюємо зверху
  function ghost(v, c) {
    c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .8 * f; c.fillStyle = getComputedStyle(box).getPropertyValue('--mat') || '#2273b5'; c.fillRect(0, 0, v.w, v.h); c.restore();
    keep.clear(); const t = sel; A.root.traverse(q => { if (q.isMesh) { keep.set(q, q.visible); q.visible = q.visible && q.userData.k === t; } }); sg.visible = false;
    v.pass(v.w, v.h); keep.forEach((vis, q) => { q.visible = vis; }); sg.visible = true;
  }
  const names = ['lid', 'panel', 'kb', 'pad', 'cooler', 'board', 'ram', 'wifi', 'cmos', 'jack', 'ssd', 'battery', 'ext', 'odd', 'bottom'].filter(k => A.P[k]);
  const tags = () => names.map(n => { const [x, y] = view.at(A.tagOf(n, tmp)); return { k: n, x, y }; });
  drag(box, (dx, dy) => { yawT += dx * .008; tiltT = clamp(tiltT + dy * .004, .12, 1.2); kick(); });
  const ray = new T.Raycaster(); let dx0 = 0, dy0 = 0; box.addEventListener('pointerdown', e => { dx0 = e.clientX; dy0 = e.clientY; });
  box.addEventListener('click', e => { if (Math.hypot(e.clientX - dx0, e.clientY - dy0) > 7 || e.target.closest('button,a')) return; const b = box.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), view.cam); const h = ray.intersectObject(A.root, true)[0]; o.onpick?.(h ? h.object.userData.k : null); });
  return { view, pick(n) { sel = n; spin = 0; view.dirty = true; kick(); }, explode(v) { kT = v; kick(); }, get k() { return kT; }, end() { view.end(); } };
}

/* ---------- порівняння в однаковому масштабі ---------- */
export function lineup(box, list) {
  const rig = new T.Group(), laps = list.map(m => { const l = makeLaptop(m.spec); l.show(m.info, 640); return l; }); let yaw = -.3, yawT = -.3, a = 0, base = 14;
  const gap = .42, total = laps.reduce((s, l) => s + l.W, 0) + gap * (laps.length - 1);
  const view = new View(box, {
    fov: 24, big: true, env: .95, onfit(v, w, h) { base = Math.max(9.5, (total * 1.12) / (2 * Math.tan(12 * Math.PI / 180) * (w / h))) + 1.6; },
    frame(v, dt) { const o = [yaw, a]; yaw = near(yaw, yawT, 9, dt); a = calm.matches ? 1 : near(a, 1, 4, dt); laps.forEach(l => l.open(1.88 * ease(clamp(a)))); rig.children.forEach(g => { g.rotation.y = yaw; }); v.cam.position.set(0, base * .36, base * .93); v.cam.lookAt(0, .98, 0); return Math.abs(o[0] - yaw) + Math.abs(o[1] - a) > 4e-4; },
  });
  let x = -total / 2; laps.forEach(l => { l.group.position.x = x + l.W / 2; x += l.W + gap; rig.add(l.group); });
  view.key(-3, 9, 5, 2.3, 7, 1536); view.scene.add(sky(), floor(.3), rig); drag(box, dx => { yawT += dx * .009; kick(); });
  return { view, end() { laps.forEach(l => l.free()); view.end(); } };
}
