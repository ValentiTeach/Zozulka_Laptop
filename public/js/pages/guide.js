// Довідник: зміст, статті та два живі інструменти: огляд перед купівлею і кошторис ремонту.
import { h, key, icon, press, href, link, mem, money, price, plural, blocks, cmd, copy, byId, toast, yearsG } from '../ui.js';
import { GUIDE, CHECKS, COSTS } from '../data/guide.js';
import { picks } from './home.js';

const GROUPS = [['Перед купівлею', ['new-or-used', 'generations', 'weak-spots', 'traps', 'check', 'by-post']], ['Коли ноутбук уже ваш', ['repair-cost', 'windows', 'care']], ['Щоб знати', ['old', 'words', 'about-data']]];
const G = id => GUIDE.find(g => g.id === id), ORDER = GROUPS.flatMap(g => g[1]);

export default function guide(page) {
  const g = page.arg ? G(page.arg) : null; if (page.arg && !g) return null;
  if (!g) {
    page.title = 'Довідник'; return h('section', { class: 'band' }, h('div', { class: 'in' }, h('header', { class: 'phead' }, h('h1', { tabindex: -1 }, 'Довідник про б/в ноутбуки'), h('p', { class: 'lead' }, 'Що брати, як перевіряти, скільки коштує довести до ладу. Коротко і з цінами 2026 року.')),
      GROUPS.map(([t, ids]) => h('div', { class: 'toc' }, h('h2', null, t), h('div', { class: 'toc-l' }, ids.map(G).map(x => h('a', { class: 'toc-i' + (x.widget ? ' tool' : ''), href: href('guide-' + x.id) }, h('b', null, x.title), h('span', null, x.lead), x.widget && h('span', { class: 'grade good' }, x.widget === 'check' ? 'Інтерактивний список' : 'Калькулятор'))))))));
  }
  page.title = g.title; const i = ORDER.indexOf(g.id), prev = G(ORDER[i - 1]), next = G(ORDER[i + 1]);
  return h('section', { class: 'band' }, h('div', { class: 'in read' },
    h('nav', { class: 'side', 'aria-label': 'Розділи довідника' }, GROUPS.map(([t, ids]) => [h('p', null, t), h('ul', null, ids.map(G).map(x => h('li', null, h('a', { href: href('guide-' + x.id), 'aria-current': x === g ? 'page' : null }, x.title))))])),
    h('div', { class: 'art' }, h('p', { class: 'crumb' }, link('guide', 'Довідник')), h('h1', { tabindex: -1 }, g.title), h('p', { class: 'lead' }, g.lead), h('div', { class: 'paper prose' }, g.widget === 'check' ? check() : g.widget === 'cost' ? cost() : blocks(g.body)),
      h('div', { class: 'row ends2' }, prev ? key(prev.title, { small: true, href: href('guide-' + prev.id), label: `Назад: ${prev.title}` }) : null, next ? key(next.title, { small: true, kind: 'sun', href: href('guide-' + next.id), label: `Далі: ${next.title}` }) : null))));
}

/* ---------- огляд за 15 хвилин ---------- */
function check() {
  const S = mem.check, res = h('div', { class: 'verdict', 'aria-live': 'polite' }), rows = [];
  const pr = h('input', { type: 'number', id: 'chk-price', inputmode: 'numeric', min: 0, step: 100, placeholder: '8500', value: S.price || '', oninput: () => { S.price = pr.value; sum(); } }), md = h('input', { type: 'text', id: 'chk-model', placeholder: 'ThinkPad T480', autocomplete: 'off', maxlength: 60, value: S.model || '', oninput: () => { S.model = md.value; } });
  const state = id => S['c_' + id] || '';
  function sum() {
    const [done, bad, stop, off, P] = facts();
    res.className = 'verdict' + (stop.length ? ' stop' : done.length === CHECKS.length ? ' ok' : '');
    const left = CHECKS.length - done.length, t = stop.length ? 'Не беріть' : !done.length ? 'Позначайте пункти один за одним' : bad.length ? `Просіть знижку ${money(off)} ₴` : left ? 'Поки що все добре' : 'Можна брати';
    const d = stop.length ? `Причина: ${stop.map(c => c.bad).join(', ')}.` : bad.length && P ? `Чесна ціна з урахуванням вад близько ${money(Math.max(0, P - off))} ₴.` : left && done.length ? `Лишилося ${left} ${plural(left, 'пункт', 'пункти', 'пунктів')}.` : done.length ? 'Усі пункти пройдено без зауважень.' : 'Результат рахується сам. Відповіді лишаються у вашому браузері.';
    res.replaceChildren(h('b', null, t), h('span', null, d)); res.classList.toggle('idle', !done.length); rep.disabled = again.disabled = !done.length;
  }
  const facts = () => { const done = CHECKS.filter(c => state(c.id)), bad = done.filter(c => state(c.id) === 'bad'); return [done, bad, bad.filter(c => c.w === 'stop'), bad.reduce((s, c) => s + (c.c || 0), 0), +S.price || 0]; };
  const rep = key('Скопіювати звіт', { small: true, icon: 'copy', onclick: () => copy(report(...facts()), 'Звіт скопійовано') }), again = key('Почати знову', { small: true, onclick: () => { for (const k of Object.keys(S)) delete S[k]; pr.value = md.value = ''; rows.forEach(r => r()); sum(); } });
  const report = (done, bad, stop, off, P) => [`Огляд: ${S.model || 'ноутбук'}${P ? `, ціна ${money(P)} ₴` : ''}`, ...bad.map(c => `Вада: ${c.bad}${c.c ? `, мінус ${money(c.c)} ₴` : ''}`), `Перевірено ${done.length} з ${CHECKS.length}.`, stop.length ? 'Висновок: не брати.' : bad.length ? `Висновок: знижка ${money(off)} ₴${P ? `, чесна ціна близько ${money(Math.max(0, P - off))} ₴` : ''}.` : 'Висновок: зауважень немає.'].join('\n');
  const list = h('ol', { class: 'checks' }, CHECKS.map(c => {
    const ok = key('Добре', { small: true, pressed: false, icon: 'check', label: `${c.t}: добре`, onclick: () => set('ok') }), no = key('Погано', { small: true, pressed: false, icon: 'close', kind: 'bad', label: `${c.t}: погано`, onclick: () => set('bad') }), li = h('li', null, h('div', null, h('h3', null, c.t), h('p', null, c.how, c.cmd && [' ', cmd(c.cmd)])), h('div', { class: 'okno' }, ok, no));
    const show = () => { const v = state(c.id); press(ok, v === 'ok'); press(no, v === 'bad'); li.className = v; }, set = v => { S['c_' + c.id] = state(c.id) === v ? '' : v; show(); sum(); }; rows.push(show); show(); return li;
  })); sum();
  return [h('div', { class: 'pairf' }, h('label', null, h('span', null, 'Модель'), md), h('label', null, h('span', null, 'Ціна в оголошенні, ₴'), pr)), list, res, h('div', { class: 'row' }, rep, again)];
}

/* ---------- кошторис ---------- */
function cost() {
  const S = mem.cost, out = h('div', { class: 'verdict', 'aria-live': 'polite' }), pr = h('input', { type: 'number', id: 'cost-price', inputmode: 'numeric', min: 0, step: 100, placeholder: '4500', value: S.price || '', oninput: () => { S.price = pr.value; sum(); } });
  function sum() {
    const on = COSTS.filter(c => S['x_' + c.id]), a = on.reduce((s, c) => s + c.p[0], 0), b = on.reduce((s, c) => s + c.p[1], 0), P = +S.price || 0, tot = P + (a + b) / 2, alt = P && on.length ? picks(tot)[0]?.[0] : null;
    out.classList.toggle('idle', !on.length); out.replaceChildren(h('b', null, on.length ? `${money(a)}–${money(b)} ₴` : 'Виберіть, чого бракує'), h('span', null, on.length ? P ? ['Разом із ноутбуком ', h('b', null, `${money(P + a)}–${money(P + b)} ₴`), '. ', alt && ['За такі гроші вже є ', link('model-' + alt.id, alt.name), ` (${price(alt)}, ще близько ${alt.life} ${yearsG(alt.life)}).`]] : 'Впишіть ціну ноутбука, і сайт порівняє з іншими моделями.' : 'Ціни орієнтовні, за оголошеннями осені й зими 2026-го.'));
  }
  const list = h('div', { class: 'costs' }, COSTS.map(c => { const i = h('input', { type: 'checkbox', id: 'cost-' + c.id, checked: !!S['x_' + c.id], onchange: () => { S['x_' + c.id] = i.checked ? 1 : 0; sum(); } }); return h('label', { class: 'cost' }, i, h('span', { class: 'box', 'aria-hidden': 'true' }, icon('check', 18)), h('span', { class: 'ct' }, h('b', null, c.t), h('span', null, c.d)), h('span', { class: 'cp' }, `${money(c.p[0])}–${money(c.p[1])} ₴`)); })); sum();
  return [h('div', { class: 'pairf' }, h('label', null, h('span', null, 'Ціна самого ноутбука, ₴'), pr)), list, out];
}
export { byId, toast };
