// Маршрути сайту: адреса -> сторінка. Сторінки лежать у js/pages, тексти в js/data.
import { h, key, mem, href, onGo, PATHS, compare, byId, scope, store, toast } from './ui.js';
import { openSearch } from './find.js';
import { play } from './audio/sfx.js';
import { mountPlayer } from './player.js';
import home from './pages/home.js';
import catalog from './pages/catalog.js';
import model from './pages/model.js';
import versus from './pages/compare.js';
import parts from './pages/parts.js';
import guide from './pages/guide.js';
import cuckoo from './pages/cuckoo.js';
import { list as forumList, topic, compose } from './pages/forum.js';

const PAGES = { home, catalog, model, compare: versus, parts, guide, cuckoo, forum: forumList, topic, new: compose };
const NAV = { model: 'catalog', compare: 'catalog', topic: 'forum', new: 'forum' };
const main = document.getElementById('page'), spots = new Map();
let cur = null, name = '', at = null, fwd = true;

const route = () => { try { return decodeURIComponent(PATHS ? location.pathname.slice(1) : location.hash.slice(1)).replace(/\/+$/, ''); } catch { return ''; } };
const split = r => { if (!r || r === 'home') return ['home', '']; const i = r.indexOf('-'); return i < 0 ? [r, ''] : [r.slice(0, i), r.slice(i + 1)]; };
const lost = () => h('section', { class: 'band' }, h('div', { class: 'in narrow' }, h('h1', { tabindex: -1 }, 'Такої сторінки немає'), h('p', { class: 'lead' }, 'Можливо, тему видалено або в адресі одруківка.'), h('p', { class: 'row' }, key('До каталогу', { kind: 'sun', href: href('catalog') }), key('На головну', { href: href('') }))));

function show(back) {
  const r = route(), [n, arg] = split(r); if (r === at) { if (!back) scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const first = at === null; if (!first) spots.set(at, scrollY); at = r;
  if (n === name && cur?.update?.(arg, back)) { paint(n); return; }
  if (!first) play('page'); cur?.close(); const page = scope(); page.arg = arg; page.title = ''; cur = page; name = n;
  let node; try { node = PAGES[n] ? PAGES[n](page) : null; } catch (e) { console.error(e); node = null; }
  if (!node) { node = lost(); page.title = 'Немає такої сторінки'; }
  const box = h('div', { class: 'leaf p-' + (PAGES[n] ? n : 'lost') + (main.firstChild && !matchMedia('(prefers-reduced-motion: reduce)').matches ? ' turn' : '') }, node); main.replaceChildren(box);
  box.addEventListener('animationend', e => { if (e.target === box) box.classList.remove('turn'); });
  setTimeout(() => box.classList.remove('turn'), 700); // якщо анімації вимкнено, animationend не настане, а сторінка лишилася б обрізаною
  scrollTo({ top: back ? spots.get(r) || 0 : 0, behavior: 'instant' }); if (back !== undefined) main.querySelector('h1')?.focus({ preventScroll: true }); paint(n, page.title);
}
function paint(n, title) {
  if (title !== undefined) document.title = title ? `${title} | Зозулька` : 'Зозулька, каталог ноутбуків';
  document.querySelectorAll('[data-nav]').forEach(a => { const on = a.dataset.nav === (NAV[n] || n); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); dock();
}
onGo((r, o = {}) => { fwd = true; if (r === route()) { show(false); return; } if (PATHS) { history[o.replace ? 'replaceState' : 'pushState'](null, '', '/' + r); show(o.replace ? true : false); } else if (o.replace) { try { history.replaceState(null, '', '#' + r); show(true); } catch { location.hash = r; } } else location.hash = r; });
addEventListener('hashchange', () => { if (PATHS) return; const b = !fwd; fwd = false; show(b); }); addEventListener('popstate', () => { if (PATHS) show(true); });
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return; const u = a.getAttribute('href');
  if (!PATHS && u[0] === '#') { fwd = true; if (u.slice(1) === route()) { e.preventDefault(); show(false); } } else if (PATHS && u[0] === '/' && !u.startsWith('/api')) { e.preventDefault(); if (u !== location.pathname) history.pushState(null, '', u); show(false); }
});

/* ---------- смуга порівняння внизу ---------- */
const bar = document.getElementById('dock'); let used = '';
function dock() { // видно там, де вибирають: у каталозі, на сторінці моделі або там, де щойно натиснули «Порівняти»
  const ids = compare.ids, hide = !ids.length || name === 'compare' || !(name === 'catalog' || name === 'model' || used === name); bar.hidden = hide; document.documentElement.classList.toggle('docked', !hide); if (hide) return;
  bar.replaceChildren(h('div', { class: 'dock-in' }, h('div', { class: 'picked' }, ids.map(id => h('button', { type: 'button', class: 'chip', 'aria-label': `Прибрати ${byId(id).name} з порівняння`, onclick: () => compare.toggle(id) }, byId(id).code, h('span', { 'aria-hidden': 'true' }, '×')))), ids.length > 1 ? key('Порівняти', { kind: 'sun', small: true, href: href('compare-' + ids.join('-')) }) : h('span', { class: 'dock-tip' }, 'Додайте ще один')));
}
compare.subs.add(() => { used = name; dock(); });

/* ---------- шапка ---------- */
if (PATHS) document.querySelectorAll('a[href^="#"]').forEach(a => { a.setAttribute('href', '/' + a.getAttribute('href').slice(1)); });
mountPlayer(document.querySelector('[data-player]'));
document.querySelector('[data-skip]').addEventListener('click', () => main.querySelector('h1')?.focus());
document.querySelectorAll('[data-search]').forEach(b => b.addEventListener('click', () => openSearch()));
addEventListener('keydown', e => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) { e.preventDefault(); openSearch(); } });
addEventListener('unhandledrejection', e => { if (e.reason?.human) toast(e.reason.message, 'no'); });

/* ---------- старт: повертаємо те, що людина встигла ввести до оновлення сторінки ---------- */
let begun = false;
const start = d => {
  if (begun) return; begun = true; const old = d?.mem || (window.claude?.hot ? null : (() => { try { return JSON.parse(sessionStorage.getItem('zozulka-mem')); } catch { return null; } })());
  if (old && typeof old === 'object') for (const k of Object.keys(mem)) if (old[k] !== undefined && typeof old[k] === typeof mem[k]) mem[k] = old[k];
  try { history.scrollRestoration = 'manual'; } catch { /* */ } fwd = false; show();
};
const hot = window.claude?.hot; try { hot?.snapshot?.(() => ({ mem: JSON.parse(JSON.stringify(mem)) })); } catch { /* */ }
addEventListener('pagehide', () => { try { sessionStorage.setItem('zozulka-mem', JSON.stringify(mem)); } catch { /* */ } });
if (hot?.ready) { hot.ready(start); setTimeout(() => start(hot.data), 1200); } else start(hot?.data);
export { store };
