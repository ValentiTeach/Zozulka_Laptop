// Головна: розумний пошук, ноутбук із зозулею, добір за бюджетом, розбір, новини, форум.
import { h, key, icon, href, link, go, mem, money, price, plural, years, yearsG, scene, guts, byId, lapCard, lazy3d, load3d, slider, scope, MODELS, KINDS, tally, cores, os } from '../ui.js';
import { field, EXAMPLES } from '../find.js';
import { search, rank } from '../search.js';
import { latest } from './forum.js';
import { STOCK } from '../data/stock.js';
import { sound as snd, subs } from '../audio/engine.js';
import { setSfx } from '../audio/sfx.js';

export default function home(page) {
  return h('div', null, hero(page), kinds(), STOCK.length > 0 && selling(page), budget(page), teardown(page), news(), latest(page));
}

/* ---------- перший екран ---------- */
export function soundKey(page) {
  const b = key('Звуки', { icon: 'sound', hide: true, small: true, kind: 'dark', pressed: snd.sfx, label: 'Звукові ефекти', onclick: () => setSfx(!snd.sfx) });
  const f = () => { b.setAttribute('aria-pressed', String(snd.sfx)); b.firstChild.replaceChildren(icon(snd.sfx ? 'sound' : 'mute')); }; f(); subs.add(f); page.end(() => subs.delete(f)); return b;
}

function hero(page) {
  let cur = byId('l5420'), sc = null, timer = 0;
  const stage = h('div', { class: 'stage', 'aria-hidden': 'true' }), found = h('p', { class: 'found', 'aria-live': 'polite' }), cry = h('div', { class: 'cry', hidden: true }), ctl = h('div', { class: 'perch-ctl' });
  const call = key('Кувати', { icon: 'bird', small: true, onclick: () => sing() });
  ctl.append(call, soundKey(page));
  const say = (m, n, tail) => found.replaceChildren(h('b', null, n), ' ', tail || '', link('model-' + m.id, m.name), `, ${price(m)}. `, h('span', { class: 'nowrap' }, `Ще близько ${m.life} ${yearsG(m.life)}.`));
  function run(q) {
    mem.q = q; const { c, hits, near } = search(q);
    if (c.empty) { cur = byId('l5420'); found.replaceChildren(h('b', null, 'Вибір редакції:'), ' ', link('model-l5420', cur.name), `, ${price(cur)}`); }
    else if (hits.length) { cur = hits[0]; say(cur, `${hits.length} ${plural(hits.length, 'ноутбук', 'ноутбуки', 'ноутбуків')}.`, 'Перший: '); }
    else if (near.length) { cur = near[0].m; say(cur, 'Точного збігу немає.', 'Найближче: '); }
    else { found.replaceChildren(h('b', null, 'Такого в каталозі немає.'), ' Спробуйте модель або бюджет, а якщо не вийде, ', link('new-topic', 'запитайте на форумі'), '.'); return; }
    sc?.set(scene(cur)); stop();
  }
  function stop() { clearTimeout(timer); sc?.stop(); cry.hidden = true; }
  function sing() {
    if (!sc) { found.replaceChildren(h('b', null, `${cur.life} ${years(cur.life)}.`), ' Стільки зозулька дає ', link('model-' + cur.id, cur.name), '.'); return; }
    clearTimeout(timer); sc.stop(); const at = () => { const [x, y] = sc.birdAt(); cry.style.transform = `translate(${x}px,${y}px)`; };
    sc.call(cur.life, i => { at(); cry.hidden = false; cry.replaceChildren(h('b', null, String(i))); cry.classList.remove('pop'); void cry.offsetWidth; cry.classList.add('pop'); }, () => { cry.replaceChildren(h('b', null, String(cur.life)), h('span', null, years(cur.life))); timer = setTimeout(() => { cry.hidden = true; }, 5200); });
  }
  lazy3d(page, stage, m => { sc = m.perch(stage, { center: () => innerWidth < 940, onpick: k => (k === 'bird' ? sing() : go('model-' + cur.id)) }); sc.set(scene(cur)); stage.classList.add('live'); return sc; });
  page.end(() => clearTimeout(timer));
  const f = field({ id: 'q-home', value: mem.q, placeholder: 'до 10 тисяч для навчання', oninput: run, onsubmit: q => { mem.q = q; mem.filters = {}; go('catalog'); } });
  run(mem.q);
  const im = h('img', { class: 'hero-still', alt: '', width: 1200, height: 800 }); load3d().then(m => { if (!m || !m.has3d()) im.src = 'img/hero.webp'; });
  stage.append(im);
  return h('section', { class: 'hero' }, h('div', { class: 'in' }, h('div', { class: 'hero-text' },
    h('h1', { tabindex: -1 }, 'Зозулько, скільки років йому ще працювати?'),
    h('p', { class: 'lead' }, `${MODELS.length} ${plural(MODELS.length, 'ноутбук', 'ноутбуки', 'ноутбуків')} у 3D, хороші й середні, здебільшого б/в: ціни, слабкі місця й оцінка, на скільки їх ще вистачить.`),
    f.el, h('div', { class: 'tries' }, EXAMPLES.map(x => key(x, { small: true, kind: 'dark', onclick: () => f.set(x) }))), found)), h('div', { class: 'stage-w' }, stage, cry, ctl));
}

/* ---------- чотири категорії ---------- */
const kinds = () => h('section', { class: 'band' }, h('div', { class: 'in' }, h('h2', null, 'Для чого потрібен ноутбук?'), h('div', { class: 'kinds' }, Object.entries(KINDS).map(([k, c]) => { const L = MODELS.filter(m => m.kind === k); return h('a', { class: 'kind', href: href('catalog-' + k) }, h('b', null, c.t), h('span', null, c.d), h('span', { class: 'kn' }, `${L.length} ${plural(L.length, 'модель', 'моделі', 'моделей')} від ${money(Math.min(...L.map(m => m.p[0])))}\u00a0₴`)); }))));

/* ---------- ваші ноутбуки у продажу (data/stock.js) ---------- */
export const forSale = m => STOCK.filter(s => s.m === m.id);
export function sale(s, m = byId(s.m)) {
  return h('div', { class: 'sale' }, s.photos?.length > 0 && h('div', { class: 'photos' }, s.photos.map((p, i) => h('img', { src: p, alt: `${m.name}, фото ${i + 1}`, loading: 'lazy' }))), h('div', null, h('h3', null, link('model-' + m.id, m.name)), h('p', { class: 'price' }, `${money(s.price)} ₴`), h('p', null, s.state), s.note && h('p', { class: 'soft' }, s.note), /^https:\/\//.test(s.link || '') && key('Купити', { kind: 'sun', small: true, href: s.link })));
}
const selling = () => h('section', { class: 'band' }, h('div', { class: 'in' }, h('h2', null, 'Зараз у продажу'), h('div', { class: 'sales' }, STOCK.filter(s => byId(s.m)).map(s => sale(s)))));

/* ---------- добір за бюджетом ---------- */
export function picks(max) {
  const base = { tests: [], tasks: [], boosts: [], words: [], chips: [], min: 0, max, sort: '', ram: 0 }, all = rank(base).hits.filter(m => m.p[0] <= max * 1.001 && !m.hot && m.kind !== 'mini'), pool = all.filter(m => m.g !== 'old'), L = pool.length ? pool : all; if (!L.length) return [];
  const out = [[L[0], 'Радимо']], free = () => L.filter(m => !out.some(o => o[0] === m) && m.p[0] + (m.p[1] - m.p[0]) * .25 <= max), add = (f, t) => { const x = free().sort(f)[0]; if (x) out.push([x, t]); };
  add((a, b) => b.perf - a.perf || b.life - a.life, 'Найшвидший'); add((a, b) => (a.kg - b.kg) - (a.life - b.life) * .06, 'Легкий'); return out;
}
function budget(page) {
  const sum = h('output', { class: 'sum', for: 'budget' }), grid = h('div', { class: 'laps three' }), note = h('p', { class: 'hint' }), live = new Map(); let t = 0;
  const all = key('До каталогу', { href: href('catalog'), kind: 'sun', onclick: () => { mem.q = ''; mem.filters = { max: mem.budget }; mem.sort = 'fit'; } });
  const fill = () => {
    const L = picks(mem.budget), keep = new Set(L.map(([m]) => m.id)); live.forEach((c, id) => { if (!keep.has(id)) { c.s.close(); live.delete(id); } });
    grid.replaceChildren(...L.map(([m, b]) => { let c = live.get(m.id); if (!c) { const s = scope(page); c = { s, el: lapCard(s, m, { badge: b }) }; live.set(m.id, c); } c.el.querySelector('.badge').textContent = b; return c.el; }));
    const n = MODELS.filter(m => m.p[0] <= mem.budget).length; all.firstChild.replaceChildren(n ? `Показати всі ${n} до ${money(mem.budget)} ₴` : 'До каталогу');
    note.textContent = mem.budget < 4000 ? 'За такі гроші є хромбуки для браузера й машини 2011–2012 років для Linux чи ремонту.' : mem.budget < 6500 ? 'Два ядра без офіційної Windows 11. Доклавши до 6 500 ₴, отримаєте чотири.' : mem.budget < 18000 ? 'Найвигідніша зона: бізнес-ноутбуки 2018–2021 років із чотирма чи шістьма ядрами.' : mem.budget < 33000 ? 'Тут уже можна порівнювати б/в із новими.' : 'Вистачить на ігровий ноутбук з окремою відеокартою.';
  };
  const set = v => { mem.budget = v; sum.textContent = `${money(v)} ₴`; clearTimeout(t); t = setTimeout(fill, 130); };
  const s = slider({ id: 'budget', min: 3000, max: 50000, step: 500, value: mem.budget, label: 'Бюджет у гривнях', text: v => `${v} гривень`, oninput: set }); sum.textContent = `${money(mem.budget)} ₴`; fill(); page.end(() => clearTimeout(t));
  return h('section', { class: 'band' }, h('div', { class: 'in budget' }, h('div', { class: 'purse' }, h('h2', null, h('label', { for: 'budget' }, 'Скільки готові витратити?')), sum, s, note, h('p', { class: 'row' }, all)), grid));
}

/* ---------- розбір, прив'язаний до прокручування ---------- */
function teardown(page) {
  const box = h('div', { class: 'blow', 'aria-hidden': 'true' }), sec = h('section', { class: 'band deep' }, h('div', { class: 'in split' }, box, h('div', { class: 'say' }, h('h2', null, 'Подивіться, що всередині, до того як купувати'), h('p', { class: 'lead' }, 'Візьміть викрутку й потренуйтеся на 3D-моделі: додайте пам’ять, замініть SSD чи термопасту і зберіть усе назад.'), h('p', { class: 'row' }, key('Розібрати ноутбук', { kind: 'sun', icon: 'parts', href: href('parts') }), key('Усі деталі', { icon: 'catalog', href: href('parts-view') })))));
  lazy3d(page, box, m => { const s = m.anatomy(box, guts(byId('t480')), { far: 1.03 }); let k = 0; const f = () => { const b = box.getBoundingClientRect(), v = Math.min(1, Math.max(0, (innerHeight * .95 - b.top) / (innerHeight * .62))); if (Math.abs(v - k) > .004) { k = v; s.explode(v); } }; k = -1; f(); addEventListener('scroll', f, { passive: true }); page.end(() => removeEventListener('scroll', f)); return s; });
  const im = h('img', { class: 'hero-still', alt: '', loading: 'lazy' }); load3d().then(m => { if (!m || !m.has3d()) im.src = 'img/parts.webp'; }); box.append(im); return sec;
}

/* ---------- що змінилося ---------- */
const NEWS = [
  ['Windows 10 дали ще рік', 'Безкоштовні оновлення безпеки для домашніх комп’ютерів тепер діють до 12 жовтня 2027-го. Ноутбук на 4–7 поколінні не конче міняти просто зараз.', 'guide-windows', 'Що робити власникам старих', ['Microsoft', 'https://www.microsoft.com/en-us/windows/extended-security-updates']],
  ['Пам’ять подорожчала вдвічі', '32 ГБ DDR4 восени коштували від 198 доларів, більш як удвічі дорожче, ніж у 2020-му. Вигідніше взяти ноутбук, де 16 ГБ уже стоять, ніж докуповувати.', 'guide-repair-cost', 'Порахувати апгрейд', ['24 Канал', 'https://24tv.ua/tech/operativna-pamyat-podorozhchala-tsini-ddr4-ddr5-2026-rotsi_n3172458']],
  ['Межа проходить по 8-му поколінню', 'Від нього Intel дає чотири ядра й офіційну Windows 11. У T480 з i5-7300U немає ні того, ні другого, хоч корпус такий самий.', 'guide-generations', 'Таблиця поколінь', ['Microsoft', 'https://learn.microsoft.com/windows-hardware/design/minimum/supported/windows-11-supported-intel-processors']],
];
const news = () => h('section', { class: 'band' }, h('div', { class: 'in' }, h('h2', null, 'Що змінилося у 2026-му'), h('div', { class: 'news' }, NEWS.map(([t, x, r, a, [s, u]]) => h('article', null, h('h3', null, t), h('p', null, x), h('p', null, link(r, a)), h('p', { class: 'src' }, 'Джерело: ', h('a', { href: u, target: '_blank', rel: 'noopener' }, s)))))));
export { tally, cores, os };
