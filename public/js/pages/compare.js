// Порівняння: ноутбуки стоять поруч в однаковому масштабі, у таблиці виділено кращі значення.
import { h, key, href, go, byId, price, scene, tally, years, cores, os, seg, TASKS, MODELS, lazy3d, compare, MAX, link, press, flatShot, copy, full, speed, KINDS, risk } from '../ui.js';

const ROWS = [
  ['Ціна', price, m => -(m.p[0] + m.p[1])], ['Ще прослужить', m => [tally(m.life), ` ${m.life} ${years(m.life)}`], m => m.life], ['Швидкість', speed, m => m.perf], ['Процесор', m => m.cpu], ['Ядра', cores, m => m.cores[0]],
  ['Категорія', m => KINDS[m.kind].t], ['Слабке місце', m => risk(m)?.t || ''], ['Система', os], ['Пам’ять', m => m.ram], ['Найбільше пам’яті', m => `${m.ramMax} ГБ`, m => m.ramMax], ['Диск', m => m.disk], ['Екран', m => `${String(m.scr).replace('.', ',')}″, ${m.res}`], ['Графіка', m => m.gpu], ['Батарея', m => m.bat],
  ['Вага', m => `${String(m.kg).replace('.', ',')} кг`, m => -m.kg], ['Розміри', m => `${m.mm.join(' × ')} мм`], ['Ремонт', m => ['усе розпаяно', 'частина розпаяна', 'міняється все'][m.fix], m => m.fix], ['Рік', m => String(m.y), m => m.y],
  ...TASKS.map((t, i) => [t, m => seg(m.t[i]), m => m.t[i], m => m.t[i]]),
];
export default function versus(page) {
  page.title = 'Порівняння'; const L = [...new Set((page.arg || compare.ids.join('-')).split('-'))].map(byId).filter(Boolean).slice(0, MAX), set = ids => go('compare' + (ids.length ? '-' + ids.join('-') : ''), { replace: true });
  if (L.length) { compare.ids = L.map(m => m.id); compare.save(); }
  const add = h('select', { id: 'cmp-add', 'aria-label': 'Додати ноутбук до порівняння', onchange: () => { if (add.value) set([...L.map(m => m.id), add.value]); } }, h('option', { value: '' }, L.length ? 'Додати ще один' : 'Виберіть ноутбук'), [...new Set(MODELS.map(m => m.brand))].map(b => h('optgroup', { label: b }, MODELS.filter(m => m.brand === b && !L.includes(m)).map(m => h('option', { value: m.id }, m.name)))));
  const top = h('header', { class: 'phead' }, h('h1', { tabindex: -1 }, 'Порівняння'), h('p', { class: 'lead' }, L.length > 1 ? 'Ноутбуки стоять в одному масштабі. Кращі значення виділено.' : 'Виберіть від двох до трьох моделей.'));
  if (!L.length) return h('section', { class: 'band' }, h('div', { class: 'in' }, top, h('div', { class: 'row' }, add, key('До каталогу', { kind: 'sun', href: href('catalog') })), h('h2', null, 'Часто порівнюють'), h('div', { class: 'row' }, [['t480', 'l5400', '840g6'], ['l5420', 't14g1a', '845g7'], ['mbam1', 't14g2', 'hp255'], ['legion5', 'tuf15', 'nitro5'], ['p52', 'p53', 'p7540'], ['cb3100', 'cb11g8', 'l300e']].map(a => key(a.map(i => byId(i).code).join(', '), { href: href('compare-' + a.join('-')) })))));
  const box = h('div', { class: 'lineup' }); if (L.length > 1) lazy3d(page, box, S => S.lineup(box, L.map(scene))); box.append(...L.map(flatShot)); let diff = false;
  const body = h('div', { class: 'vs', style: `--n:${L.length}` }), draw = () => body.replaceChildren(h('div', { class: 'vs-h' }, L.map(m => h('div', null, link('model-' + m.id, m.name), h('button', { type: 'button', class: 'mini', 'aria-label': `Прибрати ${m.name}`, onclick: () => { compare.ids = L.filter(x => x !== m).map(x => x.id); compare.save(); set(compare.ids); } }, '×')))), ...ROWS.map(([t, f, v, txt]) => {
    const vals = L.map(f), key1 = L.map(m => txt ? txt(m) : v ? v(m) : f(m)), same = L.length > 1 && key1.every(x => String(x) === String(key1[0])); if (diff && same) return null; const best = v && L.length > 1 && !same ? Math.max(...L.map(v)) : null;
    return h('div', { class: 'vs-r' }, h('div', { class: 'vs-t' }, t), L.map((m, i) => h('div', { class: 'vs-c' + (best !== null && v(m) === best ? ' best' : '') }, vals[i], best !== null && v(m) === best && h('span', { class: 'vh' }, ', найкраще'))));
  }).filter(Boolean));
  const d = key('Лише відмінності', { small: true, pressed: false, onclick: () => { diff = !diff; press(d, diff); draw(); } }); draw();
  return h('section', { class: 'band' }, h('div', { class: 'in' }, top, L.length > 1 && box, h('div', { class: 'row tools' }, L.length < MAX && add, L.length > 1 && d, L.length > 1 && key('Посилання', { small: true, icon: 'link', onclick: () => copy(full('compare-' + L.map(m => m.id).join('-')), 'Посилання скопійовано') })), h('div', { class: 'paper flush' }, body)));
}
