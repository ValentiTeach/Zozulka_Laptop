// Сторінка моделі: 3D-перегляд, оцінка, для чого підійде, що перевірити.
import { h, key, mem, icon, press, href, link, byId, price, SRC, TASKS, MODELS, scene, grade, tally, lifeParts, years, num, cores, os, seg, lapCard, lazy3d, compareKey, flatShot, rich, plural, speed, KINDS, risk } from '../ui.js';
import { forSale, sale } from './home.js';
import { row } from './forum.js';
import { forum } from '../store.js';

const WORD = ['не потягне', 'ледве', 'терпимо', 'нормально', 'добре', 'чудово'];
const near = m => MODELS.filter(x => x !== m && x.g !== 'old').map(x => ({ x, d: Math.abs(Math.log((x.p[0] + x.p[1]) / (m.p[0] + m.p[1]))) * 4 + Math.abs(x.scr - m.scr) * .5 + (x.body === 'game') * (m.body !== 'game') * 3 + (!!x.mac !== !!m.mac) * 1.2 - x.life * .12 + (x.kind !== m.kind) * 2.5 })).sort((a, b) => a.d - b.d).slice(0, 3).map(o => o.x);

export function viewerBox(page, m) {
  const box = h('div', { class: 'viewer' }), flat = flatShot(m); let v = null; box.append(flat);
  const T = (t, ic, f) => { const b = key(t, { small: true, icon: ic, kind: 'dark', pressed: false, onclick: () => { const on = b.getAttribute('aria-pressed') !== 'true'; press(b, on); f(on); } }); return b; };
  const shut = T('Закрити', 'lid', on => v?.lid(!on)), dims = T('Розміри', 'size', on => v?.dims(on)), a4 = T('Аркуш A4', 'sheet', on => v?.sheet(on));
  const face = [['front', 'Спереду'], ['side', 'Збоку'], ['top', 'Зверху'], ['back', 'Ззаду']].map(([k, t]) => key(t, { small: true, kind: 'dark', onclick: () => v?.face(k) }));
  const ctl = h('div', { class: 'vctl' }, h('div', { class: 'frow' }, shut, dims, a4), h('div', { class: 'frow' }, face));
  lazy3d(page, box, S => (v = S.viewer(box, scene(m)))); return h('div', { class: 'vwrap' }, box, ctl);
}

export default function model(page) {
  const m = byId(page.arg); if (!m) return null; page.title = m.name;
  const parts = lifeParts(m), sum = parts.reduce((s, p) => s + p.v, 0), S = SRC[m.src], olx = `https://www.olx.ua/uk/elektronika/noutbuki-i-aksesuary/noutbuki/q-${m.olx}/`;
  const words = encodeURIComponent(m.olx.replace(/-/g, ' ')), R = risk(m);
  const li = (L, ic) => h('ul', { class: 'marks' }, L.map(t => h('li', null, icon(ic, 18), h('span', null, rich(t)))));
  const spec = [['Категорія', KINDS[m.kind].t], ['Процесор', m.cpu], ['Ядра', m.ct || `${cores(m)}, ${m.cores[1]} ${plural(m.cores[1], 'потік', 'потоки', 'потоків')}`], ['Швидкість', speed(m)], ['Графіка', m.gpu], ['Пам’ять', m.ram], ['Максимум', `${m.ramMax} ГБ`], ['Диск', m.disk], ['Екран', `${String(m.scr).replace('.', ',')}″, ${m.res}`], ['Батарея', m.bat], ['Система', m.mac ? 'macOS' : m.chrome ? `ChromeOS, оновлення до ${m.chrome}` : m.w11 ? 'Windows 11 офіційно' : `${os(m)}, без офіційної Windows 11`], ['Розміри', `${m.mm.join(' × ')} мм`], ['Вага', `${String(m.kg).replace('.', ',')} кг`], ['Рік', String(m.y)]];
  const talks = h('div', { class: 'topics' }), wrap = h('section', { class: 'band' }, h('div', { class: 'in' }, h('h2', null, 'На форумі'), talks, h('p', { class: 'row' }, key('Обговорити цю модель', { icon: 'forum', href: href('new-topic-' + m.id) }))));
  page.end(forum.sub(() => { const L = (forum.list || []).filter(t => t.model === m.id || t.title.includes(m.code)).slice(0, 4); talks.replaceChildren(...(L.length ? L.map(t => row(t)) : [h('p', { class: 'hint' }, 'Про цю модель ще не писали. Станьте першими.')])); }));
  const mine = forSale(m); (mem.shop ||= {}).model = m.id; // майстерня одразу знатиме, про який ноутбук ідеться
  return h('div', null,
    h('section', { class: 'band top' }, h('div', { class: 'in mhead' }, viewerBox(page, m), h('div', { class: 'mtext' },
      h('p', { class: 'crumb' }, link('catalog-all', 'Каталог'), ' / ', link('catalog-' + m.kind, KINDS[m.kind].t)), h('h1', { tabindex: -1 }, m.name), h('p', { class: 'lead' }, m.say),
      h('div', { class: 'mprice' }, h('span', { class: 'big' }, price(m)), grade(m)), h('p', { class: 'src' }, `Ціна: ${S.t}`),
      h('div', { class: 'row' }, m.isNew ? key('Rozetka', { kind: 'sun', icon: 'search', href: 'https://rozetka.com.ua/ua/search/?text=' + words }) : key('OLX', { kind: 'sun', icon: 'search', href: olx }), key('Prom', { kind: 'sun', icon: 'search', href: 'https://prom.ua/ua/search?search_term=' + words }), compareKey(m)),
      m.isNew && h('p', { class: 'hint' }, 'Новий: шукайте в магазинах, ціни там міняються щотижня.')))),
    mine.length > 0 && h('section', { class: 'band' }, h('div', { class: 'in' }, h('h2', null, 'Зараз у продажу'), h('div', { class: 'sales' }, mine.map(s => sale(s, m))))),
    m.photos?.length > 0 && h('section', { class: 'band' }, h('div', { class: 'in photos' }, m.photos.map((p, i) => h('img', { src: p, alt: `${m.name}, фото ${i + 1}`, loading: 'lazy' })))),
    R && h('section', { class: 'band' }, h('div', { class: 'in' }, h('div', { class: 'paper risk l' + R.lvl }, h('h2', null, icon('alert', 28), `Слабке місце: ${R.t[0].toLowerCase() === R.t[0] || /^(Windows|USB|TN|Ryzen)/.test(R.t) ? R.t : R.t[0].toLowerCase() + R.t.slice(1)}`), h('p', null, R.d), h('p', null, h('b', null, 'Що робити. '), R.fix), h('p', { class: 'src' }, R.src && ['Джерело: ', R.src.map(([t, u]) => h('a', { href: u, target: '_blank', rel: 'noopener' }, t)), '. '], link('guide-weak-spots', 'Слабкі місця всіх марок'))))),
    h('section', { class: 'band' }, h('div', { class: 'in duo' },
      h('div', { class: 'paper' }, h('h2', null, `Зозулька накувала ${m.life} ${years(m.life)}`), tally(m.life, 'xl'), h('table', { class: 'sum-t' }, h('tbody', null, parts.map(p => h('tr', null, h('th', { scope: 'row' }, p.k), h('td', null, p.d), h('td', { class: 'num' }, (p.v > 0 ? '+' : p.v < 0 ? '−' : '') + num(Math.abs(p.v)))))), h('tfoot', null, h('tr', null, h('th', { scope: 'row' }, 'Разом'), h('td', null, Math.abs(sum - m.life) > .01 ? 'округлено' : ''), h('td', { class: 'num' }, String(m.life))))), h('p', { class: 'soft' }, 'Це формула, а не гарантія. ', link('cuckoo-' + m.id, 'Порахувати для свого екземпляра'), '.')),
      h('div', { class: 'paper' }, h('h2', null, 'Для чого підійде'), h('table', { class: 'fit-t' }, h('tbody', null, TASKS.map((t, i) => h('tr', null, h('th', { scope: 'row' }, t), h('td', null, seg(m.t[i])), h('td', null, WORD[m.t[i]])))))))),
    h('section', { class: 'band' }, h('div', { class: 'in duo' },
      h('div', { class: 'paper' }, h('h2', null, 'За що люблять'), li(m.plus, 'plus'), h('h2', null, 'З чим миритися'), li(m.minus, 'close')),
      h('div', { class: 'paper' }, h('h2', null, 'Перевірте саме в цій моделі'), li(m.check, 'check'), h('p', null, link('guide-check', 'Повний огляд за 15 хвилин')), h('h2', null, 'Що покращити'), h('p', null, rich(m.up)), h('p', null, link('parts-on-' + m.id, `Розібрати ${m.code} у 3D`))))),
    h('section', { class: 'band' }, h('div', { class: 'in' }, h('h2', null, 'Характеристики'), h('dl', { class: 'spec paper' }, spec.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))))),
    h('section', { class: 'band' }, h('div', { class: 'in' }, h('h2', null, 'Схожі за ціною'), h('div', { class: 'laps three' }, near(m).map(x => lapCard(page, x))))), wrap);
}
