// СЕРВЕРНА ЧАСТИНА, спільна для Cloudflare (worker/index.js) і власного комп'ютера (server.mjs).
// Робить три речі: справжні адреси сторінок із власними заголовками, карту сайту та форум /api.
import { MODELS, KINDS } from '../public/js/data/models.js';
import { GUIDE, PARTS } from '../public/js/data/guide.js';
import { JOBS } from '../public/js/data/repair.js';
import { TOPICS, CATS } from '../public/js/data/topics.js';
import { yearsG } from '../public/js/life.js';

const LIM = { title: 120, text: 4000, name: 30 }, ID = /^[a-z0-9-]{3,40}$/;
const PAGES = {
  '': ['Зозулька, каталог ноутбуків', 'Каталог хороших і середніх ноутбуків, здебільшого б/в: ціни в гривнях, слабкі місця, 3D-моделі, розбір на деталі, огляд перед купівлею та форум.'],
  catalog: ['Каталог ноутбуків', 'Розумний пошук розуміє запити «до 10 тисяч для навчання» чи «легкий з Windows 11». Ціни, слабкі місця й оцінка, скільки ноутбук ще прослужить.'],
  compare: ['Порівняння ноутбуків', 'До трьох моделей поруч в одному масштабі: ціна, швидкість, пам’ять, вага і ремонтопридатність.'],
  parts: ['Розбір ноутбука у 3D', 'Майстерня у браузері: додайте пам’ять, замініть SSD, батарею чи термопасту на 3D-ноутбуці й зберіть його назад.'],
  guide: ['Довідник про б/в ноутбуки', 'Що брати, як перевіряти, скільки коштує довести до ладу. З цінами 2026 року.'],
  cuckoo: ['Спитай зозульку', 'Виберіть модель, розкажіть про її стан, і зозуля накує, скільки років вона ще прослужить.'],
  forum: ['Форум про ноутбуки', 'Поради щодо покупки, ремонт, Windows і Linux, оголошення. Без реєстрації.'],
  new: ['Нова тема', 'Поставте запитання на форумі.'],
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const json = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
class Stop extends Error { constructor(m, s = 400) { super(m); this.status = s; } }

/* ---------- база: таблиці створюються самі, стартові теми додаються один раз ---------- */
const ready = new WeakMap();
async function init(db) {
  await db.batch([
    'CREATE TABLE IF NOT EXISTS topics (id TEXT PRIMARY KEY, cat TEXT NOT NULL, title TEXT NOT NULL, text TEXT NOT NULL, name TEXT NOT NULL, model TEXT NOT NULL DEFAULT \'\', owner TEXT NOT NULL DEFAULT \'\', made TEXT NOT NULL, last TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, likes INTEGER NOT NULL DEFAULT 0, pinned INTEGER NOT NULL DEFAULT 0, solved INTEGER NOT NULL DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS replies (id TEXT PRIMARY KEY, topic TEXT NOT NULL, text TEXT NOT NULL, name TEXT NOT NULL, owner TEXT NOT NULL DEFAULT \'\', made TEXT NOT NULL, likes INTEGER NOT NULL DEFAULT 0)',
    'CREATE INDEX IF NOT EXISTS replies_topic ON replies (topic, made)',
    'CREATE TABLE IF NOT EXISTS likes (who TEXT NOT NULL, item TEXT NOT NULL, PRIMARY KEY (who, item))',
    'CREATE INDEX IF NOT EXISTS likes_item ON likes (item)',
    'CREATE TABLE IF NOT EXISTS hits (who TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL)',
    'CREATE INDEX IF NOT EXISTS hits_who ON hits (who, kind, at)',
    'CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)',
  ].map(s => db.prepare(s)));
  if (await db.prepare('SELECT v FROM meta WHERE k = ?').bind('seeded').first()) return;
  await db.batch([...TOPICS.map(t => db.prepare('INSERT OR IGNORE INTO topics (id, cat, title, text, name, model, made, last, pinned, solved) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(t.id, t.cat, t.title, t.text, 'Редакція', t.model || '', t.at, t.at, t.pinned ? 1 : 0, t.solved ? 1 : 0)), db.prepare('INSERT OR IGNORE INTO meta (k, v) VALUES (?, ?)').bind('seeded', new Date().toISOString())]);
}
const open = db => { if (!db) throw new Stop('Базу форуму не під’єднано. Перевірте розділ d1_databases у wrangler.jsonc.', 503); let p = ready.get(db); if (!p) { p = init(db).catch(e => { ready.delete(db); throw e; }); ready.set(db, p); } return p; };

/* ---------- форум ---------- */
const clean = (s, n) => String(s ?? '').replace(/\r/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const view = (t, me, admin, mine) => ({ id: t.id, title: t.title, text: t.text, cat: t.cat, model: t.model, name: t.name, at: t.made, last: t.last, n: t.n, likes: t.likes, liked: mine.has(t.id), pinned: !!t.pinned, solved: !!t.solved, mine: !!me && t.owner === me, can: admin || (!!me && t.owner === me) });

async function api(req, url, { db, admin: secret, ip }) {
  await open(db); const path = url.pathname.slice(5).split('/').filter(Boolean), M = req.method, now = Date.now();
  const k = req.headers.get('x-key') || '', me = /^[0-9a-f]{32}$/.test(k) ? await sha('key:' + k) : '', who = (await sha(`ip:${ip}:${secret || 'zozulka'}`)).slice(0, 24), given = (h => { try { return decodeURIComponent(h); } catch { return h; } })(req.headers.get('x-admin') || '');
  const count = async (kind, sec) => (await db.prepare('SELECT COUNT(*) AS c FROM hits WHERE who = ? AND kind = ? AND at > ?').bind(who, kind, now - sec * 1000).first()).c;
  const limit = async (kind, max, sec, msg) => { if (await count(kind, sec) >= max) throw new Stop(msg || 'Забагато дій поспіль. Зачекайте кілька хвилин.', 429); await db.batch([db.prepare('INSERT INTO hits (who, kind, at) VALUES (?, ?, ?)').bind(who, kind, now), db.prepare('DELETE FROM hits WHERE at < ?').bind(now - 864e5)]); };
  let admin = false; if (given) { if (await count('adm', 600) >= 10) throw new Stop('Забагато спроб входу. Зачекайте 10 хвилин.', 429); admin = !!secret && await sha(given) === await sha(secret); if (!admin) await limit('adm', 10, 600); }

  if (M !== 'GET') { const o = req.headers.get('origin'); if (o && new URL(o).host !== url.host) throw new Stop('Запит з іншого сайту відхилено.', 403); if (!me) throw new Stop('Оновіть сторінку і спробуйте ще раз.'); }
  let b = {}; if (M === 'POST' || M === 'PATCH') { const t = await req.text(); if (t.length > 20000) throw new Stop('Текст задовгий.', 413); try { b = JSON.parse(t) || {}; } catch { throw new Stop('Незрозумілий запит.'); } }
  const human = () => { if (b.hp) throw new Stop('Схоже на автоматичне заповнення. Очистіть форму і спробуйте ще раз.'); if (!(b.ms > 1200)) throw new Stop('Зашвидко. Зачекайте секунду і натисніть ще раз.'); if ((String(b.text).match(/https?:\/\//g) || []).length > 5) throw new Stop('Забагато посилань: залиште не більше п’яти.'); };
  const liked = async () => new Set(me ? (await db.prepare('SELECT item FROM likes WHERE who = ?').bind(me).all()).results.map(r => r.item) : []);
  const topic = async id => { const t = ID.test(id || '') ? await db.prepare('SELECT * FROM topics WHERE id = ?').bind(id).first() : null; if (!t) throw new Stop('Такої теми немає.', 404); return t; }, own = x => { if (!admin && (!me || x.owner !== me)) throw new Stop('Це може зробити лише автор або модератор.', 403); };

  if (path[0] === 'topics' && !path[1]) {
    if (M === 'GET') { const mine = await liked(), { results } = await db.prepare('SELECT * FROM topics ORDER BY pinned DESC, last DESC LIMIT 500').all(); return json({ admin, topics: results.map(t => view(t, me, admin, mine)) }); }
    if (M === 'POST') {
      human(); const title = clean(b.title, LIM.title).replace(/\s+/g, ' '), text = clean(b.text, LIM.text), at = new Date(now).toISOString(), id = uid(); if (title.length < 6) throw new Stop('Назва закоротка.'); if (text.length < 10) throw new Stop('Додайте трохи подробиць.');
      await limit('post', 10, 600); await db.prepare('INSERT INTO topics (id, cat, title, text, name, model, owner, made, last) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, CATS[b.cat] ? b.cat : 'choose', title, text, clean(b.name, LIM.name) || 'Гість', MODELS.some(m => m.id === b.model) ? b.model : '', me, at, at).run(); return json({ id }, 201);
    }
  }
  if (path[0] === 'topics' && path[1] && !path[2]) {
    const t = await topic(path[1]);
    if (M === 'GET') { const mine = await liked(), { results } = await db.prepare('SELECT * FROM replies WHERE topic = ? ORDER BY made LIMIT 1000').bind(t.id).all(); return json({ topic: view(t, me, admin, mine), replies: results.map(r => ({ id: r.id, text: r.text, name: r.name, at: r.made, likes: r.likes, liked: mine.has(r.id), mine: !!me && r.owner === me, can: admin || (!!me && r.owner === me) })) }); }
    if (M === 'PATCH') { if ('pinned' in b) { if (!admin) throw new Stop('Закріплювати може лише модератор.', 403); await db.prepare('UPDATE topics SET pinned = ? WHERE id = ?').bind(b.pinned ? 1 : 0, t.id).run(); } if ('solved' in b) { own(t); await db.prepare('UPDATE topics SET solved = ? WHERE id = ?').bind(b.solved ? 1 : 0, t.id).run(); } return json({ ok: 1 }); }
    if (M === 'DELETE') { own(t); await db.batch([db.prepare('DELETE FROM likes WHERE item = ? OR item IN (SELECT id FROM replies WHERE topic = ?)').bind(t.id, t.id), db.prepare('DELETE FROM replies WHERE topic = ?').bind(t.id), db.prepare('DELETE FROM topics WHERE id = ?').bind(t.id)]); return json({ ok: 1 }); }
  }
  if (path[0] === 'topics' && path[2] === 'replies') {
    const t = await topic(path[1]), tally = () => db.prepare('UPDATE topics SET n = (SELECT COUNT(*) FROM replies WHERE topic = ?), last = COALESCE((SELECT MAX(made) FROM replies WHERE topic = ?), made) WHERE id = ?').bind(t.id, t.id, t.id);
    if (M === 'POST' && !path[3]) { human(); const text = clean(b.text, LIM.text), id = uid(); if (text.length < 2) throw new Stop('Напишіть відповідь.'); await limit('post', 10, 600); await db.batch([db.prepare('INSERT INTO replies (id, topic, text, name, owner, made) VALUES (?, ?, ?, ?, ?, ?)').bind(id, t.id, text, clean(b.name, LIM.name) || 'Гість', me, new Date(now).toISOString()), tally()]); return json({ id }, 201); }
    if (M === 'DELETE' && path[3]) { const r = await db.prepare('SELECT * FROM replies WHERE id = ? AND topic = ?').bind(path[3], t.id).first(); if (!r) throw new Stop('Такої відповіді немає.', 404); own(r); await db.batch([db.prepare('DELETE FROM likes WHERE item = ?').bind(r.id), db.prepare('DELETE FROM replies WHERE id = ?').bind(r.id), tally()]); return json({ ok: 1 }); }
  }
  if (path[0] === 'like' && M === 'POST') {
    const t = await topic(b.id), r = b.r ? await db.prepare('SELECT id FROM replies WHERE id = ? AND topic = ?').bind(String(b.r), t.id).first() : null; if (b.r && !r) throw new Stop('Такої відповіді немає.', 404); await limit('like', 60, 600);
    const item = r ? r.id : t.id, table = r ? 'replies' : 'topics'; await db.batch([b.on ? db.prepare('INSERT OR IGNORE INTO likes (who, item) VALUES (?, ?)').bind(me, item) : db.prepare('DELETE FROM likes WHERE who = ? AND item = ?').bind(me, item), db.prepare(`UPDATE ${table} SET likes = (SELECT COUNT(*) FROM likes WHERE item = ?) WHERE id = ?`).bind(item, item)]); return json({ ok: 1 });
  }
  throw new Stop('Такої адреси немає.', 404);
}

/* ---------- сторінки: однаковий index.html, але свій заголовок, опис і картинка для кожної адреси ---------- */
async function info(slug, db) {
  const i = slug.indexOf('-'), n = i < 0 ? slug : slug.slice(0, i), a = i < 0 ? '' : slug.slice(i + 1), f = x => x.toLocaleString('uk-UA').replace(/\s/g, ' ');
  if (n === 'model') { const m = MODELS.find(x => x.id === a); return m ? { t: `${m.name}: ${m.isNew ? 'ціна' : 'ціна б/в'}, характеристики, що перевірити`, d: `${m.say} Ціна ${f(m.p[0])}–${f(m.p[1])} ₴, прослужить ще близько ${m.life} ${yearsG(m.life)}.`, img: `img/m/${m.id}.webp` } : null; }
  if (n === 'catalog' && a) return KINDS[a] ? { t: `${KINDS[a].t}: ноутбуки з цінами`, d: KINDS[a].d } : a === 'all' ? { t: PAGES.catalog[0], d: PAGES.catalog[1] } : null;
  if (n === 'guide' && a) { const g = GUIDE.find(x => x.id === a); return g ? { t: g.title, d: g.lead } : null; }
  if (n === 'parts' && a) { if (a === 'view') return { t: 'Деталі ноутбука у 3D: як перевірити і скільки коштує заміна', d: 'Кожна деталь вашої моделі: як перевірити, скільки коштує заміна і чи впорається новачок.' }; const J = a.startsWith('fix-') && JOBS[a.slice(4)]; if (J) return { t: `${J.t}: розбір ноутбука у 3D крок за кроком`, d: `Виберіть свій ноутбук із ${MODELS.length} і пройдіть кожен гвинт: ${J.t.toLowerCase()} й зібрати назад.` }; if (a === 'free') return { t: 'Вільний розбір ноутбука у 3D', d: 'Знімайте будь-яку деталь у своєму порядку: майстерня підкаже, що їй заважає.' }; const on = a.startsWith('on-') && MODELS.find(x => x.id === a.slice(3)); if (on) return { t: `Як розібрати ${on.name}: 3D-модель`, d: `Гвинти, засувки, пам’ять, накопичувач і батарея ${on.name} крок за кроком.`, img: `img/m/${on.id}.webp` }; const p = PARTS[a]; return p ? { t: `${p.t} ноутбука: перевірка і заміна`, d: `${p.what} ${p.test}` } : null; }
  if (n === 'compare' && a) { const L = a.split('-').map(x => MODELS.find(m => m.id === x)).filter(Boolean); return L.length ? { t: `${L.map(m => m.name).join(' чи ')}: порівняння`, d: PAGES.compare[1] } : null; }
  if (n === 'forum' && a) return CATS[a] ? { t: `${CATS[a].t}, форум`, d: CATS[a].d } : null;
  if (n === 'topic') { let t = null; if (ID.test(a) && db) { await open(db); t = await db.prepare('SELECT title, text FROM topics WHERE id = ?').bind(a).first(); } return t ? { t: t.title, d: t.text.replace(/\s+/g, ' ').slice(0, 180) } : null; }
  if (n === 'cuckoo' && a) { const m = MODELS.find(x => x.id === a); return m ? { t: `Скільки ще прослужить ${m.name}`, d: PAGES.cuckoo[1] } : null; }
  if (n === 'new') return { t: PAGES.new[0], d: PAGES.new[1], hide: 1 };
  return PAGES[slug] ? { t: PAGES[slug][0], d: PAGES[slug][1] } : null;
}
const HEAD = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'; object-src 'none'" };

export async function handle(req, env) {
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/')) { try { return await api(req, url, env); } catch (e) { if (!(e instanceof Stop)) console.error(e); return json({ error: e instanceof Stop ? e.message : 'На сервері щось зламалося. Спробуйте пізніше.' }, e.status || 500); } }
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  if (url.pathname === '/robots.txt') return new Response(`User-agent: *\nDisallow: /api/\nSitemap: ${url.origin}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  if (url.pathname === '/sitemap.xml') {
    let T = []; try { await open(env.db); T = (await env.db.prepare('SELECT id, last FROM topics ORDER BY last DESC LIMIT 1000').all()).results; } catch { /* без бази карта сайту все одно працює */ }
    const L = [...Object.keys(PAGES).filter(p => p !== 'new'), ...Object.keys(KINDS).map(k => 'catalog-' + k), ...MODELS.map(m => 'model-' + m.id), ...GUIDE.map(g => 'guide-' + g.id), ...Object.keys(PARTS).map(p => 'parts-' + p), 'parts-view', 'parts-free', ...Object.keys(JOBS).map(j => 'parts-fix-' + j), ...MODELS.map(m => 'parts-on-' + m.id)].map(p => `<url><loc>${url.origin}/${p}</loc></url>`).concat(T.map(t => `<url><loc>${url.origin}/topic-${t.id}</loc><lastmod>${t.last.slice(0, 10)}</lastmod></url>`));
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${L.join('\n')}\n</urlset>`, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'max-age=3600' } });
  }
  let slug = ''; try { slug = decodeURIComponent(url.pathname.slice(1)); } catch { slug = '?'; } if (slug === 'index.html' || slug === 'home') return Response.redirect(url.origin + '/', 301); if (slug.length > 1 && slug.endsWith('/')) return Response.redirect(`${url.origin}/${encodeURI(slug.replace(/\/+$/, ''))}`, 301);
  if (/\.[a-z0-9]{2,5}$/i.test(slug)) return new Response('Файл не знайдено', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  let x = null; try { x = await info(slug, env.db); } catch (e) { console.error(e); x = { t: 'Форум', d: PAGES.forum[1] }; }
  const p = x || { t: 'Такої сторінки немає', d: '', hide: 1 }, html = await (await env.asset('/')).text(), title = slug ? `${p.t} | Зозулька` : p.t, img = `${url.origin}/${p.img || 'img/hero.webp'}`;
  const meta = `<title>${esc(title)}</title>\n<link rel="canonical" href="${esc(url.origin + '/' + slug)}">\n<meta property="og:title" content="${esc(p.t)}">\n<meta property="og:description" content="${esc(p.d)}">\n<meta property="og:image" content="${esc(img)}">\n<meta property="og:type" content="website">\n<meta property="og:locale" content="uk_UA">${p.hide ? '\n<meta name="robots" content="noindex">' : ''}`;
  const out = html.replace('<html lang="uk"', '<html lang="uk" data-router="path"').replace(/<title>[\s\S]*?<\/title>/, () => meta).replace(/<meta name="claude:search"[^>]*>\n?/, '').replace(/ (href|src)="(css|js|img|fonts)\//g, ' $1="/$2/').replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(p.d));
  return new Response(req.method === 'HEAD' ? null : out, { status: x ? 200 : 404, headers: HEAD });
}
