// Точка входу для Cloudflare Workers. Файли з папки public віддає сам Cloudflare, сюди доходять лише сторінки та форум.
import { handle } from './site.js';
export default {
  fetch: (req, env) => handle(req, { db: env.DB, admin: env.ADMIN_KEY || '', ip: req.headers.get('cf-connecting-ip') || '', asset: path => env.ASSETS.fetch(new URL(path, req.url)) }),
};
