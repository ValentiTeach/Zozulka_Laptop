// Нутрощі конкретної моделі: кожна деталь окремим вузлом, щоб її можна було витягти, підсвітити й описати.
// Корпус, клавіатура й екран беруться з того самого плану, що й у вітрині, компонування - з data/inside.js.
import { T, lerp } from './stage.js';
import { once, std, slab, mesh, canvasTex, FONT, rrect, uvBox, drawScreen, plan, dress, cover, sides, spots, fuse, PORT } from './laptop.js';

const PI = Math.PI;
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(4242);
export const box = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
export const merge = list => { const n = []; for (const g of list) { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); n.push(q); } let c = 0; for (const g of n) c += g.attributes.position.count; const out = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(c * s); let o = 0; for (const g of n) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, s)); } return out; };
const poly = (pts, h) => { const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2); return g; };
export const frame = (w, d, h, r, holes) => { const s = rrect(w, d, r); for (const [x, z, a, b, q] of holes) { const p = rrect(a, b, q); s.holes.push(new T.Path(p.getPoints(6).map(v => new T.Vector2(v.x + x, v.y - z)))); } const g = new T.ExtrudeGeometry(s, { depth: h - .012, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2, curveSegments: 7 }); g.rotateX(-Math.PI / 2); g.translate(0, .006, 0); return g; };
export const wire = (pts, r = .011) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 26, r, 7);
export const label = (w, h, px, draw) => { const t = canvasTex(Math.round(w * px), Math.round(h * px), draw, 8), g = new T.ShapeGeometry(rrect(w, h, .02), 4); uvBox(g, w, h); g.rotateX(-Math.PI / 2); return new T.Mesh(g, new T.MeshStandardMaterial({ map: t, roughness: .6 })); };

export const black = () => std('#1a1b1e', .5), steel = () => std('#b9bfc5', .32, .9), copper = () => std('#d2844f', .28, .95), gold = () => std('#e3b04b', .3, .9), pcb = '#0f4a3c';

function pcbTex(col = pcb) {
  return once('pcb' + col, () => canvasTex(1536, 1062, (c, w, h) => {
    c.fillStyle = col; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { // доріжки під 45 градусів
      let x = rnd() * w, y = rnd() * h, d = Math.floor(rnd() * 8); c.strokeStyle = rnd() > .5 ? 'rgba(120,214,160,.34)' : 'rgba(6,44,28,.55)'; c.lineWidth = rnd() > .85 ? 5 : 2.2; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 3; k++) { const l = 20 + rnd() * 110; x += Math.cos(d * Math.PI / 4) * l; y += Math.sin(d * Math.PI / 4) * l; c.lineTo(x, y); d += rnd() > .5 ? 1 : -1; } c.stroke();
    }
    c.fillStyle = '#d9b45a'; for (let i = 0; i < 520; i++) { c.beginPath(); c.arc(rnd() * w, rnd() * h, 2 + rnd() * 2, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(240,248,243,.8)'; c.font = `600 17px ${FONT}`; for (let i = 0; i < 46; i++) c.fillText('RCULQ'[Math.floor(rnd() * 5)] + Math.floor(rnd() * 900), rnd() * w, rnd() * h);
  }));
}
const planar = (g, W, D) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / W + .5, .5 - p.getZ(i) / D); return g; };

export const stick = (i, cap = '8 ГБ', kind = 'DDR4') => { const g = new T.Group(), c = []; for (let k = 0; k < 4; k++) c.push(box(.12, .014, .15, -.25 + k * .165, .01, -.035)); g.add(mesh(slab(.676, .3, .01, .012, .001, 2), std('#17724c', .45)), mesh(merge(c), black()), mesh(box(.6, .0112, .026, 0, 0, .133), gold())); const l = label(.4, .13, 640, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#14181c'; x.font = `800 ${h * .5}px ${FONT}`; x.fillText(cap, w * .06, h * .55); x.font = `500 ${h * .26}px ${FONT}`; x.fillText({ DDR3: 'DDR3L-1600', DDR5: 'DDR5-5600' }[kind] || (i ? 'DDR4-3200' : 'DDR4-2666'), w * .06, h * .87); for (let q = 0; q < 26; q++) x.fillRect(w * (.62 + q * .013), h * .16, rnd() > .5 ? 3 : 1.4, h * .68); }); l.position.set(0, .0255, -.03); g.add(l); return g; };
export function ssdBox(gb = '256 ГБ') {
  const ssd = new T.Group(); ssd.add(mesh(slab(1, .7, .07, .03, .008, 4), std('#a7adb3', .34, .88))); const sl = label(.86, .56, 420, (x, w, h) => { x.fillStyle = '#14181c'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffc933'; x.font = `800 ${h * .42}px ${FONT}`; x.fillText('SSD', w * .07, h * .46); x.fillStyle = '#fff'; x.font = `600 ${h * .16}px ${FONT}`; x.fillText(gb, w * .07, h * .7); x.font = `500 ${h * .11}px ${FONT}`; x.fillText('2,5″, SATA', w * .07, h * .87); }); sl.position.y = .0712; ssd.add(sl, mesh(box(.36, .03, .02, 0, 0, 0), std('#0f1012', .7), .1, .012, -.36));
  return ssd;
}
// планка M.2 2280; gb на наклейці
export function nvme(gb = '256 ГБ') {
  const g = new T.Group(); g.add(mesh(slab(.8, .22, .01, .01, .001, 2), std('#14181f', .45)), mesh(merge([box(.17, .016, .15, -.05, .01, 0), box(.17, .016, .15, .17, .01, 0), box(.12, .016, .12, -.25, .01, 0)]), black()), mesh(box(.02, .011, .19, -.392, 0, 0), gold()));
  const l = label(.6, .17, 640, (x, w, h) => { x.fillStyle = '#f4f5f3'; x.fillRect(0, 0, w, h); x.fillStyle = '#14181c'; x.font = `800 ${h * .46}px ${FONT}`; x.fillText(gb, w * .05, h * .52); x.font = `500 ${h * .24}px ${FONT}`; x.fillText('NVMe SSD, M.2 2280', w * .05, h * .84); }); l.position.set(.02, .0275, 0); g.add(l); return g;
}
// Вбудована батарея: пакети під плівкою. now: справжня ємність; size: [ширина, глибина, пакетів, де виходить шлейф]
export function pack(now = 36, [w = 1.9, d = .72, n = 3, cx = .6] = []) {
  const bt = new T.Group(), cw = (w - .06) / n; bt.add(mesh(slab(w, d, .05, .035, .01, 4), std('#1d1e22', .55))); for (let i = 0; i < n; i++) bt.add(mesh(slab(cw - .03, d - .07, .04, .05, .016, 5), std('#25272c', .38), (i - (n - 1) / 2) * cw, .044, 0));
  const l = label(1.1, .5, 460, (x, w, h) => { x.fillStyle = '#f4f5f3'; x.fillRect(0, 0, w, h); x.fillStyle = '#14181c'; x.font = `800 ${h * .3}px ${FONT}`; x.fillText('Батарея', w * .05, h * .33); x.font = `600 ${h * .15}px ${FONT}`; x.fillText('Паспорт 48 Вт·год', w * .05, h * .57); x.fillText(`Зараз ${now} Вт·год`, w * .05, h * .75); x.fillStyle = '#c9ced2'; x.fillRect(w * .05, h * .82, w * .9, h * .07); x.fillStyle = '#ffc933'; x.fillRect(w * .05, h * .82, w * .9 * now / 48, h * .07); });
  l.position.set(-w / 2 + .67, .0862, .02); cx = Math.max(-w / 2 + .1, Math.min(w / 2 - .1, cx)); bt.add(l, mesh(merge([-.03, 0, .03].map(q => wire([[cx + q, .05, -d / 2 + .02], [cx + q, .06, -d / 2 - .06], [cx + q, .05, -d / 2 - .13]], .011))), std('#c4302b', .5))); return bt;
}
// Знімна батарея ззаду: частина корпусу з контактами й наклейкою
export function extPack({ w, d }, m, title = 'Знімна батарея') {
  const g = new T.Group(); g.add(mesh(slab(w, d, .165, .03, .012, 4), m, 0, -.028, 0), mesh(box(.5, .03, .02, 0, .05, d / 2), std('#0f1012', .6)), mesh(box(.44, .012, .024, 0, .058, d / 2 + .001), gold())); [-1, 1].forEach(s => g.add(mesh(box(.12, .02, .05, s * .8, .03, d / 2), black())));
  const l = label(.9, .26, 420, (c, w2, h) => { c.fillStyle = '#e4e6e7'; c.fillRect(0, 0, w2, h); c.fillStyle = '#14181c'; c.font = `800 ${h * .34}px ${FONT}`; c.fillText(title, w2 * .05, h * .44); c.font = `500 ${h * .2}px ${FONT}`; c.fillText('номер запчастини тут', w2 * .05, h * .76); }); l.position.set(0, -.0295, 0); l.rotation.z = PI; g.add(l); return g;
}
export function coin() {
  const cm = new T.Group(); cm.add(mesh(once('coin', () => { const g = new T.CylinderGeometry(.105, .105, .036, 32); g.translate(0, .018, 0); return g; }), std('#ffc933', .5)), mesh(wire([[.1, .02, .02], [.2, .03, .06], [.28, .015, -.02], [.36, .015, -.02]], .008), std('#c4302b', .5)), mesh(wire([[.1, .02, -.02], [.2, .035, .02], [.28, .015, -.05], [.36, .015, -.05]], .008), std('#191a1d', .5)), mesh(box(.05, .03, .07, .38, 0, -.035), std('#f3f1ea', .5)));
  return cm;
}

/* ---------- компонування: де що лежить. x зліва направо, z від петель (-) до переднього краю (+) ---------- */
export function layout(p, I) {
  const { W, D } = p, L = -W / 2 + .1, R = W / 2 - .1, Zb = -D / 2 + .1, zf = D / 2 - .12, a = { L, R, Zb, zf, fans: [], ram: [], m2: [], keep: [] };
  const bd = I.mac ? .98 : .68, zc = a.zc = zf - bd - .08; // zc: передній край плати
  const mid = zc - .33; // планки пам'яті: перша біля краю плати
  if (I.plan === 'twin') {
    a.fans = [[L + .5, Zb + .36], [R - .5, Zb + .36]]; a.cpu = [-.36, Zb + .5]; a.gpu = [.42, Zb + .5];
    a.ram = [[-.5, zc - .25], [.3, zc - .25], [-.5, zc - .62], [.3, zc - .62]].slice(0, I.ram); a.m2 = [[L + .55, zc - .28], [R - .55, zc - .28]].slice(0, I.m2); a.wifi = [R - .32, zc - .66]; a.cmos = [L + .3, zc - .66]; a.con = [.86, zc - .06];
  } else if (I.plan === 'rear') {
    const zr = a.zr = Zb + .62; a.ext = { x: 0, z: Zb + .27, w: 2.1, d: .56 }; a.fans = [[L + .42, zr + .36]]; a.side = 1; a.cpu = [L + 1.2, zr + .34];
    a.ram = [[R - .42, zc - .26], [R - .42, zc - .64]].slice(0, I.ram); a.m2 = I.m2 ? [[a.cpu[0] + .56, zc - .16]] : []; a.wifi = [a.cpu[0] + .52, zr + .16]; a.cmos = [L + 1.1, zc - .05]; a.con = [R - .98, zc - .06];
  } else if (I.plan === 'cool') { a.cpu = [-.1, (Zb + zc) / 2 - .05]; a.con = [.5, zc - .06]; }
  else {
    a.fans = [[-W / 2 + 1.0, Zb + .37]]; a.cpu = [-W / 2 + 1.8, Zb + .56]; a.ram = [[R - .42, mid], [R - .42, mid - .46]].slice(0, I.ram); a.m2 = I.m2 ? [[L + .56, zc - .24]] : []; a.wifi = [a.cpu[0] + .24, zc - .27]; a.cmos = [a.cpu[0] - .32, zc - .1]; a.con = [R - .42, zc - .07];
  }
  if (I.bay) a.bay = [L + .53, zf - .35];
  if (I.bat) { const x0 = I.bay ? L + 1.12 : L + (I.mac ? 0 : .14), x1 = R - (I.bay || I.mac ? 0 : .14); a.bat = { x: (x0 + x1) / 2, z: zf - bd / 2, w: x1 - x0, d: bd }; } else if (I.odd) a.odd = { x: R - .62, z: zf - .35 };
  if (!I.wifi) a.wifi = null; if (!I.cmos) a.cmos = null;
  a.jack = I.jack ? [R + .02, a.zr ? a.zr - .3 : I.plan === 'twin' ? zc - .5 : Zb + .1] : null; if (a.jack && I.plan === 'front') a.jack[0] = L - .02;
  // гвинти дна: по периметру, повз задню батарею
  const X = W / 2 - .18, Z = D / 2 - .15, zm = a.zr ? a.zr + .09 : -Z, row = (n, z) => Array.from({ length: n }, (_, i) => [n === 1 ? 0 : -X + 2 * X * i / (n - 1), i && i < n - 1 || n === 1 ? (z < 0 ? zm : z) : z]);
  a.screws = { 4: [...row(2, -Z), ...row(2, Z)], 5: [...row(3, -Z), ...row(2, Z)], 6: [...row(3, -Z), ...row(3, Z)], 10: [...row(4, -Z), [-X, 0], [X, 0], ...row(4, Z)], 11: [...row(4, -Z), [-X, 0], [0, .1], [X, 0], ...row(4, Z)] }[I.screws] || [...row(3, -Z), [X, 0], [-X, 0], ...row(3, Z)];
  return a;
}
// контур дна, у моделей зі знімною батареєю з вирізом ззаду
const outline = (w, d, r, nw = 0, nd = 0) => { const p = rrect(w, d, r).getPoints(6).map(v => [v.x, -v.y]); if (!nw) return p; const i = p.findIndex(([x, z], i) => z < -d / 2 + 1e-4 && Math.abs(x) > nw / 2 && p[(i + 1) % p.length][1] < -d / 2 + 1e-4 && p[(i + 1) % p.length][0] * x < 0), s = Math.sign(p[i][0]), z = -d / 2; p.splice(i + 1, 0, [s * nw / 2, z], [s * nw / 2, z + nd], [-s * nw / 2, z + nd], [-s * nw / 2, z]); return p; };
const shape = p => new T.Shape(p.map(([x, z]) => new T.Vector2(x, -z)));
const rise = (s, h, y = 0) => { const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-PI / 2); g.translate(0, y, 0); return g; };

// Деталі конкретної моделі. m: { spec, inside, code } з ui.guts().
// under: плату покажуть знизу, як на столі в майстра, тож її ліво й право міняються місцями відносно корпусу
export function makeParts(m, under = false) {
  const p = plan(m.spec), I = m.inside, { st, W, D, kb, kw, kd, kx, kz, dl, sw, sh, bl, lidT, rear, deckM, baseM } = p, a = layout(p, I), mir = under ? -1 : 1, metalBase = p.light || st.uni;
  if (a.jack) { const q = spots(p).find(q => q.k === 'p'); if (q) a.jack = q.sgn ? [q.sgn * mir * (W / 2 - .12), q.t] : [q.t * mir, a.Zb + .06]; }
  const P = {}, root = new T.Group(), add = (g, o) => { g.add(o); return o; };
  // k: ключ; at: місце у зібраному; go: куди від'їжджає; tag: точка для підпису
  const part = (k, at, go, tag, ...L) => { const g = new T.Group(); g.add(...L); g.position.set(...at); g.userData = { k, at: new T.Vector3(...at), go: new T.Vector3(...go), tag: new T.Vector3(...tag) }; L.forEach(o => o.traverse(q => { q.userData.k = k; })); root.add(g); P[k] = g; return g; };

  // ----- екран: кришка, матриця, рамка. Ті самі, що у вітрині -----
  const shell = new T.Group(), sh1 = new T.Group(), face = new T.Group(), panel = new T.Group(), bez = new T.Group(); sh1.position.y = .012; face.position.y = -.0392;
  const q = Object.assign(Object.create(p), { rim: () => { const o = mesh(frame(W - .02, dl - .02, .018, st.r * .85, [[0, dl / 2 - (bl + sh / 2), sw - .01, sh - .01, .012]].map(([x, z, ...r]) => [x, z, ...r])), p.bezM, 0, -.001, dl / 2); return o; } });
  cover(q, o => sh1.add(o), o => face.add(o)); fuse(sh1); fuse(face); shell.add(sh1); bez.add(face);
  [-1, 1].forEach(s => shell.add(mesh(slab(.1, .5, .016, .02, .003, 3), steel(), s * (W / 2 - .52), -.004, .3), mesh(slab(.42, .13, .016, .02, .003, 3), steel(), s * (W / 2 - .52), -.03, -.05)));
  const pz = bl + sh / 2; panel.add(mesh(slab(sw + .05, sh + .07, .024, .02, .004, 3), steel(), 0, -.016, pz), mesh(box(Math.min(1.9, sw * .7), .012, .1, 0, 0, 0), std(pcb, .5), 0, .008, bl + .05));
  const pm = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, map: canvasTex(768, Math.round(768 * sh / sw), (c, w, h) => drawScreen(c, w, h, { code: 'Матриця', sub: `${String(m.spec.scr).replace('.', ',')}″`, line: 'роз’єм eDP на звороті', years: 0 }), 8) });
  const sg = new T.ShapeGeometry(rrect(sw, sh, .01), 3); uvBox(sg, sw, sh); sg.rotateX(PI / 2); const scr = new T.Mesh(sg, pm); scr.position.set(0, -.0175, pz); panel.add(scr);
  // шари кришки розсуваються вздовж її нормалі
  const lidG = part('lid', [0, .245, -D / 2 + rear + .02], [0, 1.0, -.5], [W * .5, .02, dl * .82], shell), Pn = new T.Group(), Bz = new T.Group();
  Pn.add(panel); Bz.add(bez); lidG.add(Pn, Bz); Pn.traverse(o => { o.userData.k = 'panel'; }); P.panel = Pn; Pn.userData = { k: 'panel', inLid: 1, tag: new T.Vector3(-sw * .5, 0, dl * .62) }; P.bezel = Bz;

  // ----- верх корпусу: справжні клавіатура, тачпад, кнопки цієї моделі -----
  const top = dress(p, .0452), KB = new T.Group(); top.keys.forEach(o => { o.position.y -= .032; o.position.z -= kz; KB.add(o); }); KB.add(mesh(slab(kw + .06, kd + .06, .012, .05, .003, 4), std('#8d949b', .4, .8)));
  { const h = [], nx = Math.floor(kw / .19) - 1; for (let i = 0; i < nx; i++) for (let j = 0; j < 4; j++) h.push(box(.09, .002, .09, (i - (nx - 1) / 2) * .19, -.002, -.33 + j * .21)); KB.add(mesh(merge(h), std('#59606a', .55, .6), kx, 0, 0, false), mesh(box(.34, .004, .3, .25, -.006, .3), std('#c98b3a', .5), 0, 0, 0, false)); }
  part('kb', [0, .17, kz], [0, .9, .05], [kw * .5, .03, .1], ...KB.children.slice());
  const pad = new T.Group(); pad.add(mesh(frame(W, D, .045, st.r, [[kx, kz, kw + .05, kd + .05, .05]]), deckM)); top.deck.forEach(o => pad.add(o)); fuse(pad);
  if (st.trim) pad.add(mesh(slab(W + .008, D + .008, .01, st.r + .004, .004, 7), std(st.trim, .16, .95), 0, .012, 0, false)); // фаска ховається під клавіатурою
  pad.add(mesh(box(p.pw * .94, .003, p.pd * .9, p.px, -.004, p.pz + p.pd / 2), std(pcb, .5), 0, 0, 0, false), mesh(box(.2, .006, .12, p.px, -.009, p.pz + .15), black(), 0, 0, 0, false));
  if (st.trim) pad.children[pad.children.length - 3].visible = false;
  part('pad', [0, .155, 0], [0, .5, .08], [-W * .5, .03, D * .36], ...pad.children.slice());

  // ----- плата -----
  const { L, R, Zb, zc, zr } = a, cut = f => [[f[0] - .3, Zb], [f[0] - .3, f[1] + .31], [f[0] + .3, f[1] + .31], [f[0] + .3, Zb]], zb = I.mac ? Math.min(zc, Zb + .72) : zc;
  const out = I.plan === 'rear' ? [[a.fans[0][0] + .32, zr], [1.1, zr], [1.1, Zb], [R, Zb], [R, zc], [a.fans[0][0] + .32, zc]] : [[L, Zb], ...a.fans.flatMap(cut), [R, Zb], [R, zb], ...(I.plan === 'cool' ? [[L, zb]] : [[-.1, zb], [-.2, zb - .1], [L, zb - .1]])];
  const G = [mesh(planar(poly(out, .014), W, D), new T.MeshStandardMaterial({ map: pcbTex(I.mac ? '#17191c' : pcb), roughness: .48 }))]; if (I.plan === 'rear') G.push(mesh(planar(poly([[L, Zb], [L + .24, Zb], [L + .24, zr - .06], [L, zr - .06]], .014), W, D), G[0].material));
  const ins = (x, z) => { let c = false; for (let i = 0, j = out.length - 1; i < out.length; j = i++) { const [xi, zi] = out[i], [xj, zj] = out[j]; if (zi > z !== zj > z && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const busy = [[a.cpu, .32, .28], [a.gpu, .32, .28], [a.wifi, .26, .16], [a.cmos, .14, .14], [a.con, .16, .1], ...a.ram.map(r => [r, .42, .23]), ...a.m2.map(r => [r, .46, .15])].filter(b => b[0]);
  const free = (x, z) => ins(x - .07, z - .05) && ins(x + .07, z + .05) && !busy.some(([c, w, d]) => Math.abs(x - c[0]) < w && Math.abs(z - c[1]) < d), rx = () => L + rnd() * (R - L), rz = () => Zb + rnd() * (zc - Zb);
  const chips = [], caps = [], coils = []; for (let i = 0; i < 90; i++) { const x = rx(), z = rz(); if (!free(x, z)) continue; chips.push(box(.03 + rnd() * .11, .012 + rnd() * .022, .03 + rnd() * .09, x, .014, z)); } for (let i = 0; i < 130; i++) { const x = rx(), z = rz(); if (free(x, z)) caps.push(box(.024, .016, .014, x, .014, z)); }
  for (const c of [a.cpu, a.gpu].filter(Boolean)) for (let i = 0; i < (a.gpu ? 5 : 4); i++) { const x = c[0] - .3 + i * .15, z = c[1] - .3; if (ins(x, z)) coils.push(box(.12, .045, .1, x, .014, z)); }
  const sock = a.ram.flatMap(([x, z]) => [box(.74, .036, .05, x, .014, z - .14), box(.03, .036, .3, x - .36, .014, z + .01), box(.03, .036, .3, x + .36, .014, z + .01)]); for (const [x, z] of a.m2) sock.push(box(.05, .04, .26, x + (x > .5 ? .41 : -.41), .014, z)); if (a.wifi) sock.push(box(.05, .035, .2, a.wifi[0] + .2, .014, a.wifi[1])); if (I.bay) sock.push(box(.34, .04, .06, a.bay[0], .014, zc - .05));
  const ports = spots(p).map(({ k, t, sgn }) => { const w = PORT[k][0], h = Math.min(.1, PORT[k][1] + .02); if ('xko'.includes(k) || (k === 'p' && a.jack)) return null; const x = sgn ? sgn * mir * (W / 2 - .13) : t * mir, z = sgn ? t : Zb + .02; return ins(x, z) ? sgn ? box(.13, h, w + .02, x, .014, z) : box(w + .02, h, .13, x, .014, z) : null; }).filter(Boolean);
  const die = (c, s = 1) => { G.push(mesh(slab(.42 * s, .3 * s, .016, .012, .002, 2), std(I.mac ? '#202327' : '#1b6b4a', .5), c[0], .014, c[1]), mesh(slab(.17 * s, .15 * s, .012, .006, .001, 2), std('#8e979f', .12, .9), c[0] - .07 * s, .03, c[1]), mesh(slab(.09 * s, .13 * s, .01, .005, .001, 2), std('#8e979f', .12, .9), c[0] + .13 * s, .03, c[1])); }; die(a.cpu); if (a.gpu) die(a.gpu, 1.12);
  if (I.chips) for (let i = 0; i < I.chips; i++) G.push(mesh(slab(.13, .1, .02, .008, .002, 2), black(), a.cpu[0] - .225 + i * .15, .014, a.cpu[1] + .25)); // розпаяна пам'ять
  if (I.plan === 'cool') G.push(mesh(slab(.16, .13, .02, .008, .002, 2), black(), a.cpu[0] + .62, .014, a.cpu[1])); // розпаяний накопичувач
  if (a.gpu) for (let i = 0; i < 4; i++) G.push(mesh(slab(.13, .1, .02, .008, .002, 2), black(), a.gpu[0] - .225 + i * .15, .014, a.gpu[1] + .26));
  for (const [L2, mt] of [[chips, black()], [caps, std('#c9a87a', .5)], [sock, std('#22242a', .6)], [coils, std('#5b6068', .5, .3)], [ports, steel()]]) if (L2.length) G.push(mesh(merge(L2), mt));
  part('board', [0, .06, 0], [0, -.02, 0], [L, .02, zc - .2], ...G);

  // ----- охолодження: трубки й вентилятори, а без вентилятора - пластина -----
  const C = [], rotors = [], hous = () => once('fh', () => { const s = rrect(.56, .52, .07); s.holes.push(new T.Path().absarc(0, 0, .215, 0, PI * 2, true)); const g = new T.ExtrudeGeometry(s, { depth: .008, bevelEnabled: false, curveSegments: 22 }); g.rotateX(-PI / 2); return g; });
  const plate = c => mesh(slab(.4, .36, .02, .03, .003, 3), copper(), c[0], -.026, c[1]), tube = pts => { const w = wire(pts, .034); w.scale(1, .55, 1); return mesh(w, copper()); };
  if (!a.fans.length) { C.push(mesh(slab(I.mac ? 1.15 : .95, .5, .014, .04, .004, 4), std(I.mac ? '#8f959b' : '#b9bec3', .35, .9), a.cpu[0], -.026, a.cpu[1]), mesh(slab(.3, .3, .006, .03, .001, 3), std('#2a2d31', .5), a.cpu[0], -.012, a.cpu[1])); }
  else {
    const fin = (x, z, turn) => { const f = []; for (let i = 0; i < 26; i++) f.push(turn ? box(.11, .07, .006, x, -.02, z - .29 + i * .023) : box(.006, .07, .11, x - .29 + i * .023, -.02, z)); return mesh(merge(f), std('#c5cad0', .35, .85)); };
    a.fans.forEach(([x, z], n) => {
      const f = new T.Group(); f.position.set(x, -.012, z); const bl2 = []; for (let i = 0; i < 23; i++) { const g = box(.012, .046, .13, 0, 0, .165); g.rotateY(.55); g.rotateY(i / 23 * PI * 2); bl2.push(g); } const rotor = mesh(merge([...bl2, new T.CylinderGeometry(.115, .115, .05, 26).translate(0, .025, 0)]), black()); rotors.push(rotor);
      f.add(rotor, mesh(hous(), std('#30333a', .45, .3), 0, .052, 0), mesh(slab(.56, .52, .008, .07, .001, 6), std('#30333a', .45, .3), 0, -.008, 0)); C.push(f);
      const c = n ? a.gpu : a.cpu, s = n ? 1 : -1;
      if (a.side) { C.push(fin(x - .33, z, 1), tube([[c[0], 0, c[1]], [x + .45, 0, c[1] - .1], [x + .2, 0, z - .29], [x - .2, 0, z - .3], [x - .33, 0, z - .2], [x - .33, 0, z + .24]])); }
      else { C.push(fin(x, z - .33), tube([[c[0], 0, c[1]], [c[0] + s * .17, 0, c[1] - .05], [(c[0] + x) / 2 + s * .02, 0, c[1] - .22], [x - s * .12, 0, z - .3], [x + s * .27, 0, z - .33]])); }
    });
    C.push(plate(a.cpu)); if (a.gpu) C.push(plate(a.gpu), tube([[a.cpu[0] - .1, .004, a.cpu[1] + .1], [(a.cpu[0] + a.gpu[0]) / 2, .004, a.cpu[1] + .14], [a.gpu[0] + .1, .004, a.gpu[1] + .1]]), tube([[a.gpu[0], .004, a.gpu[1] - .06], [a.gpu[0] + .3, .004, a.gpu[1] - .02], [a.fans[1][0] - .3, .004, a.fans[1][1] - .2]]));
  }
  part('cooler', [0, .1, 0], [-.05, .2, -.06], a.fans.length ? [a.fans[0][0] - .3, .03, a.fans[0][1] - .3] : [a.cpu[0] - .4, 0, a.cpu[1]], ...C); P.cooler.userData.rotor = rotors;

  // ----- пам'ять, накопичувачі -----
  const sticks = a.ram.map((_, i) => stick(i, `${(I.cap || 16) / 2} ГБ`, I.ramT)); if (sticks.length) { sticks.forEach((s, i) => s.position.set(a.ram[i][0] - a.ram[0][0], 0, a.ram[i][1] - a.ram[0][1])); part('ram', [a.ram[0][0], .1, a.ram[0][1]], [.36, .16, .12], [.34, .02, .05], ...sticks); }
  const ssd = I.bay ? ssdBox() : null, m2 = a.m2.map((c, i) => { const g = nvme(i ? '1 ТБ' : '256 ГБ'); if (c[0] > .5) g.rotation.y = PI; return g; }), sx = I.bay ? [a.bay[0], .045, a.bay[1]] : m2.length ? [a.m2[0][0], .08, a.m2[0][1]] : null;
  if (sx) part('ssd', sx, I.bay ? [-.42, -.3, .2] : [-.5, .3, .5], [-.4, .04, .05], ...[ssd, ...m2].filter(Boolean));

  // ----- Wi-Fi, батарейка BIOS, гніздо живлення -----
  const wf = new T.Group(); if (a.wifi) { const zz = Zb + .05 - a.wifi[1], xr = R - .1 - a.wifi[0]; wf.add(mesh(slab(.3, .22, .01, .01, .001, 2), std('#17724c', .45)), mesh(slab(.21, .18, .018, .008, .002, 2), steel(), .02, .009, 0), mesh(wire([[.09, .03, -.07], [.1, .07, -.16], [xr * .35, .06, zz * .5], [xr * .6, .03, zz]], .009), std('#e9edf0', .5)), mesh(wire([[.09, .03, .06], [.17, .08, -.03], [xr * .42, .06, zz * .42], [xr * .66, .03, zz + .06]], .009), std('#191a1d', .5))); part('wifi', [a.wifi[0], .08, a.wifi[1]], [.02, .36, .32], [.12, .02, .09], wf); }
  if (a.cmos) part('cmos', [a.cmos[0], .08, a.cmos[1]], [-.1, .3, .42], [-.1, .02, .02], coin());
  if (a.jack) { const jk = new T.Group(), s = a.jack[0] > 0 ? -1 : 1; jk.add(mesh(box(.17, .09, .13, 0, 0, 0), std('#17181b', .5)), mesh(once('jr', () => { const g = new T.TorusGeometry(.03, .009, 10, 22); g.rotateY(PI / 2); return g; }), std('#ffc933', .4), s * -.088, .045, 0), mesh(wire([[.08, .05, 0], [.2, .06, .03], [.3, .04, -.02], [.42, .02, .02]].map(([x, y, z]) => [x * s, y, z]), .02), std('#24262b', .5))); part('jack', [a.jack[0], .075, a.jack[1]], [-.5 * s, .1, -.1], [-.08 * s, .05, 0], jk); }

  // ----- батареї -----
  const cells = I.mac ? 4 : a.bat?.w > 2.3 ? 4 : 3, size = a.bat && [a.bat.w, a.bat.d, cells, a.con[0] - a.bat.x];
  if (a.bat) part('battery', [a.bat.x, .045, a.bat.z], [.2, -.5, .3], [a.bat.w / 2, .05, .1], pack(36, size));
  if (a.ext) part('ext', [a.ext.x, .03, a.ext.z], [0, -.1, -.9], [-1, .1, 0], extPack(a.ext, baseM));
  if (a.odd) { const g = new T.Group(); g.add(mesh(slab(1.2, .66, .1, .02, .006, 3), steel()), mesh(slab(.9, .5, .004, .24, .001, 8), std('#9aa1a8', .3, .9), 0, .1, 0)); part('odd', [a.odd.x, .035, a.odd.z], [.5, -.35, .3], [.5, .1, 0], g); }

  // ----- нижня кришка: контур, борт із гніздами, решітки, ніжки, наклейка -----
  const nw = a.ext ? a.ext.w + .05 : 0, nd = a.ext ? a.ext.d + .05 : 0, bs = shape(outline(W, D, st.r, nw, nd)), rs = shape(outline(W, D, st.r, nw, nd)); rs.holes.push(new T.Path(outline(W - .07, D - .07, st.r * .75, nw ? nw + .07 : 0, nd).map(([x, z]) => new T.Vector2(x, -z))));
  const B = new T.Group(), vb = (list, m2) => B.add(mesh(merge(list), m2, 0, 0, 0, false));
  if (nw) B.add(mesh(rise(bs, .03), baseM), mesh(rise(rs, .128, .03), baseM)); else B.add(mesh(slab(W, D, .034, st.r, .014, 7), baseM), mesh(rise(rs, .13, .028), baseM));
  sides({ ...p, rear: 0 }, o => { o.position.y += .02; B.add(o); }, .155); fuse(B);
  { const o = [], v = []; const vent = I.plan === 'cool' ? [] : a.fans; for (const [x0, z] of vent) { const x = x0 * mir; for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) o.push(box(.04, .004, .028, x - .24 + i * .056 + (j % 2) * .028, -.003, z - .2 + j * .066)); for (let i = 0; i < 10; i++) v.push(box(.03, .004, .34, x - .24 + i * .052, .032, z)); }
    if (I.plan === 'twin') for (let i = 0; i < 20; i++) o.push(box(.028, .004, .2, -.55 + i * .058, -.003, Zb + .4)); if (o.length) { vb(o, std('#050607', .95)); vb(v, std('#0b0c0d', .9)); }
    const fz = zr ? D / 2 - 1.62 : -D / 2 + .2; for (const [x, z] of [[-1, fz], [1, fz], [-1, D / 2 - .2], [1, D / 2 - .2]]) B.add(mesh(slab(.46, .07, .022, .034, .008, 4), std('#0b0c0d', .92), x * (W / 2 - .56), -.02, z, false));
    if (a.ext) [-1, 1].forEach(s => B.add(mesh(slab(.34, .1, .012, .02, .003, 3), std('#0b0c0d', .8), s * a.ext.w * .36, -.006, a.ext.z + a.ext.d / 2 + .13, false), mesh(slab(.14, .06, .014, .015, .004, 3), std('#5d6167', .5), s * (a.ext.w * .36 - .06), -.012, a.ext.z + a.ext.d / 2 + .13, false)));
    const lb = label(.95, .34, 420, (c, w, h) => { c.fillStyle = metalBase ? '#c9ccd0' : '#d9dcde'; c.fillRect(0, 0, w, h); c.fillStyle = '#14181c'; c.font = `700 ${h * .2}px ${FONT}`; c.fillText(m.code || '', w * .05, h * .28); c.font = `500 ${h * .13}px ${FONT}`; c.fillText('S/N: тут серійний номер', w * .05, h * .5); c.fillText('Живлення: дивіться тут вольти', w * .05, h * .68); for (let i = 0; i < 60; i++) c.fillRect(w * (.05 + i * .009), h * .76, i * 7 % 5 > 2 ? 3 : 1.4, h * .16); }); lb.position.set(-.45, -.0035, .42); lb.rotation.z = PI; B.add(lb); }
  const heads = a.screws.flatMap(([x, z]) => [new T.CylinderGeometry(.035, .035, .012, 14).translate(x, -.006, z), new T.CylinderGeometry(.014, .014, .07, 8).translate(x, -.05, z)]), screws = mesh(merge(heads), steel()); B.add(screws);
  part('bottom', [0, 0, 0], [0, -.98, .06], [W * .5, .02, D * .3], ...B.children.slice()); P.bottom.userData.screws = screws;

  const v = new T.Vector3();
  return {
    root, P, W, D, p, a, I, spot: free, m2, ssd, sticks, rotors, shell, panel, bezel: bez, wires: wf.children.slice(2), bottomScrews: screws, size, top: .257 + lidT, dl,
    lit(on) { pm.color.set(on ? 0xffffff : 0x07090b); },
    paint(info) { drawScreen(pm.map.image.getContext('2d'), pm.map.image.width, pm.map.image.height, info); pm.map.needsUpdate = true; },
    // k: 0 зібрано, 1 розкладено; lidA: кут кришки
    set(k, lidA = 1.85) {
      for (const g of Object.values(P)) { const u = g.userData; if (!u.at) continue; g.position.copy(u.at).add(v.copy(u.go).multiplyScalar(k)); }
      P.lid.rotation.x = -(lidA + .1 * k); Pn.position.y = -.4 * k; Bz.position.y = -.74 * k; screws.position.y = -.24 * k;
      m2.forEach((g, i) => { const [x, z] = a.m2[i], q = P.ssd.position; g.position.set(lerp(x, -W / 2 - .12, k) - q.x, lerp(.08, .16, k) - q.y, lerp(z, -.42 + i * .36, k) - q.z); }); // планки M.2 виїжджають ліворуч, повз відсік
    },
    tagOf(key, o) { const g = P[key]; g.updateWorldMatrix(true, false); return o.copy(g.userData.tag).applyMatrix4(g.matrixWorld); },
  };
}
