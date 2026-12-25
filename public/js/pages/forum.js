// Форум: список тем, тема з відповідями, нова тема. Дані дає store.js.
import { h, key, icon, press, href, link, go, mem, byId, MODELS, plural, ago, copy, full, toast, store } from '../ui.js';
import { CATS } from '../data/topics.js';
import { forum, opened, LIM } from '../store.js';
import { DOCS, TDOCS } from '../find.js';
import { searchText, norm } from '../search.js';

const R = n => `${n} ${plural(n, 'відповідь', 'відповіді', 'відповідей')}`;
export const row = t => h('a', { class: 'topic', href: href('topic-' + t.id) }, h('b', null, t.pinned && icon('pin', 17), t.title), h('span', { class: 'tmeta' }, h('span', { class: 'cat' }, CATS[t.cat].t), t.solved && h('span', { class: 'solved' }, 'Є рішення'), h('span', null, t.n ? `${R(t.n)}, остання ${ago(t.last)}` : `${t.name}, ${ago(t.at)}`), t.likes > 0 && h('span', null, `${t.likes} корисно`)));
const state = () => forum.error ? h('p', { class: 'hint bad', role: 'alert' }, forum.error) : !forum.list ? h('p', { class: 'hint' }, forum.slow ? 'Форум довго не відповідає. Щойно зв’язок з’явиться, теми завантажаться самі.' : 'Завантажуємо теми…') : null;
const draftNote = () => forum.s?.mode === 'local' ? h('p', { class: 'note' }, 'Чернетковий режим: сайт відкрито без сервера, тож ваші записи бачите тільки ви в цьому браузері. Після розміщення на хостингу форум стане спільним.') : null;

export function latest(page) {
  const box = h('div', { class: 'topics' }); page.end(forum.sub(() => { const s = state(); if (s) { box.replaceChildren(s); return; } const L = [...forum.list].sort((a, b) => b.last.localeCompare(a.last)).slice(0, 5); box.replaceChildren(...(L.length ? L.map(row) : [h('p', { class: 'hint' }, 'Тем ще немає. Почніть першу.')])); }));
  return h('section', { class: 'band' }, h('div', { class: 'in' }, h('h2', null, 'Свіже на форумі'), box, h('p', { class: 'row' }, key('Усі теми', { icon: 'forum', href: href('forum') }), key('Запитати', { kind: 'sun', icon: 'plus', href: href('new-topic') }))));
}

/* ---------- список ---------- */
export function list(page) {
  page.title = 'Форум'; const S = mem.forum; S.sort ||= 'last'; if (CATS[page.arg]) S.cat = page.arg; else if (page.arg !== 'all') S.cat = S.cat || '';
  const box = h('div', { class: 'topics' }), count = h('p', { class: 'hint', 'aria-live': 'polite' }), top = h('div');
  const q = h('input', { type: 'search', id: 'q-forum', value: S.q || '', placeholder: 'Пошук у темах', 'aria-label': 'Пошук у темах форуму', autocomplete: 'off', oninput: () => { S.q = q.value; draw(); } });
  const cats = [['', 'Усі'], ...Object.entries(CATS).map(([k, c]) => [k, c.t])].map(([k, t]) => { const b = key(t, { small: true, pressed: (S.cat || '') === k, onclick: () => { S.cat = k; cats.forEach(([x, y]) => press(x, y === k)); draw(); } }); return [b, k]; });
  const sort = h('select', { id: 'forum-sort', 'aria-label': 'Порядок тем', onchange: () => { S.sort = sort.value; draw(); } }, h('option', { value: 'last' }, 'Спершу свіжі'), h('option', { value: 'like' }, 'Найкорисніші'), h('option', { value: 'none' }, 'Без відповіді')); sort.value = S.sort;
  function draw() {
    const s = state(); top.replaceChildren(...[draftNote()].filter(Boolean)); if (s) { box.replaceChildren(s); count.textContent = ''; return; }
    let L = forum.list.filter(t => !S.cat || t.cat === S.cat); if (norm(S.q)) { const f = new Set(searchText(S.q, TDOCS(), 100).map(d => d.r.slice(6))), n = norm(S.q); L = L.filter(t => f.has(t.id) || norm(t.title + ' ' + t.name).includes(n)); }
    if (S.sort === 'none') L = L.filter(t => !t.n && !t.solved); L = [...L].sort((a, b) => (norm(S.q) ? 0 : b.pinned - a.pinned) || (S.sort === 'like' ? b.likes - a.likes : 0) || b.last.localeCompare(a.last));
    count.textContent = `${L.length} ${plural(L.length, 'тема', 'теми', 'тем')}`; box.replaceChildren(...(L.length ? L.map(row) : [h('p', { class: 'hint' }, S.q ? 'За цим запитом тем немає. Поставте запитання першими.' : 'Тут поки порожньо.')]));
  }
  page.update = a => { if (CATS[a]) { S.cat = a; cats.forEach(([x, y]) => press(x, y === a)); draw(); } return true; };
  page.end(forum.sub(draw)); return h('section', { class: 'band' }, h('div', { class: 'in' }, h('header', { class: 'phead side-key' }, h('div', null, h('h1', { tabindex: -1 }, 'Форум'), h('p', { class: 'lead' }, 'Поради щодо покупки, ремонт, Windows і Linux, оголошення. Без реєстрації.')), key('Нова тема', { kind: 'sun', icon: 'plus', href: href('new-topic') })), top, h('div', { class: 'fbar' }, h('div', { class: 'frow' }, cats.map(c => c[0])), h('div', { class: 'frow' }, q, sort)), count, box, moderation(page)));
}
// вхід модератора є лише на хостингу; в артефакті модератор - власник
function moderation(page) {
  const box = h('div'); opened.then(s => { if (!page.alive || s?.mode !== 'api') return; const i = h('input', { type: 'password', id: 'adm', autocomplete: 'current-password', 'aria-label': 'Ключ модератора' }), out = h('p', { class: 'hint' }, s.me.admin ? 'Ви модератор: у темах видно «Закріпити» і «Видалити».' : ''); box.append(h('details', { class: 'mod' }, h('summary', null, 'Для модератора'), h('form', { class: 'frow', onsubmit: async e => { e.preventDefault(); const ok = await s.login(i.value).catch(() => false); i.value = ''; out.textContent = ok ? 'Ви модератор: у темах видно «Закріпити» і «Видалити».' : 'Ключ не підійшов.'; } }, i, key('Увійти', { small: true, type: 'submit' })), out)); }); return box;
}

/* ---------- текст користувача: абзаци й посилання, жодної розмітки ---------- */
function body(t) {
  return h('div', { class: 'utext' }, t.split(/\n{2,}/).map(p => h('p', null, p.split('\n').flatMap((l, i) => [i ? h('br') : null, ...l.split(/(https:\/\/[^\s<>"']+)/g).map((x, j) => { if (!(j % 2)) return x; const u = x.replace(/[.,;:!?)]+$/, ''); return [h('a', { href: u, target: '_blank', rel: 'nofollow ugc noopener' }, u.length > 60 ? u.slice(0, 57) + '…' : u), x.slice(u.length)]; })]))));
}
// друге натискання підтверджує: вікон confirm() тут немає
function sureKey(text, sure, f) { let t = 0; const b = key(text, { small: true, icon: 'trash', onclick: () => { if (b.dataset.sure) { clearTimeout(t); f(); return; } b.dataset.sure = 1; b.querySelector('span span').textContent = sure; t = setTimeout(() => { delete b.dataset.sure; b.querySelector('span span').textContent = text; }, 4000); } }); return b; }
const run = async (p, ok) => { try { const x = await p; if (ok) toast(ok); return x ?? true; } catch (e) { toast(e.message || 'Не вдалося зберегти.'); return null; } };
const nameField = id => { const i = h('input', { type: 'text', id, maxlength: LIM.name, placeholder: 'Наприклад, Оленка', autocomplete: 'nickname', value: store.get('name', ''), oninput: () => store.set('name', i.value.trim()) }); return i; };

/* ---------- тема ---------- */
export function topic(page) {
  const id = page.arg, box = h('div', null, h('p', { class: 'hint' }, 'Завантажуємо тему…')), post = h('article', { class: 'paper post' }), reps = h('div', { class: 'reps' }), n = h('h2'); let shown = false, foot = null; if (!/^[a-z0-9-]{3,40}$/.test(id)) return null;
  page.title = 'Тема форуму';
  opened.then(s => {
    if (!page.alive) return; if (!s) { box.replaceChildren(h('p', { class: 'hint bad' }, forum.error)); return; }
    const like = (x, r) => key(x.likes ? `Корисно, ${x.likes}` : 'Корисно', { small: true, icon: 'up', pressed: x.liked, onclick: () => run(s.like(id, r, !x.liked)) });
    const draw = ({ topic: t, replies: L }) => {
      if (!t) { box.replaceChildren(h('h1', { tabindex: -1 }, 'Цієї теми вже немає'), h('p', { class: 'row' }, key('До форуму', { kind: 'sun', href: href('forum') }))); shown = false; return; }
      const m = byId(t.model); document.title = `${t.title} | Зозулька`;
      post.replaceChildren(h('p', { class: 'by' }, h('span', null, h('b', null, t.name), `, ${ago(t.at)}`), t.solved && h('span', { class: 'solved' }, 'Є рішення')), body(t.text), m && h('p', { class: 'about' }, 'Про модель ', link('model-' + m.id, m.name)),
        h('div', { class: 'row' }, like(t), key('Посилання', { small: true, icon: 'link', onclick: () => copy(full('topic-' + id), 'Посилання скопійовано') }), t.can && key(t.solved ? 'Зняти «Є рішення»' : 'Позначити вирішеною', { small: true, icon: 'check', onclick: () => run(s.solve(id, !t.solved)) }), s.me.admin && key(t.pinned ? 'Відкріпити' : 'Закріпити', { small: true, icon: 'pin', onclick: () => run(s.pin(id, !t.pinned)) }), t.can && sureKey('Видалити', 'Точно видалити тему?', async () => { if (await run(s.remove(id), 'Тему видалено')) go('forum', { replace: true }); })));
      const Z = (L || []).sort((a, b) => a.at.localeCompare(b.at)); n.textContent = Z.length ? R(Z.length) : 'Відповідей ще немає';
      reps.replaceChildren(...Z.map(r => h('article', { class: 'paper post' }, h('p', { class: 'by' }, h('span', null, h('b', null, r.name), `, ${ago(r.at)}`)), body(r.text), h('div', { class: 'row' }, like(r, r.id), r.can && sureKey('Видалити', 'Точно видалити?', () => run(s.remove(id, r.id), 'Відповідь видалено'))))));
      if (!shown) { shown = true; foot ||= replyForm(s, id); box.replaceChildren(...[h('h1', { tabindex: -1 }, t.title), draftNote(), post, n, reps, foot].filter(Boolean)); }
    };
    page.end(s.open(id, draw, e => box.replaceChildren(h('p', { class: 'hint bad' }, e.message || 'Тему не вдалося завантажити.'))));
  });
  return h('section', { class: 'band' }, h('div', { class: 'in narrow' }, h('p', { class: 'crumb' }, link('forum', 'Форум')), box));
}
function replyForm(s, id) {
  if (!s.me.write) return h('p', { class: 'note' }, 'Ви можете читати форум, але не писати: власник відкрив сайт лише для перегляду.');
  const t = h('textarea', { id: 'reply-text', rows: 5, maxlength: LIM.text, required: true, value: mem.replies[id] || '', oninput: () => { mem.replies[id] = t.value; } }), nm = nameField('reply-name'), hp = trap(), since = Date.now(), b = key('Відповісти', { kind: 'sun', type: 'submit' });
  return h('form', { class: 'paper form', onsubmit: async e => { e.preventDefault(); if (t.value.trim().length < 2) { t.focus(); return; } b.disabled = true; const ok = await run(s.reply(id, { text: t.value.trim(), name: nm.value.trim() || 'Гість', ...(s.mode === 'api' ? { hp: hp.value, ms: Date.now() - since } : {}) }), 'Відповідь додано'); b.disabled = false; if (ok) { t.value = ''; delete mem.replies[id]; } } }, h('h2', null, 'Ваша відповідь'), h('label', null, h('span', null, 'Текст'), t), h('label', null, h('span', null, 'Ім’я або нік'), nm), hp.parentNode ? null : hp, h('div', { class: 'row' }, b));
}
const trap = () => h('input', { type: 'text', name: 'website', class: 'vh', tabindex: -1, autocomplete: 'off', 'aria-hidden': 'true' }); // пастка для ботів

/* ---------- нова тема ---------- */
export function compose(page) {
  page.title = 'Нова тема'; const D = mem.draft, pre = byId(page.arg.replace(/^topic-?/, '')); if (pre) { D.model = pre.id; D.cat ||= 'choose'; }
  const since = Date.now(), hp = trap(), like = h('div', { class: 'maybe', hidden: true }), warn = h('p', { class: 'hint bad', role: 'alert', hidden: true }), top = h('div');
  const cat = h('select', { id: 'nt-cat', onchange: () => { D.cat = cat.value; tip(); } }, Object.entries(CATS).map(([k, c]) => h('option', { value: k }, c.t))); cat.value = D.cat || 'choose';
  const model = h('select', { id: 'nt-model', onchange: () => { D.model = model.value; } }, h('option', { value: '' }, 'Не про конкретну модель'), [...new Set(MODELS.map(x => x.brand))].map(b => h('optgroup', { label: b }, MODELS.filter(x => x.brand === b).map(x => h('option', { value: x.id }, x.name))))); model.value = D.model || '';
  const title = h('input', { type: 'text', id: 'nt-title', maxlength: LIM.title, required: true, value: D.title || '', placeholder: 'T480: не заряджається через USB-C', autocomplete: 'off', oninput: () => { D.title = title.value; same(); } }), text = h('textarea', { id: 'nt-text', rows: 9, maxlength: LIM.text, required: true, value: D.text || '', oninput: () => { D.text = text.value; } }), hint = h('p', { class: 'hint in' }), nm = nameField('nt-name'), b = key('Опублікувати', { kind: 'sun', type: 'submit' });
  const tip = () => { hint.textContent = { choose: 'Вкажіть бюджет, місто і для чого ноутбук.', repair: 'Напишіть модель, що сталося, коли почалося і що вже пробували.', system: 'Напишіть модель, версію системи та точний текст помилки.', market: 'Вкажіть ціну, стан батареї, вади та посилання на справжні фото. Телефон краще передати особисто.' }[cat.value]; }; tip();
  const same = () => { const L = searchText(title.value, [...TDOCS(), ...DOCS()], 3); like.hidden = !L.length; like.replaceChildren(h('b', null, 'Можливо, відповідь уже є'), ...L.map(d => link(d.r, d.title))); }; page.end(forum.sub(() => top.replaceChildren(...[draftNote(), forum.error && h('p', { class: 'hint bad' }, forum.error), forum.s && !forum.s.me.write && h('p', { class: 'note' }, 'Ви можете читати форум, але не писати: власник відкрив сайт лише для перегляду.')].filter(Boolean)))); if (D.title) same();
  const send = async e => {
    e.preventDefault(); warn.hidden = true; const s = await opened; const bad = title.value.trim().length < 6 ? ['Назва закоротка: опишіть суть кількома словами.', title] : text.value.trim().length < 10 ? ['Додайте трохи подробиць, інакше складно допомогти.', text] : !s ? [forum.error, null] : null; if (bad) { warn.textContent = bad[0]; warn.hidden = false; bad[1]?.focus(); return; }
    b.disabled = true; const id = await run(s.create({ title: title.value.trim(), text: text.value.trim(), cat: cat.value, model: model.value, name: nm.value.trim() || 'Гість', ...(s.mode === 'api' ? { hp: hp.value, ms: Date.now() - since } : {}) }), 'Тему опубліковано'); b.disabled = false; if (id) { for (const k of Object.keys(D)) delete D[k]; go('topic-' + id, { replace: true }); }
  };
  return h('section', { class: 'band' }, h('div', { class: 'in narrow' }, h('p', { class: 'crumb' }, link('forum', 'Форум')), h('header', { class: 'phead' }, h('h1', { tabindex: -1 }, 'Нова тема')), top, h('form', { class: 'paper form', novalidate: true, onsubmit: send }, h('label', null, h('span', null, 'Розділ'), cat), hint, h('label', null, h('span', null, 'Назва'), title), like, h('label', null, h('span', null, 'Подробиці'), text), h('div', { class: 'pairf' }, h('label', null, h('span', null, 'Модель'), model), h('label', null, h('span', null, 'Ім’я або нік'), nm)), hp, warn, h('div', { class: 'row' }, b))));
}
