// Майстерня: завдання, інструмент у руці, крок за кроком розібрати, замінити й зібрати назад.
import { h, key, press, go, link, lazy3d, mem, byId, MODELS, money, plural, toast, load3d } from '../ui.js';
import { STEPS, JOBS, TOOLS, advice } from '../data/repair.js';
import { COSTS, HARD } from '../data/guide.js';
import { play } from '../audio/sfx.js';

// скільки точок у кроці: гвинтів, засувок, роз'ємів
const N = { screws: 8, cover: 4, battery: 3, ram: 2, wifi: 3, cooler: 4, paste: 3, board: 3, kb: 4, bezel: 4, panel: 2 }, count = k => N[k] || 1;
const NAME = { screws: 'Гвинт', cover: 'Засувка', battery: 'Гвинт', ram: 'Планка', cooler: 'Гвинт', paste: 'Протерти', board: 'Гвинт', kb: 'Гвинт', bezel: 'Засувка', panel: 'Гвинт' };
const PIECES = { lid: 'Кришку з екраном тут чіпати не треба. Для екрана є окреме завдання.', pad: 'Це корпус. Він лишається на місці.' };
const toolOf = (k, i) => k === 'wifi' && i === 2 ? 'ph0' : STEPS[k].tool;
const low = t => t[0].toLowerCase() + t.slice(1), word = n => plural(n, 'помилка', 'помилки', 'помилок');

export default function workshop(page) {
  const S = mem.shop ||= { model: '' }; let job = null, cur = null, phase = 'pick', done = [], hits = new Set(), slips = 0, tool = 'hand', s = null, ending = 0;
  const box = h('div', { class: 'bench work' }), pins = h('div', { class: 'pins' }), bar = h('div', { class: 'gauge', hidden: true, 'aria-hidden': 'true' }), now = h('p', { class: 'now', hidden: true, 'aria-hidden': 'true' }), info = h('div', { class: 'paper info' }), live = h('p', { class: 'vh', 'aria-live': 'polite' }), P = [];
  const hand = Object.entries(TOOLS).map(([k, t], i) => [k, key(t, { small: true, pressed: k === tool, title: `Клавіша ${i + 1}`, onclick: () => take(k) })]);
  box.append(pins, bar, now);

  function take(k, quiet) { tool = k; hand.forEach(([q, b]) => { press(b, q === k); b.classList.remove('want'); }); s?.tool(k); if (!quiet) s?.step(cur, [...hits], phase === 'in'); }
  const left = () => cur ? Array.from({ length: count(cur) }, (_, i) => i).filter(i => !hits.has(i)) : [];
  const plan = () => phase === 'in' ? [...done].reverse() : JOBS[job].steps.filter(k => !done.includes(k));
  const ready = k => STEPS[k].needs.filter(n => JOBS[job].steps.includes(n) && !done.includes(n));

  /* ---------- дії ---------- */
  function start(k) {
    clearTimeout(ending); job = JOBS[k] ? k : null; done = []; hits = new Set(); slips = 0; phase = job ? 'out' : 'pick'; cur = job ? JOBS[job].steps[0] : null; take('hand', true); s?.home(); show();
  }
  function slip(text) { slips++; toast(text, 'no'); }
  function hit(i) { // натиснули на точку
    if (!cur || phase === 'swap' || phase === 'end') return; if (phase === 'in') { putBack(); return; }
    const need = toolOf(cur, i);
    if (tool !== need) { slip(need === 'hand' ? 'Тут досить руки, інструмент відкладіть.' : `Тут потрібен інший інструмент: ${low(TOOLS[need])}.`); hand.forEach(([k, b]) => b.classList.toggle('want', k === need)); return; }
    if (cur === 'cooler' && i !== left()[0]) { slip(`Кулер відкручують навхрест за номерами. Зараз гвинт ${left()[0] + 1}.`); return; }
    if (cur === 'wifi' && i === 2 && left().length > 1) { slip('Спершу зніміть обидві антени, інакше порвете дроти.'); return; }
    if (hits.has(i)) return; hits.add(i); const last = !left().length; s?.work(cur, i, last); if (last) advance(); else draw();
  }
  function advance() { // крок зроблено
    done.push(cur); hits = new Set(); const rest = plan();
    if (rest.length) { cur = rest.find(k => !ready(k).length) || rest[0]; show(); } else { cur = null; phase = 'swap'; if (JOBS[job].fresh) setTimeout(() => page.alive && phase !== 'pick' && s?.fresh(JOBS[job].fresh), 1800); show(); }
  }
  function putBack() { const k = cur; s?.back(k); done.pop(); cur = done[done.length - 1] || null; if (cur) show(); else finish(); }
  function finish() { phase = 'end'; s?.finish(JOBS[job].done); ending = setTimeout(() => page.alive && play('win'), 1500); show(); }
  function auto() { // «зробіть за мене»: правильний інструмент і всі точки кроку
    if (phase === 'in') { putBack(); return; } const k = cur, n = done.length; for (const i of left()) { if (toolOf(k, i) !== tool) take(toolOf(k, i), true); hit(i); if (done.length > n) break; }
  }
  function pick(k) { // натиснули на саму деталь
    if (!job) { toast('Спершу виберіть завдання.'); return; } if (phase === 'end' || phase === 'swap') return;
    if (phase === 'in') { if (k === cur) putBack(); else if (STEPS[k]) slip(`Складаємо у зворотному порядку. Зараз: ${low(STEPS[cur].t)}, тільки навпаки.`); return; }
    if (k === cur) { const i = left()[0]; if (i != null) hit(i); return; }
    if (PIECES[k]) { toast(PIECES[k]); return; } if (!STEPS[k] || done.includes(k)) return;
    if (!JOBS[job].steps.includes(k)) { toast('Для цього завдання цю деталь виймати не треба. Менше розбираєте, менше ризику.'); return; }
    const need = ready(k); if (need.length) { slip(need[0] === 'batcon' ? 'Стоп! Батарея ще під’єднана. Спершу від’єднайте її від плати.' : `Зарано. Спершу: ${low(STEPS[need[0]].t)}.`); return; }
    if (hits.size) { toast('Закінчіть почате: крок уже наполовину зроблено.'); return; } cur = k; show();
  }

  /* ---------- те, що видно ---------- */
  function frame(L, busy) { // кнопки поверх 3D-точок
    pins.classList.toggle('busy', !!busy);
    for (let n = 0; n < Math.max(L.length, P.length); n++) {
      const m = L[n]; if (!P[n]) { const b = h('button', { type: 'button', class: 'mk', onclick: () => hit(b._i) }); pins.append(b); P[n] = b; } const b = P[n]; b.hidden = !m; if (!m) continue;
      b._i = m.i; const t = phase !== 'in' && cur === 'cooler' ? String(m.i + 1) : ''; if (b.textContent !== t) b.textContent = t;
      const a = phase === 'in' ? 'Поставити назад' : count(cur) > 1 ? `${NAME[cur] || 'Точка'} ${m.i + 1} з ${count(cur)}` : STEPS[cur].t; if (b.getAttribute('aria-label') !== a) b.setAttribute('aria-label', a); b.classList.toggle('first', n === 0); b.style.transform = `translate(${m.x}px,${m.y}px) translate(-50%,-50%)`;
    }
  }
  const cost = J => { const c = COSTS.find(x => x.id === (J.cost === 'ram4' && /DDR3/.test(byId(S.model)?.ram || '') ? 'ram3' : J.cost)); return c && `${money(c.p[0])}–${money(c.p[1])} ₴`; };
  const note = k => { const a = advice(k, byId(S.model)); return a && h('p', { class: 'hint tip' + (a[1] ? ' bad' : '') }, a[0]); };
  function draw() { // лише лічильник: повний текст не перемальовуємо на кожен гвинт
    s?.step(cur, [...hits], phase === 'in'); const all = job ? JOBS[job].steps.length : 0, n = done.length; bar.hidden = !job; if (job) { const v = phase === 'out' ? n / all / 2 : phase === 'swap' ? .5 : phase === 'end' ? 1 : 1 - n / all / 2; bar.style.setProperty('--p', v); }
    now.hidden = !cur; if (cur) now.replaceChildren(h('b', null, phase === 'in' ? BACK[cur] : STEPS[cur].t), phase === 'in' ? 'натисніть на жовту точку' : `${low(TOOLS[toolOf(cur, left()[0])])}${count(cur) > 1 ? `, ${hits.size} з ${count(cur)}` : ''}`);
    const c = info.querySelector('.cnt'); if (c && cur) c.textContent = count(cur) > 1 && phase === 'out' ? `Зроблено ${hits.size} з ${count(cur)}` : '';
  }
  function show() {
    hand.forEach(([, b]) => b.classList.remove('want')); const J = JOBS[job], all = J?.steps.length; let v;
    const again = key('Інше завдання', { small: true, onclick: () => go('parts', { replace: true }) });
    if (phase === 'pick') {
      const sel = h('select', { id: 'shop-model', onchange: () => { S.model = sel.value; show(); } }, h('option', { value: '' }, 'Будь-який'), [...new Set(MODELS.map(x => x.brand))].map(b => h('optgroup', { label: b }, MODELS.filter(x => x.brand === b).map(x => h('option', { value: x.id }, x.name))))); sel.value = S.model;
      v = [h('h2', null, 'Що робимо?'), h('label', { class: 'fl', for: 'shop-model' }, h('span', null, 'Ваш ноутбук'), sel), h('div', { class: 'jobs' }, Object.entries(JOBS).map(([k, j]) => { const no = advice(k, byId(S.model))?.[1]; return h('button', { type: 'button', class: 'job chip' + (no ? ' no' : ''), onclick: () => go('parts-fix-' + k, { replace: true }) }, h('b', null, j.t), h('span', null, no ? 'у вашій моделі не вийде' : `${j.min} хв${cost(j) && k !== 'full' ? ', ' + cost(j) : ''}`)); }))];
    } else if (phase === 'swap') v = [h('h2', null, 'Розібрано'), h('p', null, J.fresh ? 'Стару деталь вийнято, на килимку вже лежить нова.' : 'Усе потрібне вийнято й лежить на килимку.'), h('p', null, 'Тепер той самий шлях назад, від останнього кроку до першого.'), h('div', { class: 'row' }, key('Складати', { kind: 'sun', small: true, onclick: () => { phase = 'in'; cur = done[done.length - 1]; show(); } }), again)];
    else if (phase === 'end') v = [h('h2', null, 'Працює!'), h('p', null, slips ? `Зібрано. ${slips} ${word(slips)} дорогою: тут вони безкоштовні.` : 'Зібрано без жодної помилки.'), h('h3', null, 'Після справжнього ремонту'), h('p', null, J.look), note(job), h('p', { class: 'hard h' + J.hard }, h('span', { class: 'seg', 'aria-hidden': 'true' }, [1, 2, 3].map(n => h('i', { class: n <= J.hard ? 'on' : null }))), HARD[J.hard]), h('div', { class: 'row' }, key('Інше завдання', { kind: 'sun', small: true, onclick: () => go('parts', { replace: true }) }), key('Ще раз', { small: true, onclick: () => start(job) })), h('p', null, link('parts-' + J.part, 'Як перевірити цю деталь перед купівлею'))];
    else {
      const k = STEPS[cur], back = phase === 'in', n = back ? all - done.length + 1 : done.length + 1;
      v = [h('p', { class: 'crumb2' }, `${J.t}. ${back ? 'Складання' : 'Розбирання'}: ${n} з ${all}`), h('h2', null, back ? BACK[cur] : k.t), h('p', null, back ? k.back : k.how), !back && h('p', { class: 'why' }, k.why),
        !back && h('p', { class: 'need' }, 'Інструмент: ', h('b', null, cur === 'wifi' ? 'Лопатка, потім викрутка PH0' : TOOLS[k.tool])), h('p', { class: 'cnt soft' }), !back && !done.length && note(job),
        h('div', { class: 'row' }, key(back ? 'Поставити' : 'Зробіть за мене', { small: true, kind: back ? 'sun' : null, onclick: auto }), again)];
      live.textContent = back ? BACK[cur] : k.t;
    }
    info.replaceChildren(...v.filter(Boolean)); draw();
  }
  const keys = e => { if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') || document.querySelector('dialog[open]')) return; const t = Object.keys(TOOLS)[+e.key - 1]; if (t) take(t); };
  addEventListener('keydown', keys); page.end(() => { removeEventListener('keydown', keys); clearTimeout(ending); });

  lazy3d(page, box, m => {
    s = m.workshop(box, { onframe: frame, onpick: pick, ontool: take, sound: play, up: () => job === 'panel' });
    // 3D могло завантажитися пізніше, ніж людина почала: наздоганяємо
    s.home(); for (const k of done) for (let i = 0; i < count(k); i++) s.work(k, i, i === count(k) - 1); hits.forEach(i => s.work(cur, i, false)); s.tool(tool); draw(); return s;
  });
  const im = h('img', { class: 'hero-still', alt: 'Ноутбук, розібраний на деталі', width: 1200, height: 900 }); load3d().then(m => { if (!m || !m.has3d()) im.src = 'img/parts.webp'; }); box.append(im);
  const read = a => { const k = /^fix-(\w+)$/.exec(a || '')?.[1]; return JOBS[k] ? k : null; };
  page.update = a => { const k = read(a); if (k !== job || !k) start(k); };
  start(read(page.arg));
  return h('div', { class: 'lab' }, h('div', { class: 'lab-l' }, box, h('div', { class: 'tools', role: 'group', 'aria-label': 'Інструмент у руці' }, hand.map(x => x[1]))), h('div', null, info, live));
}
const BACK = { plug: 'Увімкніть живлення', screws: 'Закрутіть низ', cover: 'Поставте кришку', batcon: 'Під’єднайте батарею', battery: 'Поставте батарею', ram: 'Вставте пам’ять', m2: 'Вставте SSD', ssd: 'Поставте диск 2,5″', wifi: 'Поставте Wi-Fi карту', cmos: 'Під’єднайте батарейку BIOS', cooler: 'Поставте кулер', paste: 'Нанесіть нову пасту', jack: 'Поставте роз’єм живлення', board: 'Поставте плату', kb: 'Поставте клавіатуру', bezel: 'Поставте рамку', panel: 'Поставте матрицю' };
