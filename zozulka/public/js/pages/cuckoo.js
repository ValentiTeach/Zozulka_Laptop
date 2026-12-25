// «Спитай зозульку»: модель + стан екземпляра = скільки ще прослужить і що додасть років.
import { h, key, press, href, link, mem, byId, MODELS, lifeParts, num, years, tally, scene, lazy3d, load3d, price, money, copy, toast } from '../ui.js';
import { soundKey } from './home.js';

const Q = [
  ['ram', 'Скільки пам’яті?', [['4', '4 ГБ або менше', -1], ['8', '8 ГБ', 0], ['16', '16 ГБ і більше', .5]]],
  ['disk', 'Який диск?', [['ssd', 'SSD', 0], ['hdd', 'Жорсткий диск', -1]]],
  ['bat', 'Батарея?', [['ok', 'Тримає добре', 0], ['bad', 'Менше години', -.5]]],
  ['heat', 'Гріється?', [['ok', 'Ні', 0], ['bad', 'Понад 90 °C або гуде', -1]]],
  ['body', 'Корпус і петлі?', [['ok', 'Цілі', 0], ['bad', 'Тріщини, люфт', -1]]],
  ['water', 'Заливали?', [['no', 'Ні або не знаю', 0], ['yes', 'Так', -2]]],
  ['bios', 'Пароль у BIOS?', [['no', 'Немає', 0], ['yes', 'Є, невідомий', -9]]],
];
const FIX = {
  ram: m => m.fix === 0 || /уся розпаяна|^8 або 16 ГБ, розпаяна|, розпаяна/.test(m.ram) ? 'Пам’ять у цій моделі розпаяна, додати не вийде.' : `Доставте пам’ять до 8 ГБ: ${/DDR3/.test(m.ram) ? 'DDR3L, 150–250 ₴ за 4 ГБ' : 'DDR4, 1 500–1 900 ₴ за 8 ГБ'}.`,
  disk: () => 'Поставте SSD, 800–1 200 ₴. Це найпомітніше покращення з усіх.', bat: () => 'Нова батарея, 800–1 500 ₴.', heat: () => 'Чистка й термопаста, 50–100 ₴ власними руками.', body: () => 'Петлі або нижня кришка з донора, 300–600 ₴.', water: () => 'Розібрати, промити плату ізопропіловим спиртом, показати майстрові.', bios: () => 'Без пароля не обійтися: поверніть ноутбук продавцеві.',
};
export default function cuckoo(page) {
  page.title = 'Спитай зозульку'; const S = mem.cuckoo; if (byId(page.arg)) S.id = page.arg; if (!byId(S.id)) S.id = 't480';
  let sc = null, timer = 0; const m = () => byId(S.id), big = h('b', { class: 'count-n' }), unit = h('span'), marks = h('span'), why = h('div', { class: 'why' }), stage = h('div', { class: 'stage' }), res = h('div', { class: 'paper answer', 'aria-live': 'polite' });
  const calc = () => { const base = lifeParts(m()).reduce((s, p) => s + p.v, 0), mod = Q.flatMap(([k, , O]) => { const o = O.find(x => x[0] === S[k]); return o && o[2] ? [[k, o[1], o[2]]] : []; }), stop = S.bios === 'yes'; return { base, mod, stop, n: stop ? 0 : Math.max(0, Math.min(9, Math.round(base + mod.reduce((s, x) => s + x[2], 0) + 1e-9))) }; };
  const put = n => { big.textContent = String(n); unit.textContent = ' ' + years(n); marks.replaceChildren(tally(n, 'xl')); };
  function show(sing) {
    const r = calc(), x = m(), bad = r.mod.filter(q => q[2] < 0), more = bad.reduce((s, q) => s + (q[0] === 'water' || q[0] === 'bios' ? 0 : -q[2]), 0), best = Math.max(r.n, Math.min(9, Math.round(r.base + Math.max(0, ...r.mod.map(q => q[2])) + (S.water === 'yes' ? -2 : 0) + 1e-9)));
    why.replaceChildren(h('p', { class: 'eq' }, `Модель дає ${num(r.base)}`, r.mod.filter(q => q[0] !== 'bios').map(q => ` ${q[2] > 0 ? 'плюс' : 'мінус'} ${num(Math.abs(q[2]))} (${{ ram: 'пам’ять', disk: 'диск', bat: 'батарея', heat: 'нагрів', body: 'корпус', water: 'залиття' }[q[0]]})`).join(','), '.'),
      r.stop ? h('p', null, h('b', null, 'Не беріть. '), FIX.bios()) : bad.length ? h('div', null, h('h3', null, best > r.n && more ? `Можна повернути до ${best} ${{ 1: 'року' }[best] || 'років'}` : 'Що зробити'), h('ul', null, bad.map(q => h('li', null, FIX[q[0]](x))))) : h('p', null, Q.every(([k]) => S[k]) ? 'Стан добрий, нічого рятувати не треба. Чистка раз на два роки, і працюватиме.' : 'Дайте відповіді про стан, і число уточниться.'),
      h('p', { class: 'src' }, link('model-' + x.id, x.name), `, ${price(x)}. Це формула, а не гарантія: `, link('guide-about-data', 'як вона рахує'), '.'));
    clearTimeout(timer); sc?.stop(); if (!sing || !sc || !r.n) { put(r.n); return; }
    big.textContent = '0'; unit.textContent = ''; marks.replaceChildren(tally(0, 'xl')); sc.call(r.n, i => { big.textContent = String(i); marks.replaceChildren(tally(i, 'xl')); }, () => put(r.n)); timer = setTimeout(() => put(r.n), r.n * 1100 + 1500);
  }
  const sel = h('select', { id: 'cu-model', onchange: () => { S.id = sel.value; sc?.set(scene(m())); show(false); } }, [...new Set(MODELS.map(x => x.brand))].map(b => h('optgroup', { label: b }, MODELS.filter(x => x.brand === b).map(x => h('option', { value: x.id }, x.name))))); sel.value = S.id;
  const qs = Q.map(([k, t, O]) => { const B = O.map(([v, l]) => { const b = key(l, { small: true, pressed: S[k] === v, onclick: () => { S[k] = S[k] === v ? '' : v; B.forEach(([q, w]) => press(q, S[k] === w)); show(false); if (innerWidth < 940) { const r = calc(); toast(r.stop ? 'З паролем у BIOS не беріть' : `Виходить ${r.n} ${years(r.n)}`); } } }); return [b, v]; }); return h('fieldset', null, h('legend', null, t), h('div', { class: 'frow' }, B.map(b => b[0]))); });
  const sound = h('span'), call = key('Ку-ку, скільки?', { kind: 'sun', icon: 'bird', onclick: () => { show(true); stage.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
  lazy3d(page, stage, M => { sound.replaceWith(soundKey(M)); sc = M.perch(stage, { center: true, tight: true, onpick: k => k === 'bird' && show(true) }); sc.set(scene(m())); return sc; });
  const im = h('img', { class: 'hero-still', alt: '', width: 1200, height: 800 }); load3d().then(M => { if (!M || !M.has3d()) im.src = 'img/hero.webp'; }); stage.append(im); page.end(() => clearTimeout(timer));
  page.update = a => { if (byId(a)) { S.id = a; sel.value = a; sc?.set(scene(m())); show(false); } return true; };
  res.append(h('p', { class: 'result' }, big, unit), marks, why); show(false);
  return h('section', { class: 'band oracle' }, h('div', { class: 'in' }, h('header', { class: 'phead' }, h('h1', { tabindex: -1 }, 'Спитай зозульку'), h('p', { class: 'lead' }, 'Виберіть модель, розкажіть про стан, і зозуля накує, скільки років вона ще протягне.')), h('div', { class: 'ora' }, h('div', { class: 'ora-l' }, h('div', { class: 'stage-w' }, stage), h('div', { class: 'row center' }, call, sound), res), h('div', { class: 'ask' }, h('label', { class: 'fl', for: 'cu-model' }, h('span', null, 'Ноутбук'), sel), qs))));
}
export { href, money, copy };
