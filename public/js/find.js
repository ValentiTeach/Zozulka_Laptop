// Поле пошуку з «клавішами» умов і загальний пошук по сайту.
import { h, key, icon, href, go, mem, price, plural, lifeLine, plain, grade } from './ui.js';
import { parse, drop, search, searchText, norm } from './search.js';
import { GUIDE, PARTS, CHECKS, COSTS } from './data/guide.js';
import { JOBS, STEPS } from './data/repair.js';
import { CATS } from './data/topics.js';
import { forum } from './store.js';
import { play } from './audio/sfx.js';

export const EXAMPLES = ['до 10 тисяч для навчання', 'Roblox Studio, 16 ГБ', 'робоча станція', 'T480', 'хромбук'];

// o: {id, value, label, placeholder, button, oninput(q, c), onsubmit(q)}
export function field(o) {
  const inp = h('input', { type: 'search', id: o.id, value: o.value || '', placeholder: o.placeholder || 'Модель, бюджет або задача', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search', 'aria-label': o.label || 'Пошук ноутбука' });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Умови пошуку' });
  const el = h('form', { class: 'find', role: 'search', onsubmit: e => { e.preventDefault(); o.onsubmit?.(inp.value); } }, h('div', { class: 'findbox' }, icon('search', 24), inp, key(o.button || 'Знайти', { kind: 'sun', type: 'submit' })), o.chips === false ? null : chips);
  const draw = () => {
    const c = parse(inp.value), all = [...c.chips, ...c.words.map(w => ({ label: `«${w}»`, src: w, alias: 1 }))];
    chips.replaceChildren(...all.map(x => h('button', { type: 'button', class: 'chip', 'aria-label': `Прибрати умову ${x.label}`, onclick: () => { api.set(drop(inp.value, x)); inp.focus({ preventScroll: true }); } }, x.label, icon('close', 14)))); chips.hidden = !all.length; return c;
  };
  let t = 0; inp.addEventListener('input', () => { const c = draw(); clearTimeout(t); t = setTimeout(() => o.oninput?.(inp.value, c), o.delay ?? 140); });
  const api = { el, input: inp, chips, get value() { return inp.value; }, set(q, quiet) { inp.value = q; const c = draw(); if (!quiet) o.oninput?.(q, c); }, focus() { inp.focus({ preventScroll: true }); } };
  draw(); return api;
}

/* ---------- усе, що можна знайти, крім ноутбуків ---------- */
const flat = b => { const out = []; const walk = x => { if (typeof x === 'string') out.push(x); else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') Object.values(x).forEach(walk); }; walk(b); return plain(out.join(' ')); };
let docs = null;
export const DOCS = () => docs ||= [
  ...GUIDE.map(g => ({ kind: 'Довідник', title: g.title, text: `${g.lead} ${flat((g.body || []).filter(b => b[0] !== 'src').map(b => b.slice(1)))} ${g.widget === 'check' ? flat(CHECKS.map(c => [c.t, c.how])) : ''} ${g.widget === 'cost' ? flat(COSTS.map(c => [c.t, c.d])) : ''}`, lead: plain(g.lead), r: 'guide-' + g.id })),
  ...Object.entries(JOBS).map(([k, j]) => ({ kind: 'Майстерня', title: j.t, text: j.steps.map(x => STEPS[x].t).join(' ') + ' розібрати ремонт', lead: `Розбір у 3D крок за кроком, близько ${j.min} хв`, r: 'parts-fix-' + k })),
  ...Object.entries(PARTS).map(([k, p]) => ({ kind: 'Деталі', title: p.t, text: `${p.what} ${p.test} ${p.swap}`, lead: p.what, r: 'parts-' + k })),
];
let tl = null, td = [];
export const TDOCS = () => { if (tl !== forum.list) { tl = forum.list; td = (tl || []).map(t => ({ kind: 'Форум', title: t.title, text: t.text, lead: t.text.replace(/\s+/g, ' ').slice(0, 110), r: 'topic-' + t.id })); } return td; };
export const findText = (q, n = 5) => searchText(q, [...DOCS(), ...TDOCS()], n);

/* ---------- вікно загального пошуку ---------- */
let dlg = null;
export function openSearch(q = '') {
  if (!dlg) {
    const out = h('div', { class: 'hits', 'aria-live': 'polite' });
    const f = field({ id: 'q-all', label: 'Пошук по всьому сайту', placeholder: 'Ноутбук, поломка, деталь, тема', button: 'Знайти', chips: false, delay: 90, oninput: v => draw(v), onsubmit: v => { const a = out.querySelector('a'); if (norm(v) && a) a.click(); } });
    dlg = h('dialog', { class: 'sheet', 'aria-label': 'Пошук по сайту' }, h('div', { class: 'sheet-in' }, h('div', { class: 'sheet-top' }, f.el, key('Закрити', { icon: 'close', hide: true, onclick: () => dlg.close() })), out));
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('a')) dlg.close(); });
    dlg.addEventListener('keydown', e => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const l = [f.input, ...out.querySelectorAll('a')], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length]?.focus(); });
    dlg.addEventListener('close', () => play('close'));
    document.body.append(dlg);
    const row = (r, title, sub, tag) => h('a', { class: 'hit', href: href(r) }, h('b', null, title), h('span', { class: 'hit-sub' }, sub), tag && h('span', { class: 'hit-tag' }, tag));
    const draw = v => {
      if (!norm(v)) { out.replaceChildren(h('p', { class: 'hint' }, 'Можна писати як у розмові. Наприклад:'), h('div', { class: 'tries' }, [...EXAMPLES, 'не працюють сусідні клавіші', 'термопаста', 'Windows 10'].map(x => key(x, { small: true, onclick: () => f.set(x) })))); return; }
      const { c, hits, near } = search(v), txt = findText(v, 6), list = hits.length ? hits : near.map(n => n.m), sure = hits.length && !(c.words.length && !hits.length);
      const M = (sure || !txt.length) && list.length ? [h('h2', null, hits.length ? 'Ноутбуки' : 'Схожі ноутбуки'), ...list.slice(0, 5).map(m => row('model-' + m.id, m.name, price(m), grade(m))), hits.length > 5 && h('a', { class: 'more', href: href('catalog'), onclick: () => { mem.q = v; mem.filters = {}; } }, `Усі ${hits.length} ${plural(hits.length, 'ноутбук', 'ноутбуки', 'ноутбуків')} у каталозі`)] : [];
      const X = txt.length ? [h('h2', null, 'Поради та обговорення'), ...txt.map(d => row(d.r, d.title, d.lead, d.kind))] : [];
      const textFirst = txt.length && (c.words.length && !c.words.some(w => /\d/.test(w)) && !c.chips.length || !hits.length);
      out.replaceChildren(...(textFirst ? [...X, ...M] : [...M, ...X]).filter(Boolean)); if (!out.childNodes.length) out.append(h('p', { class: 'hint' }, 'Нічого не знайшлося. Спробуйте коротше: модель, бюджет або назву деталі.'), h('div', { class: 'tries' }, key('Запитати на форумі', { small: true, kind: 'sun', href: href('new-topic') })));
    };
    dlg.f = f; dlg.draw = draw;
  }
  if (!dlg.open) { dlg.showModal(); play('open'); } if (q) dlg.f.set(q); else dlg.draw(dlg.f.value); dlg.f.input.focus(); dlg.f.input.select();
}
export { CATS };
