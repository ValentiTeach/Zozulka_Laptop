// Каталог: розумний пошук, клавіші-фільтри, сортування.
import { h, key, press, href, link, mem, money, plural, lapCard, slider, MODELS, TASKS, KINDS, icon, go } from '../ui.js';
import { field, findText } from '../find.js';
import { parse, rank } from '../search.js';
import { STOCK } from '../data/stock.js';

const TOP = 55000;
const KEYS = [
  ['g', 'good', 'Хороші', x => x.g === 'good'], ['g', 'mid', 'Середні', x => x.g === 'mid'], ['g', 'old', 'Старі', x => x.g === 'old'],
  ['w11', 1, 'Windows 11', x => !!x.w11], ['r16', 1, '16 ГБ і більше', x => x.ramMax >= 16], ['s2', 1, 'Два слоти пам’яті', x => x.slots >= 2], ['b2', 1, 'Дві батареї', x => /^дві/.test(x.bat)], ['light', 1, 'До 1,5 кг', x => x.kg <= 1.5], ['big', 1, 'Екран 15″', x => x.scr >= 15],
];
const BR = ['Lenovo', 'Dell', 'HP', 'ASUS', 'Acer', 'Apple'];
const SORT = { fit: ['Спершу найкращі', null], price: ['Спершу дешеві', (a, b) => a.p[0] - b.p[0]], exp: ['Спершу дорогі', (a, b) => b.p[1] - a.p[1]], life: ['Прослужать довше', (a, b) => b.life - a.life || a.p[0] - b.p[0]], perf: ['Швидші', (a, b) => b.perf - a.perf], light: ['Легші', (a, b) => a.kg - b.kg], year: ['Новіші', (a, b) => b.y - a.y] };

export default function catalog(page) {
  page.title = 'Каталог'; const F = mem.filters, made = new Map(), grid = h('div', { class: 'laps' }), count = h('h2', { class: 'count', 'aria-live': 'polite' }), extra = h('div', { class: 'extra' }), cnt = h('span', { class: 'n' });
  F.g ||= []; F.b ||= []; if (KINDS[page.arg]) F.kind = page.arg; else if (page.arg === 'all') F.kind = '';
  const card = (m, o) => { let el = made.get(m.id); if (!el) { el = lapCard(page, m); made.set(m.id, el); } el.querySelectorAll('.badge,.miss').forEach(x => x.remove()); if (o.badge) el.querySelector('.tag').prepend(h('p', { class: 'badge' }, o.badge)); if (o.miss) el.querySelector('.tag').append(h('p', { class: 'miss' }, 'Не збігається: ' + o.miss.join(', '))); return el; };
  function run() {
    const c = parse(mem.q); let n = 0;
    if (F.kind) { c.tests.push({ key: 'kind', f: x => x.kind === F.kind, label: 'категорія' }); c.empty = false; }
    if (F.g.length) { n += F.g.length; c.tests.push({ key: 'g', f: x => F.g.includes(x.g), label: 'клас' }); c.empty = false; }
    if (F.b.length) { n += F.b.length; c.tests.push({ key: 'b', f: x => F.b.includes(x.brand), label: 'марка' }); }
    for (const [k, v, t, f] of KEYS) if (k !== 'g' && F[k]) { n++; c.tests.push({ key: k, f, label: t }); }
    if (F.max && F.max < TOP) { n++; c.max = Math.min(c.max, F.max); } if (F.task != null && F.task !== '') { n++; c.tasks = [...new Set([...c.tasks, +F.task])]; }
    if (F.sale) { n++; c.tests.push({ key: 'sale', f: x => STOCK.some(s => s.m === x.id), label: 'у продажу' }); }
    const { hits, near } = rank(c), by = SORT[mem.sort]?.[1]; let L = hits; if (by) L = [...hits].sort(by);
    cnt.textContent = n ? ` ${n}` : ''; reset.hidden = !n && !mem.q;
    if (L.length) { count.textContent = `${L.length} ${plural(L.length, 'ноутбук', 'ноутбуки', 'ноутбуків')}`; grid.replaceChildren(...L.map((m, i) => card(m, { badge: !i && !by && !c.sort && (mem.q || n) && L.length > 1 ? 'Найкраще під запит' : '' }))); }
    else { count.textContent = near.length ? 'Точного збігу немає. Ось найближче' : 'Нічого не знайшлося'; grid.replaceChildren(...near.map(x => card(x.m, { miss: x.miss.map(t => t === 'слово' ? 'назва' : t) }))); }
    const T = mem.q ? findText(mem.q, 3).filter(d => d.kind !== 'Форум' || !L.length) : []; extra.replaceChildren(...(T.length && (!L.length || c.words.length) ? [h('p', null, 'Може, ви шукали пораду: ', T.flatMap((d, i) => [i ? ', ' : '', link(d.r, d.title)]), '.')] : [])); extra.hidden = !extra.childNodes.length;
  }
  const f = field({ id: 'q-cat', value: mem.q, placeholder: 'Модель або бюджет', oninput: q => { mem.q = q; run(); }, onsubmit: q => { mem.q = q; run(); f.input.blur(); count.scrollIntoView({ block: 'start', behavior: 'smooth' }); } });
  const tog = (k, v, t) => { const on = () => k === 'g' || k === 'b' ? F[k].includes(v) : !!F[k], b = key(t, { small: true, pressed: on(), onclick: () => { if (k === 'g' || k === 'b') F[k] = on() ? F[k].filter(x => x !== v) : [...F[k], v]; else F[k] = on() ? 0 : 1; press(b, on()); run(); } }); b._sync = () => press(b, on()); return b; };
  const maxT = h('output', { for: 'f-max' }), show = v => { maxT.textContent = v >= TOP ? 'будь-яка' : `до ${money(v)} ₴`; }, sl = slider({ id: 'f-max', min: 3000, max: TOP, step: 1000, value: F.max || TOP, label: 'Найвища ціна', text: v => v >= TOP ? 'будь-яка ціна' : `до ${v} гривень`, oninput: v => { F.max = v >= TOP ? 0 : v; show(v); run(); } }); show(F.max || TOP);
  const task = h('select', { id: 'f-task', onchange: () => { F.task = task.value; run(); } }, h('option', { value: '' }, 'Для будь-чого'), TASKS.map((t, i) => h('option', { value: String(i) }, t))); task.value = F.task ?? '';
  const sort = h('select', { id: 'f-sort', 'aria-label': 'Порядок', onchange: () => { mem.sort = sort.value; run(); } }, Object.entries(SORT).map(([k, [t]]) => h('option', { value: k }, t))); sort.value = mem.sort;
  const tabs = [['', 'Усі'], ...Object.entries(KINDS).map(([k, c]) => [k, c.t])].map(([k, t]) => [key(`${t}, ${k ? MODELS.filter(m => m.kind === k).length : MODELS.length}`, { pressed: (F.kind || '') === k, onclick: () => go('catalog-' + (k || 'all'), { replace: true }) }), k]);
  const tab = () => tabs.forEach(([b, k]) => press(b, (F.kind || '') === k));
  page.update = a => { if (KINDS[a] || a === 'all') F.kind = a === 'all' ? '' : a; tab(); run(); return true; };
  const togs = [...KEYS.map(([k, v, t]) => tog(k, v, t)), ...(STOCK.length ? [tog('sale', 1, 'У продажу')] : [])], brs = BR.map(b => tog('b', b, b));
  const reset = key('Скинути все', { small: true, icon: 'close', onclick: () => { for (const k of Object.keys(F)) delete F[k]; F.g = []; F.b = []; mem.q = ''; f.set('', true); sl.set(TOP); show(TOP); task.value = ''; F.kind = ''; tab(); [...togs, ...brs].forEach(b => b._sync()); run(); } });
  const det = h('details', { class: 'filters', open: matchMedia('(min-width:760px)').matches }, h('summary', null, h('span', null, 'Фільтри', cnt)), h('div', { class: 'frow' }, togs), h('div', { class: 'frow' }, brs), h('div', { class: 'frow pair' }, h('label', { class: 'fl', for: 'f-max' }, h('span', null, 'Ціна ', maxT), sl), h('label', { class: 'fl', for: 'f-task' }, h('span', null, 'Для чого'), task)));
  run();
  return h('section', { class: 'band' }, h('div', { class: 'in' }, h('header', { class: 'phead' }, h('h1', { tabindex: -1 }, 'Каталог')), h('div', { class: 'tabs', role: 'group', 'aria-label': 'Категорії' }, tabs.map(t => t[0])), f.el, det, h('div', { class: 'cbar' }, count, h('div', { class: 'row' }, reset, sort)), extra, grid, h('p', { class: 'hint wide' }, 'Не знайшли свою модель? ', link('new-topic', 'Напишіть на форумі'), ', і ми підкажемо найближчу.')));
}
export { icon, href, MODELS };
