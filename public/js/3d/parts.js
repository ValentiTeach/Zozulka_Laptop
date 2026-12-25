// Нутрощі ноутбука класу 14": кожна деталь окремим вузлом, щоб її можна було витягти, підсвітити й описати.
import { T } from './stage.js';
import { once, std, slab, mesh, canvasTex, FONT, keyboard, rrect, uvBox, drawScreen, nub } from './laptop.js';

const W = 3.37, D = 2.33, PI = Math.PI;
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(4242);
export const box = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
export const merge = list => { const n = []; for (const g of list) { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); n.push(q); } let c = 0; for (const g of n) c += g.attributes.position.count; const out = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(c * s); let o = 0; for (const g of n) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, s)); } return out; };
const poly = (pts, h) => { const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2); return g; };
export const frame = (w, d, h, r, holes) => { const s = rrect(w, d, r); for (const [x, z, a, b, q] of holes) { const p = rrect(a, b, q); s.holes.push(new T.Path(p.getPoints(6).map(v => new T.Vector2(v.x + x, v.y - z)))); } const g = new T.ExtrudeGeometry(s, { depth: h - .012, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2, curveSegments: 7 }); g.rotateX(-Math.PI / 2); g.translate(0, .006, 0); return g; };
export const wire = (pts, r = .011) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 26, r, 7);
export const label = (w, h, px, draw) => { const t = canvasTex(Math.round(w * px), Math.round(h * px), draw, 8), g = new T.ShapeGeometry(rrect(w, h, .02), 4); uvBox(g, w, h); g.rotateX(-Math.PI / 2); return new T.Mesh(g, new T.MeshStandardMaterial({ map: t, roughness: .6 })); };

export const black = () => std('#1a1b1e', .5), steel = () => std('#b9bfc5', .32, .9), copper = () => std('#d2844f', .28, .95), gold = () => std('#e3b04b', .3, .9), pcb = '#0f4a3c';

function pcbTex() {
  return once('pcb', () => canvasTex(1536, 1062, (c, w, h) => {
    c.fillStyle = pcb; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { // доріжки під 45 градусів
      let x = rnd() * w, y = rnd() * h, d = Math.floor(rnd() * 8); c.strokeStyle = rnd() > .5 ? 'rgba(120,214,160,.34)' : 'rgba(6,44,28,.55)'; c.lineWidth = rnd() > .85 ? 5 : 2.2; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 3; k++) { const l = 20 + rnd() * 110; x += Math.cos(d * Math.PI / 4) * l; y += Math.sin(d * Math.PI / 4) * l; c.lineTo(x, y); d += rnd() > .5 ? 1 : -1; } c.stroke();
    }
    c.fillStyle = '#d9b45a'; for (let i = 0; i < 520; i++) { c.beginPath(); c.arc(rnd() * w, rnd() * h, 2 + rnd() * 2, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(240,248,243,.8)'; c.font = `600 17px ${FONT}`; for (let i = 0; i < 46; i++) c.fillText('RCULQ'[Math.floor(rnd() * 5)] + Math.floor(rnd() * 900), rnd() * w, rnd() * h);
  }));
}
const planar = g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / W + .5, .5 - p.getZ(i) / D); return g; };

export const stick = (i, cap = '8 ГБ') => { const g = new T.Group(), c = []; for (let k = 0; k < 4; k++) c.push(box(.12, .014, .15, -.25 + k * .165, .01, -.035)); g.add(mesh(slab(.676, .3, .01, .012, .001, 2), std('#17724c', .45)), mesh(merge(c), black()), mesh(box(.6, .0112, .026, 0, 0, .133), gold())); const l = label(.4, .13, 640, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#14181c'; x.font = `800 ${h * .5}px ${FONT}`; x.fillText(cap, w * .06, h * .55); x.font = `500 ${h * .26}px ${FONT}`; x.fillText(i ? 'DDR4-3200' : 'DDR4-2666', w * .06, h * .87); for (let q = 0; q < 26; q++) x.fillRect(w * (.62 + q * .013), h * .16, rnd() > .5 ? 3 : 1.4, h * .68); }); l.position.set(0, .0255, -.03); g.add(l); return g; };
export function ssdBox() {
  const ssd = new T.Group(); ssd.add(mesh(slab(1, .7, .07, .03, .008, 4), std('#a7adb3', .34, .88))); const sl = label(.86, .56, 420, (x, w, h) => { x.fillStyle = '#14181c'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffc933'; x.font = `800 ${h * .42}px ${FONT}`; x.fillText('SSD', w * .07, h * .46); x.fillStyle = '#fff'; x.font = `600 ${h * .16}px ${FONT}`; x.fillText('256 ГБ', w * .07, h * .7); x.font = `500 ${h * .11}px ${FONT}`; x.fillText('2,5″, SATA', w * .07, h * .87); }); sl.position.y = .0712; ssd.add(sl, mesh(box(.36, .03, .02, 0, 0, 0), std('#0f1012', .7), .1, .012, -.36));
  return ssd;
}
// планка M.2 2280; gb на наклейці
export function nvme(gb = '256 ГБ') {
  const g = new T.Group(); g.add(mesh(slab(.8, .22, .01, .01, .001, 2), std('#14181f', .45)), mesh(merge([box(.17, .016, .15, -.05, .01, 0), box(.17, .016, .15, .17, .01, 0), box(.12, .016, .12, -.25, .01, 0)]), black()), mesh(box(.02, .011, .19, -.392, 0, 0), gold()));
  const l = label(.6, .17, 640, (x, w, h) => { x.fillStyle = '#f4f5f3'; x.fillRect(0, 0, w, h); x.fillStyle = '#14181c'; x.font = `800 ${h * .46}px ${FONT}`; x.fillText(gb, w * .05, h * .52); x.font = `500 ${h * .24}px ${FONT}`; x.fillText('NVMe SSD, M.2 2280', w * .05, h * .84); }); l.position.set(.02, .0275, 0); g.add(l); return g;
}
// три пакети під плівкою, як у справжній вбудованій батареї; now: справжня ємність
export function pack(now = 36) {
  const bt = new T.Group(); bt.add(mesh(slab(1.9, .72, .05, .035, .01, 4), std('#1d1e22', .55))); [-1, 0, 1].forEach(i => bt.add(mesh(slab(.6, .64, .04, .05, .016, 5), std('#25272c', .38), i * .625, .044, 0)));
  const l = label(1.1, .5, 460, (x, w, h) => { x.fillStyle = '#f4f5f3'; x.fillRect(0, 0, w, h); x.fillStyle = '#14181c'; x.font = `800 ${h * .3}px ${FONT}`; x.fillText('Батарея', w * .05, h * .33); x.font = `600 ${h * .15}px ${FONT}`; x.fillText('Паспорт 48 Вт·год', w * .05, h * .57); x.fillText(`Зараз ${now} Вт·год`, w * .05, h * .75); x.fillStyle = '#c9ced2'; x.fillRect(w * .05, h * .82, w * .9, h * .07); x.fillStyle = '#ffc933'; x.fillRect(w * .05, h * .82, w * .9 * now / 48, h * .07); });
  l.position.set(-.28, .0862, .02); bt.add(l, mesh(merge([-.03, 0, .03].map(d => wire([[.6 + d, .05, -.34], [.62 + d, .06, -.46], [.7 + d, .05, -.56]], .011))), std('#c4302b', .5))); return bt;
}
export function coin() {
  const cm = new T.Group(); cm.add(mesh(once('coin', () => { const g = new T.CylinderGeometry(.105, .105, .036, 32); g.translate(0, .018, 0); return g; }), std('#ffc933', .5)), mesh(wire([[.1, .02, .02], [.2, .03, .06], [.28, .015, -.02], [.36, .015, -.02]], .008), std('#c4302b', .5)), mesh(wire([[.1, .02, -.02], [.2, .035, .02], [.28, .015, -.05], [.36, .015, -.05]], .008), std('#191a1d', .5)), mesh(box(.05, .03, .07, .38, 0, -.035), std('#f3f1ea', .5)));
  return cm;
}

export function makeParts() {
  const P = {}, root = new T.Group();
  // k: ключ; at: місце у зібраному; go: куди від'їжджає; tag: точка для підпису
  const part = (k, at, go, tag, ...m) => { const g = new T.Group(); g.add(...m); g.position.set(...at); g.userData = { k, at: new T.Vector3(...at), go: new T.Vector3(...go), tag: new T.Vector3(...tag) }; m.forEach(o => o.traverse(q => { q.userData.k = k; })); root.add(g); P[k] = g; return g; };

  // ----- екран: кришка, матриця, рамка -----
  const lid = new T.Group(), dl = D - .03, sw = W - .16, sh = dl - .24;
  const shell = new T.Group(); shell.add(mesh(slab(W, dl, .045, .09, .014, 7), std('#212226', .58, .05), 0, .012, dl / 2));
  [-1, 1].forEach(s => { shell.add(mesh(slab(.1, .5, .016, .02, .003, 3), steel(), s * (W / 2 - .52), -.004, .3), mesh(once('hh', () => { const c = new T.CylinderGeometry(.038, .038, .34, 16); c.rotateZ(Math.PI / 2); return c; }), steel(), s * (W / 2 - .52), 0, .02), mesh(slab(.42, .13, .016, .02, .003, 3), steel(), s * (W / 2 - .52), -.03, -.05)); });
  const panel = new T.Group(); panel.add(mesh(slab(sw + .05, sh + .07, .028, .02, .004, 3), steel(), 0, -.018, .16 + sh / 2), mesh(box(1.9, .012, .11, 0, 0, 0), std(pcb, .5), 0, .008, .19));
  const pm = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, map: canvasTex(768, Math.round(768 * sh / sw), (c, w, h) => drawScreen(c, w, h, { code: 'Матриця', sub: '14″, Full HD, IPS', line: 'роз’єм eDP, 30 контактів', years: 0 }), 8) });
  const sg = new T.ShapeGeometry(rrect(sw, sh, .01), 3); uvBox(sg, sw, sh); sg.rotateX(Math.PI / 2); const scr = new T.Mesh(sg, pm); scr.position.set(0, -.0195, .16 + sh / 2); panel.add(scr);
  const bez = new T.Group(); bez.add(mesh(once('bz', () => { const g = frame(W - .01, dl - .01, .018, .085, [[0, .04, sw - .01, sh - .01, .015]]); return g; }), std('#141518', .62), 0, -.04, dl / 2));
  // шари кришки розсуваються вздовж її нормалі
  const L = part('lid', [0, .2, -D / 2 + .02], [0, 1.0, -.5], [W * .5, .02, dl * .82], shell), Pn = new T.Group(), Bz = new T.Group();
  Pn.add(panel); Bz.add(bez); L.add(Pn, Bz); Pn.traverse(o => { o.userData.k = 'panel'; });
  P.panel = Pn; Pn.userData = { k: 'panel', inLid: 1, tag: new T.Vector3(-sw * .5, 0, dl * .62) }; P.bezel = Bz;

  // ----- верх корпусу -----
  const kb = keyboard(false, { keys: 'tp' }), pitch = .193, kw = kb.W * pitch, kd = kb.D * pitch, kz = -D / 2 + .24 + kd / 2;
  const keys = mesh(kb.geo, kb.mat, -kw / 2, .014, -kd / 2); keys.scale.setScalar(pitch);
  part('kb', [0, .17, kz], [0, .9, .05], [kw * .5, .03, .1], mesh(slab(kw + .06, kd + .06, .012, .05, .003, 4), std('#8d949b', .4, .8), 0, 0, 0), mesh(slab(kw + .02, kd + .02, .003, .04, .001, 4), std('#0f1012', .7), 0, .011, 0), keys, nub('#c4142c', -kw / 2 + 6.62 * pitch, .03, -kd / 2 + 3.54 * pitch));
  // спинка клавіатури, яку видно знизу: перфорований метал і шлейф
  { const h = []; for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) h.push(box(.09, .002, .09, -1.24 + i * .19, -.002, -.33 + j * .21)); P.kb.add(mesh(merge(h), std('#59606a', .55, .6), 0, 0, 0, false), mesh(box(.34, .004, .3, .25, -.006, .3), std('#c98b3a', .5), 0, 0, 0, false)); P.kb.traverse(q => { q.userData.k = 'kb'; }); }
  const pz = kz + kd / 2 + .1, padM = std('#313237', .48);
  const top = [mesh(once('fr', () => frame(W, D, .045, .08, [[0, kz, kw + .05, kd + .05, .05]])), std('#2b2c30', .58, .05), 0, 0, 0)];
  [-1, 0, 1].forEach(i => top.push(mesh(slab(.325, .095, .012, .02, .005, 3), padM, i * .335, .042, pz + .05)));
  top.push(mesh(slab(1.02, .57, .003, .05, .001, 5), std('#0f1012', .7), 0, .0445, pz + .4), mesh(slab(1, .55, .008, .045, .002, 5), padM, 0, .043, pz + .4));
  top.push(mesh(box(.96, .003, .5, 0, -.003, pz + .4), std(pcb, .5), 0, 0, 0, false), mesh(box(.2, .006, .12, 0, -.008, pz + .3), black(), 0, 0, 0, false));
  part('pad', [0, .155, 0], [0, .5, .08], [-W * .5, .03, D * .36], ...top);

  // ----- плата -----
  const out = [[-1.6, -1.1], [-.92, -1.1], [-.92, -.42], [-.42, -.42], [-.42, -1.1], [1.6, -1.1], [1.6, .3], [.75, .3], [.62, .18], [-1.6, .18]];
  const board = mesh(planar(poly(out, .014)), new T.MeshStandardMaterial({ map: pcbTex(), roughness: .48 }));
  const chips = []; for (let i = 0; i < 74; i++) { const x = -1.5 + rnd() * 3, z = -1.02 + rnd() * 1.12; if ((x < -.36 && x > -.98 && z < -.36) || (Math.abs(x - .12) < .3 && Math.abs(z + .5) < .3) || (x > .72 && z > -.62) || (x < -.5 && z > -.3) || (x > .1 && z > -.16 && x < .75)) continue; const a = .03 + rnd() * .12; chips.push(box(a, .012 + rnd() * .022, .03 + rnd() * .1, x, .014, z)); }
  const caps = []; for (let i = 0; i < 90; i++) { const x = -1.52 + rnd() * 3.04, z = -1.04 + rnd() * 1.16; if ((x < -.36 && x > -.98 && z < -.36) || (Math.abs(x - .12) < .3 && Math.abs(z + .5) < .3) || (x > .72 && z > -.62) || (x < -.5 && z > -.3) || (x > .1 && z > -.16 && x < .75)) continue; caps.push(box(.024, .016, .014, x, .014, z)); }
  const slot = [box(.05, .04, .26, -1.43, .014, -.12), box(.05, .035, .2, .56, .014, .02)], coils = [[-.2, -.95], [-.02, -.95], [.16, -.95], [.34, -.95], [.62, -.3], [.62, -.12]].map(([x, z]) => box(.12, .045, .11, x, .014, z)); // гнізда M.2 і Wi-Fi, дроселі живлення
  const sock = [[1.14, -.44], [1.14, .02]].map(([x, z]) => [box(.74, .036, .05, x, .014, z - .02), box(.03, .036, .3, x - .36, .014, z + .13), box(.03, .036, .3, x + .36, .014, z + .13)]).flat();
  const ports = [box(.15, .055, .13, 1.53, .014, -.95), box(.15, .055, .13, 1.53, .014, -.72), box(.15, .11, .16, -1.53, .014, -.92), box(.15, .055, .13, -1.53, .014, -.6), box(.13, .035, .09, -1.54, .014, -.34), box(.13, .035, .09, -1.54, .014, -.18)];
  part('board', [0, .06, 0], [0, -.02, 0], [-1.6, .02, .1], board, mesh(merge(chips), black()), mesh(merge(caps), std('#c9a87a', .5)), mesh(merge([...sock, ...slot]), std('#22242a', .6)), mesh(merge(coils), std('#5b6068', .5, .3)), mesh(merge(ports), steel()),
    mesh(slab(.42, .3, .016, .012, .002, 2), std('#1b6b4a', .5), .12, .014, -.5), mesh(slab(.17, .15, .012, .006, .001, 2), std('#8e979f', .12, .9), .05, .03, -.5), mesh(slab(.09, .13, .01, .005, .001, 2), std('#8e979f', .12, .9), .25, .03, -.5));

  // ----- кулер -----
  const pipe = wire([[.18, 0, -.5], [-.05, 0, -.55], [-.3, 0, -.76], [-.55, 0, -.98], [-.98, 0, -1.02]], .034); pipe.scale(1, .55, 1);
  const fins = []; for (let i = 0; i < 26; i++) fins.push(box(.006, .07, .11, -.98 + i * .023, -.02, -1.035));
  const fan = new T.Group(); fan.position.set(-.67, -.012, -.7);
  const bl = []; for (let i = 0; i < 23; i++) { const g = box(.012, .046, .13, 0, 0, .165); g.rotateY(.55); g.rotateY(i / 23 * Math.PI * 2); bl.push(g); } const rotor = mesh(merge([...bl, new T.CylinderGeometry(.115, .115, .05, 26).translate(0, .025, 0)]), black()); fan.add(rotor);
  const hous = mesh(once('fh', () => { const s = rrect(.56, .52, .07); s.holes.push(new T.Path().absarc(0, 0, .215, 0, Math.PI * 2, true)); const g = new T.ExtrudeGeometry(s, { depth: .008, bevelEnabled: false, curveSegments: 22 }); g.rotateX(-Math.PI / 2); return g; }), std('#30333a', .45, .3), 0, .052, 0); fan.add(hous, mesh(slab(.56, .52, .008, .07, .001, 6), std('#30333a', .45, .3), 0, -.008, 0));
  part('cooler', [0, .1, 0], [-.05, .2, -.06], [-.98, .03, -1.0], mesh(pipe, copper()), mesh(slab(.4, .36, .02, .03, .003, 3), copper(), .12, -.026, -.5), mesh(merge(fins), std('#c5cad0', .35, .85)), fan); P.cooler.userData.rotor = rotor;

  // ----- пам'ять -----
  const r1 = stick(0), r2 = stick(1); r2.position.set(0, 0, .46); part('ram', [1.14, .1, -.32], [.36, .16, .12], [.34, .02, .5], r1, r2);

  // ----- накопичувачі -----
  const ssd = ssdBox();
  const m2 = nvme();
  part('ssd', [-1.06, .045, .68], [-.42, -.3, .2], [-.5, .04, .05], ssd, m2);

  // ----- Wi-Fi -----
  const wf = new T.Group(); wf.add(mesh(slab(.3, .22, .01, .01, .001, 2), std('#17724c', .45)), mesh(slab(.21, .18, .018, .008, .002, 2), steel(), .02, .009, 0), mesh(wire([[.09, .03, -.07], [.1, .07, -.16], [.3, .06, -.34], [.62, .03, -.42]], .009), std('#e9edf0', .5)), mesh(wire([[.09, .03, .06], [.17, .08, -.03], [.38, .06, -.26], [.66, .03, -.34]], .009), std('#191a1d', .5)));
  part('wifi', [.36, .08, .02], [.02, .36, .32], [.12, .02, .09], wf);

  // ----- батарейка BIOS -----
  const cm = coin();
  part('cmos', [-.2, .08, .3], [-.1, .3, .42], [-.1, .02, .02], cm);

  // ----- батарея -----
  const bt = pack();
  part('battery', [.55, .045, .74], [.2, -.5, .3], [.95, .05, .2], bt);

  // ----- роз'єм живлення -----
  const jk = new T.Group(); jk.add(mesh(box(.17, .09, .13, 0, 0, 0), std('#17181b', .5)), mesh(once('jr', () => { const g = new T.TorusGeometry(.03, .009, 10, 22); g.rotateY(Math.PI / 2); return g; }), std('#ffc933', .4), -.088, .045, 0), mesh(wire([[.08, .05, 0], [.2, .06, .03], [.3, .04, -.02], [.42, .02, .02]], .02), std('#24262b', .5)));
  part('jack', [-1.55, .075, -1.0], [-.5, .1, -.1], [-.08, .05, 0], jk);

  // ----- нижня кришка -----
  const vents = []; for (let i = 0; i < 18; i++) vents.push(box(.03, .004, .34, -1.02 + i * .052, .0295, -.62)); const scr2 = [];
  const bot = [mesh(slab(W, D, .03, .08, .012, 7), std('#26272b', .62, .05)), mesh(once('rim', () => frame(W - .004, D - .004, .14, .08, [[0, 0, W - .07, D - .07, .06]])), std('#26272b', .62, .05), 0, .018, 0), mesh(merge(vents), std('#0b0c0d', .9))];
  // зовнішній бік: решітка під вентилятором, ніжки, наклейка з моделлю
  { const o = []; for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) o.push(box(.045, .004, .03, .47 + i * .058 + (j % 2) * .029, -.003, -.9 + j * .066)); for (let i = 0; i < 22; i++) o.push(box(.03, .004, .16, -1.2 + i * .05, -.003, -.72)); bot.push(mesh(merge(o), std('#050607', .95), 0, 0, 0, false));
    [[-1.15, -.98, .5], [1.15, -.98, .5], [-1.15, .98, .5], [1.15, .98, .5]].forEach(([x, z, w]) => bot.push(mesh(slab(w, .07, .022, .034, .008, 4), std('#0b0c0d', .92), x, -.02, z, false)));
    const st = label(.95, .34, 420, (c, w, h) => { c.fillStyle = '#d9dcde'; c.fillRect(0, 0, w, h); c.fillStyle = '#14181c'; c.font = `700 ${h * .2}px ${FONT}`; c.fillText('14″, бізнес-клас', w * .05, h * .28); c.font = `500 ${h * .13}px ${FONT}`; c.fillText('S/N: тут серійний номер', w * .05, h * .5); c.fillText('20 В, 3,25 А', w * .05, h * .68); for (let i = 0; i < 60; i++) c.fillRect(w * (.05 + i * .009), h * .76, i * 7 % 5 > 2 ? 3 : 1.4, h * .16); }); st.position.set(-.55, -.0035, .35); st.rotation.z = PI; bot.push(st); }
  for (const [x, z] of [[-1.5, -1], [0, -1.02], [1.5, -1], [-1.5, 1], [0, 1.02], [1.5, 1], [-1.5, 0], [1.5, 0]]) scr2.push(new T.CylinderGeometry(.035, .035, .012, 14).translate(x, -.006, z), new T.CylinderGeometry(.014, .014, .07, 8).translate(x, -.05, z));
  const screws = mesh(merge(scr2), steel()); bot.push(screws); part('bottom', [0, 0, 0], [0, -.98, .06], [W * .5, .02, D * .3], ...bot); P.bottom.userData.screws = screws;

  const v = new T.Vector3();
  return {
    root, P, W, D, m2, ssd, r1, r2, rotor, shell, panel, bezel: bez, wires: wf.children.slice(2), bottomScrews: screws,
    lit(on) { pm.color.set(on ? 0xffffff : 0x07090b); },
    paint(info) { drawScreen(pm.map.image.getContext('2d'), pm.map.image.width, pm.map.image.height, info); pm.map.needsUpdate = true; },
    // k: 0 зібрано, 1 розкладено; lidA: кут кришки
    set(k, lidA = 1.85) {
      for (const g of Object.values(P)) { const u = g.userData; if (!u.at) continue; g.position.copy(u.at).add(v.copy(u.go).multiplyScalar(k)); }
      P.lid.rotation.x = -(lidA + .1 * k); Pn.position.y = -.4 * k; Bz.position.y = -.74 * k; screws.position.y = -.24 * k; m2.position.set(.1 - .2 * k, .02 * k, -.3 + .94 * k);
    },
    tagOf(key, o) { const g = P[key]; g.updateWorldMatrix(true, false); return o.copy(g.userData.tag).applyMatrix4(g.matrixWorld); },
  };
}
