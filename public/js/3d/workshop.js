// Майстерня: ноутбук лежить на килимку догори дном, деталі виймаються по одній і складаються поруч.
// Ноутбук справжній: корпус, плата й кількість гвинтів тієї моделі, яку вибрала людина.
// Порядок кроків у dismantle.js, тексти в data/repair.js, тут лише те, що видно.
// Робочі координати: корпус догори дном, y = 0 на килимку, під ним кришка екрана.
import { T, View, calm, ease, lerp, clamp, near, kick, bin } from './stage.js';
import { mesh, slab, std, once, spots } from './laptop.js';
import { makeParts, stick, nvme, pack, ssdBox, extPack, steel, wire, box as cube } from './parts.js';
import { screwdriver, syringe, screw, tray, drag, floor, sky } from './scenes.js';

const V = (x, y, z) => new T.Vector3(x, y, z), Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z)), PI = Math.PI;
const X = V(1, 0, 0), ONE = V(1, 1, 1);
const UP = { plug: 1, bezel: 1, panel: 1 }; // ці кроки роблять, коли ноутбук стоїть як звичайно

function spudger() { // чорна лопатка з плоским кінчиком на x = 1.4
  const g = new T.Group(); g.add(mesh(slab(1.1, .11, .05, .05, .02, 6), std('#22252a', .5), .55, -.025, 0));
  g.add(mesh(once('spt', () => { const q = new T.BoxGeometry(.34, .05, .12), p = q.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) { p.setY(i, p.getY(i) * .16); p.setZ(i, p.getZ(i) * 1.25); } q.computeVertexNormals(); return q; }), std('#22252a', .5), 1.23, 0, 0)); return g;
}
function charger(s) { // штекер і кабель на килимку. s: 1 гніздо справа, -1 зліва, 0 ззаду
  const g = new T.Group(), k = s || 1, path = s ? [[.24, 0, 0], [.36, -.03, -.08], [.38, -.07, -.4], [.1, -.075, -.95], [-.7, -.075, -1.5], [-2.2, -.075, -1.9], [-4.2, -.075, -1.8]] : [[.24, 0, 0], [.4, -.05, .02], [.55, -.075, .3], [.6, -.075, 1.1], [.5, -.075, 2.4], [.2, -.075, 4]];
  g.add(mesh(cube(.2, .09, .12, .14 * k, -.045, 0), std('#17181b', .5)), mesh(cube(.07, .055, .085, .02 * k, -.0275, 0), steel()), mesh(wire(path.map(([x, y, z]) => [x * k, y, z]), .024), std('#17181b', .6))); return g;
}

export function workshop(box, m, o = {}) {
  const A = makeParts(m, true), { P, W, D, I, a, p: pl, dl, top: TOP } = A, rig = new T.Group(), units = {}, items = {};
  const dx = W / 2 - 1.685, dz = D / 2 - 1.165, big = Math.max(.9, W / 3.37), Y = TOP - .152; // Y: на чому лежить плата
  let phi = PI, phiT = PI, lidA = 0, lidT = 1.9, yaw = -.5, yawT = -.42, tilt = .42, tiltT = .42, far = 1, farT = .78, base = 15, close = 1, cur = null, inward = false, spin = 0, offers = [], zoom = 1, zoomT = 1, seek = null, glow = 0; const look = V(0, .9, 0), lookT = V(0, .9, 0);
  const core = new T.Matrix4(), coreQ = new T.Quaternion(), acts = [], tmp = V(0, 0, 0), tq = new T.Quaternion(), hp = V(0, 0, 0), hq = new T.Quaternion();
  A.bottomScrews.visible = false; A.wires.forEach(w => { w.visible = false; });

  /* ---------- деталі: де стоять (home, корпус догори дном) і куди лягають на килимок (park) ---------- */
  // e: 0 на місці, 1 на килимку; local: лишається біля корпусу; pop: спершу підскакує під кутом
  function unit(k, objs, home, hrot, park, prot, x = {}) { const g = new T.Group(); g.add(...[].concat(objs)); g.traverse(q => { q.userData.k = x.step || k; }); rig.add(g); return units[k] = { g, home: V(...home), hq: Q(...hrot), park: V(...(park || home)), pq: Q(...(prot || [0, 0, 0])), e: 0, ...x }; }
  const kids = k => [...P[k].children], under = p => [-p[0], TOP - p[1], p[2]], at = k => P[k].userData.at.toArray(), on = (k, lift, x = 2.2, z = .3, rot = 0, extra = {}) => P[k] && unit(k, kids(k), [at(k)[0], Y + lift, at(k)[2]], [0, 0, 0], [x + dx, .01, z], [0, rot, 0], extra);
  unit('lid', A.shell, under([0, P.lid.position.y, P.lid.position.z]), [0, 0, PI]); unit('panel', A.panel, [0, 0, 0], [0, 0, 0], [3.15 + dx, .06, 1.1], [PI, PI / 2, 0], { onLid: 1 }); unit('bezel', A.bezel, [0, 0, 0], [0, 0, 0], [-4.3 - dx, .06, 0], [0, PI / 2, 0], { onLid: 1 });
  unit('kb', kids('kb'), under(at('kb')), [0, 0, PI], [-Math.max(0, pl.kw / 2 + .15 - (2.75 + dx - (a.bat?.w || 1) / 2)), .01, 2.05 + dz], [0, 0, 0]); unit('pad', kids('pad'), under(at('pad')), [0, 0, PI]);
  unit('board', kids('board'), [0, Y, 0], [0, 0, 0], [0, .07, -1.8 - dz * 1.6]); unit('cooler', kids('cooler'), [0, Y + .07, 0], [0, 0, 0], a.fans.length > 1 ? [.1, .06, -2.75 - dz * 1.6] : [3.0 + dx - (a.cpu[0] + (a.fans[0]?.[0] ?? a.cpu[0])) / 2, .06, .05 - (a.zr ? .35 : -.45)]);
  a.ram.forEach(([x, z], i) => { A.sticks[i].position.set(0, 0, 0); unit('ram' + i, A.sticks[i], [x, Y + .045, z], [0, 0, 0], [2.2 + dx + i % 2 * .8, .01, .3 + (i > 1 ? .36 : 0)], [0, i % 2 ? -.05 : .08, 0], { step: 'ram', pop: 1 }); });
  a.m2.forEach(([x, z], i) => { A.m2[i].position.set(0, 0, 0); unit('m2' + i, A.m2[i], [x, Y + .032, z], [0, 0, 0], [3.35 + dx, .01, 1.02 + i * .3], [0, .1, 0], { step: 'm2', pop: 1, flip: x > .5 ? -1 : 1 }); }); if (A.ssd) unit('ssd', A.ssd, [a.bay[0], Y, a.bay[1]], [0, 0, 0], [2.3 + dx, .01, 1.35], [0, -.06, 0]);
  if (P.wifi) unit('wifi', kids('wifi')[0], [a.wifi[0], Y + .028, a.wifi[1]], [0, 0, 0], [3.9 + dx, .01, .72], [0, .2, 0], { pop: 1 }); on('cmos', .02, 3.95, 1.3); on('jack', .015, 3.9, 1.65, .3); on('battery', -.002, 2.75, 2.1 + dz, -.04);
  if (P.odd) unit('odd', kids('odd'), [a.odd.x, Y - .01, a.odd.z], [0, 0, 0]); if (P.ext) unit('ext', kids('ext'), under(at('ext')), [0, 0, PI], [-.6, .04, -3.1 - dz * 1.6], [0, .05, 0], { slide: 1 });
  unit('cover', kids('bottom'), [0, TOP, 0], [0, 0, PI], [-3.25 - dx - dz, .175, -.35], [0, PI / 2, PI]); units.cover.g.traverse(q => { q.userData.k = 'cover'; });
  // зарядка йде в те гніздо, яке в цієї моделі справді є: кругле або USB-C
  const all = spots(pl), port = all.find(q => q.k === 'p') || all.find(q => q.k === 'c') || { sgn: -1, t: -D / 2 + .3 }, ps = port.sgn, pp = ps ? [ps * (W / 2 + .01), .1, port.t] : [port.t, .1, -D / 2 - .01];
  unit('plug', charger(ps), under(pp), [0, 0, 0], ps ? [ps * (1.62 + dx), .085, -1.75 - dz] : [port.t + .3, .085, -1.9 - dz], [0, ps ? .5 * ps : PI / 2 + .3, 0]); units.plug.hq.copy(Q(0, 0, PI)); if (!ps) units.plug.hq.multiply(Q(0, PI / 2, 0));
  // дроти антен і роз'єм батареї лишаються в корпусі, лише відходять від свого місця
  const wires = a.wifi ? A.wires.map((w, i) => { const q = new T.Mesh(w.geometry, w.material); q.castShadow = true; return unit('ant' + i, q, [a.wifi[0], Y + .028, a.wifi[1]], [0, 0, 0], [a.wifi[0] + .08, Y + .05, a.wifi[1] + .08 - i * .06], [0, -.35, 0], { local: 1, step: 'wifi' }); }) : [];
  if (P.battery) unit('con', mesh(cube(.17, .05, .09, 0, 0, 0), std('#efede4', .5)), [a.con[0], Y + .015, a.con[1]], [0, 0, 0], [a.con[0], Y + .05, a.con[1] + .14], [0, 0, 0], { local: 1, step: 'batcon' });
  const chips = [a.cpu, a.gpu].filter(Boolean).map(c => [c[0] - .05 - a.cpu[0], 0, c[1] - a.cpu[1]]);
  const old = new T.Group(), paste = new T.Group(); chips.forEach(c => { old.add(mesh(once('blob1', () => { const q = new T.SphereGeometry(.09, 18, 8, 0, PI * 2, 0, PI / 2); q.scale(1.05, .1, .9); return q; }), std('#8b8f94', .95), ...c)); paste.add(mesh(once('blob2', () => { const q = new T.SphereGeometry(.034, 16, 10, 0, PI * 2, 0, PI / 2); q.scale(1.5, .8, .9); return q; }), std('#dfe3e6', .35), ...c)); }); paste.visible = false;
  unit('paste', [old, paste], [a.cpu[0], Y + .042, a.cpu[1]], [0, 0, 0], null, null, { local: 1 });
  const wipe = s => { old.children.forEach(q => q.scale.setScalar(Math.max(.01, s))); old.visible = s > .02; };

  /* ---------- гвинти й точки, де працює інструмент ---------- */
  let slot = 0; const GAP = .2, TR = [3.0 + dx, -1.6 - dz];
  const add = (step, list, kind) => { items[step] = [...(items[step] || []), ...list.map((p, i) => {
    const it = { p: V(...p), step, kind, dy: kind === 'screw' ? .07 : .02 };
    if (kind === 'screw') { const n = slot++; it.u = unit(`${step}-s${i}`, mesh(screw(), steel()), [p[0], p[1] - .06, p[2]], [0, 0, 0], [TR[0] - .7 + n % 8 * GAP, .035, TR[1] - .34 + Math.floor(n / 8) * .22], [i % 2 ? 1.35 : .1, i, 0], { step, screw: 1 }); }
    return it; })]; };
  const { cpu, gpu, bat } = a, c2 = gpu || cpu, cw = I.plan === 'cool' ? [.42, .19] : [.17, .13], kx = pl.kx, kz = pl.kz;
  add('plug', [under(ps ? [pp[0] + ps * .11, .1, pp[2]] : [pp[0], .1, pp[2] - .11])]); if (a.ext) add('ext', [-1, 1].map(s => [s * a.ext.w * .36, TOP + .02, a.ext.z + a.ext.d / 2 + .13]), 'latch');
  add('screws', a.screws.map(([x, z]) => [x, TOP + .012, z]), 'screw'); add('cover', [[W * .33, TOP - .06, D / 2], [-W * .33, TOP - .06, D / 2], [-W / 2, TOP - .06, .1], [W / 2, TOP - .06, .1]], 'clip');
  if (bat) { add('batcon', [[a.con[0], Y + .065, a.con[1]]]); const x = bat.w / 2 - .06, z = bat.d / 2 - .06; add('battery', [[bat.x - x, Y + .095, bat.z + z], [bat.x + x, Y + .095, bat.z + z], [bat.x + x, Y + .095, bat.z - z]], I.mac ? 'strip' : 'screw'); }
  add('ram', a.ram.map(([x, z]) => [x, Y + .07, z])); add('m2', a.m2.map(([x, z]) => [x + (x > .5 ? -.42 : .42), Y + .05, z]), 'screw'); if (a.bay) add('ssd', [[a.bay[0], Y + .07, a.bay[1]]]);
  if (a.wifi) { const [x, z] = a.wifi; add('wifi', [[x + .09, Y + .065, z - .07], [x + .09, Y + .065, z + .07]]); add('wifi', [[x - .13, Y + .05, z]], 'screw'); } if (a.cmos) add('cmos', [[a.cmos[0], Y + .06, a.cmos[1]]]);
  add('cooler', [[cpu[0] - cw[0], cpu[1] - cw[1]], [c2[0] + cw[0], c2[1] + cw[1]], [c2[0] + cw[0], c2[1] - cw[1]], [cpu[0] - cw[0], cpu[1] + cw[1]]].map(([x, z]) => [x, Y + .085, z]), 'screw'); add('paste', [0, 0, 0].map(() => [cpu[0] - .05, Y + .05, cpu[1]])); if (a.jack) add('jack', [[a.jack[0], Y + .08, a.jack[1]]]);
  const L = -W / 2 + .2, R = W / 2 - .2, zc = a.zc, bs = [[R, zc - .1], [L, zc - .22], [.2, a.Zb + .1], [.1, zc - .1], [R, a.Zb + .12], [-.4, zc - .12], [R - .5, zc - .12], [1, a.zr ? a.zr + .1 : a.Zb + .1], [-.7, a.Zb + .1], [.6, zc - .3], [0, -.1], [.8, 0]].filter(([x, z]) => A.spot(x, z)); while (bs.length < 3) bs.push([[.45, cpu[1]], [-.8, cpu[1]], [.7, cpu[1] - .1]][bs.length]);
  add('board', bs.slice(0, 3).map(([x, z]) => [x, Y + .032, z]), 'screw');
  if (!I.mac) { const x = pl.kw / 2 - .1, z = pl.kd / 2 - .08; add('kb', [[-x, -z], [x, -z], [x, z], [-x, z]].map(([q, w]) => [q - kx, TOP - .16, kz + w]), 'screw'); }
  const lidPts = (step, list, kind) => { items[step] = list.map(p => ({ p: V(...p), step, kind, lid: 1, dy: 0 })); };
  if (!I.mac) { lidPts('bezel', [[0, -.045, .1], [W / 2 - .05, -.045, dl / 2], [0, -.045, dl - .06], [-W / 2 + .05, -.045, dl / 2]], 'clip'); const x = pl.sw / 2 - .1; lidPts('panel', [[-x, -.03, dl - .09], [x, -.03, dl - .09]], 'lidscrew'); }
  const OUT = { plug: ['plug'], cover: ['cover'], ext: ['ext'], battery: ['battery'], m2: a.m2.map((_, i) => 'm2' + i), ssd: ['ssd'], wifi: ['wifi'], cmos: ['cmos'], cooler: ['cooler'], jack: ['jack'], board: ['board'], kb: ['kb'], bezel: ['bezel'], panel: ['panel'], batcon: ['con'] }; // що виймається, коли зроблено всі точки кроку
  const FAR = { ext: .86, screws: .86, cover: .86, plug: .8, batcon: .62, battery: .7, ram: .6, m2: .6, ssd: .66, wifi: .56, cmos: .56, cooler: .56, paste: .48, jack: .6, board: .84, kb: .84, bezel: .8, panel: .8 };

  /* ---------- інструменти лежать на килимку, вибраний тримається над роботою ---------- */
  const mkTool = (g, tip, rest, s = .8) => { g.scale.setScalar(s); rig.add(g); return { g, tip: tip * s, rest: V(...rest), rq: Q(0, .05, 0), p: V(...rest), q: Q(0, .05, 0) }; };
  const tools = { ph0: mkTool(screwdriver(), 1.825, [-4.1 - dx, .065, 1.75 + dx]), pry: mkTool(spudger(), 1.4, [-4.0 - dx, .03, 2.1 + dx]), care: mkTool(syringe(), .49, [-2.95 - dx, .065, 2.45 + dx]) }; for (const [k, t] of Object.entries(tools)) t.g.traverse(q => { q.userData.tool = k; });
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
        const a = clamp(u.e / .35), b = ease(clamp((u.e - .35) / .65)); if (!u.local) from.y += ease(a) * (u.screw ? .2 : .32) * (u.onLid || u.slide || u === units.plug ? 0 : 1); if (u.slide) from.z -= ease(a) * .4; if (u.onLid) from.z += ease(a) * .5;
        if (u.pop) qa.multiply(tq.setFromAxisAngle(tmp.set(u.flip ? 0 : 1, 0, u.flip || 0), ease(a) * .42)); if (u.screw) qa.multiply(tq.setFromAxisAngle(tmp.set(0, 1, 0), a * 9));
        if (u.local) { from.lerp(to, ease(u.e)); qa.slerp(qb, ease(u.e)); } else { from.lerp(to, b); from.y += Math.sin(b * PI) * (u.screw ? .55 : .5); qa.slerp(qb, b); }
      } u.g.position.copy(from); u.g.quaternion.copy(qa);
    } if (units.con) units.con.g.visible = units.battery.e < .02; // роз'єм їде разом із батареєю
  }
  const view = new View(box, {
    fov: 24, big: true, env: .95, onfit(v, w, h) { base = clamp(4.75 / (.2126 * w / h), 14.6, 22) * big; close = clamp(2.6 / (.2126 * w / h), 14.6, 22) * big / base; },
    frame(v, dt) {
      const was = [phi, lidA, yaw, tilt, far, zoom, glow, look.x, look.y, look.z]; let live = acts.length > 0; const jump = calm.matches;
      let left = jump ? 1e9 : dt * (acts.length > 6 ? 2.2 : 1); while (acts.length && left > 0) { const a = acts[0]; if (!a.t) { a.t = 0; a.on?.(); } if (a.hold && a.t && a.hold()) break; const d = Math.min(left, a.d - a.t); a.t += d + 1e-6; left -= d; a.f?.(clamp(a.t / a.d)); if (a.t >= a.d) { acts.shift(); a.end?.(); } }
      // перевертаємо лише закритий ноутбук, відкриваємо лише поставлений як слід
      const flat = !acts.length || acts[0].hold; lidA = near(lidA, phiT > 1 && phi > PI - .02 ? lidT : 0, 5, dt); if (flat && lidA < .05 || phiT > 1) phi = near(phi, phiT, 4, dt); if (jump) { phi = phiT; lidA = phiT > 1 ? lidT : 0; }
      yaw = near(yaw, yawT, 8, dt); tilt = near(tilt, tiltT, 5, dt); far = near(far, farT, 4, dt); zoom = near(zoom, zoomT, 6, dt); glow = near(glow, seek ? 1 : 0, 7, dt); for (const k of 'xyz') look[k] = near(look[k], lookT[k], 4, dt); if (jump) { yaw = yawT; tilt = tiltT; far = farT; zoom = zoomT; glow = seek ? 1 : 0; look.copy(lookT); }
      if (spin > .02) { spin = Math.max(0, spin - dt * 2); A.rotors.forEach(q => { q.rotation.y += spin * dt; }); live = true; }
      place(); for (const [k, t] of Object.entries(tools)) if (hold(k, t, jump ? 1e3 : dt)) live = true;
      rig.rotation.y = yaw; const r = base * far * zoom; tmp.copy(look).applyAxisAngle(V(0, 1, 0), yaw); v.cam.position.set(tmp.x, Math.sin(tilt) * r + tmp.y, tmp.z + Math.cos(tilt) * r); v.cam.lookAt(tmp);
      return live || was.some((q, i) => Math.abs(q - [phi, lidA, yaw, tilt, far, zoom, glow, look.x, look.y, look.z][i]) > 3e-4);
    },
    after(v, c) { if (glow > .01) xray(v, c); o.onframe?.(marks(), acts.length > 0); },
  });
  let lost = null; // деталь, яку зараз показуємо крізь решту
  function xray(v, c) {
    if (seek) lost = seek; const keep = new Map(); c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .78 * glow; c.fillStyle = getComputedStyle(box).getPropertyValue('--mat') || '#2273b5'; c.fillRect(0, 0, v.w, v.h); c.restore();
    v.scene.traverse(q => { if (q.isMesh) { keep.set(q, q.visible); q.visible = q.visible && q.userData.k === lost; } }); v.pass(v.w, v.h); keep.forEach((vis, q) => { q.visible = vis; });
  }
  function hold(k, t, dt) { // інструмент летить до точки або лягає назад
    const it = tool === k ? busy || next() : null, side = it && (it.kind === 'clip' || it.lid);
    if (it) { t.g.getWorldScale(tmp); qa.copy(side ? SIDE : DOWN); from.set(-t.tip, 0, 0).applyQuaternion(qa); pt(it, to); to.add(from); to.y += busy ? it.dy : .28; if (busy?.kind === 'screw') to.y += (busy.u.e < .35 ? ease(clamp(busy.u.e / .35)) : 1) * .2; } else { to.copy(t.rest); qa.copy(t.rq); }
    const d = t.p.distanceTo(to), a = 1 - Math.exp(-(busy ? 16 : 9) * dt); t.p.lerp(to, a); t.q.slerp(qa, a); t.g.position.copy(t.p); t.g.quaternion.copy(t.q); if (busy === it && it?.kind === 'screw') t.g.rotateX(busy.u.e * 24); return d > .003;
  }
  // деталі, з яких зараз складається крок: для зворотного шляху це все, що він вийняв
  const list = k => [...(items[k] || []).map(i => i.u).filter(Boolean), ...(k === 'ram' ? a.ram.map((_, i) => units['ram' + i]) : k === 'wifi' ? [units.wifi, ...wires] : (OUT[k] || []).map(n => units[n]))];
  const left = () => cur ? items[cur.k].map((it, i) => ({ it, i })).filter(({ i }) => !cur.done.has(i)) : [];
  const next = () => cur && !inward ? left()[0]?.it : cur?.k === 'paste' ? items.paste[0] : null;
  function marks() { // точки для кнопок поверх 3D
    if (acts.some(q => q.hold) || Math.abs(phi - phiT) > .06 || (phiT > 1 && Math.abs(lidA - lidT) > .1)) return [];
    const spin3 = p => view.at(p.applyAxisAngle(V(0, 1, 0), yaw));
    if (!cur) return acts.length ? [] : offers.filter(k => !UP[k] === phiT < 1).map((k, i) => { const [x, y] = spin3(pt(items[k][0], V(0, 0, 0))); return { i, k, x, y }; }); // вільний розбір: усе, що можна зняти просто зараз
    if (inward) { const u = list(cur.k).filter(x => !x.screw).pop(), p = cur.k === 'screws' ? V(TR[0], .08, TR[1]) : cur.k === 'paste' || !u || u.local ? pt(items[cur.k][0], V(0, 0, 0)) : new T.Box3().setFromObject(u.g).getCenter(V(0, 0, 0)).applyAxisAngle(V(0, 1, 0), -yaw); const [x, y] = view.at(p.applyAxisAngle(V(0, 1, 0), yaw)); return [{ i: 0, x, y }]; }
    const L = left(), one = cur.k === 'paste' ? L.slice(0, 1) : L; return one.map(({ it, i }) => { const [x, y] = view.at(pt(it, V(0, 0, 0)).applyAxisAngle(V(0, 1, 0), yaw)); return { i, x, y }; });
  }
  view.key(-2.6, 10, 4, 2.3, 5, 2048); { const f = new T.DirectionalLight(0xffffff, 1.1); f.position.set(2, 2, 7); view.scene.add(f); } view.scene.add(sky(.8), floor(.3), rig);

  /* ---------- рухи ---------- */
  const fly = (u, v, d = .85, on) => { let a = 0; acts.push({ d: d * Math.max(.35, Math.abs(v - u.e) || 1), on() { a = u.e; on?.(); }, f(p) { u.e = lerp(a, v, p); } }); };
  const reach = (it, d = .2) => acts.push({ d, on() { busy = it; } }), rest = () => acts.push({ d: .01, on() { busy = null; } });
  const S = n => () => o.sound?.(n);
  function aim() { // камера дивиться туди, де робота
    const up = phiT > 1; if (!cur) { lookT.set(0, up ? .85 : .2, 0); farT = up ? .78 * close : .92; } else if (inward) { lookT.set(.5, up ? .8 : .1, 0); farT = 1; } else { lookT.set(0, 0, 0); const L = left(); if (cur.k === 'plug') lookT.set(.5, .7, 0); else if (up) lookT.set(0, 1, 0); else if (L.length) { L.forEach(({ it }) => lookT.add(it.p)); lookT.multiplyScalar(1 / L.length); lookT.x *= .75; lookT.z *= .75; } farT = FAR[cur.k] * close; }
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
    const swap = { ram: () => a.ram.forEach((_, i) => put(units['ram' + i], stick(i, `${neu ? I.cap : I.cap / 2} ГБ`, I.ramT))), m2: () => put(units.m20, nvme(neu ? '512 ГБ' : '256 ГБ')), ssd: () => put(units.ssd, ssdBox(neu ? '512 ГБ' : '256 ГБ')), battery: () => put(units.battery, pack(neu ? 48 : 36, A.size)), ext: () => put(units.ext, extPack(a.ext, pl.baseM, neu ? 'Нова батарея' : 'Знімна батарея')) };
    const name = { m20: 'm2' }; swap[k]?.(); Object.entries(units).forEach(([n, u]) => { if (n.startsWith(k)) u.g.traverse(q => { q.userData.k = name[n] || u.step || n; }); });
    view.dirty = true; kick();
  }
  // поставити корпус догори дном або як звичайно: чекає, доки приземляться деталі
  function pose(up) { const v = up ? PI : 0, last = [...acts].reverse().find(q => q.hold); if ((last ? last.v : phiT) === v) return; acts.push({ d: .02, v, on() { phiT = v; if (!up) A.lit(false); aim(); }, hold: () => Math.abs(phi - phiT) > .03 || Math.abs(lidA - (up ? lidT : 0)) > .08 }); kick(); }
  return {
    view,
    tool(k) { tool = k; kick(); },
    // показати крок: done - уже зроблені точки, back - крок виконується у зворотний бік. k = null: вільний вибір із free
    step(k, done = [], back = false, free = [], up = false) { cur = k ? { k, done: new Set(done) } : null; inward = back; offers = free; pose(k ? UP[k] : up); aim(); view.dirty = true; kick(); },
    // одна точка кроку; last: після неї деталь виходить із корпусу
    work(k, i, last) {
      const it = items[k][i]; if (cur?.k === k) cur.done.add(i);
      if (k === 'ram') fly(units['ram' + i], 1, 1, S('snap'));
      else if (k === 'wifi' && i < 2) { reach(it); fly(wires[i], 1, .3, S('snap')); }
      else if (k === 'paste') { reach(it, .16); acts.push({ d: .3, on: S('wipe'), f(p) { wipe(1 - (i + p) / 3); } }); }
      else if (it.u) { reach(it, .17); fly(it.u, 1, .8, S('screw')); }
      else if (it.kind) { reach(it, .2); const u = units[OUT[k][0]]; acts.push({ d: .16, on: S(it.kind === 'lidscrew' ? 'screw' : it.kind === 'strip' ? 'wipe' : 'snap'), f(p) { if (k === 'cover') u.lift = (i + p) * .008; } }); }
      if (last) { rest(); (OUT[k] || []).forEach(n => fly(units[n], 1, n === 'con' ? .35 : 1.05, S(n === 'con' || n === 'plug' ? 'snap' : 'up'))); }
      aim(); kick();
    },
    // поставити назад одним рухом: деталь на місце, потім гвинти. Так само скасовується крок, зроблений наполовину; tidy: просто скасувати
    back(k, tidy) {
      if (k === 'paste') { if (tidy) acts.push({ d: .02, end() { wipe(1); paste.visible = false; } }); else { const it = items.paste[0]; reach(it, .35); acts.push({ d: .5, on() { old.visible = false; paste.visible = true; o.sound?.('wipe'); }, f(p) { paste.children.forEach(q => q.scale.setScalar(Math.max(.01, p))); } }); rest(); } }
      const L = list(k), body = L.filter(u => !u.screw && !wires.includes(u)); body.forEach(u => { if (k === 'cover') acts.push({ d: .01, on() { u.lift = 0; } }); fly(u, 0, 1, S('up')); }); if (body.length) acts.push({ d: .02, on: S('snap') });
      if (k === 'wifi') wires.forEach(u => fly(u, 0, .3, S('snap'))); (items[k] || []).forEach(it => { if (!it.u) return; acts.push({ d: .01, on() { busy = it; } }); fly(it.u, 0, .55, S('screw')); }); rest();
      if (k === 'cooler' && !tidy) acts.push({ d: .01, on() { spin = 14; } }); if (k === 'plug') acts.push({ d: .01, on() { A.lit(true); } }); kick();
    },
    // стара деталь поїхала, нова чекає на килимку
    fresh(k) { part(k, true); },
    seek(k) { seek = k || null; view.dirty = true; kick(); }, zoom(d) { zoomT = clamp(zoomT * d, .5, 1.35); kick(); },
    finish(info) { cur = null; offers = []; A.paint({ code: info[0], sub: info[1], line: 'Працює', years: 0 }); pose(true); aim(); acts.push({ d: .01, on() { A.lit(true); view.dirty = true; } }); kick(); },
    home() { [...swapped].forEach(k => part(k, false)); acts.length = 0; offers = []; busy = null; seek = null; cur = null; inward = false; zoomT = 1; for (const u of Object.values(units)) { u.e = 0; u.lift = 0; } wipe(1); paste.visible = false; phiT = PI; A.lit(true); A.paint({ code: m.code, sub: 'на ремонт', line: 'спершу вимкніть мене', years: 0 }); aim(); view.dirty = true; kick(); },
    get idle() { return !acts.length; }, turn(d) { yawT += d; kick(); }, end() { view.end(); },
  };
}
