// Майстерня: вибраний ноутбук, інструмент у руці, крок за кроком розібрати, замінити й зібрати назад.
// Два режими: завдання (кроки в найкоротшому порядку) і вільний розбір (будь-що, що зараз не заважає іншому).
// Стан розбирання рахує dismantle.js, тут лише правила гри й те, що видно на сторінці.
import { h, key, press, go, link, lazy3d, mem, byId, money, plural, toast, load3d, guts, insides } from '../ui.js';
import { STEPS, NEEDS, JOBS, TOOLS, advice, say, of } from '../data/repair.js';
import { dismantle } from '../dismantle.js';
import { COSTS, HARD } from '../data/guide.js';
import { play } from '../audio/sfx.js';

const PIECES = { lid: 'Кришку з екраном тут чіпати не треба. Для екрана є окреме завдання.', pad: 'Це корпус. Він лишається на місці.', odd: 'Привід DVD тримає один гвинт знизу: виймається без розбирання й нічому не заважає.' };
const SCREWS = { screws: 1, m2: 1, cooler: 1, board: 1, kb: 1, panel: 1, battery: 1 }; // кроки, де кожна точка це гвинт
const low = t => /^[A-ZА-Я]{2}/.test(t) ? t : t[0].toLowerCase() + t.slice(1);

export default function workshop(page) {
  const m = byId(mem.shop.model), I = insides(m), b = dismantle(I, NEEDS), T = (k, f = 't') => say(k, f, I);
  let job = null, cur = null, phase = 'pick', goal = [], slips = 0, tool = 'hand', s = null, ending = 0, seeking = 0, fresh = null, back = false; // back: у вільному розборі вибрану деталь ставимо назад
  const box = h('div', { class: 'bench work' }), pins = h('div', { class: 'pins' }), bar = h('div', { class: 'gauge', hidden: true, 'aria-hidden': 'true' }), now = h('p', { class: 'now', hidden: true, 'aria-hidden': 'true' }), info = h('div', { class: 'paper info' }), live = h('p', { class: 'vh', 'aria-live': 'polite' }), P = [];
  const hand = Object.entries(TOOLS).map(([k, t], i) => [k, key(t, { small: true, pressed: k === tool, title: `Клавіша ${i + 1}`, onclick: () => take(k) })]);
  const eye = key('Де це?', { small: true, icon: 'search', title: 'Показати деталь крізь корпус', onclick: () => look() });
  const cam = h('div', { class: 'cam', role: 'group', 'aria-label': 'Камера' }, eye, key('Ближче', { small: true, icon: 'plus', hide: true, title: 'Ближче', onclick: () => s?.zoom(.8) }), key('Далі', { small: true, icon: 'minus', hide: true, title: 'Далі', onclick: () => s?.zoom(1.25) }), key('Повернути', { small: true, icon: 'turn', hide: true, title: 'Повернути', onclick: () => s?.turn(.7) }));
  box.append(pins, bar, now, cam);

  const toolOf = (k, i) => k === 'wifi' && i === 2 ? 'ph0' : T(k, 'tool'), dot = k => STEPS[k].dot ? T(k, 'dot') : 'Точка';
  const inward = () => phase === 'in' || (phase === 'free' && back), closed = () => !b.out.length && !b.busy();
  const tray = () => b.out.reduce((n, k) => n + (k === 'wifi' ? 1 : SCREWS[k] && !(k === 'battery' && I.mac) ? b.count(k) : 0), 0) + (cur && SCREWS[cur] && !(cur === 'battery' && I.mac) ? b.done(cur).length : 0);
  const free = () => b.all.filter(k => b.can(k));
  function sync() { s?.step(cur, cur ? b.done(cur) : [], inward(), phase === 'free' && !cur ? free() : [], closed() || (phase === 'free' && !cur && !b.isOut('screws') && b.isOut('bezel'))); }
  function take(k, quiet) { tool = k; hand.forEach(([q, x]) => { press(x, q === k); x.classList.remove('want'); }); s?.tool(k); if (!quiet) sync(); }
  function look(k = cur) { if (!s || !k) return; clearTimeout(seeking); s.seek(k); seeking = setTimeout(() => page.alive && s.seek(null), 2200); }

  /* ---------- дії ---------- */
  const reset = () => { clearTimeout(ending); b.reset(); goal = []; slips = 0; cur = null; fresh = null; back = false; take('hand', true); s?.home(); };
  function start(k) { reset(); if (k && box.isConnected && box.getBoundingClientRect().top < 0) scrollTo({ top: box.getBoundingClientRect().top + scrollY - 12, behavior: 'smooth' }); job = JOBS[k] && !advice(k, m, I)[1] ? k : null; phase = job ? 'out' : k === 'free' ? 'free' : 'pick'; if (job) { goal = b.path(of(JOBS[job].goal, I)); cur = goal[0]; } show(); if (JOBS[k] && !job) toast(advice(k, m, I)[0], 'no'); }
  function slip(text) { slips++; toast(text, 'no'); }
  const why = k => { // чому крок зараз неможливий
    if (b.shut(k)) return 'Екран розбирають на закритому корпусі. Спершу поставте кришку й закрутіть низ.';
    const q = b.locks(k)[0]; return q === 'batcon' ? 'Стоп! Батарея ще під’єднана. Спершу від’єднайте її від плати.' : q && `Зарано. Спершу: ${low(T(q))}.`;
  };
  function hit(i) { // натиснули на точку
    if (phase === 'swap' || phase === 'end') return; if (!cur) { choose(P[i]?._k); return; } if (inward()) { putBack(); return; }
    const need = toolOf(cur, i), left = b.left(cur); if (!left.includes(i)) return;
    if (tool !== need) { slip(need === 'hand' ? 'Тут досить руки, інструмент відкладіть.' : `Тут потрібен інший інструмент: ${low(TOOLS[need])}.`); hand.forEach(([k, x]) => x.classList.toggle('want', k === need)); return; }
    if (cur === 'cooler' && i !== left[0]) { slip(`Гвинти відкручують навхрест за номерами. Зараз гвинт ${left[0] + 1}.`); return; }
    if (cur === 'wifi' && i === 2 && left.length > 1) { slip('Спершу зніміть обидві антени, інакше порвете дроти.'); return; }
    const last = left.length === 1; b.hit(cur, i); s?.work(cur, i, last); if (last) advance(); else draw();
  }
  function advance() { // крок зроблено
    if (phase === 'free') { cur = null; show(); return; }
    cur = goal.find(k => !b.isOut(k)) || null; if (cur) { show(); return; }
    phase = 'swap'; fresh = JOBS[job].fresh ? of(JOBS[job].fresh, I) : null; if (fresh) setTimeout(() => page.alive && phase !== 'pick' && phase !== 'out' && fresh && s?.fresh(fresh), 1800); show();
  }
  function putBack() {
    const k = cur; s?.back(k); b.put(k);
    if (phase === 'free') { cur = null; back = false; if (closed()) toast('Зібрано, усе на місці.', 'win'); show(); return; }
    cur = b.out[b.out.length - 1] || null; if (cur) show(); else finish();
  }
  function undo() { // крок назад: спершу скасовуємо почате, потім останню зняту деталь
    const half = b.busy(), k = half || b.out[b.out.length - 1]; if (!k) return; s?.back(k, true); b.put(k); back = false; cur = phase === 'free' && !half ? null : k; show();
  }
  function finish() { phase = 'end'; s?.finish(of(JOBS[job].done, I)); ending = setTimeout(() => page.alive && play('win'), 1500); show(); }
  function auto(k = cur) { for (const i of b.left(k)) { const t = toolOf(k, i); if (t !== tool) take(t, true); const last = b.left(k).length === 1; b.hit(k, i); s?.work(k, i, last); } } // зробити крок правильним інструментом
  function reach(k) { b.path([k]).filter(q => q !== k && !b.isOut(q)).forEach(q => auto(q)); cur = k; back = false; show(); }
  function choose(k) { // вільний розбір: узяти деталь
    if (!k || !STEPS[k]) return; if (!b.has(k)) { toast('У цій моделі такої деталі окремо немає.'); return; } const half = b.busy();
    if (half && half !== k) { toast(`Закінчіть почате: ${low(T(half))}.`); return; }
    if (b.isOut(k)) { const q = b.blocks(k); if (q.length) { slip(`Спершу поставте: ${low(T(q[q.length - 1], 's'))}.`); return; } back = true; cur = k; show(); return; }
    if (!b.can(k)) { slip(why(k)); return; } back = false; cur = k; show();
  }
  function pick(k) { // натиснули на саму деталь
    if (phase === 'pick') { toast('Спершу виберіть завдання.'); return; } if (phase === 'end' || phase === 'swap') return;
    if (k === cur) { if (inward()) putBack(); else hit(b.left(k)[0]); return; }
    if (PIECES[k]) { toast(PIECES[k]); return; } if (phase === 'free') { choose(k); return; } if (!STEPS[k]) return;
    if (phase === 'in') { slip(`Складаємо у зворотному порядку. Зараз: ${low(T(cur, 'b'))}.`); return; }
    if (b.isOut(k)) return; if (!goal.includes(k)) { toast('Для цього завдання цю деталь виймати не треба. Менше розбираєте, менше ризику.'); return; }
    const w = why(k); if (w) { slip(w); return; } if (b.busy()) { toast('Закінчіть почате: крок уже наполовину зроблено.'); return; } cur = k; show();
  }

  /* ---------- те, що видно ---------- */
  function frame(L, busy) { // кнопки поверх 3D-точок
    pins.classList.toggle('busy', !!busy);
    for (let n = 0; n < Math.max(L.length, P.length); n++) {
      const q = L[n]; if (!P[n]) { const x = h('button', { type: 'button', class: 'mk', onclick: () => x._k ? choose(x._k) : hit(x._i) }); pins.append(x); P[n] = x; } const x = P[n]; x.hidden = !q; if (!q) continue;
      x._i = q.i; x._k = q.k; const t = !q.k && !inward() && cur === 'cooler' ? String(q.i + 1) : ''; if (x.textContent !== t) x.textContent = t;
      const a = q.k ? T(q.k) : !cur ? '' : inward() ? T(cur, 'b') : b.count(cur) > 1 ? `${dot(cur)} ${q.i + 1} з ${b.count(cur)}` : T(cur); if (x.getAttribute('aria-label') !== a) { x.setAttribute('aria-label', a); x.title = q.k ? a : ''; } x.classList.toggle('first', n === 0 && !q.k); x.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%)`;
    }
  }
  const cost = J => { const c = COSTS.find(x => x.id === (J.cost === 'ram4' && I.ramT === 'DDR3' ? 'ram3' : J.cost)); return c && `${money(c.p[0])}–${money(c.p[1])} ₴`; };
  const note = k => { const a = advice(k, m, I); return a && h('p', { class: 'hint tip' + (a[1] ? ' bad' : '') }, a[0]); };
  function draw() { // лише лічильник: повний текст не перемальовуємо на кожен гвинт
    sync(); const all = goal.length, n = b.out.length; bar.hidden = !job; if (job) bar.style.setProperty('--p', phase === 'out' ? n / all / 2 : phase === 'swap' ? .5 : phase === 'end' ? 1 : 1 - n / all / 2);
    const d = cur ? b.done(cur).length : 0, c = cur ? b.count(cur) : 0; eye.hidden = !cur || ['plug', 'screws'].includes(cur);
    now.hidden = !cur; if (cur) now.replaceChildren(h('b', null, T(cur, inward() ? 'b' : 't')), inward() ? 'натисніть на жовту точку' : `${low(TOOLS[toolOf(cur, b.left(cur)[0])])}${c > 1 ? `, ${d} з ${c}` : ''}`);
    const e = info.querySelector('.cnt'); if (e) { const g = tray(); e.textContent = [cur && c > 1 && !inward() && `Зроблено ${d} з ${c}`, g && `У лотку ${g} ${plural(g, 'гвинт', 'гвинти', 'гвинтів')}`].filter(Boolean).join('. '); }
    const u = info.querySelector('.undo'); if (u) u.disabled = closed();
  }
  function facts() { // що всередині саме цієї моделі
    const L = [['Низ', `${I.screws} ${plural(I.screws, 'гвинт', 'гвинти', 'гвинтів')}${I.mac ? ' P5' : ''}`], ['Пам’ять', I.ram ? `${I.ram} ${plural(I.ram, 'слот', 'слоти', 'слотів')} ${I.ramT}${I.chips ? ', решта розпаяна' : ''}` : 'розпаяна'], ['Диск', [I.m2 && (I.m2 > 1 ? 'два M.2' : 'M.2'), I.bay && 'відсік 2,5″'].filter(Boolean).join(' і ') || 'розпаяний'], ['Батарея', I.ext === 'pair' ? 'задня і вбудована' : I.ext ? 'задня, без розбирання' : I.mac ? 'вклеєна' : 'вбудована'], ['Охолодження', I.plan === 'cool' ? 'без вентилятора' : I.plan === 'twin' ? 'два вентилятори' : 'один вентилятор']];
    return h('dl', { class: 'guts' }, L.map(([a, v]) => h('div', null, h('dt', null, a), h('dd', null, v))));
  }
  const row = (k, right, cls, f) => h('button', { type: 'button', class: 'job chip ' + cls, onclick: f }, h('b', null, T(k, 's')), h('span', null, right));
  function show() {
    hand.forEach(([, x]) => x.classList.remove('want')); const J = JOBS[job], all = goal.length; let v;
    const again = key('Інше завдання', { small: true, onclick: () => go('parts', { replace: true }) }), un = key('Крок назад', { small: true, onclick: undo }); un.classList.add('undo');
    if (phase === 'pick') {
      v = [h('h2', null, m.name), facts(), h('h3', null, 'Що робимо?'), h('div', { class: 'jobs' }, Object.entries(JOBS).map(([k, j]) => { const no = advice(k, m, I)[1]; return h('button', { type: 'button', class: 'job chip' + (no ? ' no' : ''), onclick: () => no ? toast(advice(k, m, I)[0], 'no') : go('parts-fix-' + k, { replace: true }) }, h('b', null, j.t), h('span', null, no ? 'не вийде' : `${of(j.min, I)} хв${j.cost ? ', ' + cost(j) : ''}`)); }),
        h('button', { type: 'button', class: 'job chip', onclick: () => go('parts-free', { replace: true }) }, h('b', null, 'Вільний розбір'), h('span', null, 'у своєму порядку')))];
    } else if (phase === 'swap') v = [h('h2', null, 'Розібрано'), h('p', null, fresh ? 'Стару деталь вийнято, на килимку вже лежить нова.' : 'Усе потрібне вийнято й лежить на килимку.'), h('p', null, 'Тепер той самий шлях назад, від останнього кроку до першого.'), h('p', { class: 'cnt soft' }), h('div', { class: 'row' }, key('Складати', { kind: 'sun', small: true, onclick: () => { phase = 'in'; cur = b.out[b.out.length - 1]; show(); } }), again)];
    else if (phase === 'end') v = [h('h2', null, 'Працює!'), h('p', null, slips ? `Зібрано. ${slips} ${plural(slips, 'помилка', 'помилки', 'помилок')} дорогою: тут вони безкоштовні.` : 'Зібрано без жодної помилки.'), h('h3', null, 'Після справжнього ремонту'), h('p', null, J.look), note(job), h('p', { class: 'hard h' + J.hard }, h('span', { class: 'seg', 'aria-hidden': 'true' }, [1, 2, 3].map(n => h('i', { class: n <= J.hard ? 'on' : null }))), HARD[J.hard]), h('div', { class: 'row' }, key('Інше завдання', { kind: 'sun', small: true, onclick: () => go('parts', { replace: true }) }), key('Ще раз', { small: true, onclick: () => start(job) })), h('p', null, link('parts-' + J.part, 'Як перевірити цю деталь перед купівлею'))];
    else if (phase === 'free' && !cur) {
      const can = free(), lock = b.all.filter(k => !b.isOut(k) && !can.includes(k)), out = [...b.out].reverse();
      v = [h('h2', null, 'Вільний розбір'), h('p', null, out.length ? 'Натисніть на деталь у 3D або в списку. Те, що лежить на килимку, ставиться назад так само.' : `${m.name} чекає на столі. Почніть із живлення.`), h('p', { class: 'cnt soft' }),
        can.length > 0 && h('h3', null, 'Можна зняти'), h('div', { class: 'jobs' }, can.map(k => row(k, low(TOOLS[toolOf(k, 0)]), '', () => choose(k)))),
        out.length > 0 && h('h3', null, 'На килимку'), h('div', { class: 'jobs' }, out.map(k => row(k, b.back(k) ? 'поставити' : `заважає: ${low(T(b.blocks(k).at(-1), 's'))}`, b.back(k) ? '' : 'no', () => choose(k)))),
        lock.length > 0 && h('h3', null, 'Ще не дістатися'), h('div', { class: 'jobs' }, lock.map(k => row(k, b.shut(k) ? 'закрийте низ' : 'розібрати до неї', 'no', () => b.shut(k) ? slip(why(k)) : reach(k)))),
        h('div', { class: 'row' }, out.length > 0 && key('Зібрати все', { small: true, kind: 'sun', onclick: () => { [...b.out].reverse().forEach(k => { s?.back(k); b.put(k); }); toast('Зібрано, усе на місці.', 'win'); show(); } }), un, again)];
    } else {
      const rev = inward(), n = rev ? all - b.out.length + 1 : b.out.length + 1;
      v = [h('p', { class: 'crumb2' }, job ? `${J.t}. ${rev ? 'Складання' : 'Розбирання'}: ${n} з ${all}` : 'Вільний розбір'), h('h2', null, T(cur, rev ? 'b' : 't')), h('p', null, T(cur, rev ? 'back' : 'how')), !rev && h('p', { class: 'why' }, T(cur, 'why')),
        !rev && h('p', { class: 'need' }, 'Інструмент: ', h('b', null, cur === 'wifi' ? 'Лопатка, потім викрутка PH0' : TOOLS[T(cur, 'tool')])), h('p', { class: 'cnt soft' }), job && !rev && !b.out.length && note(job),
        h('div', { class: 'row' }, key(rev ? 'Поставити' : 'Зробіть за мене', { small: true, kind: rev ? 'sun' : null, onclick: () => { if (rev) putBack(); else { auto(); advance(); } } }), phase === 'free' ? key('До списку', { small: true, onclick: () => { if (b.busy()) undo(); cur = null; back = false; show(); } }) : again, phase !== 'in' && un),
        job && h('details', { class: 'way', open: innerWidth > 860 }, h('summary', null, `Увесь шлях: ${all} ${plural(all, 'крок', 'кроки', 'кроків')}`), h('ol', null, (rev ? [...goal].reverse() : goal).map(k => { const done = b.isOut(k) !== rev; return h('li', { class: k === cur ? 'on' : done ? 'ok' : null, 'aria-current': k === cur ? 'step' : null }, T(k, rev ? 'b' : 't')); })))];
      live.textContent = T(cur, rev ? 'b' : 't');
    }
    info.replaceChildren(...v.filter(Boolean)); draw();
  }
  const keys = e => { if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') || document.querySelector('dialog[open]')) return; const t = Object.keys(TOOLS)[+e.key - 1]; if (t) take(t); };
  addEventListener('keydown', keys); page.end(() => { removeEventListener('keydown', keys); clearTimeout(ending); clearTimeout(seeking); });

  lazy3d(page, box, S3 => {
    s = S3.workshop(box, guts(m), { onframe: frame, onpick: pick, ontool: take, sound: play });
    // 3D могло завантажитися пізніше, ніж людина почала: наздоганяємо
    s.home(); for (const k of b.out) for (let i = 0; i < b.count(k); i++) s.work(k, i, i === b.count(k) - 1); if (cur) b.done(cur).forEach(i => s.work(cur, i, false)); s.tool(tool); draw(); return s;
  });
  const im = h('img', { class: 'hero-still', alt: 'Ноутбук, розібраний на деталі', width: 1200, height: 900 }); load3d().then(q => { if (!q || !q.has3d()) im.src = 'img/parts.webp'; }); box.append(im);
  const read = a => a === 'free' ? a : (k => JOBS[k] ? k : null)(/^fix-(\w+)$/.exec(a || '')?.[1]);
  page.update = a => { const k = read(a); if (k !== (phase === 'free' ? 'free' : job) || !k) start(k); };
  start(read(page.arg));
  return h('div', { class: 'lab' }, h('div', { class: 'lab-l' }, box, h('div', { class: 'tools', role: 'group', 'aria-label': 'Інструмент у руці' }, hand.map(x => x[1]))), h('div', null, info, live));
}
