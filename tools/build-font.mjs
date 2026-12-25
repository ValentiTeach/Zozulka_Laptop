// Складає public/fonts/zozulka-pixel.woff з малюнків у tools/glyphs.txt. Залежностей немає: node tools/build-font.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';
const DIR = import.meta.dirname, PX = 100, EM = 1000, ASC = 900, DESC = -200; // 10 пікселів на кегль: розміри 20, 30, 40... лягають у сітку екрана

const glyphs = [{ on: [], w: 5, ch: [], box: true }], cmap = new Map();
for (const line of readFileSync(join(DIR, 'glyphs.txt'), 'utf8').split(/\r?\n/)) {
  const m = /^(\S+) ([X./]+)(?:([_^])(\d))?$/.exec(line); if (!m || line.startsWith('# ')) { if (line && !line.startsWith('# ')) throw new Error('Не розумію рядок: ' + line); continue; }
  const rows = m[2].split('/'), base = m[3] === '_' ? -m[4] : +(m[4] || 0), on = [];
  rows.forEach((r, i) => [...r].forEach((c, x) => { if (c === 'X') on.push([x, base + rows.length - 1 - i]); }));
  for (const c of m[1]) { if (cmap.has(c.codePointAt(0))) throw new Error('Двічі: ' + c); cmap.set(c.codePointAt(0), glyphs.length); }
  glyphs.push({ on, w: Math.max(...on.map(p => p[0])) + 1 });
}
for (const [c, w] of [[32, 2], [160, 2], [0x202f, 1]]) { cmap.set(c, glyphs.length); glyphs.push({ on: [], w }); }
for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (!x || !y || x === 4 || y === 6) glyphs[0].on.push([x, y]);

// обведення: межі пікселів без внутрішніх швів, зовнішні контури за годинниковою стрілкою
function outline(on) {
  const has = new Set(on.map(String)), E = new Map(), add = (a, b) => { const k = a.join(); E.has(k) ? E.get(k).push(b) : E.set(k, [b]); };
  for (const [x, y] of on) { if (!has.has([x - 1, y] + '')) add([x, y], [x, y + 1]); if (!has.has([x, y + 1] + '')) add([x, y + 1], [x + 1, y + 1]); if (!has.has([x + 1, y] + '')) add([x + 1, y + 1], [x + 1, y]); if (!has.has([x, y - 1] + '')) add([x + 1, y], [x, y]); }
  const out = [];
  while (E.size) {
    const start = E.keys().next().value.split(',').map(Number), loop = [start]; let p = start, d = null;
    do {
      const k = p.join(), L = E.get(k); let i = 0; if (L.length > 1 && d) i = L.findIndex(q => (q[0] - p[0]) * d[1] - (q[1] - p[1]) * d[0] > 0); if (i < 0) i = 0; // на стику кутами повертаємо праворуч: пікселі лишаються окремими
      const q = L.splice(i, 1)[0]; if (!L.length) E.delete(k); d = [q[0] - p[0], q[1] - p[1]]; p = q; loop.push(p);
    } while (p + '' !== start + '');
    loop.pop(); const n = loop.length;
    out.push(loop.filter((c, i) => { const a = loop[(i + n - 1) % n], b = loop[(i + 1) % n]; return (c[0] - a[0]) * (b[1] - c[1]) !== (c[1] - a[1]) * (b[0] - c[0]); }).map(([x, y]) => [x * PX, y * PX]));
  }
  return out;
}

const u16 = v => [(v >> 8) & 255, v & 255], u32 = v => [...u16(v >>> 16), ...u16(v & 65535)], flat = a => Buffer.from(a.flat(9));
const glyf = [], loca = [0], hmtx = []; let at = 0, maxP = 0, maxC = 0, X = 0, Y0 = 0, Y1 = 0;
for (const g of glyphs) {
  const C = outline(g.on); let b = Buffer.alloc(0), xm = 0;
  if (C.length) {
    const P = C.flat(), xs = P.map(p => p[0]), ys = P.map(p => p[1]), ends = []; let n = -1; C.forEach(c => ends.push(n += c.length)); xm = Math.min(...xs);
    const dx = [], dy = []; let px = 0, py = 0; for (const [x, y] of P) { dx.push(u16(x - px)); dy.push(u16(y - py)); px = x; py = y; }
    b = flat([u16(C.length), u16(xm), u16(Math.min(...ys)), u16(Math.max(...xs)), u16(Math.max(...ys)), ends.map(u16), u16(0), P.map(() => 1), dx, dy]);
    if (b.length % 4) b = Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]); maxP = Math.max(maxP, P.length); maxC = Math.max(maxC, C.length); X = Math.max(X, ...xs); Y0 = Math.min(Y0, ...ys); Y1 = Math.max(Y1, ...ys);
  }
  glyf.push(b); loca.push(at += b.length); hmtx.push(u16((g.w + 1) * PX), u16(xm));
}
const N = glyphs.length, codes = [...cmap.keys()].sort((a, b) => a - b), segs = [...codes.map(c => [c, c, (cmap.get(c) - c) & 65535]), [65535, 65535, 1]], sn = segs.length, lg = Math.floor(Math.log2(sn));
const sub = flat([u16(4), u16(16 + sn * 8), u16(0), u16(sn * 2), u16(2 ** lg * 2), u16(lg), u16(sn * 2 - 2 ** lg * 2), segs.map(s => u16(s[1])), u16(0), segs.map(s => u16(s[0])), segs.map(s => u16(s[2])), segs.map(() => u16(0))]);
const names = [[1, 'Zozulka Pixel'], [2, 'Regular'], [3, 'ZozulkaPixel-1'], [4, 'Zozulka Pixel'], [5, 'Version 1.0'], [6, 'ZozulkaPixel-Regular']].map(([i, s]) => [i, Buffer.from(s, 'utf16le').swap16()]); let no = 0;
const T = {
  'OS/2': flat([u16(4), u16(600), u16(400), u16(5), u16(0), u16(650), u16(600), u16(0), u16(75), u16(650), u16(600), u16(0), u16(350), u16(50), u16(300), u16(0), Array(10).fill(0), u32(0x201), u32(0), u32(0), u32(0), [...Buffer.from('ZOZU')], u16(0x40), u16(codes[0]), u16(Math.min(65535, codes.at(-1))), u16(ASC), u16(DESC), u16(0), u16(ASC), u16(-DESC), u32(5), u32(0), u16(500), u16(700), u16(0), u16(32), u16(1)]),
  cmap: Buffer.concat([flat([u16(0), u16(1), u16(3), u16(1), u32(12)]), sub]), glyf: Buffer.concat(glyf),
  head: flat([u32(0x10000), u32(0x10000), u32(0), u32(0x5f0f3cf5), u16(0x000b), u16(EM), u32(0), u32(0), u32(0), u32(0), u16(0), u16(Y0), u16(X), u16(Y1), u16(0), u16(8), u16(2), u16(1), u16(0)]),
  hhea: flat([u32(0x10000), u16(ASC), u16(DESC), u16(0), u16(700), u16(0), u16(0), u16(X), u16(1), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(N)]),
  hmtx: flat(hmtx), loca: flat(loca.map(u32)), maxp: flat([u32(0x10000), u16(N), u16(maxP), u16(maxC), u16(0), u16(0), u16(2), Array(8).fill(u16(0))]),
  name: Buffer.concat([flat([u16(0), u16(names.length), u16(6 + names.length * 12), names.map(([i, s]) => { const r = [u16(3), u16(1), u16(0x409), u16(i), u16(s.length), u16(no)]; no += s.length; return r; })]), ...names.map(n => n[1])]),
  post: flat([u32(0x30000), u32(0), u16(-150), u16(100), u32(0), u32(0), u32(0), u32(0), u32(0)]),
};
const sum = b => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + (((b[i] << 24) | ((b[i + 1] || 0) << 16) | ((b[i + 2] || 0) << 8) | (b[i + 3] || 0)) >>> 0)) >>> 0; return s; };
const pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]), tags = Object.keys(T).sort(), k = tags.length, e2 = Math.floor(Math.log2(k));
// контрольна сума всього шрифту рахується для звичайного sfnt
let off = 12 + k * 16; const dir = [], bodies = []; for (const t of tags) { dir.push([...Buffer.from(t)], u32(sum(T[t])), u32(off), u32(T[t].length)); const p = pad(T[t]); bodies.push(p); off += p.length; }
const sfnt = Buffer.concat([flat([u32(0x10000), u16(k), u16(2 ** e2 * 16), u16(e2), u16(k * 16 - 2 ** e2 * 16), dir]), ...bodies]), sums = Object.fromEntries(tags.map(t => [t, sum(T[t])]));
T.head.writeUInt32BE((0xb1b0afba - sum(sfnt)) >>> 0, 8);
let w = 44 + k * 20; const wd = [], wb = []; for (const t of tags) { const z = deflateSync(T[t], { level: 9 }), c = z.length < T[t].length ? z : T[t]; wd.push([...Buffer.from(t)], u32(w), u32(c.length), u32(T[t].length), u32(sums[t])); const p = pad(c); wb.push(p); w += p.length; }
const woff = Buffer.concat([flat([[...Buffer.from('wOFF')], u32(0x10000), u32(w), u16(k), u16(0), u32(sfnt.length), u16(1), u16(0), Array(5).fill(u32(0)), wd]), ...wb]);
writeFileSync(join(DIR, '../public/fonts/zozulka-pixel.woff'), woff); console.log(`${cmap.size} символів, ${N} гліфів, ${woff.length} байтів`);
