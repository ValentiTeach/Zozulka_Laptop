// Параметричний ноутбук: справжні ширина, глибина й товщина з каталогу, а решта - узагальнена форма класу.
// 1 одиниця сцени = 100 мм.
import { T, bin } from './stage.js';
import { facts } from './facts.js';

// спільні геометрії, матеріали й текстури живуть, поки відкрито сайт; решту прибирає bin()
const memo = new Map();
const keep = x => { if (x?.isBufferGeometry || x?.isMaterial || x?.isTexture) x.userData.shared = true; else if (Array.isArray(x)) x.forEach(keep); else if (x?.constructor === Object) Object.values(x).forEach(keep); return x; };
export const once = (k, f) => { if (!memo.has(k)) memo.set(k, keep(f())); return memo.get(k); };

export function std(color, rough = .6, metal = 0, extra = {}) {
  return once('m' + color + rough + metal + JSON.stringify(extra), () => {
    const { coat, ...o } = extra;
    const M = coat ? T.MeshPhysicalMaterial : T.MeshStandardMaterial;
    const m = new M({ color, roughness: rough, metalness: metal, ...o });
    if (coat) { m.clearcoat = coat; m.clearcoatRoughness = .25; }
    return m;
  });
}

// Плита з округленими кутами (r) і м'якою фаскою (e): кришка, корпус, батарея, чипи - усе з неї.
export function slab(w, d, h, r = .06, e = .012, seg = 7, taper = 0) {
  return once(['s', w, d, h, r, e, seg, taper].join(), () => {
    e = Math.min(e, h / 2, r); const bev = e > .004 ? 3 : 1;
    const ring = [];
    const cx = [w / 2 - r, -(w / 2 - r), -(w / 2 - r), w / 2 - r], cz = [d / 2 - r, d / 2 - r, -(d / 2 - r), -(d / 2 - r)];
    for (let c = 0; c < 4; c++) for (let i = 0; i <= seg; i++) {
      const a = (c + i / seg) * Math.PI / 2; ring.push([cx[c], cz[c], Math.cos(a), Math.sin(a)]);
    }
    const n = ring.length, pos = [], nor = [], uv = [], idx = [];
    const put = (x, y, z, nx, ny, nz) => {
      const lift = taper ? (1 - y / h) * taper * Math.max(0, (z + d / 2) / d) : 0;
      pos.push(x, y + lift, z); nor.push(nx, ny, nz); uv.push(x / w + .5, .5 - z / d);
    };
    const rows = [];
    for (let k = 0; k <= bev; k++) { const f = -Math.PI / 2 + k / bev * Math.PI / 2; rows.push([e + e * Math.sin(f), e * (1 - Math.cos(f)), Math.cos(f), Math.sin(f)]); }
    for (let k = 0; k <= bev; k++) { const f = k / bev * Math.PI / 2; rows.push([h - e + e * Math.sin(f), e * (1 - Math.cos(f)), Math.cos(f), Math.sin(f)]); }
    for (const [y, inset, c, s] of rows) for (const [x, z, nx, nz] of ring) {
      const rr = r - inset; put(x + nx * rr, y, z + nz * rr, nx * c, s, nz * c);
    }
    for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) {
      const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, f = b + n; idx.push(a, c, b, b, c, f);
    }
    const cap = (row, y, ny) => {
      const c = pos.length / 3; put(0, y, 0, 0, ny, 0);
      for (let i = 0; i < n; i++) { const a = row * n + i, b = row * n + (i + 1) % n; ny > 0 ? idx.push(c, b, a) : idx.push(c, a, b); }
    };
    cap(0, 0, -1); cap(rows.length - 1, h, 1);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); return g;
  });
}
export const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => {
  const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o;
};
export function canvasTex(w, h, draw, aniso = 4) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t;
}
export const FONT = "Fixel, 'Segoe UI', system-ui, sans-serif";

/* ---------- клавіатура з українською розкладкою ---------- */
const UA = { Q: 'Й', W: 'Ц', E: 'У', R: 'К', T: 'Е', Y: 'Н', U: 'Г', I: 'Ш', O: 'Щ', P: 'З', '[': 'Х', ']': 'Ї', '\\': 'Ґ', A: 'Ф', S: 'І', D: 'В', F: 'А', G: 'П', H: 'Р', J: 'О', K: 'Л', L: 'Д', ';': 'Ж', "'": 'Є', Z: 'Я', X: 'Ч', C: 'С', V: 'М', B: 'И', N: 'Т', M: 'Ь', ',': 'Б', '.': 'Ю' };
const FH = .56; // висота верхнього ряду
function layout(num, kind) {
  const out = [], row = (y, h, list) => { let x = 0; for (const [s, w] of list) { out.push({ s, x, y, w, h }); x += w; } };
  const one = s => [...s].map(c => [c, 1]), F = w => Array.from({ length: 12 }, (_, i) => ['F' + (i + 1), w]), mac = kind === 'mac';
  if (mac) row(0, FH + .2, [['esc', 1.56], ...F(1.04), ['', .96]]);
  else row(0, FH, kind === 'pc' ? [['Esc', 1], ...F(.9), ['PrtSc', 1.1], ['Ins', 1], ['Del', 1.1]] : [['Esc', 1], ...F(.875), ['Home', .875], ['End', .875], ['Ins', .875], ['Del', .875]]);
  const y0 = mac ? FH + .2 : FH;
  row(y0, 1, [...one('`1234567890-='), [mac ? '⌫' : 'Bksp', 2]]);
  row(y0 + 1, 1, [['Tab', 1.5], ...one('QWERTYUIOP[]'), ['\\', 1.5]]);
  row(y0 + 2, 1, [['Caps', 1.75], ...one("ASDFGHJKL;'"), ['Enter', 2.25]]);
  row(y0 + 3, 1, [['Shift', 2.25], ...one('ZXCVBNM,./'), ['Shift', 2.75]]);
  const y = y0 + 4, arrows = mac || kind === 'pc';
  row(y, 1, mac ? [['fn', 1], ['⌃', 1], ['⌥', 1], ['⌘', 1.25], ['', 5], ['⌘', 1.25], ['⌥', 1]] : kind === 'pc' ? [['Ctrl', 1.1], ['Fn', 1], ['Win', 1], ['Alt', 1], ['', 5.4], ['Alt', 1], ['Ctrl', 1.1]] : [['Fn', 1], ['Ctrl', 1.1], ['Win', 1], ['Alt', 1], ['', 5.4], ['Alt', 1], ['Prt', 1], ['Ctrl', 1]]);
  const ax = arrows ? 11.6 : 12.5, a = (15 - ax) / 3;
  [['PgUp', 0, 0], ['▲', 1, 0], ['PgDn', 2, 0], ['◀', 0, 1], ['▼', 1, 1], ['▶', 2, 1]].forEach(([s, i, j]) => { if (!arrows || s[0] !== 'P') out.push({ s, x: ax + i * a, y: y + j * .5, w: a, h: .5 }); });
  if (num) {
    const nx = 15.25, w = .88;
    const g = [['', '', '', ''], ['Num', '/', '*', '-'], ['7', '8', '9', '+'], ['4', '5', '6', ''], ['1', '2', '3', 'Ent'], ['0', '', '.', '']];
    g.forEach((r, j) => r.forEach((s, i) => out.push({ s, x: nx + i * w, y: j ? FH + j - 1 : 0, w, h: j ? 1 : FH })));
  }
  return out;
}
const KW = num => num ? 18.77 : 15;

// Клавіша - округлений острівець; у ThinkPad нижній край вигнутий «усмішкою».
export function keyboard(num, look = {}) {
  const { keys: kind = 'pc', cap = '#1b1c1f', ink = '#eef1f3', ua = ink, wasd = '' } = look;
  return once(['kb', num, kind, cap, ink, ua, wasd].join(), () => {
    const keys = layout(num, kind), W = KW(num), KD = FH + 5 + (kind === 'mac' ? .2 : 0), pos = [], nor = [], uv = [], idx = [];
    const g = kind === 'mac' ? .07 : .075, slope = .035, hgt = .085; // щілина, звуження, висота (у кроках клавіш)
    const edge = (x0, x1, z0, z1, ra, rb) => { const p = [], arc = (cx, cz, r, a) => { for (let i = 0; i <= 3; i++) { const t = (a + i / 3) * Math.PI / 2; p.push([cx + r * Math.cos(t), cz + r * Math.sin(t), Math.cos(t), Math.sin(t)]); } }; arc(x1 - rb, z1 - rb, rb, 0); arc(x0 + rb, z1 - rb, rb, 1); arc(x0 + ra, z0 + ra, ra, 2); arc(x1 - ra, z0 + ra, ra, 3); return p; };
    const put = (x, y, z, nx, ny, nz, side) => { pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(side ? .0015 : x / W, side ? .9985 : 1 - z / KD); return pos.length / 3 - 1; };
    for (const k of keys) {
      const x0 = k.x + g, x1 = k.x + k.w - g, z0 = k.y + g, z1 = k.y + k.h - g, s = Math.min(k.w, k.h), ra = .09, rb = kind === 'tp' && s > .6 ? .26 : .09;
      const lo = edge(x0, x1, z0, z1, ra, rb), hi = edge(x0 + slope, x1 - slope, z0 + slope, z1 - slope, ra, rb), n = lo.length;
      const c = put((x0 + x1) / 2, hgt, (z0 + z1) / 2, 0, 1, 0), t0 = c + 1; for (const p of hi) put(p[0], hgt, p[1], 0, 1, 0);
      const b0 = pos.length / 3; for (let i = 0; i < n; i++) { put(lo[i][0], 0, lo[i][1], lo[i][2] * .92, .38, lo[i][3] * .92, true); put(hi[i][0], hgt, hi[i][1], hi[i][2] * .5, .86, hi[i][3] * .5, true); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(c, t0 + j, t0 + i, b0 + i * 2, b0 + i * 2 + 1, b0 + j * 2, b0 + j * 2, b0 + i * 2 + 1, b0 + j * 2 + 1); }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    const px = num ? 82 : 96;
    const map = canvasTex(Math.round(W * px), Math.round(KD * px), (c, w, h) => {
      c.fillStyle = cap; c.fillRect(0, 0, w, h); c.textBaseline = 'alphabetic';
      for (const k of keys) {
        if (!k.s) continue;
        const x = k.x * px, y = k.y * px, kh = k.h * px, long = k.s.length > 1; c.fillStyle = wasd && 'WASD'.includes(k.s) ? wasd : ink; c.font = `${long ? 500 : 600} ${long ? 17 : 32}px ${FONT}`;
        if (kh < 80) { c.font = `500 ${long ? 16 : 20}px ${FONT}`; c.textAlign = 'center'; c.fillText(k.s, x + k.w * px / 2, y + kh * .62); c.textAlign = 'left'; continue; }
        c.fillText(k.s, x + 19, y + (long ? 36 : 44));
        if (UA[k.s]) { c.fillStyle = ua; c.globalAlpha = .82; c.font = `600 28px ${FONT}`; c.textAlign = 'right'; c.fillText(UA[k.s], x + k.w * px - 20, y + kh - 20); c.textAlign = 'left'; c.globalAlpha = 1; }
      }
    }, 8);
    return { geo, mat: new T.MeshStandardMaterial({ map, roughness: .55 }), W, D: KD };
  });
}
// стік між G, H і B: ніжка й шорстка шапочка
export const nub = (color, x, y, z) => mesh(once('nub', () => { const q = new T.SphereGeometry(.036, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); q.scale(1, .62, 1); return q; }), std(color, .85), x, y, z, false);
// решітка динаміка: ряди отворів, намальовані на прозорій смужці
const holes = () => once('holes', () => { const t = canvasTex(64, 64, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = '#08090a'; for (const [x, y] of [[16, 16], [48, 48]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); } }); t.wrapS = t.wrapT = T.RepeatWrapping; return new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, depthWrite: false }); });
const grill = (w, d) => once(['grill', w, d].join(), () => { const q = new T.PlaneGeometry(w, d), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / .045, u.getY(i) * d / .045); q.rotateX(-Math.PI / 2); return q; });

// Нерухомі деталі зливаємо в одну геометрію на матеріал: замість сотні викликів відеокарти лишається десяток.
export function fuse(g, skip = []) {
  const sets = new Map();
  for (const o of g.children) { if (!o.isMesh || skip.includes(o)) continue; const k = o.material.uuid + o.castShadow; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); }
  const v = new T.Vector3(), q4 = new T.Quaternion(), sc = new T.Vector3();
  for (const L of sets.values()) {
    if (L.length < 2) continue; let nv = 0, ni = 0; for (const o of L) { nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
    for (const o of L) {
      o.updateMatrix(); q4.copy(o.quaternion); sc.set(1 / o.scale.x, 1 / o.scale.y, 1 / o.scale.z); const q = o.geometry, p = q.attributes.position, n = q.attributes.normal;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix).toArray(P, (a + i) * 3); v.fromBufferAttribute(n, i).multiply(sc).applyQuaternion(q4).normalize().toArray(N, (a + i) * 3); }
      U.set(q.attributes.uv.array, a * 2); const c = q.index ? q.index.count : p.count; for (let i = 0; i < c; i++) I[b + i] = a + (q.index ? q.index.getX(i) : i); a += p.count; b += c;
      if (!q.userData.shared) q.dispose();
    }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(P, 3)); q.setAttribute('normal', new T.BufferAttribute(N, 3)); q.setAttribute('uv', new T.BufferAttribute(U, 2)); q.setIndex(new T.BufferAttribute(I, 1));
    g.remove(...L); g.add(mesh(q, L[0].material, 0, 0, 0, L[0].castShadow));
  }
  return g;
}

/* ---------- стилі корпусів ---------- */
const S = {
  biz: { deck: '#2b2c30', lid: '#212226', rough: .58, metal: .05, bez: [.1, .1, .16], r: .07, stick: 1, pad: [1, .56] },
  ws: { deck: '#2c2d31', lid: '#212226', rough: .55, metal: .05, bez: [.12, .12, .2], r: .07, stick: 1, pad: [1, .52] },
  slim: { deck: '#292a2e', lid: '#1f2023', rough: .6, metal: .05, bez: [.075, .09, .13], r: .09, stick: 1, pad: [1.05, .6] },
  alu: { deck: '#b4b9be', lid: '#bfc4c9', rough: .36, metal: .82, bez: [.08, .09, .14], r: .11, stick: 1, pad: [1.06, .6] },
  air: { deck: '#c3c6ca', lid: '#c9ccd0', rough: .33, metal: .86, bez: [.085, .085, .13], r: .14, stick: 0, pad: [1.22, .8] },
  home: { deck: '#9ba1a8', lid: '#8f969e', rough: .45, metal: .45, bez: [.08, .1, .18], r: .1, stick: 0, pad: [1.05, .72], num: 1 },
  mini: { deck: '#2a2c30', lid: '#26282c', rough: .7, metal: 0, bez: [.1, .1, .2], r: .13, stick: 0, pad: [1, .55] },
  game: { deck: '#25262b', lid: '#18191e', rough: .42, metal: .2, bez: [.08, .09, .2], r: .1, stick: 0, pad: [1.05, .72], num: 1, rear: .24 },
};

export function drawScreen(c, w, h, { code = '', sub = '', years = 0, grade = 'good', line = '' }) {
  const bg = { good: '#ffc933', mid: '#ffffff', old: '#23303b' }[grade] || '#ffc933', ink = grade === 'old' ? '#e9eef2' : '#14181c';
  c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  const m = w * .07;
  let fs = h * .46; c.font = `800 ${fs}px ${FONT}`;
  const tw = c.measureText(code).width; if (tw > w - m * 2) { fs *= (w - m * 2) / tw; c.font = `800 ${fs}px ${FONT}`; }
  c.fillText(code, m - fs * .04, h * .52);
  c.font = `600 ${h * .105}px ${FONT}`; c.fillText(sub, m, h * .70); c.font = `500 ${h * .085}px ${FONT}`; c.globalAlpha = .78; c.fillText(line, m, h * .82); c.globalAlpha = 1;
  // засічки років: стільки, скільки накувала зозулька
  for (let i = 0; i < years; i++) c.fillRect(m + i * h * .075, h * .885, h * .035, h * .06);
}

// гнізда: [ширина, висота, колір язичка]. Одиниці: 100 мм
const PORT = { c: [.09, .03, '#8b9096'], a: [.132, .055, '#e9eef2'], h: [.15, .05, '#2a2d31'], d: [.08, .05, '#2a2d31'], v: [.17, .08, '#2b5fa8'], r: [.14, .1, '#c9a54a'], j: [.05, .05, '#2a2d31'], p: [.09, .075, '#ffc933'], s: [.24, .026, '#2a2d31'], k: [.55, .016, '#2a2d31'], x: [.6, .07], o: [1.28, .1] };

export function makeLaptop(spec) {
  const fx = facts(spec.id), st = { ...(S[spec.body] || S.biz), ...fx, r: (S[spec.body] || S.biz).r }, [W, D, H] = spec.mm.map(x => x / 100);
  const lidT = spec.body === 'air' ? .045 : H > .24 ? .075 : .058, hb = Math.max(H - lidT, .09), rear = st.rear || 0, num = !!(spec.num || st.num);
  const g = new T.Group(), deckM = std(st.deck, st.rough, st.metal), lidM = std(st.lid, st.rough, st.lidMetal ?? st.metal), dark = std('#0f1012', .7), rub = std('#0b0c0d', .9);
  const wedge = spec.body === 'air' && !st.flat && hb > .1 ? hb * .55 : 0;
  g.add(mesh(slab(W, D, hb, st.r, .018, 7, wedge), deckM));

  // клавіатура: колодязь, клавіші, стік
  const kb = keyboard(num, st), side = st.grill === 'side' ? .5 : .22, pitch = Math.min((W - side) / kb.W, .193), kw = kb.W * pitch, kd = kb.D * pitch;
  const kz = -D / 2 + rear + (spec.body === 'ws' ? .3 : .2) + kd / 2, top = hb;
  // клавіші стоять у заглибині: темній або, як у сріблястих моделей, у колір корпусу
  g.add(mesh(slab(kw + .05, kd + .05, .004, .05, .001, 4), st.well === 0 ? std(new T.Color(st.deck).multiplyScalar(.62).getStyle(), .5, st.metal) : dark, 0, top - .002, kz, false));
  const keys = mesh(kb.geo, kb.mat, -kw / 2, top + .001, kz - kd / 2, false); keys.scale.setScalar(pitch); g.add(keys);
  const nubC = st.nub || '#33363b'; if (st.stick) g.add(nub(nubC, -kw / 2 + 6.62 * pitch, top + .016, kz - kd / 2 + (FH + 2.98) * pitch));
  if (st.grill === 'side') { const gw = (W - kw) / 2 - .1; [-1, 1].forEach(s => { const q = mesh(grill(gw, kd * .92), holes(), s * (kw / 2 + (W - kw) / 4 + .01), top + .0012, kz, false); g.add(q); }); }
  if (st.grill === 'top') g.add(mesh(grill(kw * .8, .1), holes(), -kw * .04, top + .0012, kz - kd / 2 - .1, false));
  // тачпад
  let pz = kz + kd / 2 + .07; const [pw, pd] = [Math.min(st.pad[0], W * .42), Math.min(st.pad[1], D / 2 - pz - (st.stick ? .22 : .1) - (st.low ? .08 : 0))];
  const px = num ? -.3 : -.02 * (st.stick ? 1 : 0), light = st.metal > .3, padM = std(st.padc || (light ? new T.Color(st.deck).multiplyScalar(.9).getStyle() : '#' + new T.Color(st.deck).lerp(new T.Color('#5a5d63'), .22).getHexString()), light ? .4 : .48, st.metal);
  if (st.stick && st.btn !== 0) {
    const bg = slab(pw / 3 - .01, .095, .012, .02, .005, 3);
    [-1, 0, 1].forEach(i => g.add(mesh(bg, padM, px + i * pw / 3, top - .003, pz + .05, false)));
    if (st.stripe) [-1, 1].forEach(i => g.add(mesh(slab(pw / 3 - .05, .012, .003, .005, .001, 2), std(st.stripe, .6), px + i * pw / 3, top + .008, pz + .088, false)));
    pz += .115;
  }
  if (st.low) { const bg = slab(pw / 2 - .008, .085, .012, .02, .005, 3); [-1, 1].forEach(i => g.add(mesh(bg, padM, px + i * pw / 4, top - .003, pz + pd + .06, false))); }
  if (st.fp) g.add(mesh(slab(.13, .13, .004, .03, .001, 4), std('#6b7076', .4, .5), px + pw / 2 + .32, top - .001, pz + pd * .4, false), mesh(slab(.105, .105, .004, .022, .001, 4), std('#101114', .25), px + pw / 2 + .32, top + .0005, pz + pd * .4, false));
  g.add(mesh(slab(pw + .014, pd + .014, .003, .05, .001, 5), dark, px, top - .0015, pz + pd / 2, false), mesh(slab(pw, pd, .006, .045, .002, 5), padM, px, top - .002, pz + pd / 2, false));
  // порти, решітка, ніжки
  const unit = once('box1', () => new T.BoxGeometry(1, 1, 1)), steel = std('#a4aab0', .4, .6), rim = std('#6b7076', .5, .3);
  const box = (w, h2, d2, m, x, y, z) => { const o = mesh(unit, m, x, y, z, false); o.scale.set(w, h2, d2); g.add(o); return o; };
  const port = (k, t, sgn) => { // t: відстань уздовж краю до середини; sgn -1 лівий бік, 1 правий, 0 задній
    let [w, ph, c] = PORT[k]; ph = Math.min(ph, hb * .66); const y = hb * .52, put = (a, b2, m, out, dy = 0, dt = 0) => sgn ? box(.012, b2, a, m, sgn * (W / 2 - .003 + out), y + dy, t + dt) : box(a, b2, .012, m, t + dt, y + dy, -D / 2 + .003 - out);
    if (k === 'x') { const n = 11; for (let i = 0; i < n; i++) put(.03, ph, rub, 0, 0, (i - (n - 1) / 2) * w / n); return; }
    if (k === 'o') { put(w, ph, deckM, .003); put(w + .012, ph + .012, rub, 0); put(.16, .02, std('#4a4d52', .5), .006, -.01, .35); return; }
    if (k === 'j' || k === 'p') { put(w + .026, ph + .026, rim, -.0025); const q = mesh(once('jack' + k, () => { const c2 = new T.CylinderGeometry(PORT[k][0] / 2, PORT[k][0] / 2, .012, 20); c2.rotateZ(Math.PI / 2); return c2; }), rub, 0, 0, 0, false); if (sgn) q.position.set(sgn * (W / 2 - .003), y, t); else { q.position.set(t, y, -D / 2 + .003); q.rotation.y = Math.PI / 2; } if (ph < w) q.scale.y = ph / w; g.add(q); if (k === 'p') put(.02, .02, std(c, .5), .002); return; }
    put(w + .018, ph + .018, 'ahdvr'.includes(k) ? steel : rim, -.0025);
    put(w, ph, rub, 0); if (k !== 'k' && k !== 's') put(w * .66, ph * .26, std(c, .5), .0015, k === 'a' ? ph * .16 : 0);
  };
  const run = (list, from, to, sgn) => { // розкласти вздовж краю, стиснути, якщо не влазить
    const len = list.reduce((a, k) => a + PORT[k][0], 0), gap = Math.min(.11, (to - from - len) / Math.max(1, list.length - 1)); let t = from;
    for (const k of list) { if (t + PORT[k][0] > to + .02) break; port(k, sgn ? t + PORT[k][0] / 2 : -(t + PORT[k][0] / 2), sgn); t += PORT[k][0] + Math.max(.025, gap); }
  };
  const z0 = -D / 2 + rear + st.r + .16; run(st.l, z0, D / 2 - .18, -1); run(fx.r, z0, D / 2 - .18, 1);
  if (fx.b.length) { const len = fx.b.reduce((a, k) => a + PORT[k][0] + .13, -.13); run(fx.b, -len / 2, len / 2 + .05, 0); }
  if (st.bump) { const m = std('#15161a', .92); g.add(mesh(slab(W + .035, D + .035, Math.min(.05, hb * .4), st.r + .016, .014, 7), m, 0, hb * .3, 0, false)); } // гумовий бортик шкільних моделей
  const foot = slab(.32, .06, .02, .028, .006, 4);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const f = mesh(foot, rub, a * (W / 2 - .32), -.012, b * (D / 2 - .16), false); g.add(f); });
  if (rear) for (let i = 0; i < 2; i++) for (let k = 0; k < 9; k++) g.add(mesh(once('fin', () => new T.BoxGeometry(.05, .1, .02)), rub, (i ? 1 : -1) * (W / 2 - .28 - k * .075), hb - .07, -D / 2 - .002, false));
  g.add(mesh(once('pwr', () => new T.CylinderGeometry(.05, .05, .006, 24)), padM, num ? W / 2 - .3 : kw / 2 - .02, top + .001, kz - kd / 2 - .085, false));

  // кришка на петлях
  const lid = new T.Group(), dl = D - rear - .015; lid.position.set(0, hb + .004, -D / 2 + rear + .01); g.add(lid);
  lid.add(mesh(slab(W, dl, lidT, st.r, Math.min(.016, lidT / 2.2), 7), lidM, 0, 0, dl / 2));
  // справжні діагональ і пропорції: старі моделі мають широкі рамки, нові вузькі
  const asp = spec.wide || 16 / 9, di = (spec.scr || 14) * .254, sw = Math.min(W - .09, di * asp / Math.hypot(asp, 1)), sh = Math.min(sw / asp, dl - .17), rest = dl - sh, bt = Math.max(.07, Math.min(rest * .38, .2)), bb = rest - bt;
  const flat = (w, h, m, y, z, rr) => { const o = new T.Mesh(once(['pl', w, h, rr].join(), () => { const q = new T.ShapeGeometry(rrect(w, h, rr), 5); uvBox(q, w, h); q.rotateX(Math.PI / 2); return q; }), m); o.position.set(0, y, z); lid.add(o); return o; };
  flat(W - .02, dl - .02, std('#0d0e10', .62), -.0012, dl / 2, st.r * .85);
  // обрамлення матриці: м'який бортик, об який спирається кришка
  { const e = .022, m = std('#17181b', .85), bar = (w, d, x, z) => lid.add(mesh(slab(w, d, .006, Math.min(w, d) / 2.1, .002, 3), m, x, -.0065, z, false)); bar(W - .1, e, 0, dl - .035); bar(e, dl - .16, -W / 2 + .035, dl / 2); bar(e, dl - .16, W / 2 - .035, dl / 2); }
  const smat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const screen = flat(sw, sh, smat, -.0026, bb + sh / 2, .012);
  if (st.notch) flat(.26, .085, std('#0d0e10', .62), -.0031, bb + sh - .036, .02);
  // камера: лінза в кільці, індикатор і два мікрофони
  const cz = st.notch ? bb + sh - .034 : dl - Math.max(.052, bt / 2), eye = (r, m, x, y) => { const q = mesh(once('eye' + r, () => new T.CylinderGeometry(r, r, .003, 18)), m, x, y, cz, false); lid.add(q); };
  eye(.021, std('#26292e', .4), 0, -.004); eye(.011, std('#0a1420', .08), 0, -.0055); eye(.0045, std('#dfe6ea', .4), .062, -.004); if (!st.notch) [-.3, .3].forEach(x => eye(.0055, rub, x, -.004));
  const one = spec.body === 'air' || (st.metal > .5 && !st.thick) || spec.body === 'home', hr = st.thick ? .055 : st.turn ? .06 : .036, hl = one ? W * .74 : st.turn ? .5 : .36;
  const hz = once(['hinge', hr, hl].join(), () => { const c = new T.CylinderGeometry(hr, hr, hl, 16); c.rotateZ(Math.PI / 2); return c; });
  if (one) lid.add(mesh(hz, dark, 0, -.01, .012, false)); else [-1, 1].forEach(s => lid.add(mesh(hz, st.thick || st.turn ? steel : dark, s * (W / 2 - .52), -.004, .016, false)));
  // виїмка під палець спереду
  g.add(mesh(slab(.5, .012, .012, .005, .002, 2), dark, 0, hb - .012, D / 2 - .004, false));
  fuse(g, [keys]); fuse(lid, [screen]);
  const api = {
    group: g, lid, screen, W, D, H, hb, dl, spec,
    open(a) { lid.rotation.x = -a; screen.visible = a > .06; },
    show(info, px = 640) {
      const h = Math.round(px * sh / sw);
      if (!api.cv) { api.cv = document.createElement('canvas'); api.cv.width = px; api.cv.height = h; smat.map = new T.CanvasTexture(api.cv); smat.map.colorSpace = T.SRGBColorSpace; smat.map.anisotropy = 8; smat.needsUpdate = true; }
      (info.paint || drawScreen)(api.cv.getContext('2d'), api.cv.width, api.cv.height, info); smat.map.needsUpdate = true;
    },
    free() { bin(g); },
  };
  api.open(1.9); return api;
}

export function rrect(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
}
export function uvBox(g, w, h) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); }

// м'яка тінь під ноутбуком для карток, де справжніх тіней немає
export function blob(W, D, k = .55) {
  const tex = once('blob', () => canvasTex(128, 128, (c, w) => {
    const q = c.getImageData(0, 0, w, w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const dx = Math.max(0, Math.abs(x / w - .5) - .29) / .21, dy = Math.max(0, Math.abs(y / w - .5) - .29) / .21, d = Math.min(1, Math.hypot(dx, dy));
      q.data[(y * w + x) * 4 + 3] = 255 * Math.pow(1 - d, 2.1);
    }
    c.putImageData(q, 0, 0);
  }));
  const m = once('blobm' + k, () => new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: k, color: 0x04121f, depthWrite: false, toneMapped: false }));
  const o = new T.Mesh(once('unit', () => new T.PlaneGeometry(1, 1)), m); o.rotation.x = -Math.PI / 2; o.scale.set(W * 1.42, D * 1.5, 1); o.position.y = -.011; o.renderOrder = -1; return o;
}
