// СХОВИЩЕ ФОРУМУ. Одна й та сама сторінка працює в трьох місцях:
//   claude  - сайт відкрито як артефакт Claude, теми лежать у його базі
//   api     - сайт на хостингу, теми лежать у базі D1 (див. worker/index.js)
//   local   - сайт відкрито без сервера: чернетковий режим, усе бачите лише ви
import { TOPICS, CATS } from './data/topics.js';
import { store } from './ui.js';

const wait = ms => new Promise(r => setTimeout(() => r(null), ms));
const cut = (s, n) => String(s ?? '').replace(/\r/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const date = x => { const d = new Date(x); return Number.isFinite(+d) ? d.toISOString() : '1970-01-01T00:00:00.000Z'; };
const on = o => o && typeof o === 'object' ? Object.entries(o).filter(([, v]) => v) : [];
export const LIM = { title: 120, text: 4000, name: 30 };

// чужі дані приводимо до відомого вигляду, хоч би що там лежало
function topic(id, d, me, admin) {
  const rep = on(d.replies), likes = on(d.likes), last = rep.map(r => date(r[1])).sort().pop();
  return { id, title: cut(d.title, LIM.title) || 'Без назви', text: cut(d.text, LIM.text), cat: CATS[d.cat] ? d.cat : 'choose', model: typeof d.model === 'string' ? d.model : '', name: cut(d.name, LIM.name) || 'Гість', at: date(d.at), last: last || date(d.at), n: rep.length, likes: likes.length, liked: !!me && likes.some(l => l[0] === me), pinned: !!d.pinned, solved: !!d.solved, mine: !!me && d.by === me, can: admin || (!!me && d.by === me) };
}
const reply = (id, d, me, admin) => { const l = on(d.likes); return { id, text: cut(d.text, LIM.text), name: cut(d.name, LIM.name) || 'Гість', at: date(d.at), likes: l.length, liked: !!me && l.some(x => x[0] === me), mine: !!me && d.by === me, can: admin || (!!me && d.by === me) }; };
const WHY = { quota_exceeded: 'Форум заповнений: нові записи поки не зберігаються.', resource_exhausted: 'Забагато дій поспіль. Зачекайте хвилину.', invalid_argument: 'Ви можете читати, але не писати: власник відкрив сайт лише для перегляду.', revoked: 'Доступ до форуму втрачено. Відкрийте сторінку знову.', not_granted: 'Форум тут недоступний.' };
const say = e => new Error(WHY[e?.code] || e?.human || 'Не вдалося зберегти. Перевірте з’єднання і спробуйте ще раз.');

/* ---------- Claude ---------- */
async function claudeStore() {
  const db = await Promise.race([window.claude.use('db').catch(() => null), wait(12000)]); if (!db) return null;
  const user = await Promise.race([window.claude.use('user').catch(() => null), wait(4000)]);
  const me = await user?.id?.() || '', admin = (await user?.canEdit?.()) ?? false, write = (await user?.can?.('data.write')) ?? null;
  const T = id => db.doc('topics/' + id), R = (id, r) => db.doc(`topics/${id}/replies/${r}`), go = p => p.catch(e => { throw say(e); });
  return {
    mode: 'claude', me: { write: write !== false, admin, id: me },
    watch(f, bad) { return db.collection('topics').onSnapshot(s => f(s.docs.map(d => topic(d.id, d.data() || {}, me, admin)), s.metadata.fromCache), bad); },
    open(id, f, bad) {
      let t, r; const tell = () => t !== undefined && f({ topic: t, replies: r });
      const a = T(id).onSnapshot(s => { if (!s.exists && s.metadata.fromCache) return; t = s.exists ? topic(id, s.data(), me, admin) : null; tell(); }, bad), b = T(id).collection('replies').onSnapshot(s => { r = s.docs.map(d => reply(d.id, d.data() || {}, me, admin)); tell(); }, bad);
      return () => { a(); b(); };
    },
    async create(d) { const id = uid(); await go(T(id).set({ ...d, by: me, at: new Date().toISOString(), replies: {}, likes: {} })); return id; },
    async reply(id, d) { const r = uid(), at = new Date().toISOString(); await go(R(id, r).set({ ...d, by: me, at, likes: {} })); await go(T(id).update({ replies: { [r]: at } })); return r; },
    like: (id, r, v) => go((r ? R(id, r) : T(id)).update({ likes: { [me || 'guest']: v ? 1 : 0 } })),
    solve: (id, v) => go(T(id).update({ solved: v ? 1 : 0 })), pin: (id, v) => go(T(id).update({ pinned: v ? 1 : 0 })),
    async remove(id, r) { if (r) { await go(R(id, r).delete()); await go(T(id).update({ replies: { [r]: 0 } })); return; } const all = await go(T(id).collection('replies').get()); for (const d of all.docs) await go(R(id, d.id).delete()); await go(T(id).delete()); },
  };
}

/* ---------- хостинг: Cloudflare Worker або свій сервер ---------- */
async function apiStore() {
  let k = store.get('key', ''); if (!k) { k = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store.set('key', k); }
  const call = async (path, method = 'GET', body) => {
    let r; try { r = await fetch('/api/' + path, { method, headers: { 'content-type': 'application/json', 'x-key': k, 'x-admin': encodeURIComponent(store.get('admin', '') || '') }, body: body && JSON.stringify(body) }); } catch { throw say(); }
    const j = await r.json().catch(() => null); if (!r.ok) throw say({ human: j?.error }); return j;
  };
  const first = await call('topics'), subs = new Set(), opened = new Map(); let list = first.topics;
  const again = async () => { list = (await call('topics')).topics; subs.forEach(f => f(list)); }, reopen = async id => { const f = opened.get(id); if (f) f(await call('topics/' + id).catch(() => ({ topic: null }))); };
  const act = async (id, p) => { const x = await p; await Promise.all([again().catch(() => {}), reopen(id).catch(() => {})]); return x; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { again().catch(() => {}); opened.forEach((_, id) => reopen(id).catch(() => {})); } });
  return {
    mode: 'api', me: { write: true, admin: !!first.admin, id: 'me' },
    watch(f) { subs.add(f); f(list); return () => subs.delete(f); },
    open(id, f, bad) { opened.set(id, f); call('topics/' + id).then(d => opened.get(id) === f && f(d), e => (/немає|not found/i.test(e.message) ? f({ topic: null }) : bad(e))); return () => { if (opened.get(id) === f) opened.delete(id); }; },
    create: async d => { const x = await act('', call('topics', 'POST', d)); return x.id; }, reply: (id, d) => act(id, call(`topics/${id}/replies`, 'POST', d)),
    like: (id, r, v) => act(id, call('like', 'POST', { id, r: r || '', on: !!v })), solve: (id, v) => act(id, call(`topics/${id}`, 'PATCH', { solved: !!v })), pin: (id, v) => act(id, call(`topics/${id}`, 'PATCH', { pinned: !!v })),
    remove: (id, r) => { if (!r) opened.delete(id); return act(id, call(`topics/${id}` + (r ? '/replies/' + r : ''), 'DELETE')); },
    async login(key) { store.set('admin', key); const d = await call('topics'); if (!d.admin) store.set('admin', ''); this.me.admin = !!d.admin; return !!d.admin; },
  };
}

/* ---------- без сервера: лише у цьому браузері ---------- */
function localStoreX() {
  const db = store.get('forum', { t: {}, r: {}, gone: [] }), subs = new Set(), opened = new Map(), me = 'me';
  const all = () => ({ ...Object.fromEntries(TOPICS.filter(t => !db.gone.includes(t.id)).map(t => [t.id, { name: 'Редакція', ...t }])), ...db.t });
  const list = () => Object.entries(all()).map(([id, d]) => topic(id, d, me, false)), one = id => { const d = all()[id]; return d ? { topic: topic(id, d, me, false), replies: Object.entries(db.r[id] || {}).map(([r, x]) => reply(r, x, me, false)) } : { topic: null }; };
  const save = id => { store.set('forum', db); subs.forEach(f => f(list())); opened.get(id)?.(one(id)); }, edit = (id, f) => { db.t[id] = { name: 'Редакція', ...all()[id] }; f(db.t[id]); save(id); };
  return {
    mode: 'local', me: { write: true, admin: false, id: me }, watch(f) { subs.add(f); f(list()); return () => subs.delete(f); }, open(id, f) { opened.set(id, f); f(one(id)); return () => opened.delete(id); },
    async create(d) { const id = uid(); db.t[id] = { ...d, by: me, at: new Date().toISOString(), replies: {}, likes: {} }; save(id); return id; },
    async reply(id, d) { const r = uid(), at = new Date().toISOString(); (db.r[id] ||= {})[r] = { ...d, by: me, at, likes: {} }; edit(id, t => { t.replies = { ...t.replies, [r]: at }; }); return r; },
    async like(id, r, v) { if (r) { db.r[id][r].likes = { me: v ? 1 : 0 }; save(id); } else edit(id, t => { t.likes = { ...t.likes, me: v ? 1 : 0 }; }); }, async solve(id, v) { edit(id, t => { t.solved = v ? 1 : 0; }); }, async pin() { /* лише для модератора */ },
    async remove(id, r) { if (r) { delete db.r[id][r]; edit(id, t => { t.replies = { ...t.replies, [r]: 0 }; }); } else { delete db.t[id]; delete db.r[id]; save(id); } },
  };
}

/* ---------- спільний доступ для всіх сторінок ---------- */
export const forum = { s: null, list: null, error: '', slow: false, subs: new Set(), tell() { this.subs.forEach(f => f(this)); }, sub(f) { this.subs.add(f); f(this); return () => this.subs.delete(f); } };
export const opened = (async () => {
  const timer = setTimeout(() => { forum.slow = true; forum.tell(); }, 10000);
  try {
    let s = null;
    if (document.documentElement.dataset.router === 'path') s = await apiStore(); else if (window.claude?.use) s = await claudeStore(); else s = localStoreX();
    if (!s) throw new Error('Форум зараз недоступний. Відкрийте сайт, увійшовши у свій акаунт Claude, або спробуйте пізніше.');
    forum.s = s; s.watch((l, cached) => { if (cached && !l.length) return; clearTimeout(timer); forum.slow = false; forum.error = ''; forum.list = l; forum.tell(); }, e => { clearTimeout(timer); forum.error = say(e).message; forum.tell(); });
  } catch (e) { clearTimeout(timer); forum.error = e.message || 'Форум зараз недоступний.'; }
  forum.tell(); return forum.s;
})();
