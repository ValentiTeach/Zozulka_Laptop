// Спільні цеглинки сторінок: елементи, 3D-клавіші, картки ноутбуків, порівняння, підказки.
import { MODELS, SRC, TASKS, KINDS } from './data/models.js';
import { inside } from './data/inside.js';
import { plural } from './words.js';
import { risk } from './data/risks.js';
import { iconPath } from './pixel.js';
import { play } from './audio/sfx.js';
import { life, lifeParts, years, yearsG, num, speed } from './life.js';
export { MODELS, SRC, TASKS, KINDS, risk, life, lifeParts, years, yearsG, num, speed };

export const NB = '\u00a0';
export const byId = id => MODELS.find(m => m.id === id);
export const money = n => Math.round(n).toLocaleString('uk-UA').replace(/\s/g, NB);
export const price = m => `${money(m.p[0])}–${money(m.p[1])}${NB}₴`;
export { plural };
export const GRADE = { good: 'Хороший', mid: 'Середній', old: 'Старий' };

/* ---------- елементи. Рядки завжди стають текстом, а не розміткою ---------- */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'disabled' || k === 'required' || k === 'open') el[k] = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(x => x != null && x !== false && x !== '')); return el;
}
export function icon(name, size = 20) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  size = Math.max(10, Math.round(size / 10) * 10); s.setAttribute('viewBox', '0 0 10 10'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ico'); p.setAttribute('d', iconPath(name)); s.append(p); return s;
}

/* ---------- адреси сторінок. На хостингу справжні шляхи (/catalog), у звичайному файлі після # ---------- */
export const PATHS = document.documentElement.dataset.router === 'path';
export const href = r => PATHS ? '/' + r : '#' + r;
export const full = r => PATHS ? location.origin + '/' + r : location.href.split('#')[0] + '#' + r;
export const link = (r, ...kids) => h('a', { href: href(r) }, ...kids);
let goFn = () => {}; export const onGo = f => { goFn = f; }; export const go = (r, o) => goFn(r, o);

/* ---------- 3D-клавіша: темна «спідниця» і верхня площадка, що опускається ---------- */
export function key(text, o = {}) {
  const kids = [o.icon && icon(o.icon), text && h('span', { class: o.hide ? 'vh' : null }, text)].filter(Boolean);
  const p = { class: ['key', o.kind, o.small && 'small', !text || o.hide ? 'sq' : ''].filter(Boolean).join(' '), title: o.title, 'aria-pressed': o.pressed == null ? null : String(!!o.pressed), 'aria-label': o.label, id: o.id };
  return o.href ? h('a', { ...p, href: o.href, target: /^https?:/.test(o.href) ? '_blank' : null, rel: /^https?:/.test(o.href) ? 'noopener' : null, onclick: o.onclick }, h('span', { class: 'cap' }, kids)) : h('button', { ...p, type: o.type || 'button', onclick: o.onclick, disabled: o.disabled }, h('span', { class: 'cap' }, kids));
}
export const press = (el, on) => el.setAttribute('aria-pressed', String(!!on));

export const grade = m => h('span', { class: 'grade ' + m.g }, GRADE[m.g]);
// зарубки: одна риска за кожен рік
export const tally = (n, cls = '') => h('span', { class: 'tally ' + cls, 'aria-hidden': 'true' }, Array.from({ length: Math.max(0, n) }, () => h('i')));
export const lifeLine = m => h('span', { class: 'life' }, tally(m.life), h('span', null, `ще близько ${m.life} ${yearsG(m.life)}`));

export const cores = m => m.ct || `${m.cores[0]} ${plural(m.cores[0], 'ядро', 'ядра', 'ядер')}`;
// коротко для картки й екрана: «4–6 ядер», якщо у версій моделі різні процесори
export const coresShort = m => { if (!m.ct) return cores(m); const t = m.ct.replace(/(?:Ryzen|i)\s*\d/g, '').replace(/\d+ потоків/, '').replace(/чотири/g, '4').replace(/шість/g, '6').match(/\d+/g).map(Number), a = Math.min(...t), b = Math.max(...t); return `${a === b ? b : `${a}–${b}`} ${plural(b, 'ядро', 'ядра', 'ядер')}`; };
export const ram = m => `до ${m.ramMax} ГБ пам’яті`;
export const os = m => m.mac ? 'macOS' : m.chrome ? 'ChromeOS' : m.w11 ? 'Windows 11' : typeof m.gen === 'number' && m.gen < 4 ? 'Linux' : 'Windows 10';
// те, що видно на екрані 3D-моделі
export const scene = m => ({ spec: { id: m.id, name: m.code, body: m.body, mm: m.mm, scr: m.scr, num: m.num, wide: /[×x]\s?(1200|1600|1664|1800)/.test(m.res) ? 1.6 : 16 / 9 }, info: { code: m.code, sub: price(m), line: `${coresShort(m)}, ${os(m)}`, years: m.life, grade: m.g } });

// те саме для майстерні: зовнішність і нутрощі однієї моделі
export const guts = m => ({ spec: scene(m).spec, inside: insides(m), name: m.name, code: m.code });
// cap: скільки ГБ має нова планка, щоб усі разом не перевищили межу моделі
export const insides = m => { const i = inside(m); return { ...i, cap: i.ram && 16 * i.ram <= m.ramMax ? 16 : i.ram && 8 * i.ram <= m.ramMax ? 8 : 4 }; };

/* ---------- пам'ять сторінок: те, що введено, не губиться між сторінками й оновленнями ---------- */
export const mem = { q: '', filters: {}, sort: 'fit', check: {}, cost: {}, cuckoo: {}, draft: {}, replies: {}, forum: {}, budget: 10000 };
const LS = 'zozulka';
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(`${LS}-${k}`)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`${LS}-${k}`, JSON.stringify(v)); } catch { /* приватний режим */ } },
};

/* ---------- порівняння ---------- */
export const MAX = 3;
export const compare = {
  ids: store.get('compare', []).filter(byId).slice(0, MAX), subs: new Set(),
  has(id) { return this.ids.includes(id); },
  toggle(id) { if (this.has(id)) this.ids = this.ids.filter(x => x !== id); else if (this.ids.length >= MAX) { toast(`Порівняти можна до ${MAX} ноутбуків. Приберіть один унизу екрана.`, 'no'); return false; } else this.ids = [...this.ids, id]; this.save(); return true; },
  save() { store.set('compare', this.ids); this.subs.forEach(f => f()); },
};
export function compareKey(m, o = {}) {
  const b = key(o.text ?? 'Порівняти', { icon: 'scale', small: o.small, pressed: compare.has(m.id), label: `Порівняти ${m.name}`, hide: o.hide, kind: o.kind, onclick: e => { e.preventDefault(); e.stopPropagation(); compare.toggle(m.id); } });
  const f = () => { if (!b.isConnected && b._seen) { compare.subs.delete(f); return; } b._seen = b.isConnected; press(b, compare.has(m.id)); };
  compare.subs.add(f); return b;
}

/* ---------- коротка підказка знизу ---------- */
let tt = 0;
export function toast(text, tune = 'note') { play(tune); const t = document.getElementById('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3600); }
export async function copy(text, ok = 'Скопійовано') {
  try { await navigator.clipboard.writeText(text); toast(ok, 'coin'); return true; } catch { /* немає дозволу: старий спосіб */ }
  const a = h('textarea', { class: 'vh', readonly: true }); a.value = text; document.body.append(a); a.select(); let done = false; try { done = document.execCommand('copy'); } catch { /* */ } a.remove(); toast(done ? ok : 'Не вдалося скопіювати. Виділіть текст вручну.'); return done;
}

// усе, що сторінка запустила (3D, таймери, підписки), вона сама й зупиняє
export function scope(parent) { const L = [], s = { alive: true, end(f) { s.alive ? L.push(f) : f(); }, close() { if (!s.alive) return; s.alive = false; L.splice(0).reverse().forEach(f => { try { f(); } catch (e) { console.error(e); } }); } }; parent?.end(() => s.close()); return s; }

/* ---------- 3D вмикаємо лише тоді, коли блок наближається до екрана ---------- */
let S3 = null, ok3 = null;
export const load3d = () => S3 ||= import('./3d/scenes.js').then(async m => { try { await Promise.race([Promise.all([document.fonts.load('800 40px Fixel'), document.fonts.load('600 20px Fixel'), document.fonts.load("40px 'Zozulka Pixel'")]), new Promise(r => setTimeout(r, 1500))]); } catch { /* */ } ok3 = m.has3d(); document.documentElement.classList.toggle('no3d', !ok3); return m; }).catch(e => { console.warn(e); ok3 = false; document.documentElement.classList.add('no3d'); return null; });
export function lazy3d(page, box, make, margin = '260px') {
  let gone = false, end = null;
  const io = new IntersectionObserver(async es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); const m = await load3d(); if (gone) return; if (!m || !ok3) { box.classList.add('flat'); return; } try { const s = make(m); end = () => s?.end?.(); box.classList.add('live'); } catch (e) { console.error(e); box.classList.add('flat'); } }, { rootMargin: margin });
  io.observe(box); page.end(() => { gone = true; io.disconnect(); end?.(); });
}
export const shot = m => h('img', { class: 'still', src: `img/m/${m.id}.webp`, alt: `${m.name}, схематична 3D-модель`, width: 480, height: 360, loading: 'lazy', decoding: 'async', onerror: e => e.target.remove() });

/* ---------- картка ноутбука ---------- */
export function lapCard(page, m, o = {}) {
  const box = h('div', { class: 'shot' }), r = 'model-' + m.id;
  const el = h('article', { class: 'lap ' + m.g }, box,
    h('div', { class: 'tag' },
      o.badge && h('p', { class: 'badge' }, o.badge),
      h('h3', null, h('a', { class: 'cover', href: href(r) }, m.name)),
      h('p', { class: 'price' }, price(m)),
      h('p', { class: 'facts' }, [coresShort(m), `до ${m.ramMax} ГБ`, `${String(m.scr).replace('.', ',')}″`, `${String(m.kg).replace('.', ',')} кг`].join(', ')),
      risk(m) && h('p', { class: 'weak l' + risk(m).lvl }, icon('alert', 17), h('span', null, risk(m).t)),
      h('div', { class: 'foot' }, lifeLine(m), !o.plain && compareKey(m, { small: true, hide: true })),
      o.miss && h('p', { class: 'miss' }, 'Не збігається: ' + o.miss.join(', '))));
  lazy3d(page, box, S => S.card(box, scene(m), { hot: el })); box.append(flatShot(m)); return el;
}
// картинка для пристроїв без WebGL: файл завантажується, лише якщо вона справді потрібна
export function flatShot(m) { const i = shot(m), src = i.getAttribute('src'); i.removeAttribute('src'); const arm = () => { if (document.documentElement.classList.contains('no3d')) i.src = src; else load3d().then(() => { if (!ok3) i.src = src; }); }; new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); arm(); } }, { rootMargin: '300px' }).observe(i); return i; }

/* ---------- мінірозмітка довідника ---------- */
export function rich(text) {
  const out = []; let last = 0; const re = /\*\*(.+?)\*\*|`(.+?)`|\[\[(?:(model|guide):)?([a-z0-9-]+)\|(.+?)\]\]/g;
  for (const m of String(text).matchAll(re)) {
    if (m.index > last) out.push(text.slice(last, m.index)); last = m.index + m[0].length;
    if (m[1]) out.push(h('b', null, rich(m[1]))); else if (m[2]) out.push(h('code', null, m[2])); else out.push(link((m[3] ? m[3] + '-' : '') + m[4], m[5]));
  }
  if (last < text.length) out.push(text.slice(last)); return out;
}
export const plain = t => String(t).replace(/\*\*(.+?)\*\*/g, '$1').replace(/`(.+?)`/g, '$1').replace(/\[\[[^|]+\|(.+?)\]\]/g, '$1');
export function blocks(list) {
  return (list || []).map(([k, v, x]) => {
    if (k === 'p') return h('p', null, rich(v)); if (k === 'h') return h('h3', null, v);
    if (k === 'ul' || k === 'ol') return h(k, null, v.map(t => h('li', null, rich(t))));
    if (k === 'note') return h('p', { class: 'note' }, rich(v));
    if (k === 'cmd') return cmd(v, x);
    if (k === 'src') return h('p', { class: 'src' }, 'Джерела: ', v.flatMap(([t, u], i) => [i ? ', ' : '', h('a', { href: u, target: '_blank', rel: 'noopener' }, t)]));
    if (k === 't') return h('table', { class: 'stack' + (v.head.length === 2 ? ' two' : '') }, h('thead', null, h('tr', null, v.head.map(t => h('th', { scope: 'col' }, t)))), h('tbody', null, v.rows.map(r => h('tr', null, r.map((c, i) => h(i ? 'td' : 'th', { 'data-l': v.head[i], scope: i ? null : 'row' }, h('span', null, rich(c))))))));
    return null;
  });
}
export const cmd = (c, note) => h('span', { class: 'cmd' }, h('code', null, c), h('button', { type: 'button', class: 'mini', 'aria-label': `Скопіювати команду ${c}`, onclick: () => copy(c, 'Команду скопійовано') }, icon('copy', 18)), note && h('span', null, note));

/* ---------- 3D-повзунок ---------- */
export function slider({ id, min, max, step, value, label, oninput, text }) {
  const i = h('input', { type: 'range', id, min, max, step, 'aria-label': label, class: 'slide' }); i.value = value;
  const f = () => { const v = +i.value; i.style.setProperty('--p', (v - min) / (max - min)); if (text) i.setAttribute('aria-valuetext', text(v)); return v; }; f(); i.addEventListener('input', () => oninput(f())); i.set = v => { i.value = v; f(); }; return i;
}
export const ago = iso => { const d = (Date.now() - new Date(iso)) / 864e5; if (!Number.isFinite(d)) return ''; if (d < 1 / 24) return 'щойно'; if (d < 1) { const x = Math.floor(d * 24); return `${x} ${plural(x, 'годину', 'години', 'годин')} тому`; } if (d < 30) { const x = Math.floor(d); return x === 1 ? 'учора' : `${x} ${plural(x, 'день', 'дні', 'днів')} тому`; } return new Date(iso).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }); };
export const seg = (v, n = 5) => h('span', { class: 'seg', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => h('i', { class: i < v ? 'on' : null })));
export const head = (title, lead, ...more) => h('header', { class: 'phead' }, h('h1', { tabindex: -1 }, title), lead && h('p', { class: 'lead' }, lead), ...more);
