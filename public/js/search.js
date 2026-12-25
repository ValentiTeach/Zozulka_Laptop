// ПОШУК. Розуміє живу мову: «до 10 тисяч для роблокс студіо, 16 гб», «тінкпад т480», «легкий з він 11».
// Кожна впізнана умова стає «клавішею», яку можна зняти. Невпізнані слова шукаються в тексті з поправкою на одруки.
import { MODELS, TASKS } from './data/models.js';

const APOS = /[’'ʼ`]/g;
// Safari до 16.4 не знає «lookbehind» і впав би на всьому файлі: там перевірку межі слова просто пропускаємо
const rx = (t, ...v) => { const s = typeof t === 'string' ? t : String.raw(t, ...v); try { return new RegExp(s, 'u'); } catch { return new RegExp(s.replace(/\(\?<[!=](?:[^()\\]|\\.|\((?:[^()\\]|\\.)*\))*\)/g, ''), 'u'); } };
export const norm = s => String(s || '').toLowerCase().replace(APOS, '').replace(/ё/g, 'е').replace(/[«»"“”„]/g, ' ').replace(/\bgen\.?\s*(\d)/g, 'gen$1').replace(/\s+/g, ' ').trim();

// кирилиця, схожа на латиницю: «т480», «х250», «е7450», «а485»
const LOOK = { а: 'a', в: 'b', с: 'c', е: 'e', г: 'g', н: 'h', і: 'i', к: 'k', л: 'l', м: 'm', о: 'o', п: 'p', р: 'r', т: 't', х: 'x', у: 'y' };
const latin = w => /\d/.test(w) ? w.replace(/[а-яіїєґ]/g, c => LOOK[c] || c) : w;

const ALIAS = {
  thinkpad: 'тінкпад тинкпад синкпад сінкпад тінкпед сынкпад тхинкпад thinkpd thinpad', lenovo: 'леново ленова ленво леновο', dell: 'делл дел', latitude: 'латітуд латитуд латітюд латитюд латітьюд latitud lattitude',
  elitebook: 'елітбук элитбук елитбук ілітбук elitbook', probook: 'пробук', hp: 'хп нр ейчпі', acer: 'асер ейсер эйсер ацер', nitro: 'нітро нитро', legion: 'легіон легион', macbook: 'макбук мак мас макбука макбуки mac', asus: 'асус азус', vivobook: 'вівобук вивобук', pavilion: 'павіліон павильон павільйон', precision: 'прецизіон прецижн', zbook: 'збук', apple: 'епл эпл аппле',
  aspire: 'аспір аспайр аспире аспаєр', ryzen: 'райзен ризен рязен райзень', intel: 'інтел интел', carbon: 'карбон', air: 'ейр еір эир', thinkbook: 'тінкбук синкбук', loq: 'лок',
};
const AL = {}; for (const [k, v] of Object.entries(ALIAS)) { AL[k] = k; v.split(' ').forEach(w => { AL[w] = k; }); }
const BRANDS = { lenovo: 'Lenovo', dell: 'Dell', hp: 'HP', acer: 'Acer', asus: 'ASUS', apple: 'Apple', macbook: 'Apple' };

const N = '(\\d[\\d\\s]*(?:[.,]\\d+)?)\\s*(тисяч\\p{L}*|тис\\.?|тыс\\p{L}*|к(?![\\p{L}\\d])|k(?![\\p{L}\\d])|т\\.(?!\\p{L}))?\\s*(гр\\p{L}*|₴|uah)?';
const money = (n, unit) => { let v = parseFloat(String(n).replace(/\s/g, '').replace(',', '.')); if (unit || v < 100) v *= 1000; return Math.round(v); };
const f1 = n => n.toLocaleString('uk-UA').replace(/\u00a0/g, ' ');
const W = s => rx(`(?<![\\p{L}\\d])(?:${s})(?![\\p{L}\\d])`);

// правило: [ключ, вираз, m => ({label, ...умови})]
const kind = k => x => x.kind === k;
const RULES = [
  ['kind', W('(?:робоч\\p{L}*|графічн\\p{L}*)\\s*станц\\p{L}*|станці\\p{L}*|рендер\\p{L}*|workstation'), () => ({ label: 'робочі станції', test: kind('work') })],
  ['kind', W('хромбук\\p{L}*|нетбук\\p{L}*|chromebook\\p{L}*|хромобук\\p{L}*'), () => ({ label: 'нетбуки й хромбуки', test: kind('mini') })],
  ['kind', W('ігров\\p{L}*|игров\\p{L}*|геймерськ\\p{L}*|gaming'), () => ({ label: 'ігрові', test: kind('game') })],
  ['kind', W('офісн\\p{L}*|офисн\\p{L}*|домашн\\p{L}*'), () => ({ label: 'офісні та домашні', test: kind('office') })],
  ['cpu', rx`(?<![\p{L}\d])(?:amd\s*)?(?:ryzen|райзен\p{L}*|ризен\p{L}*|рязен\p{L}*)\s*([3579])?(?!\d)|(?<![\p{L}\d])amd(?!\p{L})`, m => ({ label: m[1] ? `Ryzen ${m[1]}` : 'Ryzen', test: x => x.cpu.includes(m[1] ? `Ryzen ${m[1]}` : 'Ryzen') })],
  ['cpu', rx`(?<![\p{L}\d])(?:core\s*)?[iі]([3579])(?:[-\s]?(\d{4,5}[a-z]{0,2}\d?))?(?![\p{L}\d])`, m => (m[2] ? { label: `Core i${m[1]}-${m[2].toUpperCase()}`, test: x => x.cpu.toLowerCase().includes(m[2].replace(/[a-z]+$/, '')) } : { label: `Core i${m[1]}`, test: x => x.cpu.includes('i' + m[1]) })],
  ['cpu', W('intel|інтел\\p{L}*|интел\\p{L}*'), () => ({ label: 'Intel', test: x => /Core|Intel|Celeron/.test(x.cpu) })],
  ['w11', rx`(?<!\p{L})(?:windows|win|вінд\p{L}*|винд\p{L}*|він|вин)\s*11|w11|(?<!\p{L})11\s*(?:вінд\p{L}*|винд\p{L}*|windows)`, () => ({ label: 'Windows 11', test: x => !!x.w11 })],
  ['ram', rx`(?<!\d)(8|12|16|24|32|64)\s*/\s*(?:128|240|256|480|512|1000|1\s*[тt])`, m => { const r = +m[1]; return { label: `${r} ГБ пам’яті`, ram: r, test: x => x.ramMax >= r }; }],
  ['price', rx(`(?:від|з|от)\\s*${N}\\s*(?:до|-|–|—)\\s*${N}`), m => { const b = money(m[4], m[5]), a = money(m[1], m[2] || (parseFloat(m[1]) < 100 ? 1 : 0)); return a < b ? { label: `${f1(a)}–${f1(b)} ₴`, min: a, max: b } : null; }],
  ['price', rx`(?<!(?:ryzen|nitro|legion|aspire|gen|core|elitebook|probook|райзен|нітро|легіон|аспір)\s{0,2})(?<![\p{L}\d])(\d{1,3}(?:[.,]\d)?)\s*(?:-|–|—|до)\s*(\d{1,3}(?:[.,]\d)?)\s*(тисяч\p{L}*|тис\.?|к(?!\p{L}))`, m => { const a = money(m[1], 1), b = money(m[2], 1); return a < b && b >= 2000 ? { label: `${f1(a)}–${f1(b)} ₴`, min: a, max: b } : null; }],
  ['price', rx`(\d{4,5})\s*(?:-|–|—)\s*(\d{4,5})`, m => ({ label: `${f1(+m[1])}–${f1(+m[2])} ₴`, min: +m[1], max: +m[2] })],
  ['price', rx(`(?<!\\p{L})(?:до|не дорожче(?: за| ніж)?|не більше|максимум|макс|бюджет|дешевше(?: за| ніж)?|<)\\s*${N}(?!\\s*(?:гб|gb|дюйм|″|"|ядер))`), m => { const b = money(m[1], m[2]); return b < 2000 ? null : { label: `до ${f1(b)} ₴`, max: b }; }],
  ['price', rx(`(?<!\\p{L})(?:від|дорожче(?: за)?|>)\\s*${N}(?!\\s*(?:гб|gb|дюйм|″|"|ядер))`), m => { const a = money(m[1], m[2]); return a < 2000 ? null : { label: `від ${f1(a)} ₴`, min: a }; }],
  ['price', rx(`(?:за|близько|приблизно|десь)?\\s*(?<!\\d)(\\d[\\d\\s]*(?:[.,]\\d+)?)\\s*(тисяч\\p{L}*|тис\\.?|тыс\\p{L}*|к(?![\\p{L}\\d])|k(?![\\p{L}\\d]))\\s*(?:грн|гривень|₴)?|(?<!\\d)(\\d[\\d\\s]{2,6})\\s*(?:грн|гривень|гривен\\p{L}*|₴)`), m => { const b = money(m[1] || m[3], m[2]); return b < 2000 ? null : { label: `до ${f1(b)} ₴`, max: b }; }],
  ['scr', rx`(1[1-7](?:[.,]\d)?)\s*(?:"|″|''|дюйм\p{L}*|дюймів|inch)`, m => { const d = parseFloat(m[1].replace(',', '.')); return { label: `${m[1].replace('.', ',')}″`, test: x => Math.abs(x.scr - d) <= (d % 1 ? .35 : .7) }; }],
  ['ram', rx`(?<!\d)(4|8|12|16|20|24|32|40|48|64)\s*(?:гб|gb|гіг\p{L}*|гиг\p{L}*|г(?!\p{L}))\s*(?:озп|озу|ram|оперативн\p{L}*|оперативк\p{L}*|пам\p{L}*)?`, m => { const r = +m[1]; return { label: `${r} ГБ пам’яті`, ram: r, test: x => x.ramMax >= r }; }],
  ['ram', rx`(?:озп|озу|ram|оперативк\p{L}*|пам\p{L}*)\s*(?:від\s*)?(8|12|16|24|32|64)(?!\d)`, m => { const r = +m[1]; return { label: `${r} ГБ пам’яті`, ram: r, test: x => x.ramMax >= r }; }],
  ['ssd', rx`ssd\s*(?:на\s*)?(?:\d{3,4}\s*(?:гб|gb)?)?|(?<![\p{L}\d])(?:120|128|240|250|256|480|500|512|1000|1024)\s*(?:гб|gb)(?:\s*ssd)?|(?<![\p{L}\d])(?:128|256|512)(?!\d)`, () => ({ skip: 1 })],
  ['linux', W('linux|лінукс\\p{L}*|линукс\\p{L}*|mint|ubuntu|убунту|fedora|debian'), () => ({ label: 'під Linux', test: x => !x.mac && !x.chrome, boost: x => x.fix * 3 + (typeof x.gen === 'number' ? 3 : 0) })],
  ['cores', rx`(\d{1,2})\s*-?\s*(?:ядер|ядр|х\s*ядер)\p{L}*`, m => ({ label: `від ${m[1]} ядер`, test: x => x.cores[0] >= +m[1] })],
  ['cores', W('чотир\\p{L}*\\s*-?ядер\\p{L}*|чотири ядра'), () => ({ label: 'від 4 ядер', test: x => x.cores[0] >= 4 })],
  ['cores', W('шест\\p{L}*\\s*-?ядер\\p{L}*|шість ядер'), () => ({ label: 'від 6 ядер', test: x => x.cores[0] >= 6 })],
  ['gen', rx`(?<!\d)([2-9]|1[0-4])\s*-?\s*(?:го|те|ме|ге|ше|е|ого)?\s*пок\p{L}*`, m => ({ label: `${m[1]}-те покоління`, test: x => x.gen === +m[1] })],
  ['slots', W('(?:два|2|двa)\\s*слот\\p{L}*|на слотах|не розпаян\\p{L}*'), () => ({ label: 'два слоти пам’яті', test: x => x.slots >= 2 })],
  ['bat2', W('(?:дві|2)\\s*батаре\\p{L}*'), () => ({ label: 'дві батареї', test: x => /^дві/.test(x.bat) })],
  ['gpu', W('відеокарт\\p{L}*|видеокарт\\p{L}*|дискретн\\p{L}*|rtx\\s*\\d*|gtx\\s*\\d*|geforce'), m => ({ label: 'окрема відеокарта', test: x => /GTX|RTX|Quadro/.test(x.gpu) })],
  ['fhd', W('full\\s*hd|fullhd|fhd|фулл?\\s*(?:hd|хд|ашді)|1080p?|ips|іпс'), () => ({ label: 'Full HD IPS', test: x => /Full HD IPS|IPS, |×/.test(x.res) && !/рідко|після заміни|часто TN/.test(x.res) })],
  ['num', W('цифров\\p{L}*\\s*блок\\p{L}*|numpad|нампад\\p{L}*'), () => ({ label: 'цифровий блок', test: x => !!x.num || x.body === 'home' || x.body === 'game' })],
  ['metal', W('металев\\p{L}*|алюмін\\p{L}*|алюмин\\p{L}*|метал\\p{L}*'), () => ({ label: 'металевий корпус', test: x => x.body === 'alu' || x.body === 'air' })],
  ['usbc', W('usb\\s*-?c|type\\s*-?c|тайп\\s*-?сі|зарядк\\p{L}* через usb'), () => ({ label: 'зарядка через USB-C', test: x => x.y >= 2017 && x.body !== 'game' })],
  ['big', W('велик\\p{L}*\\s*екран\\p{L}*|великий|велика'), () => ({ label: 'великий екран', test: x => x.scr >= 15 })],
  ['small', W('маленьк\\p{L}*|компактн\\p{L}*|невеличк\\p{L}*'), () => ({ label: 'компактний', test: x => x.scr <= 13.6 })],
  ['light', W('легк\\p{L}*|тонк\\p{L}*|ультрабук\\p{L}*'), () => ({ label: 'легкий', test: x => x.kg <= 1.5 })],
  ['new', W('нов(?:ий|і|ого|их|а)'), () => ({ label: 'новий', test: x => !!x.isNew })],
  ['used', W('б\\s*/?\\s*[уву]|бу|бв|вживан\\p{L}*|уживан\\p{L}*'), () => ({ label: 'б/в', test: x => !x.isNew })],
  ['old', W('стар(?:ий|і|енький|их|ого|е)|ретро|раритет\\p{L}*'), () => ({ label: 'старі', test: x => x.g === 'old' || x.y <= 2013 })],
  ['good', W('хорош\\p{L}*|добр(?:ий|і|их|ого)|найкращ\\p{L}*|топ|топов\\p{L}*|кращ\\p{L}*'), () => ({ label: 'хороші', test: x => x.g === 'good' })],
  ['mid', W('середн\\p{L}*|нормальн\\p{L}*'), () => ({ label: 'середні', test: x => x.g === 'mid' })],
  ['cheap', W('дешев\\p{L}*|недорог\\p{L}*|бюджетн\\p{L}*|найдешевш\\p{L}*'), () => ({ label: 'спершу дешеві', sort: 'price' })],
  ['long', W('надовго|прослуж\\p{L}*|довговічн\\p{L}*|живуч\\p{L}*|на роки'), () => ({ label: 'спершу довговічні', sort: 'life' })],
  ['fix', W('ремонтопридатн\\p{L}*|легко\\s*(?:чинити|ремонтувати|розібрати)|розбірн\\p{L}*'), () => ({ label: 'легко ремонтувати', test: x => x.fix === 2 })],
  ['auto', W('автономн\\p{L}*|довго тримає|батаре\\p{L}*'), () => ({ label: 'довго без розетки', boost: x => (/^дві/.test(x.bat) ? 7 : 0) + (x.mac ? 12 : 0) + (x.gen === 'r4' ? 5 : 0) - (x.hot ? 20 : 0) })],
  ['t3', W('roblox(?:\\s*studio)?|роблокс\\p{L}*(?:\\s*студі\\p{L}*)?|майнкрафт\\p{L}*|minecraft'), () => ({ label: TASKS[3], task: 3 })],
  ['t0', W('навчан\\p{L}*|школ\\p{L}*|школяр\\p{L}*|учн\\p{L}*|студент\\p{L}*|урок\\p{L}*|дит\\p{L}*|дистанційн\\p{L}*|zoom|зум\\p{L}*|вчител\\p{L}*|університет\\p{L}*'), () => ({ label: 'для навчання', task: 0 })],
  ['t1', W('офіс\\p{L}*|офис\\p{L}*|документ\\p{L}*|word|excel|ексел\\p{L}*|ворд\\p{L}*|бухгалт\\p{L}*|робот[иу]'), () => ({ label: 'для офісу', task: 1 })],
  ['t2', W('програмуван\\p{L}*|програміст\\p{L}*|кодинг\\p{L}*|код(?:у|ити)?|розробк\\p{L}*|vs\\s*code|vscode|фронтенд\\p{L}*|frontend|react|python|javascript|lua|docker'), () => ({ label: 'для програмування', task: 2 })],
  ['t4', W('ігор|ігри|ігров\\p{L}*|игр\\p{L}*|игров\\p{L}*|гейм\\p{L}*|gaming|грати|gta|cs2|кс2?|cyberpunk'), () => ({ label: 'для ігор', task: 4 })],
  ['t5', W('монтаж\\p{L}*|фото\\p{L}*|photoshop|фотошоп\\p{L}*|premiere|blender|блендер\\p{L}*|дизайн\\p{L}*|figma|canva|autocad|рендер\\p{L}*|3d|відео(?!карт)\\p{L}*'), () => ({ label: 'для графіки', task: 5 })],
  ['t6', W('подорож\\p{L}*|носити|в дорогу|у дорогу|відряджен\\p{L}*|рюкзак\\p{L}*'), () => ({ label: 'носити з собою', task: 6 })],
];
const STOP = new Set('ноутбук ноутбука ноутбуки ноутбуків ноут ноути ноутбуку лептоп laptop для на з із зі і й та в у до від що щоб який яка які мені мене треба потрібен потрібно хочу шукаю купити порадьте порадь підкажіть це є або чи не за під по гривень грн будь ласка модель моделі пк компютер компютера можна дуже більш менш десь щось так ось про як собі варіант варіанти бажано с и или прошу підбери підбери підберіть знайди знайти покажи дай дайте ціна ціною ціни вартість скільки коштує памяті память памяттю озп озу такий такого така ок але тільки лише свій моя мій core процесор процесором'.split(' '));

export function parse(q) {
  let rest = ' ' + norm(q).replace(/(\d)\s(?=\d{3}(?!\d))/g, '$1') + ' ';
  const chips = [], c = { tests: [], tasks: [], boosts: [], min: 0, max: Infinity, sort: '', ram: 0 };
  const seen = new Set();
  for (const [key, re, make] of RULES) {
    if (seen.has(key)) continue;
    const m = rest.match(re); if (!m || !m[0].trim()) continue;
    // «5420 до 12000»: номер моделі не рахуємо ціною
    const r = make(m); if (!r) continue;
    seen.add(key); rest = rest.replace(m[0], ' '); if (r.skip) continue;
    chips.push({ key, label: r.label, src: m[0].trim() });
    if (r.test) c.tests.push({ key, f: r.test, label: r.label }); if (r.boost) c.boosts.push(r.boost); if (r.task !== undefined) c.tasks.push(r.task);
    if (r.min) c.min = r.min; if (r.max) c.max = r.max; if (r.sort) c.sort = r.sort; if (r.ram) c.ram = r.ram;
  }
  const words = [];
  for (let w of rest.split(/[\s,;:!?()+]+/)) {
    w = w.replace(/^[.\-/]+|[.\-/]+$/g, ''); if (!w || STOP.has(w)) continue;
    w = AL[w] || latin(w); if (STOP.has(w)) continue;
    if (BRANDS[w]) { const b = BRANDS[w]; if (!seen.has('brand' + b)) { seen.add('brand' + b); c.tests.push({ key: 'brand', f: x => x.brand === b, label: b, or: 1 }); chips.push({ key: 'brand', label: b, src: w, alias: ALIAS[w] }); } continue; }
    if (w.length > 1) words.push(w);
  }
  c.words = words; c.chips = chips; c.empty = !chips.length && !words.length; return c;
}

// прибрати одну умову із запиту: саме це робить хрестик на клавіші
export function drop(q, chip) {
  let s = ' ' + norm(q).replace(/(\d)\s(?=\d{3}(?!\d))/g, '$1') + ' ';
  s = !chip.alias && s.includes(chip.src) ? s.replace(chip.src, ' ') : s.split(' ').filter(w => { const x = w.replace(/[,.!?;:]/g, ''); return (AL[x] || latin(x)) !== chip.src; }).join(' ');
  return s.replace(/\s+/g, ' ').replace(/(?:^|\s)(?:до|від|з|для|під|і|та)\s*$/, '').replace(/\s+([,.;:])/g, '$1').replace(/([,.;:])[\s,.;:]*[,.;:]/g, '$1').replace(/^[\s,.;:]+|[\s,.;:]+$/g, '');
}

export function dist(a, b, lim = 2) { // відстань редагування з перестановкою сусідніх літер
  if (Math.abs(a.length - b.length) > lim) return 9;
  let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let lo = i;
    for (let j = 1; j <= b.length; j++) { const k = a[i - 1] === b[j - 1] ? 0 : 1; c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + k); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); lo = Math.min(lo, c[j]); }
    if (lo > lim) return 9; p2 = p; p = c;
  }
  return p[b.length];
}
const bag = m => m._b ||= (() => {
  const strong = norm(`${m.name} ${m.id} ${m.code}`).split(/[\s,()]+/).filter(Boolean), weak = norm(`${m.brand} ${m.cpu} ${m.gpu} ${m.say} ${m.ram} ${m.disk} ${m.res} ${m.plus.join(' ')}`).split(/[\s,()«».:;]+/).filter(x => x.length > 1);
  return { strong: [...new Set([...strong, ...strong.filter(w => /^[a-z]\d{4}$/.test(w)).map(w => w.slice(1)), ...strong.filter(w => /^gen\d$/.test(w)).map(w => 'g' + w[3])])], weak: [...new Set([...weak, ...weak.flatMap(w => w.includes('-') ? w.split('-') : [])])] };
})();
function hit(w, m) { // наскільки слово схоже на модель
  const { strong, weak } = bag(m); let s = 0;
  for (const t of strong) { if (t === w) return 60; if (w.length > 1 && t.startsWith(w)) s = Math.max(s, 34 + 12 * w.length / t.length); else if (w.length > 2 && t.includes(w)) s = Math.max(s, 24); else if (w.length > 3 && !/\d/.test(w) && dist(w, t, w.length > 6 ? 2 : 1) <= (w.length > 6 ? 2 : 1)) s = Math.max(s, 22); }
  if (s) return s;
  for (const t of weak) { if (t === w) s = Math.max(s, 12); else if (w.length > 3 && t.startsWith(w.slice(0, Math.max(4, w.length - 2)))) s = Math.max(s, 7); }
  return s;
}
const mid = m => (m.p[0] + m.p[1]) / 2, far = x => x.fail.some(f => f !== 'ціна') ? 25 : 0;

export function rank(c, list = MODELS) {
  const strict = new Set(c.words.filter(w => /\d/.test(w) && list.some(m => hit(w, m) >= 24))); // номер моделі знайшовся: решту відсіюємо
  const out = [], brands = c.tests.filter(t => t.key === 'brand'), tests = c.tests.filter(t => t.key !== 'brand');
  for (const m of list) {
    let s = 0, ok = true, name = 0, gap = 0; const fail = [];
    for (const w of c.words) { const h = hit(w, m); s += h; name = Math.max(name, h); if (!h || (strict.has(w) && h < 24)) { ok = false; fail.push('слово'); } }
    if (brands.length && !brands.some(b => b.f(m))) { ok = false; fail.push('марка'); }
    for (const t of tests) if (!t.f(m)) { ok = false; fail.push(t.label); }
    if (m.p[0] > c.max * 1.02) { ok = false; fail.push('ціна'); gap = 60 * (m.p[0] - c.max) / c.max; } if (c.min && m.p[1] < c.min) { ok = false; fail.push('ціна'); }
    for (const k of c.tasks) s += [-40, -26, -12, 4, 14, 19][m.t[k]];
    for (const b of c.boosts) s += b(m);
    s += m.life * 1.6 + (m.star || 0) * 3.4 + (m.g === 'good' ? 5 : m.g === 'old' ? -12 : 0);
    if (c.max < Infinity) s += 9 * Math.min(1, mid(m) / c.max) - (m.p[1] > c.max ? 8 * (m.p[1] - c.max) / c.max : 0);
    if (c.ram >= 16) s += m.fix * 1.5;
    if (c.tasks.includes(4) || c.tasks.includes(5)) s += m.perf * 3;
    out.push({ m, s, ok, fail, name, gap });
  }
  const by = { price: (a, b) => a.m.p[0] - b.m.p[0] || b.s - a.s, life: (a, b) => b.m.life - a.m.life || b.s - a.s }[c.sort] || ((a, b) => b.s - a.s);
  let good = out.filter(x => x.ok);
  // точний збіг назви важливіший за решту
  if (c.words.length) { const top = Math.max(0, ...good.map(x => x.name)); if (top >= 40) good = good.filter(x => x.name >= 20); }
  if (c.tasks.length && good.length > 3) { const fit = good.filter(x => c.tasks.every(k => x.m.t[k] >= 3)); if (fit.length) good = fit; }
  good.sort(by);
  if (good.length || c.empty) return { hits: good.map(x => x.m), near: [] };
  // нічого точного: показуємо, що найближче і чого бракує
  const near = out.filter(x => c.words.length ? x.name >= 20 || (c.chips.length && !x.fail.includes('слово')) : true).sort((a, b) => a.fail.length - b.fail.length || (b.s - b.gap - far(b)) - (a.s - a.gap - far(a))).slice(0, 6);
  return { hits: [], near: near.map(x => ({ m: x.m, miss: [...new Set(x.fail)] })) };
}
export const search = q => { const c = parse(q); return { c, ...rank(c) }; };

// пошук по довіднику, деталях і темах форуму
export function searchText(q, docs, n = 5) {
  const ws = norm(q).split(/[\s,.;:!?()]+/).filter(w => w.length > 2 && !STOP.has(w)).map(w => AL[w] || latin(w)); if (!ws.length) return [];
  return docs.map(d => {
    const T = d._t ||= norm(d.title), B = d._b ||= norm(d.text), tw = d._w ||= new Set(`${T} ${B}`.split(/[\s,.;:!?()«»/]+/)); let s = 0, all = 0;
    for (const w of ws) { const st = w.length > 5 ? w.slice(0, w.length - 2) : w; let h = 0; if (T.includes(st)) h = 9; else if (B.includes(st)) h = 3; else if (w.length > 4) for (const x of tw) if (Math.abs(x.length - w.length) < 2 && dist(w, x, 1) <= 1) { h = 2; break; } if (h) all++; s += h; }
    return { d, s: all >= Math.ceil(ws.length * .6) ? s : 0 };
  }).filter(x => x.s > 2).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.d);
}
