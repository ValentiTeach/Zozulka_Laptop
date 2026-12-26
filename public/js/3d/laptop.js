// Параметричний ноутбук: справжні ширина, глибина, товщина й екран з каталогу, усе інше - риси конкретної моделі з facts.js.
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

// Плита з округленими кутами (r) і м'якою фаскою (e), знизу може звужуватися на cut: кришка, корпус, батарея, чипи - усе з неї.
export function slab(w, d, h, r = .06, e = .012, seg = 7, taper = 0, cut = 0) {
  cut = Math.min(cut, r - e); return once(['s', w, d, h, r, e, seg, taper, cut].join(), () => {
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
    for (let k = 0; k <= bev; k++) { const f = -Math.PI / 2 + k / bev * Math.PI / 2; rows.push([e + e * Math.sin(f), e * (1 - Math.cos(f)) + cut, Math.cos(f), Math.sin(f)]); }
    if (cut) { const a = Math.atan2(cut, h * .7); rows.push([e, cut, Math.cos(a), -Math.sin(a)], [h * .7, 0, Math.cos(a), -Math.sin(a)], [h * .7, 0, 1, 0]); }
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
const UP = { 1: '!', 2: '@', 3: '#', 4: '$', 5: '%', 6: '^', 7: '&', 8: '*', 9: '(', 0: ')', '-': '_', '=': '+', '`': '~', '/': '?' };
const FH = .56; // висота верхнього ряду
// Розкладки: tp ThinkPad, tp7 старий семирядний ThinkPad, dell, hp, mac, acer, asus, len (Legion, LOQ, ThinkBook), chrome.
// arr: tp стрілки з PgUp і PgDn обабіч, hp високі ліва й права, half усі половинні, full повного розміру
const ARR = { tp: 'tp', tp7: 'tp', dell: 'tp', hp: 'hp', mac: 'half', acer: 'half', asus: 'half', len: 'half', chrome: 'half' };
function layout(num, kind, arr = ARR[kind], pk) {
  const out = []; let Y = 0; const row = (h, list, x = 0) => { for (const [s, w, o] of list) { if (s !== null) out.push({ s, x, y: Y, w, h, ...o }); x += w; } Y += h; };
  const one = s => [...s].map(c => [c, 1]), F = w => Array.from({ length: 12 }, (_, i) => ['F' + (i + 1), w]), mac = kind === 'mac', cr = kind === 'chrome', full = arr === 'full', PW = ['pwr', 1];
  if (mac) row(FH + .2, [['esc', 1.56], ...F(1.04), ['', .96]]);
  else if (cr) row(FH + .1, [['esc', 1.2], ...['back', 'fwd', 'load', 'full', 'win2', 'sun-', 'sun', 'mute', 'vol-', 'vol'].map(s => [s, 1.2]), ['pwr', 1.8]]);
  else if (kind === 'tp7') { row(.5, [['Esc', 1, { h: 1 }], [null, 7.4], ['PrtSc', .95], ['ScrLk', .95], ['Pause', .95], ['Ins', .95], ['Del', .95, { h: 1 }], ['Home', .9], ['PgUp', .95]]); row(.5, [[null, 1], ...F(.86), [null, 2.63], ['End', .9], ['PgDn', .95]]); Y += .06; }
  else row(FH, kind === 'tp' ? [['Esc', 1], ...F(.875), ['Home', .875], ['End', .875], ['Ins', .875], ['Del', .875]] : kind === 'hp' ? [['Esc', 1], ...F(.92), ['PrtSc', .96], pk ? PW : ['Ins', 1], ['Del', 1]] : kind === 'len' ? [['Esc', 1], ...F(.9), ['Ins', 1], ['PrtSc', 1], ['Del', 1.2]] : [['Esc', 1], ...F(.9), ['PrtSc', 1.1], pk && !num ? PW : ['Ins', 1], ['Del', 1.1]]);
  const y0 = Y;
  row(1, [...one('`1234567890-='), ['Bksp', 2]]);
  row(1, [['Tab', 1.5], ...one('QWERTYUIOP[]'), ['\\', 1.5]]);
  row(1, [[cr ? 'find' : 'Caps', 1.75], ...one("ASDFGHJKL;'"), ['Enter', 2.25]]);
  row(1, [['Shift', 2.25], ...one('ZXCVBNM,./'), ['Shift', full ? 1.75 : 2.75], ...(full ? [['▲', 1]] : [])]);
  const y = Y, ax = arr === 'tp' ? 12.5 : arr === 'hp' ? 12 : 11.6, a = (15 - ax) / 3;
  const fill = (l, r, end = ax) => { const w = L => L.reduce((s, k) => s + k[1], 0); return [...l, ['', end - w(l) - w(r)], ...r]; };
  row(1, mac ? fill([['fn', 1], ['⌃', 1], ['⌥', 1], ['⌘', 1.25]], [['⌘', 1.25], ['⌥', 1]]) : cr ? fill([['Ctrl', 1.75], ['Alt', 1.5]], [['Alt', 1.25], ['Ctrl', 1.25]]) : kind === 'tp' || kind === 'tp7' || (kind === 'len' && !full) ? fill([['Fn', 1], ['Ctrl', 1.1], ['Win', 1], ['Alt', 1]], kind === 'len' ? [['Alt', 1], ['Ctrl', 1.1]] : [['Alt', 1], ['PrtSc', 1], ['Ctrl', 1]]) : full ? fill([['Ctrl', 1.25], ['Fn', 1], ['Win', 1], ['Alt', 1]], [['Alt', 1], ['Ctrl', 1.1]], 13) : fill([['Ctrl', 1.1], ['Fn', 1], ['Win', 1], ['Alt', 1]], [['Alt', 1], ['Ctrl', 1.1]]));
  if (full) { const q = y + .12; out.find(k => k.s === '▲').y += .12; [['◀', 13], ['▼', 14], ['▶', 15]].forEach(([s, x]) => out.push({ s, x, y: q, w: 1, h: 1 })); }
  else [['PgUp', 0, 0], ['▲', 1, 0], ['PgDn', 2, 0], ['◀', 0, 1], ['▼', 1, 1], ['▶', 2, 1]].forEach(([s, i, j]) => { if (arr !== 'tp' && s[0] === 'P') return; const tall = arr === 'hp' && i !== 1; out.push({ s, x: ax + i * a, y: tall ? y : y + j * .5, w: a, h: tall ? 1 : .5 }); });
  if (num) {
    const nx = full ? 15.35 : 15.25, w = .88, put = (s, i, j, a2 = 1, b = 1) => out.push({ s, x: nx + i * w, y: j < 0 ? 0 : y0 + j, w: w * a2, h: j < 0 ? FH : b, n: 1 });
    (kind === 'tp' ? ['Calc', '(', ')', 'Bksp'] : pk ? ['Home', 'End', 'PgUp', 'pwr'] : ['Home', 'End', 'PgUp', 'PgDn']).forEach((s, i) => put(s, i, -1));
    ['Num', '/', '*', '-'].forEach((s, i) => put(s, i, 0)); ['789', '456', '123'].forEach((r, j) => [...r].forEach((s, i) => put(s, i, j + 1))); put('+', 3, 1, 1, 2); put('Ent', 3, 3, 1, 2); if (full) put('0', 1, 4); else put('0', 0, 4, 2); put('.', 2, 4);
  }
  return { keys: out, y0, h: y + 1 + (full ? .12 : 0) };
}
const KW = num => num ? 18.77 : 15;
// значки функційних клавіш: малі контурні малюнки у квадраті [-1, 1]
const ICON = {
  mute: c => { spk(c); c.moveTo(.35, -.35); c.lineTo(.95, .35); c.moveTo(.95, -.35); c.lineTo(.35, .35); }, 'vol-': c => { spk(c); c.moveTo(.35, -.3); c.quadraticCurveTo(.62, 0, .35, .3); }, vol: c => { spk(c); c.moveTo(.35, -.3); c.quadraticCurveTo(.62, 0, .35, .3); c.moveTo(.6, -.55); c.quadraticCurveTo(1.05, 0, .6, .55); },
  mic: c => { c.roundRect(-.25, -.85, .5, 1, .25); c.moveTo(-.5, -.1); c.quadraticCurveTo(0, .9, .5, -.1); c.moveTo(0, .45); c.lineTo(0, .85); }, 'sun-': c => sun(c, .3), sun: c => sun(c, .55), disp: c => { c.rect(-.8, -.6, 1.6, 1); c.moveTo(-.4, .75); c.lineTo(.4, .75); }, wifi: c => { for (const r of [.35, .7, 1.05]) { c.moveTo(-r * .72, .55 - r * .72); c.arc(0, .55, r, -PI * .75, -PI * .25); } }, play: c => { c.moveTo(-.5, -.6); c.lineTo(.6, 0); c.lineTo(-.5, .6); c.closePath(); },
  back: c => { c.moveTo(.8, 0); c.lineTo(-.8, 0); c.lineTo(-.3, -.5); c.moveTo(-.8, 0); c.lineTo(-.3, .5); }, fwd: c => { c.moveTo(-.8, 0); c.lineTo(.8, 0); c.lineTo(.3, -.5); c.moveTo(.8, 0); c.lineTo(.3, .5); }, load: c => { c.arc(0, 0, .65, -.3, PI * 1.55); c.moveTo(.1, -.95); c.lineTo(.2, -.62); c.lineTo(-.15, -.4); }, full: c => { c.rect(-.8, -.55, 1.6, 1.1); c.moveTo(-.45, .1); c.lineTo(-.45, .25); c.lineTo(-.2, .25); c.moveTo(.45, -.1); c.lineTo(.45, -.25); c.lineTo(.2, -.25); }, win2: c => { c.rect(-.8, -.55, 1.1, 1.1); c.moveTo(.55, -.55); c.lineTo(.55, .55); c.moveTo(.8, -.55); c.lineTo(.8, .55); },
  find: c => { c.arc(-.12, -.12, .5, 0, 7); c.moveTo(.25, .25); c.lineTo(.75, .75); }, pwr: c => { c.arc(0, .08, .62, -PI * .32, PI * 1.32); c.moveTo(0, -.8); c.lineTo(0, -.1); }, light: c => { c.rect(-.7, .1, 1.4, .5); c.moveTo(0, -.2); c.lineTo(0, -.75); c.moveTo(-.4, -.2); c.lineTo(-.65, -.6); c.moveTo(.4, -.2); c.lineTo(.65, -.6); },
};
const PI = Math.PI, spk = c => { c.moveTo(-.9, -.22); c.lineTo(-.6, -.22); c.lineTo(-.1, -.6); c.lineTo(-.1, .6); c.lineTo(-.6, .22); c.lineTo(-.9, .22); c.closePath(); }, sun = (c, r) => { c.moveTo(r * .6, 0); c.arc(0, 0, r * .6, 0, 7); for (let i = 0; i < 8; i++) { const a = i * PI / 4; c.moveTo(Math.cos(a) * r * .95, Math.sin(a) * r * .95); c.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5); } };
// що намальовано на F1-F12 у кожної родини
const FN = { tp: ['mute', 'vol-', 'vol', 'mic', 'sun-', 'sun', 'disp', 'wifi'], tp7: [], dell: ['mute', 'vol-', 'vol', 'mic', '', 'disp', '', 'disp', '', 'light', 'sun-', 'sun'], hp: ['', 'disp', 'sun-', 'sun', 'mute', 'vol-', 'vol', 'mic', 'light', '', 'wifi'], mac: ['sun-', 'sun', 'win2', 'find', 'mic', '', 'play', 'play', 'play', 'mute', 'vol-', 'vol'], acer: ['', '', 'wifi', '', '', 'disp', '', 'mute', 'light'], asus: ['mute', 'vol-', 'vol', 'sun-', 'sun', '', 'light', 'disp', '', 'mic'], len: ['mute', 'vol-', 'vol', 'mic', 'sun-', 'sun', 'disp', 'wifi'] };
const SAY = { hp: s => ({ PrtSc: 'prt sc', Caps: 'caps lock', Bksp: 'backspace', Ins: 'insert', Del: 'delete' })[s] || s.toLowerCase(), chrome: s => s === 'Bksp' ? 'backspace' : s.toLowerCase(), mac: s => ({ Bksp: 'delete', Caps: 'caps lock' })[s] || s.toLowerCase(), tp: s => ({ Bksp: 'Backspace', Caps: 'CapsLk', Ins: 'Insert', Del: 'Delete' })[s] || s, dell: s => ({ Bksp: 'Backspace', Caps: 'Caps Lock', Ins: 'Insert', Del: 'Delete', PrtSc: 'PrtScr' })[s] || s };

// Клавіша - округлений острівець; у ThinkPad нижній край вигнутий «усмішкою», у старих ThinkPad клавіші стоять впритул.
// px: точність підписів (картці каталогу досить дрібнішої)
export function keyboard(num, look = {}, px = num ? 82 : 96) {
  const { keys: kind = 'dell', cap = '#1b1c1f', ink = '#e4e8ea', ua = ink, wasd = '', line = '', enter = '', arr, pk = 0 } = look, smile = kind === 'tp' || (kind === 'len' && !look.square), tight = kind === 'tp7';
  return once(['kb', num, kind, cap, ink, ua, wasd, line, enter, arr, pk, smile, px].join(), () => {
    const { keys, y0, h: KD } = layout(num, kind, arr, pk), W = KW(num), pos = [], nor = [], uv = [], idx = [], hp = [], hi2 = [];
    const g = tight ? .035 : kind === 'mac' ? .07 : .08, slope = tight ? .12 : .03, hgt = tight ? .13 : kind === 'mac' ? .05 : .08; // щілина, звуження, висота (у кроках клавіш)
    const edge = (x0, x1, z0, z1, ra, rb) => { const p = [], arc = (cx, cz, r, a) => { for (let i = 0; i <= 3; i++) { const t = (a + i / 3) * PI / 2; p.push([cx + r * Math.cos(t), cz + r * Math.sin(t), Math.cos(t), Math.sin(t)]); } }; arc(x1 - rb, z1 - rb, rb, 0); arc(x0 + rb, z1 - rb, rb, 1); arc(x0 + ra, z0 + ra, ra, 2); arc(x1 - ra, z0 + ra, ra, 3); return p; };
    const put = (x, y, z, nx, ny, nz, side) => { pos.push(x, y, z); nor.push(nx, ny, nz); uv.push((side ? side.x + side.w * .5 : x) / W, 1 - (side ? side.y + g * .3 : z) / KD); return pos.length / 3 - 1; };
    for (const k of keys) {
      const x0 = k.x + g, x1 = k.x + k.w - g, z0 = k.y + g, z1 = k.y + k.h - g, s = Math.min(k.w, k.h), ra = .09, rb = smile && s > .6 ? .27 : .09;
      const lo = edge(x0, x1, z0, z1, ra, rb), hi = edge(x0 + slope, x1 - slope, z0 + slope * .6, z1 - slope, ra, rb), n = lo.length;
      const c = put((x0 + x1) / 2, hgt * .94, (z0 + z1) / 2, 0, 1, 0), t0 = c + 1; for (const p of hi) put(p[0], hgt, p[1], -p[2] * .05, 1, -p[3] * .05);
      const b0 = pos.length / 3; for (let i = 0; i < n; i++) { put(lo[i][0], 0, lo[i][1], lo[i][2] * .92, .38, lo[i][3] * .92, k); put(hi[i][0], hgt, hi[i][1], hi[i][2] * .5, .86, hi[i][3] * .5, k); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(c, t0 + j, t0 + i, b0 + i * 2, b0 + i * 2 + 1, b0 + j * 2, b0 + j * 2, b0 + i * 2 + 1, b0 + j * 2 + 1); }
      { const o = .045, q = edge(x0 - o, x1 + o, z0 - o, z1 + o, ra + o, rb + o), b = hp.length / 3; hp.push((x0 + x1) / 2, 0, (z0 + z1) / 2); q.forEach(p => hp.push(p[0], 0, p[1])); for (let i = 0; i < n; i++) hi2.push(b, b + 1 + (i + 1) % n, b + 1 + i); }
    }
    const make = (p, n, u, i) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); q.setIndex(i); return q; };
    const geo = make(pos, nor, uv, idx), cuts = make(hp, hp.map((_, i) => i % 3 === 1 ? 1 : 0), new Array(hp.length / 3 * 2).fill(0), hi2);
    const K = px / 96, say = SAY[kind] || (s => s);
    const map = canvasTex(Math.round(W * px), Math.round(KD * px), (c, w, h) => {
      c.fillStyle = cap; c.fillRect(0, 0, w, h); c.textBaseline = 'alphabetic'; c.lineCap = c.lineJoin = 'round';
      const icon = (s, x, y, r, lw = 1.9) => { c.save(); c.translate(x, y); c.scale(r, r); c.lineWidth = lw * K / r; c.strokeStyle = c.fillStyle; c.beginPath(); ICON[s]?.(c); c.stroke(); c.restore(); };
      for (const k of keys) {
        const x = k.x * px, y = k.y * px, kw = k.w * px, kh = k.h * px, game = 'WASD'.includes(k.s) && k.s, ar = '▲▼◀▶'.includes(k.s) && k.s;
        if (enter && k.s === 'Enter') { c.fillStyle = enter; c.fillRect(x, y, kw, kh); }
        if (wasd && game && !line) { c.fillStyle = wasd; c.fillRect(x, y, kw, kh); }
        if (line && (game || ar)) { c.strokeStyle = line; c.lineWidth = 3.4 * K; c.beginPath(); c.roundRect(x + 13 * K, y + 13 * K, kw - 26 * K, kh - 26 * K, 7 * K); c.stroke(); }
        if (!k.s) continue; c.fillStyle = wasd && game && !line ? '#15171a' : ink; const mid = x + kw / 2;
        if (k.s === 'Win') { const r = 7.5 * K, ox = x + 20 * K, oy = y + 21 * K; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) c.fillRect(ox + a * (r + 1.8 * K), oy + b * (r + 1.8 * K), r, r); continue; }
        if (ICON[k.s]) { icon(k.s, mid, y + kh / 2, (k.s === 'pwr' ? 11 : 12) * K); continue; }
        if (ar) { const r = (kh < 60 * K ? 7 : 9) * K; c.save(); c.translate(mid, y + kh / 2); c.rotate({ '▲': 0, '▶': 1, '▼': 2, '◀': 3 }[k.s] * PI / 2); c.beginPath(); c.moveTo(0, -r); c.lineTo(r, r * .8); c.lineTo(-r, r * .8); c.closePath(); c.fill(); c.restore(); continue; }
        if (/^F\d/.test(k.s)) { const f = FN[kind]?.[k.s.slice(1) - 1]; c.font = `500 ${15 * K}px ${FONT}`; if (kind === 'mac') { if (f) icon(f, mid, y + kh * .42, 9 * K, 1.6); c.textAlign = 'right'; c.font = `500 ${12 * K}px ${FONT}`; c.fillText(k.s, x + kw - 15 * K, y + kh - 15 * K); } else { c.fillText(k.s, x + 14 * K, y + kh * .62); if (f) icon(f, x + kw - 25 * K, y + kh * .52, 8.5 * K, 1.5); } c.textAlign = 'left'; continue; }
        if (k.n) { c.textAlign = 'center'; const long = k.s.length > 1; if (kh < 80 * K) { c.font = `500 ${13 * K}px ${FONT}`; c.fillText(k.s, mid, y + kh * .6); } else { c.font = `500 ${(long ? 16 : 29) * K}px ${FONT}`; c.fillText(k.s, mid, y + kh / 2 + (long ? 6 : 10) * K); } c.textAlign = 'left'; continue; }
        const long = k.s.length > 1; if (kh < 80 * K && kind !== 'tp7' || k.h < .6) { c.font = `500 ${14 * K}px ${FONT}`; c.textAlign = 'center'; c.fillText(say(k.s), mid, y + kh * .61, kw - 20 * K); c.textAlign = 'left'; continue; }
        if (long || k.s === 'fn') { c.font = `500 ${16.5 * K}px ${FONT}`; const t = say(k.s), right = x > 11 * px && kind !== 'tp' && kind !== 'tp7'; c.textAlign = right ? 'right' : 'left'; c.fillText(t, right ? x + kw - 18 * K : x + 18 * K, kind === 'mac' ? y + kh - 20 * K : y + 35 * K, kw - 34 * K); c.textAlign = 'left'; continue; }
        const L = kind === 'chrome' && UA[k.s] ? k.s.toLowerCase() : k.s; c.font = `500 ${29 * K}px ${FONT}`;
        if (UP[k.s]) { c.font = `500 ${22 * K}px ${FONT}`; c.fillText(UP[k.s], x + 20 * K, y + 38 * K); c.fillText(k.s, x + 20 * K, y + kh - 19 * K); continue; }
        c.fillText(L, x + 20 * K, y + 43 * K);
        if (UA[k.s]) { c.fillStyle = wasd && game && !line ? '#15171a' : ua; c.globalAlpha = .8; c.font = `500 ${24 * K}px ${FONT}`; c.textAlign = 'right'; c.fillText(kind === 'chrome' ? UA[k.s].toLowerCase() : UA[k.s], x + kw - 20 * K, y + kh - 21 * K); c.textAlign = 'left'; c.globalAlpha = 1; }
      }
    }, 8);
    return { geo, cuts, mat: new T.MeshStandardMaterial({ map, roughness: tight ? .7 : .6 }), W, D: KD, nub: [6.75, y0 + 3.02] };
  });
}
// стік між G, H і B: ніжка й шорстка шапочка
export const nub = (color, x, y, z) => mesh(once('nub', () => { const q = new T.SphereGeometry(.036, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); q.scale(1, .62, 1); return q; }), std(color, .85), x, y, z, false);
// решітка динаміка: dot отвори, slot риски, zig зигзаг - намальована на прозорій смужці
const holes = (k = 'dot') => once('holes' + k, () => { const t = canvasTex(64, 64, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = c.strokeStyle = '#08090a'; if (k === 'dot') for (const [x, y] of [[16, 16], [48, 48]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); } else if (k === 'slot') { c.beginPath(); c.roundRect(6, 8, 22, 48, 11); c.fill(); c.beginPath(); c.roundRect(38, 8, 22, 48, 11); c.fill(); } else { c.lineWidth = 11; c.lineCap = 'round'; for (const y of [16, 48]) { c.beginPath(); c.moveTo(6, y + 9); c.lineTo(26, y - 9); c.moveTo(38, y - 9); c.lineTo(58, y + 9); c.stroke(); } } }); t.wrapS = t.wrapT = T.RepeatWrapping; return new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, depthWrite: false }); });
const grill = (w, d, k = 'dot') => once(['grill', w, d, k].join(), () => { const q = new T.PlaneGeometry(w, d), u = q.attributes.uv, s = { dot: .04, slot: .055, zig: .075 }[k]; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / s, u.getY(i) * d / (k === 'slot' ? d / Math.max(1, Math.round(d / .1)) : s)); q.rotateX(-Math.PI / 2); return q; });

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
// Те, що спільне для класу корпусу. Усе своє в кожної моделі описано в facts.js і перекриває ці числа.
const S = {
  biz: { r: .07, stick: 1, pad: [1, .56] }, ws: { r: .07, stick: 1, pad: [1, .52] }, slim: { r: .08, stick: 1, pad: [1, .57] },
  alu: { r: .11, metal: .8, rough: .38, stick: 1, pad: [1.06, .62] }, air: { r: .14, metal: .86, rough: .34, stick: 0, pad: [1.22, .8] },
  home: { r: .1, stick: 0, pad: [1.05, .7], num: 1 }, mini: { r: .13, stick: 0, pad: [1, .55] }, game: { r: .1, stick: 0, pad: [1.05, .72], num: 1, rear: .24 },
};
const hexOf = (c, k, to) => { const q = new T.Color(c); if (to) q.lerp(new T.Color(to), k); else q.multiplyScalar(k); return '#' + q.getHexString(); };
// фактура: brush шліфований алюміній, weave вуглеволокно, grain шорсткий пластик. Малюнок множиться на колір деталі
const TEX = {
  brush: [256, [1.4, 5], (c, w) => { for (let y = 0; y < w; y++) { c.fillStyle = `rgba(0,0,0,${Math.random() * .1})`; c.fillRect(0, y, w, 1); } for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * .06})`; c.fillRect(Math.random() * w - 60, Math.random() * w, 60 + Math.random() * 160, 1); } }],
  weave: [64, [52, 34], (c, w) => { const n = 4, q = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (x + y) % 4 < 2, g = a ? c.createLinearGradient(x * q, 0, x * q + q, 0) : c.createLinearGradient(0, y * q, 0, y * q + q); g.addColorStop(0, a ? '#8d9196' : '#4b4e53'); g.addColorStop(.5, a ? '#ffffff' : '#7b7f85'); g.addColorStop(1, a ? '#8d9196' : '#4b4e53'); c.fillStyle = g; c.fillRect(x * q, y * q, q, q); } }],
  grain: [256, [5, 4], (c, w) => { const q = c.getImageData(0, 0, w, w); for (let i = 0; i < q.data.length; i += 4) { const v = 236 + Math.random() * 19; q.data[i] = q.data[i + 1] = q.data[i + 2] = v; } c.putImageData(q, 0, 0); }],
};
const tex = k => once('tex' + k, () => { const [n, r, f] = TEX[k], t = canvasTex(n, n, (c, w) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, w); f(c, w); }, 8); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...r); return t; });
export const skin = (color, rough = .6, metal = 0, k = '') => k ? once(['skin', color, rough, metal, k].join(), () => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map: tex(k) })) : std(color, rough, metal);

// План моделі: усі числа, за якими малюють і цілий ноутбук, і його деталі в майстерні
export function plan(spec, px) {
  const B = S[spec.body] || S.biz, st = { rough: .66, metal: 0, ...B, ...facts(spec.id) }, [W, D, H] = spec.mm.map(x => x / 100), rear = st.rear || 0, num = !!(spec.num || st.num) && !st.nonum;
  const lidT = st.lidT ?? (spec.body === 'air' ? .045 : H > .24 ? .075 : .055), hb = Math.max(H - lidT, .09), dl = D - rear - .015;
  const kb = keyboard(num, st, px), side = st.grill === 'side' ? Math.max(.42, W - 15 * .19 - .1) : .2, pitch = st.pitch || Math.min((W - side) / kb.W, .1905), kw = kb.W * pitch, kd = kb.D * pitch, kx = st.kx || 0, kz = -D / 2 + rear + (st.kt ?? .26) + kd / 2;
  const main = kx - kw / 2 + 7.5 * pitch; // середина основного блоку клавіш
  const tb = st.stick && st.btn !== 0 ? st.btn || 3 : 0, bb = st.low || 0, pz = kz + kd / 2 + (st.gap ?? .07) + (tb ? .115 : 0), room = D / 2 - pz - (bb ? .1 : 0) - .1;
  const pw = Math.min(st.pad[0], W * .47), pd = Math.min(st.pad[1], room), pxx = (num ? main : main) + (st.padx || 0);
  const asp = spec.wide || 16 / 9, di = (spec.scr || 14) * .254, sw = Math.min(W - .09, di * asp / Math.hypot(asp, 1)), sh = Math.min(sw / asp, dl - .17), rest = dl - sh, bt = st.bt ?? Math.max(.07, Math.min(rest * .36, .19));
  const metal = st.metal, light = metal > .3 || new T.Color(st.deck).getHSL({}).l > .4;
  return { spec, st, W, D, H, rear, num, lidT, hb, dl, kb, pitch, kw, kd, kx, kz, main, tb, bb, pz, pw, pd, px: pxx, sw, sh, bt, bl: rest - bt, light,
    deckM: skin(st.deck, st.rough, metal, st.deckTex), baseM: skin(st.base || st.deck, st.base ? .68 : st.rough, st.base ? st.baseMetal || 0 : metal), lidM: skin(st.lid, st.lidRough ?? st.rough, st.lidMetal ?? metal, st.lidTex),
    padM: std(st.padc || (light ? hexOf(st.deck, .93) : hexOf(st.deck, .1, '#6a6d73')), light ? .42 : .46, metal), bezM: std(st.bez || '#101113', st.gloss ? .34 : .6) };
}
const dark = () => std('#0c0d0e', .75), rub = () => std('#0b0c0d', .9), chrome = () => std('#c9ced3', .22, .95);
const oval = (w, h, m, x, y, z, t = .004, r = Math.min(w, h) / 2.05) => mesh(slab(w, h, t, r, .001, 6), m, x, y, z, false);
// напис на корпусі: лише назва лінійки чи моделі нейтральним шрифтом, без логотипів
const word = (t, h, color) => once(['word', t, h, color].join(), () => { const px = 96, k = t.length * .62 + .4, tx = canvasTex(Math.ceil(px * k), px, (c, w, q) => { c.clearRect(0, 0, w, q); c.fillStyle = color; c.font = `600 ${px * .72}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, q * .54, w * .96); if (t === 'ThinkPad') { const L = w / 2 - c.measureText(t).width / 2 + c.measureText('Th').width + c.measureText('i').width / 2; c.fillStyle = '#d3202c'; c.beginPath(); c.arc(L, q * .27, q * .085, 0, 7); c.fill(); } }); return { g: new T.PlaneGeometry(h * k, h), m: new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: .5, depthWrite: false }), w: h * k }; });

// Усе, що видно на верхній панелі: клавіатура окремо, решта - тачпад, кнопки, сканер, динаміки, живлення.
// y0: рівень панелі. Повертає { keys: [...], deck: [...] }
export function dress(p, y0) {
  const { st, W, D, kb, pitch, kw, kd, kx, kz, tb, bb, pw, pd, px, pz, padM, num } = p, keys = [], deck = [], K = o => keys.push(o), A = o => deck.push(o);
  // клавіші: чорна рамка (dark), отвір під кожну клавішу просто в корпусі (cut) або заглибина в колір корпусу (tray)
  const well = st.well || 'dark';
  if (well !== 'cut') K(mesh(slab(kw + .05, kd + .05, .004, .05, .001, 4), well === 'tray' ? std(hexOf(st.deck, .8), .5, st.metal) : std(st.wellc || '#101113', .7), kx, y0 - .0025, kz, false));
  if (well !== 'dark') { const q = mesh(kb.cuts, std(hexOf(st.deck, .22), .8), kx - kw / 2, y0 + .0021, kz - kd / 2, false); q.scale.setScalar(pitch); K(q); }
  const k = mesh(kb.geo, kb.mat, kx - kw / 2, y0 + .001, kz - kd / 2, false); k.scale.setScalar(pitch); K(k);
  if (st.stick) { const x = kx - kw / 2 + kb.nub[0] * pitch, z = kz - kd / 2 + kb.nub[1] * pitch; if (st.ring) K(mesh(once('nubr', () => { const q = new T.TorusGeometry(.031, .006, 8, 22); q.rotateX(PI / 2); return q; }), std(st.ring, .6), x, y0 + .021, z, false)); K(nub(st.nub || '#33363b', x, y0 + .013, z)); }
  if (st.grill === 'side') { const gw = st.gw || Math.min(.2, (W - kw) / 2 - .1); for (const s of [-1, 1]) A(mesh(grill(gw, kd * .94, st.dots), holes(st.dots), s * (kw / 2 + (W - kw) / 4 + .012), y0 + .0012, kz, false)); }
  if (st.grill === 'top') A(mesh(grill(st.gw || kw * .8, st.gd || .1, st.dots), holes(st.dots), st.gx || 0, y0 + .0012, kz - kd / 2 - (st.go || .1), false));
  // кнопки над тачпадом і під ним
  const btn = (n, z, d, up) => { const w = pw / n; for (let i = 0; i < n; i++) { const mid = n === 3 && i === 1, x = px + (i - (n - 1) / 2) * w; A(mesh(slab(w - .008, d, .014, up && st.keys === 'tp' ? .035 : .018, .005, 4), padM, x, y0 - .006 + (mid ? -.001 : 0), z, false));
    if (st.stripe && up && !mid) A(mesh(slab(w - .06, .011, .003, .005, .001, 2), std(st.stripe, .55), x, y0 + .0072, z + d / 2 - .017, false)); if (mid && up && st.keys === 'tp') for (const t of [-1, 0, 1]) A(mesh(once('bdot', () => new T.CylinderGeometry(.006, .006, .003, 8)), std('#7f8690', .5), x + t * .035, y0 + .0085, z, false)); } };
  if (tb) btn(tb, pz - .063, .1, true); if (bb) btn(bb, pz + pd + .052, .085, false);
  A(mesh(slab(pw + .014, pd + .014, .003, (st.pr ?? .035) + .006, .001, 5), std(st.padline || (p.light ? hexOf(st.deck, .45) : '#0b0c0d'), .5, st.padline ? 0 : .2), px, y0 - .0015, pz + pd / 2, false)); A(mesh(slab(pw, pd, .006, st.pr ?? .035, .0015, 5), padM, px, y0 - .0025, pz + pd / 2, false));
  const line = (w, d, x, z, c) => A(mesh(slab(w, d, .001, Math.min(w, d) / 2.1, .0002, 1), c, x, y0 + .0033, z, false));
  if (st.btn === 0 && st.keys === 'tp') { line(.3, .009, px - pw / 2 + .2, pz + .105, std('#b3202f', .6)); line(.3, .009, px + pw / 2 - .2, pz + .105, std('#b3202f', .6)); line(.006, .07, px, pz + pd - .05, dark()); } // тачпад із п'ятьма зонами
  else if (!bb && st.split !== 0 && p.st.keys !== 'mac') line(.005, .06, px, pz + pd - .04, std(hexOf(st.deck, .5), .6));
  // сканер пальця: квадрат, стара смужка, куток тачпада або кнопка живлення
  const fx = px + pw / 2 + .33, fz = pz + pd * .42;
  if (st.fp === 1) { A(oval(.15, .15, std(p.light ? hexOf(st.deck, .6) : '#55595f', .35, .7), fx, y0 - .001, fz, .004, .035)); A(oval(.122, .122, std('#0e0f11', .28), fx, y0 + .0008, fz, .004, .026)); }
  if (st.fp === 'swipe') { A(oval(.2, .1, std('#1a1b1d', .5), fx, y0 - .001, fz, .004, .02)); A(oval(.15, .035, std('#8f959b', .3, .85), fx, y0 + .001, fz, .004, .01)); }
  if (st.fp === 'low') { A(oval(.15, .15, chrome(), W / 2 - .42, y0 - .0015, kz + kd / 2 + .22, .004, .03)); A(oval(.128, .128, std('#15171a', .3), W / 2 - .42, y0 + .0005, kz + kd / 2 + .22, .004, .024)); }
  if (st.fp === 'pad') { A(oval(.14, .14, std(hexOf(st.deck, .72), .4, st.metal), px + pw / 2 - .12, y0 + .0022, pz + .12, .002, .02)); }
  // кнопка живлення: [x від правого краю (від'ємне - від лівого), z від заднього, ширина, глибина, світлодіод]
  if (st.pwr) { const [x, z, w, d, led] = st.pwr, X = x > 0 ? W / 2 - x : -W / 2 - x, Z = -D / 2 + p.rear + z; A(oval(w + .02, d + .02, dark(), X, y0 - .002, Z)); A(oval(w, d, st.pwrc ? std(st.pwrc, .3, .8) : p.light ? std(hexOf(st.deck, .92), .3, st.metal) : padM, X, y0 - .0005, Z)); if (led) A(mesh(once('led', () => new T.CylinderGeometry(.007, .007, .002, 10)), std('#cfeee0', .3), X, y0 + .004, Z, false)); }
  // окремі кнопки над клавіатурою: [x від лівого краю, крок, скільки, ширина, глибина, z, колір останньої]
  if (st.media) { const [x, dx, n, w, d, z, c] = st.media; for (let i = 0; i < n; i++) A(oval(w, d, c && i === n - 1 ? std(c, .45, .2) : padM, -W / 2 + x + i * dx, y0 - .003, -D / 2 + z, .012, Math.min(d / 2.1, .03))); }
  if (st.ledf) for (let i = 0; i < st.ledf; i++) A(oval(.035, .008, std('#dfe9f2', .4), -W / 2 + .3 + i * .1, y0 + .0002, D / 2 - .05, .001));
  if (st.rail) A(mesh(slab(W - .24, st.rail[0], .006, .03, .002, 4), std(st.rail[1], st.rail[2] ?? .35, .3), 0, y0 - .002, kz - kd / 2 - st.rail[0] / 2 - .05, false)); // глянцева або кольорова планка над клавіатурою
  if (st.word) { const q = word(...st.word.slice(0, 3)), o = new T.Mesh(q.g, q.m); o.rotation.x = -PI / 2; o.position.set(W / 2 - .12 - q.w / 2, y0 + .002, st.word[3] ? D / 2 - .1 : kz - kd / 2 - .1); A(o); }
  if (st.tag) { const [t, x, z, h, a, c] = st.tag, q = word(t, h, c), o = new T.Mesh(q.g, q.m); o.rotation.set(-PI / 2, 0, a); o.position.set(W / 2 - x, y0 + .0022, D / 2 - z); A(o); } // напис лінійки на панелі
  return { keys, deck, main: k };
}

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
export const PORT = { c: [.09, .03, '#8b9096'], a: [.132, .055, '#e9eef2'], h: [.15, .05, '#2a2d31'], d: [.08, .05, '#2a2d31'], v: [.17, .08, '#2b5fa8'], r: [.14, .1, '#c9a54a'], j: [.05, .05, '#2a2d31'], p: [.09, .075, '#ffc933'], s: [.24, .026, '#2a2d31'], k: [.55, .016, '#2a2d31'], x: [.6, .07], o: [1.28, .1] };

// де стоять гнізда: { k, t: місце вздовж краю, sgn: -1 лівий бік, 1 правий, 0 задній }
export function spots(p) {
  const { st, W, D, rear } = p, out = [], run = (list, from, to, sgn) => { // розкласти вздовж краю, стиснути, якщо не влазить
    const len = list.reduce((a, k) => a + PORT[k][0], 0), gap = Math.min(.11, (to - from - len) / Math.max(1, list.length - 1)); let t = from;
    for (const k of list) { if (t + PORT[k][0] > to + .02) break; out.push({ k, t: t + PORT[k][0] / 2, sgn }); t += PORT[k][0] + Math.max(.025, gap); }
  };
  const z0 = -D / 2 + rear + st.r + .16; run(st.l, z0, D / 2 - .18, -1); run(st.rt, z0, D / 2 - .18, 1);
  if (st.b.length && /^(t440p|l440|e5440|t430|t420s)$/.test(p.spec.id)) { const n = Math.ceil(st.b.length / 2), e = W / 2 - .12; run([...st.b].slice(0, n), -e, -1.1, 0); run([...st.b].slice(n), 1.1, e, 0); } // посередині заду знімна батарея
  else if (st.b.length) { const len = st.b.reduce((a, k) => a + PORT[k][0] + .13, -.13); run([...st.b].reverse(), -len / 2, len / 2 + .05, 0); }
  return out;
}
// Гнізда й решітки на боках. hb: висота борту
export function sides(p, add, hb = p.hb) {
  const { st, W, D, deckM } = p, unit = once('box1', () => new T.BoxGeometry(1, 1, 1)), steel = std('#a4aab0', .4, .6), rim = std('#6b7076', .5, .3), R = rub(), wedge = st.wedge && hb > .1 ? 1 : 0;
  const box = (w, h2, d2, m, x, y, z) => { const o = mesh(unit, m, x, y, z, false); o.scale.set(w, h2, d2); add(o); return o; };
  const port = (k, t, sgn) => { // t: відстань уздовж краю до середини; sgn -1 лівий бік, 1 правий, 0 задній
    let [w, ph, c] = PORT[k]; ph = Math.min(ph, hb * .66); const y = wedge && sgn ? hb * .55 : hb * .54, put = (a, b2, m, out, dy = 0, dt = 0) => sgn ? box(.012, b2, a, m, sgn * (W / 2 - .003 + out), y + dy, t + dt) : box(a, b2, .012, m, t + dt, y + dy, -D / 2 + .003 - out);
    if (k === 'x') { const n = st.thick || st.game ? 14 : 11; for (let i = 0; i < n; i++) put(w / n * .5, ph, R, 0, 0, (i - (n - 1) / 2) * w / n); return; }
    if (k === 'o') { put(w, ph, deckM, .003); put(w + .012, ph + .012, R, 0); put(.16, .02, std('#4a4d52', .5), .006, -.01, .35); return; }
    if (k === 'j' || k === 'p') { put(w + .026, ph + .026, rim, -.0025); const q = mesh(once('jack' + k, () => { const c2 = new T.CylinderGeometry(PORT[k][0] / 2, PORT[k][0] / 2, .012, 20); c2.rotateZ(PI / 2); return c2; }), R, 0, 0, 0, false); if (sgn) q.position.set(sgn * (W / 2 - .003), y, t); else { q.position.set(t, y, -D / 2 + .003); q.rotation.y = PI / 2; } if (ph < w) q.scale.y = ph / w; add(q); if (k === 'p') put(.02, .02, std(c, .5), .002); return; }
    put(w + .018, ph + .018, 'ahdvr'.includes(k) ? steel : rim, -.0025);
    put(w, ph, R, 0); if (k !== 'k' && k !== 's') put(w * .66, ph * .26, std(c, .5), .0015, k === 'a' ? ph * .16 : 0);
  };
  spots(p).forEach(s => port(s.k, s.t, s.sgn));
}

// Нижня частина корпусу: ванна, порти, решітки, ніжки. add(o) складає деталі куди треба
export function hull(p, add) {
  const { st, W, D, hb, rear, deckM, baseM } = p, R = rub();
  const wedge = st.wedge && hb > .1 ? hb * st.wedge : 0, cut = st.cut ?? .035, cap = Math.min(st.capH ?? .05, hb * .45);
  // дві половини: верхня панель і дно зі скошеними вниз боками, між ними тонкий шов
  if (wedge || st.uni) { add(mesh(slab(W, D, hb, st.r, st.edge ?? .018, 7, wedge), deckM)); }
  else { add(mesh(slab(W, D, hb - cap - .003, st.r, .012, 7, 0, cut), baseM)); add(mesh(slab(W - .012, D - .012, .008, st.r, .002, 5), dark(), 0, hb - cap - .006, 0, false)); add(mesh(slab(W, D, cap, st.r, Math.min(st.edge ?? .014, cap / 2.2), 7), deckM, 0, hb - cap, 0)); }
  if (st.trim) add(mesh(slab(W + .008, D + .008, .01, st.r + .004, .004, 7), std(st.trim, .16, .95), 0, hb - .016, 0, false)); // полірована фаска
  sides(p, add);
  if (st.bump) { const m = std(st.bumpc || '#15161a', .92); add(mesh(slab(W + .035, D + .035, Math.min(.05, hb * .4), st.r + .016, .014, 7), m, 0, hb * .3, 0, false)); } // гумовий бортик шкільних моделей
  const foot = slab(.32, .06, .02, .028, .006, 4); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => add(mesh(foot, R, a * (W / 2 - .34), -.012, b * (D / 2 - .18), false)));
  if (rear) for (const s of [-1, 1]) for (let k = 0; k < 11; k++) add(mesh(once('fin', () => new T.BoxGeometry(.034, .09, .02)), R, s * (W / 2 - .22 - k * .06), hb - .068, -D / 2 - .002, false));
  if (st.tail) add(mesh(slab(W * .52, .02, Math.min(.07, hb * .4), .008, .004, 3), std(st.tail, .5), 0, hb * .22, -D / 2 - .003, false)); // кольорова вставка ззаду
  if (st.vent) for (const s of st.vent === 2 ? [-1, 1] : [0]) for (let k = 0; k < 16; k++) add(mesh(once('fin2', () => new T.BoxGeometry(.03, .05, .02)), R, s * W * .27 + (k - 7.5) * .05, hb - .05, -D / 2 - .001, false));
  if (st.front) for (const s of [-1, 1]) for (let k = 0; k < 12; k++) add(mesh(once('fin3', () => new T.BoxGeometry(.018, .03, .008)), R, s * W * .3 + (k - 5.5) * .034, hb * .5, D / 2 - .001, false)); // динаміки на передньому торці
  if (st.notch2 !== 0) add(mesh(slab(st.scoop || .5, .012, .012, .005, .002, 2), dark(), 0, hb - .012, D / 2 - .004, false)); // виїмка під палець
}

// Кришка: shell - корпус кришки зі знаками й петлями, face - рамка, камера, бортик. Обидві у системі кришки: z від петлі
export function cover(p, shell, face) {
  const { spec, st, W, D, rear, dl, lidT, sw, sh, bt, bl, lidM, bezM } = p, add = shell;
  add(mesh(slab(W, dl, lidT, st.r, Math.min(st.lidEdge ?? .014, lidT / 2.2), 7), lidM, 0, 0, dl / 2));
  if (st.trim) add(mesh(slab(W + .008, dl + .008, .009, st.r + .004, .003, 7), std(st.trim, .16, .95), 0, .004, dl / 2, false));
  // знаки на кришці, у частках ширини й глибини від петлі: ['disc', x, z, d], ['bar', x, z, w, d, колір], ['dot', x, z, колір], ['ridge', x0, z0, x1, z1], ['text', x, z, слово, висота, колір]
  const y = lidT - .0008; for (const [t, x, z, a, b, c] of st.marks || []) {
    const X = x * W / 2, Z = z * dl;
    if (t === 'disc') { add(oval(a, a, std(b || '#b4b9be', .34, .55), X, y, Z, .003)); add(oval(a - .03, a - .03, lidM, X, y + .0012, Z, .003)); }
    if (t === 'bar') add(oval(a, b, std(c || '#8f959b', .3, .8), X, y, Z, .003, Math.min(a, b) / 2.2));
    if (t === 'dot') add(oval(.022, .022, std(a, .4), X, y, Z, .003));
    if (t === 'text') { const q = word(a, b, c), o = new T.Mesh(q.g, q.m); o.rotation.set(-PI / 2, 0, PI + (st.marka ?? 0)); o.position.set(X, y + .003, Z); add(o); } // читається ззаду, коли екран відкрито
    if (t === 'ridge') { const X1 = a * W / 2, Z1 = b * dl, L = Math.hypot(X1 - X, Z1 - Z), o = mesh(slab(L, .02, .012, .008, .005, 3), std(c || st.lid, .4, .1), (X + X1) / 2, y - .003, (Z + Z1) / 2, false); o.rotation.y = -Math.atan2(Z1 - Z, X1 - X); add(o); }
  }
  // петлі
  const steel = std('#a4aab0', .35, .85), blk = std('#1a1b1d', .5, .3), kind = st.hinge || 'drop', hx = st.hx || (kind === 'post' ? .4 : .52), [hr, hl] = { drop: [.04, .4], steel: [.055, .36], bar: [.036, W * .74], flip: [.06, .5], wide: [.045, W * .86], in: [.05, .5], post: [.034, .17] }[kind];
  const hz = once(['hinge', hr, hl].join(), () => { const c = new T.CylinderGeometry(hr, hr, hl, 18); c.rotateZ(PI / 2); return c; }), hm = 'steel flip post'.includes(kind) ? steel : st.hingec ? std(st.hingec, .4, .4) : blk;
  if (kind === 'bar' || kind === 'wide') add(mesh(hz, hm, 0, -.008, .012, false));
  else for (const s of [-1, 1]) { add(mesh(hz, hm, s * (W / 2 - hx), -.005, .014, false)); if ('drop steel post'.includes(kind)) add(mesh(slab(hl * .92, .1, .012, .02, .004, 3), hm, s * (W / 2 - hx), -.012, .055, false)); }
  /* рамка */
  const flat = (w, h, m, x, y2, z, rr) => { const o = new T.Mesh(once(['pl', w, h, rr].join(), () => { const q = new T.ShapeGeometry(rrect(w, h, rr), 5); uvBox(q, w, h); q.rotateX(PI / 2); return q; }), m); o.position.set(x, y2, z); return o; };
  face(p.rim ? p.rim(flat) : flat(W - .02, dl - .02, bezM, 0, -.0012, dl / 2, st.r * .85));
  if (!st.gloss) { const e = .02, m = std('#1b1c1f', .85), bar = (w, d, x, z) => face(mesh(slab(w, d, .006, Math.min(w, d) / 2.1, .002, 3), m, x, -.0065, z, false)); bar(W - .1, e, 0, dl - .03); bar(e, dl - .16, -W / 2 + .03, dl / 2); bar(e, dl - .16, W / 2 - .03, dl / 2); }
  else face(mesh(slab(W - st.r * 2 - .04, .012, .005, .005, .001, 2), std('#1b1c1f', .85), 0, -.005, dl - .014, false));
  if (st.notch) face(flat(.26, .085, bezM, 0, -.0031, bl + sh - .036, .02));
  // камера: лінза в кільці, індикатор, мікрофони, шторка
  const cz = st.notch ? bl + sh - .034 : dl - Math.max(.046, bt / 2), eye = (r, m, x, y2) => face(mesh(once('eye' + r, () => new T.CylinderGeometry(r, r, .003, 18)), m, x, y2, cz, false));
  eye(.019, std('#26292e', .4), 0, -.004); eye(.01, std('#0a1420', .08), 0, -.0055); eye(.004, std('#dfe6ea', .4), .06, -.004); if (!st.notch) [-.3, .3].forEach(x => eye(.005, rub(), x, -.004));
  if (st.shut) { face(mesh(slab(.17, .042, .004, .012, .001, 3), std('#1c1d20', .5), 0, -.0048, cz, false)); face(mesh(slab(.03, .026, .004, .008, .001, 3), std('#3a3d42', .5), -.055, -.0066, cz, false)); face(mesh(once('eyered', () => new T.CylinderGeometry(.008, .008, .003, 12)), std('#0a1420', .1), .035, -.0072, cz, false)); }
  if (st.chin) for (let i = 0; i < st.chin; i++) face(mesh(slab(.035, .02, .003, .008, .001, 3), std('#8fb59c', .5), W * .2 + i * .1, -.004, bl * .5, false)); // індикатори під екраном
  if (st.badge) { const [t, h, x, c] = st.badge, q = word(t || spec.name || '', h, c || '#9aa0a6'), o = new T.Mesh(q.g, q.m); o.rotation.x = PI / 2; o.position.set(x * (W / 2 - .12 - q.w / 2), -.0042, bl * .5); face(o); }
  return flat;
}

// Готовий ноутбук. lod 1 - картка каталогу: ті самі форми, дрібніші підписи клавіш
export function makeLaptop(spec, lod = 0) {
  const p = plan(spec, lod ? 60 : undefined), { st, W, D, H, hb, dl, rear, sw, sh, bl } = p, g = new T.Group(), lid = new T.Group();
  hull(p, o => g.add(o)); const top = dress(p, hb); [...top.keys, ...top.deck].forEach(o => g.add(o));
  lid.position.set(0, hb + .004, -D / 2 + rear + .01); g.add(lid);
  const flat = cover(p, o => lid.add(o), o => lid.add(o)), smat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), screen = flat(sw, sh, smat, 0, -.0026, bl + sh / 2, st.notch ? .03 : .008); lid.add(screen);
  fuse(g, [top.main]); fuse(lid, [screen]);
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
