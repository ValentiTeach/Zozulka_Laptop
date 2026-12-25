// Майстерня: ноутбук лежить на килимку догори дном, деталі виймаються по одній і складаються поруч.
// Логіка кроків у pages/parts.js, тексти в data/repair.js, тут лише те, що видно.
import { T, View, calm, ease, lerp, clamp, near, kick, bin } from './stage.js';
import { mesh, slab, std, once } from './laptop.js';
import { makeParts, stick, nvme, pack, steel, wire, merge, box as cube } from './parts.js';
import { screwdriver, syringe, screw, tray, drag, floor, sky } from './scenes.js';

const V = (x, y, z) => new T.Vector3(x, y, z), Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z)), PI = Math.PI;
const TOP = .302, X = V(1, 0, 0), ONE = V(1, 1, 1);

function spudger() { // чорна лопатка з плоским кінчиком на x = 1.4
  const g = new T.Group(); g.add(mesh(slab(1.1, .11, .05, .05, .02, 6), std('#22252a', .5), .55, -.025, 0));
  g.add(mesh(once('spt', () => { const q = new T.BoxGeometry(.34, .05, .12), p = q.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) { p.setY(i, p.getY(i) * .16); p.setZ(i, p.getZ(i) * 1.25); } q.computeVertexNormals(); return q; }), std('#22252a', .5), 1.23, 0, 0)); return g;
}
function charger() { // штекер і кабель, що лягає на килимок
  const g = new T.Group(); g.add(mesh(cube(.2, .09, .12, .14, -.045, 0), std('#17181b', .5)), mesh(cube(.07, .055, .085, .02, -.0275, 0), steel()), mesh(wire([[.24, 0, 0], [.36, -.03, -.08], [.38, -.07, -.4], [.1, -.075, -.95], [-.7, -.075, -1.5], [-2.2, -.075, -1.9], [-4.2, -.075, -1.8]], .024), std('#17181b', .6))); return g;
}

export function workshop(box, o = {}) {
  const A = makeParts(), P = A.P, { W, D } = A, dl = D - .03, rig = new T.Group(), units = {}, items = {};
  let phi = PI, phiT = PI, lidA = 0, lidT = 1.9, yaw = -.5, yawT = -.42, tilt = .42, tiltT = .42, far = 1, farT = .78, base = 15, close = 1, cur = null, inward = false, spin = 0, turning = false; const look = V(0, .9, 0), lookT = V(0, .9, 0);
  const core = new T.Matrix4(), coreQ = new T.Quaternion(), acts = [], tmp = V(0, 0, 0), tq = new T.Quaternion(), hp = V(0, 0, 0), hq = new T.Quaternion();
  A.bottomScrews.visible = false; A.wires.forEach(w => { w.visible = false; });

  /* ---------- деталі: де стоять (home, корпус догори дном) і куди лягають на килимок (park) ---------- */
  // e: 0 на місці, 1 на килимку; local: лишається біля корпусу; pop: спершу підскакує під кутом
  function unit(k, objs, home, hrot, park, prot, x = {}) { const g = new T.Group(); g.add(...[].concat(objs)); g.traverse(q => { q.userData.k = x.step || k; }); rig.add(g); return units[k] = { g, home: V(...home), hq: Q(...hrot), park: V(...(park || home)), pq: Q(...(prot || [0, 0, 0])), e: 0, ...x }; }
  const kids = k => [...P[k].children], under = p => [-p[0], TOP - p[1], p[2]], at = k => P[k].userData.at.toArray();
  unit('lid', A.shell, under([0, .245, -D / 2 + .02]), [0, 0, PI]); unit('panel', A.panel, [0, 0, 0], [0, 0, 0], [3.15, .06, 1.1], [PI, PI / 2, 0], { onLid: 1 }); unit('bezel', A.bezel, [0, 0, 0], [0, 0, 0], [-4.3, .06, 0], [0, PI / 2, 0], { onLid: 1 });
  unit('kb', kids('kb'), under(at('kb')), [0, 0, PI], [0, .01, 2.05], [0, 0, 0]); unit('pad', kids('pad'), under(at('pad')), [0, 0, PI]);
  unit('board', kids('board'), [0, .15, 0], [0, 0, 0], [0, .07, -1.8]); unit('cooler', kids('cooler'), [0, .22, 0], [0, 0, 0], [3.0, .06, .05]);
  A.r2.position.set(0, 0, 0); unit('ram0', A.r1, [1.14, .195, -.32], [0, 0, 0], [2.2, .01, .3], [0, .08, 0], { step: 'ram', pop: 1 }); unit('ram1', A.r2, [1.14, .195, .14], [0, 0, 0], [3.0, .01, .32], [0, -.05, 0], { step: 'ram', pop: 1 });
  unit('m2', A.m2, [-1.02, .182, -.12], [0, 0, 0], [3.35, .01, .72], [0, .1, 0], { pop: 1 }); unit('ssd', A.ssd, [-1.06, .148, .68], [0, 0, 0], [2.3, .01, .95], [0, -.06, 0]); A.m2.position.set(0, 0, 0);
  unit('wifi', kids('wifi')[0], [.36, .178, .02], [0, 0, 0], [3.05, .01, 1.02], [0, .2, 0], { pop: 1 }); unit('cmos', kids('cmos'), [-.2, .17, .24], [0, 0, 0], [3.4, .01, 1.05]);
  unit('jack', kids('jack'), [-1.55, .165, -1], [0, 0, 0], [3.5, .01, 1.35], [0, .3, 0]); unit('battery', kids('battery'), [.55, .148, .74], [0, 0, 0], [2.75, .01, 1.85], [0, -.04, 0]);
  unit('cover', kids('bottom'), [0, TOP, 0], [0, 0, PI], [-3.25, .175, -.35], [0, PI / 2, PI]); units.cover.g.traverse(q => { q.userData.k = 'cover'; });
  unit('plug', charger(), under([W / 2 + .01, .1, -D / 2 + .22]), [0, 0, PI], [1.62, .085, -1.75], [0, .5, 0]);
  // дроти антен і роз'єм батареї лишаються в корпусі, лише відходять від свого місця
  const wires = A.wires.map((w, i) => { const q = new T.Mesh(w.geometry, w.material); q.castShadow = true; return unit('ant' + i, q, [.36, .178, .02], [0, 0, 0], [.44, .2, .1 - i * .06], [0, -.35, 0], { local: 1, step: 'wifi' }); });
  unit('con', mesh(cube(.17, .05, .09, 0, 0, 0), std('#efede4', .5)), [1.25, .165, .14], [0, 0, 0], [1.25, .2, .3], [0, 0, 0], { local: 1, step: 'batcon' });
  const old = mesh(once('blob1', () => { const q = new T.SphereGeometry(.09, 18, 8, 0, PI * 2, 0, PI / 2); q.scale(1.05, .1, .9); return q; }), std('#8b8f94', .95)), paste = mesh(once('blob2', () => { const q = new T.SphereGeometry(.034, 16, 10, 0, PI * 2, 0, PI / 2); q.scale(1.5, .8, .9); return q; }), std('#dfe3e6', .35)); paste.visible = false;
  unit('paste', [old, paste], [.05, .192, -.5], [0, 0, 0], null, null, { local: 1 });

  /* ---------- гвинти й точки, де працює інструмент ---------- */
  let slot = 0; const GAP = .2, TR = [3.0, -1.6];
  const add = (step, list, kind) => { items[step] = [...(items[step] || []), ...list.map((p, i) => {
    const it = { p: V(...p), step, kind, dy: kind === 'screw' ? .07 : .02 };
    if (kind === 'screw') { const n = slot++; it.u = unit(`${step}-s${i}`, mesh(screw(), steel()), [p[0], p[1] - .06, p[2]], [0, 0, 0], [TR[0] - .7 + n % 8 * GAP, .035, TR[1] - .24 + Math.floor(n / 8) * .24], [i % 2 ? 1.35 : .1, i, 0], { step, screw: 1 }); }
    return it; })]; };
  add('plug', [under([W / 2 + .12, .1, -D / 2 + .22])]);
  add('screws', [[-1.5, -1], [0, -1.02], [1.5, -1], [1.5, 0], [1.5, 1], [0, 1.02], [-1.5, 1], [-1.5, 0]].map(([x, z]) => [x, TOP + .012, z]), 'screw');
  add('cover', [[1.1, TOP - .06, D / 2], [-1.1, TOP - .06, D / 2], [-W / 2, TOP - .06, .1], [W / 2, TOP - .06, .1]], 'clip');
  add('batcon', [[1.25, .215, .14]]); add('battery', [[-.33, .245, 1.02], [1.42, .245, 1.02], [1.42, .245, .47]], 'screw');
  add('ram', [[1.14, .22, -.32], [1.14, .22, .14]]); add('m2', [[-.6, .2, -.12]], 'screw'); add('ssd', [[-1.06, .22, .68]]);
  add('wifi', [[.45, .215, -.05], [.45, .215, .09]]); add('wifi', [[.23, .2, .02]], 'screw'); add('cmos', [[-.2, .21, .24]]);
  add('cooler', [[-.05, .235, -.63], [.29, .235, -.37], [.29, .235, -.63], [-.05, .235, -.37]], 'screw'); add('paste', [0, 0, 0].map(() => [.05, .2, -.5])); add('jack', [[-1.45, .23, -1]]);
  add('board', [[-1.52, .182, .1], [1.5, .182, .23], [.5, .182, -1.02]], 'screw'); add('kb', [[-1.3, .142, -.8], [1.3, .142, -.8], [1.3, .142, 0], [-1.3, .142, 0]], 'screw');
  const lidPts = (step, list, kind) => { items[step] = list.map(p => ({ p: V(...p), step, kind, lid: 1, dy: 0 })); };
  lidPts('bezel', [[0, -.045, .1], [W / 2 - .05, -.045, dl / 2], [0, -.045, dl - .06], [-W / 2 + .05, -.045, dl / 2]], 'clip'); lidPts('panel', [[-1.45, -.03, dl - .09], [1.45, -.03, dl - .09]], 'lidscrew');
  const OUT = { plug: ['plug'], cover: ['cover'], battery: ['battery'], m2: ['m2'], ssd: ['ssd'], wifi: ['wifi'], cmos: ['cmos'], cooler: ['cooler'], jack: ['jack'], board: ['board'], kb: ['kb'], bezel: ['bezel'], panel: ['panel'], batcon: ['con'] }; // що виймається, коли зроблено всі точки кроку
  const FAR = { screws: .86, cover: .86, plug: .8, batcon: .62, battery: .7, ram: .6, m2: .6, ssd: .66, wifi: .56, cmos: .56, cooler: .56, paste: .48, jack: .6, board: .84, kb: .84, bezel: .8, panel: .8 };

  /* ---------- інструменти лежать на килимку, вибраний тримається над роботою ---------- */
  const mkTool = (g, tip, rest, s = .8) => { g.scale.setScalar(s); rig.add(g); return { g, tip: tip * s, rest: V(...rest), rq: Q(0, .05, 0), p: V(...rest), q: Q(0, .05, 0) }; };
  const tools = { ph0: mkTool(screwdriver(), 1.825, [-4.1, .065, 1.75]), pry: mkTool(spudger(), 1.4, [-4.0, .03, 2.1]), care: mkTool(syringe(), .49, [-2.95, .065, 2.45]) }; for (const [k, t] of Object.entries(tools)) t.g.traverse(q => { q.userData.tool = k; });
  let tool = 'hand', busy = null; const DOWN = Q(0, 0, -PI / 2 + .22), SIDE = Q(.0, -.5, -PI / 2 + .75);
  rig.add(tray(1.86, .92, TR[0], TR[1], std('#2a7dc3', .75)));

  /* ---------- кадр ---------- */
  function world(u, p, q) { // де деталь зараз, з урахуванням перевороту корпусу й кута кришки
    if (u.onLid) { p.copy(units.lid.home); q.copy(units.lid.hq); } else { p.copy(u.home); q.copy(u.hq); }
    if (u.onLid || u === units.lid) q.multiply(tq.setFromAxisAngle(X, -lidA));
    if (u.lift) p.y += u.lift; p.applyMatrix4(core); q.premultiply(coreQ);
  }
  const pt = (it, v) => { v.copy(it.p); if (it.lid) { world(units.lid, hp, hq); return v.applyQuaternion(hq).add(hp); } return v.applyMatrix4(core); };
  const from = V(0, 0, 0), to = V(0, 0, 0), qa = new T.Quaternion(), qb = new T.Quaternion();
  function place() {
    coreQ.setFromAxisAngle(tmp.set(0, 0, 1), phi); tmp.set(0, -TOP / 2, 0).applyQuaternion(coreQ); tmp.y += TOP / 2 + Math.sin(phi) * W * .5; core.compose(tmp, coreQ, ONE);
    for (const u of Object.values(units)) {
      world(u, from, qa); if (u.e > 0) {
        to.copy(u.park); qb.copy(u.pq); if (u.local) { to.applyMatrix4(core); qb.premultiply(coreQ); }
        const a = clamp(u.e / .35), b = ease(clamp((u.e - .35) / .65)); if (!u.local) from.y += ease(a) * (u.screw ? .2 : .32) * (u.onLid || u === units.plug ? 0 : 1); if (u.onLid) from.z += ease(a) * .5;
        if (u.pop) qa.multiply(tq.setFromAxisAngle(tmp.set(u === units.m2 ? 0 : 1, 0, u === units.m2 ? 1 : 0), ease(a) * .42)); if (u.screw) qa.multiply(tq.setFromAxisAngle(tmp.set(0, 1, 0), a * 9));
        if (u.local) { from.lerp(to, ease(u.e)); qa.slerp(qb, ease(u.e)); } else { from.lerp(to, b); from.y += Math.sin(b * PI) * (u.screw ? .55 : .5); qa.slerp(qb, b); }
      } u.g.position.copy(from); u.g.quaternion.copy(qa);
    }
  }
  const view = new View(box, {
    fov: 24, big: true, env: .95, onfit(v, w, h) { base = clamp(4.75 / (.2126 * w / h), 14.6, 22); close = clamp(2.6 / (.2126 * w / h), 14.6, 22) / base; },
    frame(v, dt) {
      const was = [phi, lidA, yaw, tilt, far, look.x, look.y, look.z]; let live = acts.length > 0; const jump = calm.matches;
      let left = jump ? 1e9 : dt * (acts.length > 6 ? 2.2 : 1); while (acts.length && left > 0) { const a = acts[0]; if (!a.t) { a.t = 0; a.on?.(); } const d = Math.min(left, a.d - a.t); a.t += d + 1e-6; left -= d; a.f?.(clamp(a.t / a.d)); if (a.t >= a.d) { acts.shift(); a.end?.(); } }
      // перевертаємо лише закритий ноутбук, відкриваємо лише поставлений як слід
      const flat = !acts.length || inward; lidA = near(lidA, phiT > 1 && phi > PI - .02 ? lidT : 0, 5, dt); if (flat && lidA < .05 || phiT > 1) phi = near(phi, phiT, 4, dt); if (jump) { phi = phiT; lidA = phiT > 1 ? lidT : 0; }
      yaw = near(yaw, yawT, 8, dt); tilt = near(tilt, tiltT, 5, dt); far = near(far, farT, 4, dt); for (const k of 'xyz') look[k] = near(look[k], lookT[k], 4, dt); if (jump) { yaw = yawT; tilt = tiltT; far = farT; look.copy(lookT); }
      if (spin > .02) { spin = Math.max(0, spin - dt * 2); A.rotor.rotation.y += spin * dt; live = true; }
      place(); for (const [k, t] of Object.entries(tools)) if (hold(k, t, jump ? 1e3 : dt)) live = true;
      rig.rotation.y = yaw; const r = base * far; tmp.copy(look).applyAxisAngle(V(0, 1, 0), yaw); v.cam.position.set(tmp.x, Math.sin(tilt) * r + tmp.y, tmp.z + Math.cos(tilt) * r); v.cam.lookAt(tmp);
      return live || was.some((q, i) => Math.abs(q - [phi, lidA, yaw, tilt, far, look.x, look.y, look.z][i]) > 3e-4);
    },
    after() { o.onframe?.(marks(), acts.length > 0); },
  });
  function hold(k, t, dt) { // інструмент летить до точки або лягає назад
    const it = tool === k ? busy || next() : null, side = it && (it.kind === 'clip' || it.lid);
    if (it) { t.g.getWorldScale(tmp); qa.copy(side ? SIDE : DOWN); from.set(-t.tip, 0, 0).applyQuaternion(qa); pt(it, to); to.add(from); to.y += busy ? it.dy : .28; if (busy?.kind === 'screw') to.y += (busy.u.e < .35 ? ease(clamp(busy.u.e / .35)) : 1) * .2; } else { to.copy(t.rest); qa.copy(t.rq); }
    const d = t.p.distanceTo(to), a = 1 - Math.exp(-(busy ? 16 : 9) * dt); t.p.lerp(to, a); t.q.slerp(qa, a); t.g.position.copy(t.p); t.g.quaternion.copy(t.q); if (busy === it && it?.kind === 'screw') t.g.rotateX(busy.u.e * 24); return d > .003;
  }
  // деталі, з яких зараз складається крок: для зворотного шляху це все, що він вийняв
  const list = k => [...(items[k] || []).map(i => i.u).filter(Boolean), ...(k === 'ram' ? [units.ram0, units.ram1] : k === 'wifi' ? [units.wifi, ...wires] : (OUT[k] || []).map(n => units[n]))];
  const left = () => cur ? items[cur.k].map((it, i) => ({ it, i })).filter(({ i }) => !cur.done.has(i)) : [];
  const next = () => cur && !inward ? left()[0]?.it : cur?.k === 'paste' ? items.paste[0] : null;
  function marks() { // точки для кнопок поверх 3D
    if (!cur || turning || Math.abs(phi - phiT) > .06 || (phiT > 1 && Math.abs(lidA - lidT) > .1)) return [];
    if (inward) { const u = list(cur.k).filter(x => !x.screw).pop(), p = cur.k === 'screws' ? V(TR[0], .08, TR[1]) : cur.k === 'paste' || !u || u.local ? pt(items[cur.k][0], V(0, 0, 0)) : new T.Box3().setFromObject(u.g).getCenter(V(0, 0, 0)).applyAxisAngle(V(0, 1, 0), -yaw); const [x, y] = view.at(p.applyAxisAngle(V(0, 1, 0), yaw)); return [{ i: 0, x, y }]; }
    const L = left(), one = cur.k === 'paste' ? L.slice(0, 1) : L; return one.map(({ it, i }) => { const [x, y] = view.at(pt(it, V(0, 0, 0)).applyAxisAngle(V(0, 1, 0), yaw)); return { i, x, y }; });
  }
  view.key(-2.6, 10, 4, 2.3, 5, 2048); { const f = new T.DirectionalLight(0xffffff, 1.1); f.position.set(2, 2, 7); view.scene.add(f); } view.scene.add(sky(.8), floor(.3), rig);

  /* ---------- рухи ---------- */
  const fly = (u, v, d = .85, on) => { let a = 0; acts.push({ d: d * Math.max(.35, Math.abs(v - u.e) || 1), on() { a = u.e; on?.(); }, f(p) { u.e = lerp(a, v, p); } }); };
  const reach = (it, d = .2) => acts.push({ d, on() { busy = it; } }), rest = () => acts.push({ d: .01, on() { busy = null; } });
  const S = n => () => o.sound?.(n);
  function aim() { // камера дивиться туди, де робота
    const up = phiT > 1; if (!cur) { lookT.set(0, up ? .85 : .2, 0); farT = up ? .78 * close : 1; } else if (inward) { lookT.set(.5, up ? .8 : .1, 0); farT = 1; } else { lookT.set(0, 0, 0); const L = left(); if (cur.k === 'plug') lookT.set(.5, .7, 0); else if (up) lookT.set(0, 1, 0); else if (L.length) { L.forEach(({ it }) => lookT.add(it.p)); lookT.multiplyScalar(1 / L.length); lookT.x *= .75; lookT.z *= .75; } farT = FAR[cur.k] * close; }
    tiltT = up ? .4 : cur?.k === 'cover' ? .72 : .98; kick();
  }
  drag(box, (dx, dy) => { yawT += dx * .008; tiltT = clamp(tiltT + dy * .004, .15, 1.35); kick(); });
  const ray = new T.Raycaster(); let x0 = 0, y0 = 0; box.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
  box.addEventListener('click', e => { if (e.target.closest('button,a') || Math.hypot(e.clientX - x0, e.clientY - y0) > 7) return; const b = box.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), view.cam); const q = ray.intersectObject(rig, true)[0]?.object.userData; if (q?.tool) o.ontool?.(q.tool); else if (q?.k) o.onpick?.(q.k); });
  place();

  // деталь на заміну: neu - нова, інакше стара (коли завдання починають спочатку)
  const swapped = new Set(), put = (u, g) => { const was = [...u.g.children]; was.forEach(bin); u.g.remove(...was); g.traverse(q => { q.userData.k = u.step || 'm2'; }); u.g.add(g); };
  function part(k, neu) {
    if (neu === swapped.has(k)) return; swapped[neu ? 'add' : 'delete'](k);
    if (k === 'ram') [0, 1].forEach(i => put(units['ram' + i], stick(i, neu ? '16 ГБ' : '8 ГБ'))); else if (k === 'm2') put(units.m2, nvme(neu ? '512 ГБ' : '256 ГБ')); else if (k === 'battery') { put(units.battery, pack(neu ? 48 : 36)); units.battery.g.traverse(q => { q.userData.k = 'battery'; }); }
    view.dirty = true; kick();
  }
  return {
    view,
    tool(k) { tool = k; kick(); },
    // показати крок: done - уже зроблені точки, back - крок виконується у зворотний бік
    step(k, done = [], back = false) { cur = k ? { k, done: new Set(done) } : null; inward = back; aim(); view.dirty = true; kick(); },
    // одна точка кроку; last: після неї деталь виходить із корпусу
    work(k, i, last) {
      const it = items[k][i]; cur?.done.add(i);
      if (k === 'ram') fly(units['ram' + i], 1, 1, S('snap'));
      else if (k === 'wifi' && i < 2) { reach(it); fly(wires[i], 1, .3, S('snap')); }
      else if (k === 'paste') { reach(it, .16); acts.push({ d: .3, on: S('wipe'), f(p) { const s = 1 - (i + p) / 3; old.scale.setScalar(Math.max(.01, s)); old.visible = s > .02; } }); }
      else if (it.u) { reach(it, .17); fly(it.u, 1, .8, S('screw')); }
      else if (it.kind === 'clip' || it.kind === 'lidscrew') { reach(it, .2); const u = units[OUT[k][0]]; acts.push({ d: .16, on: S(it.kind === 'clip' ? 'snap' : 'screw'), f(p) { if (k === 'cover') u.lift = (i + p) * .008; } }); }
      if (last) { rest(); (OUT[k] || []).forEach(n => fly(units[n], 1, n === 'con' ? .35 : 1.05, S(n === 'con' || n === 'plug' ? 'snap' : 'up'))); }
      if (last && k === 'plug') turning = true, acts.push({ d: .01, end() { turning = false; if (!o.up?.()) { phiT = 0; } A.lit(false); aim(); } });
      aim(); kick();
    },
    // зібрати крок назад одним рухом: деталь на місце, потім гвинти
    back(k) {
      if (k === 'plug') { phiT = PI; aim(); }
      if (k === 'paste') { const it = items.paste[0]; reach(it, .35); acts.push({ d: .5, on() { old.visible = false; paste.visible = true; o.sound?.('wipe'); }, f(p) { paste.scale.setScalar(Math.max(.01, p)); } }); rest(); }
      const L = list(k), body = L.filter(u => !u.screw && !wires.includes(u)); body.forEach(u => { if (k === 'cover') acts.push({ d: .01, on() { u.lift = 0; } }); fly(u, 0, 1, S('up')); }); if (body.length) acts.push({ d: .02, on: S('snap') });
      if (k === 'wifi') wires.forEach(u => fly(u, 0, .3, S('snap'))); (items[k] || []).forEach(it => { if (!it.u) return; acts.push({ d: .01, on() { busy = it; } }); fly(it.u, 0, .55, S('screw')); }); rest();
      if (k === 'cooler') acts.push({ d: .01, on() { spin = 14; } }); kick();
    },
    // стара деталь поїхала, нова чекає на килимку
    fresh(k) { part(k, true); },
    finish(info) { cur = null; A.paint({ code: info[0], sub: info[1], line: 'Працює', years: 0 }); phiT = PI; aim(); A.lit(true); view.dirty = true; kick(); },
    home() { [...swapped].forEach(k => part(k, false)); acts.length = 0; turning = false; busy = null; cur = null; inward = false; for (const u of Object.values(units)) { u.e = 0; u.lift = 0; } old.visible = true; old.scale.setScalar(1); paste.visible = false; phiT = PI; A.lit(true); A.paint({ code: 'На ремонт', sub: '14″, бізнес-клас', line: 'спершу вимкніть мене', years: 0 }); aim(); view.dirty = true; kick(); },
    get idle() { return !acts.length; }, turn(d) { yawT += d; kick(); }, end() { view.end(); },
  };
}
