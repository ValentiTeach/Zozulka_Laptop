// Спільні цеглинки сторінок: елементи, 3D-клавіші, картки ноутбуків, порівняння, підказки.
import { MODELS, SRC, TASKS, KINDS } from './data/models.js';
import { risk } from './data/risks.js';
import { life, lifeParts, years, yearsG, num, speed } from './life.js';
export { MODELS, SRC, TASKS, KINDS, risk, life, lifeParts, years, yearsG, num, speed };

export const NB = '\u00a0';
export const byId = id => MODELS.find(m => m.id === id);
export const money = n => Math.round(n).toLocaleString('uk-UA').replace(/\s/g, NB);
export const price = m => `${money(m.p[0])}–${money(m.p[1])}${NB}₴`;
export const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a > 1 && a < 5 && (b < 12 || b > 14) ? few : many; };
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
const ICONS = {
  alert: 'M10 3 18 16.5H2L10 3Zm0 5v4M10 14.2v.1',
  search: 'M9 3a6 6 0 1 0 0 12A6 6 0 0 0 9 3Zm4.4 10.4L18 18', close: 'M5 5l10 10M15 5L5 15', plus: 'M10 4v12M4 10h12', check: 'M4 10.5l4 4 8-9', scale: 'M10 3v14M4 6h12M4 6l-2.2 6h4.4L4 6Zm12 0-2.2 6h4.4L16 6ZM6.5 17h7',
  lid: 'M4 14.5h12M5.5 14.5V6h9v8.5M2.5 17h15', size: 'M3 14h14M3 11.5v5M17 11.5v5M6 5h8v5H6z', sheet: 'M5 3h7l3 3v11H5zM12 3v3h3', turn: 'M16 10a6 6 0 1 1-1.8-4.3M16 3v3.5h-3.5', copy: 'M7 7h9v10H7zM4 13V3h9', sound: 'M3 8v4h3l4 3V5L6 8H3Zm10-1a4 4 0 0 1 0 6M15.3 4.7a7.5 7.5 0 0 1 0 10.6', mute: 'M3 8v4h3l4 3V5L6 8H3Zm10 0 4 4m0-4-4 4',
  up: 'M7 9l3-6c1.6 0 2 1 1.7 2.4L11 8h5l-1.3 8H7zM7 9H4v7h3', catalog: 'M3 5.5h6v4H3zM11 5.5h6v4h-6zM3 12h6v4H3zM11 12h6v4h-6z', parts: 'M3 6l7-3 7 3-7 3-7-3Zm0 4l7 3 7-3M3 14l7 3 7-3', guide: 'M4 4h5a2 2 0 0 1 1 1.5A2 2 0 0 1 11 4h5v11h-5a1.6 1.6 0 0 0-1 1 1.6 1.6 0 0 0-1-1H4z',
  bird: 'M2.5 12.5c3 .5 4-1 5.5-3.5C9.5 6.500 11 5 13.300 5A2.700 2.700 0 0 1 16 7.500l2.200.8-2.200.7c0 3.500-2.500 5.500-6 5.500H6.500zM9 14.500V17M11.500 14.300V17', forum: 'M3 4h11v8H8l-3 3v-3H3zM16 8h1.500v7H16v2.500L13.500 15H10', dots: 'M4 10h.01M10 10h.01M16 10h.01', trash: 'M4 6h12M8 6V4h4v2M6 6l.7 11h6.600L14 6', pin: 'M7 3h6l-1 5 2.500 3h-9L8 8zM10 11v6', link: 'M8 12l4-4M7 9l-2 2a2.800 2.800 0 0 0 4 4l2-2M13 11l2-2a2.800 2.800 0 0 0-4-4L9 7',
};
export function icon(name, size = 20) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ico'); p.setAttribute('d', ICONS[name] || ''); s.append(p); return s;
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
export const scene = m => ({ spec: { id: m.id, body: m.body, mm: m.mm, scr: m.scr, num: m.num, wide: /[×x]\s?(1200|1600|1664|1800)/.test(m.res) ? 1.6 : 16 / 9 }, info: { code: m.code, sub: price(m), line: `${coresShort(m)}, ${os(m)}`, years: m.life, grade: m.g } });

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
  toggle(id) { if (this.has(id)) this.ids = this.ids.filter(x => x !== id); else if (this.ids.length >= MAX) { toast(`Порівняти можна до ${MAX} ноутбуків. Приберіть один унизу екрана.`); return false; } else this.ids = [...this.ids, id]; this.save(); return true; },
  save() { store.set('compare', this.ids); this.subs.forEach(f => f()); },
};
export function compareKey(m, o = {}) {
  const b = key(o.text ?? 'Порівняти', { icon: 'scale', small: o.small, pressed: compare.has(m.id), label: `Порівняти ${m.name}`, hide: o.hide, kind: o.kind, onclick: e => { e.preventDefault(); e.stopPropagation(); compare.toggle(m.id); } });
  const f = () => { if (!b.isConnected && b._seen) { compare.subs.delete(f); return; } b._seen = b.isConnected; press(b, compare.has(m.id)); };
  compare.subs.add(f); return b;
}

/* ---------- коротка підказка знизу ---------- */
let tt = 0;
export function toast(text) { const t = document.getElementById('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3600); }
export async function copy(text, ok = 'Скопійовано') {
  try { await navigator.clipboard.writeText(text); toast(ok); return true; } catch { /* немає дозволу: старий спосіб */ }
  const a = h('textarea', { class: 'vh', readonly: true }); a.value = text; document.body.append(a); a.select(); let done = false; try { done = document.execCommand('copy'); } catch { /* */ } a.remove(); toast(done ? ok : 'Не вдалося скопіювати. Виділіть текст вручну.'); return done;
}

// усе, що сторінка запустила (3D, таймери, підписки), вона сама й зупиняє
export function scope(parent) { const L = [], s = { alive: true, end(f) { s.alive ? L.push(f) : f(); }, close() { if (!s.alive) return; s.alive = false; L.splice(0).reverse().forEach(f => { try { f(); } catch (e) { console.error(e); } }); } }; parent?.end(() => s.close()); return s; }

/* ---------- 3D вмикаємо лише тоді, коли блок наближається до екрана ---------- */
let S3 = null, ok3 = null;
export const load3d = () => S3 ||= import('./3d/scenes.js').then(async m => { try { await Promise.race([Promise.all([document.fonts.load('800 40px Fixel'), document.fonts.load('600 20px Fixel')]), new Promise(r => setTimeout(r, 1500))]); } catch { /* */ } ok3 = m.has3d(); document.documentElement.classList.toggle('no3d', !ok3); return m; }).catch(e => { console.warn(e); ok3 = false; document.documentElement.classList.add('no3d'); return null; });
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
