// Той самий сайт на власному комп'ютері або старому ноутбуці. Потрібен лише Node.js 22.13 чи новіший:
//   node server.mjs            сайт буде на http://localhost:8080
//   ADMIN_KEY=секрет PORT=80 node server.mjs
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { join, normalize, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { handle } from './worker/site.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'public'), PORT = +process.env.PORT || 8080, FILE = process.env.DB_FILE || join(ROOT, '..', 'data', 'forum.db');
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };

// база з таким самим виглядом, як D1 у Cloudflare
function d1(file) {
  mkdirSync(dirname(file), { recursive: true }); const db = new DatabaseSync(file); db.exec('PRAGMA journal_mode = WAL');
  const st = (sql, args = []) => ({ bind: (...a) => st(sql, a), all: async () => ({ results: db.prepare(sql).all(...args) }), first: async () => db.prepare(sql).get(...args) ?? null, run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }), now: () => db.prepare(sql).run(...args) });
  return { prepare: sql => st(sql), batch: async list => { db.exec('BEGIN'); try { list.forEach(s => s.now()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
const db = d1(FILE), asset = async path => new Response(await readFile(join(ROOT, path === '/' ? 'index.html' : path)));

http.createServer(async (q, r) => {
  try {
    const url = new URL(q.url, `http://${q.headers.host || 'localhost'}`), path = normalize(decodeURIComponent(url.pathname)), file = join(ROOT, path);
    if ((q.method === 'GET' || q.method === 'HEAD') && extname(path) && !/\/(?:index\.html|_headers)$/.test(path) && file.startsWith(ROOT)) {
      const s = await stat(file).catch(() => null);
      if (s?.isFile()) { const tag = `"${s.size.toString(36)}-${s.mtimeMs.toString(36)}"`; if (q.headers['if-none-match'] === tag) { r.writeHead(304).end(); return; } r.writeHead(200, { 'content-type': TYPE[extname(path).toLowerCase()] || 'application/octet-stream', etag: tag, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }); r.end(q.method === 'HEAD' ? undefined : await readFile(file)); return; }
    }
    const body = []; let size = 0; for await (const c of q) { size += c.length; if (size > 60000) { r.writeHead(413).end(); return; } body.push(c); }
    const proto = q.headers['x-forwarded-proto'] || 'http', req = new Request(`${proto}://${q.headers.host || 'localhost'}${q.url}`, { method: q.method, headers: Object.entries(q.headers).filter(([k]) => !k.startsWith(':')).map(([k, v]) => [k, String(v)]), body: body.length ? Buffer.concat(body) : undefined });
    const a = await handle(req, { db, admin: process.env.ADMIN_KEY || '', ip: q.headers['cf-connecting-ip'] || q.socket.remoteAddress || '', asset });
    r.writeHead(a.status, Object.fromEntries(a.headers)); r.end(Buffer.from(await a.arrayBuffer()));
  } catch (e) { console.error(e); if (!r.headersSent) r.writeHead(500); r.end('Помилка сервера'); }
}).listen(PORT, () => console.log(`Зозулька чекає на http://localhost:${PORT}\nБаза форуму: ${FILE}${process.env.ADMIN_KEY ? '' : '\nМодератора немає: задайте ADMIN_KEY, щоб видаляти чужі теми.'}`));
