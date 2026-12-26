// Розбір: «Майстерня» (розібрати власноруч за завданням) і «Деталі» (усе одразу в повітрі, з довідкою).
import { h, key, press, icon, href, go, link, lazy3d, slider, load3d, scope, mem, byId, MODELS, guts, insides } from '../ui.js';
import { JOBS, advice } from '../data/repair.js';
import { PARTS, HARD } from '../data/guide.js';
import bench from './workshop.js';

const ALL = Object.keys(PARTS), SVG = 'http://www.w3.org/2000/svg';
// адреси: parts, parts-fix-завдання, parts-free і parts-on-модель відкривають майстерню, parts-view і parts-деталь огляд
const isView = a => a === 'view' || !!PARTS[a];
export default function parts(page) {
  mem.shop ||= { model: 't480' };
  const sel = h('select', { id: 'shop-model', onchange: () => { if (/^on-/.test(at || '')) { go('parts-on-' + sel.value, { replace: true }); return; } mem.shop.model = sel.value; mode = null; page.update(at); } }, [...new Set(MODELS.map(x => x.brand))].map(b => h('optgroup', { label: b }, MODELS.filter(x => x.brand === b).map(x => h('option', { value: x.id }, x.name))))); let at = page.arg;
  page.title = 'Розбір ноутбука'; let sub = null, mode = null; const body = h('div'), say = h('p', { class: 'lead' });
  const tabs = [['work', 'Майстерня', 'parts'], ['view', 'Деталі', 'parts-view']].map(([k, t, r]) => [k, key(t, { pressed: false, onclick: () => go(r, { replace: true }) })]);
  page.update = a => {
    const q = /^on-(.+)$/.exec(a || '')?.[1]; if (q && byId(q)) { if (mem.shop.model !== q) mode = null; mem.shop.model = q; } at = a; sel.value = mem.shop.model;
    const m = isView(a) ? 'view' : 'work';
    if (m !== mode) { mode = m; sub?.close(); sub = scope(page); sub.arg = a; body.replaceChildren(m === 'view' ? overview(sub) : bench(sub)); tabs.forEach(([k, b]) => press(b, k === m)); say.textContent = m === 'view' ? 'Кожна деталь вибраної моделі: як перевірити, скільки коштує заміна.' : 'Потренуйтеся тут, перш ніж відкривати справжній: виберіть свою модель, інструмент і йдіть крок за кроком.'; } else sub.update?.(a);
    return true;
  };
  page.update(page.arg);
  return h('section', { class: 'band' }, h('div', { class: 'in' }, h('header', { class: 'phead' }, h('div', { class: 'phead2' }, h('h1', { tabindex: -1 }, 'Розбір ноутбука'), h('div', { class: 'row tabs', role: 'group', 'aria-label': 'Режим' }, tabs.map(t => t[1]))), say, h('label', { class: 'fl shop-m', for: 'shop-model' }, h('span', null, 'Ноутбук на столі'), sel)), body,
    h('p', { class: 'hint wide' }, 'Набір деталей, слоти й батареї взяті з характеристик моделі. Точні місця на платі й кількість гвинтів схематичні, тож перш ніж відкривати справжній ноутбук, знайдіть його hardware maintenance manual. Допоможуть також ', link('guide-repair-cost', 'ціни на запчастини'), ' і ', link('forum-repair', 'теми про ремонт'), '.')));
}

// чи є така деталь у цій моделі окремо
const own = (k, i) => ({ ram: i.ram, ssd: i.m2 || i.bay, wifi: i.wifi, cmos: i.cmos, jack: i.jack, battery: i.bat, ext: i.ext, odd: i.odd })[k] ?? 1;
const FIX = { ram: 'ram', ssd: 'ssd', wifi: 'wifi', cmos: 'cmos', battery: 'battery', ext: 'battery', panel: 'panel', cooler: 'paste', kb: 'full', board: 'full' };

function overview(page) {
  const M = byId(mem.shop.model), I = insides(M), K = ALL.filter(k => own(k, I));
  let s = null, sel = null, last = null;
  const box = h('div', { class: 'bench' }), lay = h('div', { class: 'tags' }), svg = document.createElementNS(SVG, 'svg'), info = h('div', { class: 'paper info', 'aria-live': 'polite' }), strip = h('div', { class: 'pkeys', role: 'group', 'aria-label': 'Деталі' });
  svg.setAttribute('class', 'leads'); svg.setAttribute('aria-hidden', 'true');
  const pick = k => { go('parts-' + (k || 'view'), { replace: true }); if (k && innerWidth < 860) scrollTo({ top: box.getBoundingClientRect().top + scrollY - 8, behavior: 'smooth' }); }; // на телефоні одразу видно і деталь, і довідку
  const T = Object.fromEntries(K.map(k => { const line = document.createElementNS(SVG, 'path'), dot = document.createElementNS(SVG, 'circle'); dot.setAttribute('r', 4); svg.append(line, dot); const b = h('button', { type: 'button', class: 'pt', tabindex: -1, onclick: () => pick(sel === k ? null : k) }, PARTS[k].s); lay.append(b); return [k, { b, line, dot, w: 0 }]; })); lay.prepend(svg); box.append(lay);
  const btn = Object.fromEntries(K.map(k => { const b = key(PARTS[k].s, { small: true, pressed: false, onclick: () => pick(sel === k ? null : k) }); strip.append(b); return [k, b]; }));
  function frame(tags, k) { // підписи по боках, лінія від підпису до деталі
    last = [tags, k]; const W = box.clientWidth, H = box.clientHeight, wide = W > 700; lay.classList.toggle('wide', wide); lay.style.opacity = wide ? Math.max(0, Math.min(1, (k - .55) * 4)) : 1; lay.style.visibility = k < .5 && wide ? 'hidden' : '';
    const L = [...tags].sort((a, b) => a.x - b.x), n = Math.floor(L.length / 2);
    for (const [side, arr] of [[0, L.slice(0, n)], [1, L.slice(n)]]) {
      arr.sort((a, b) => a.y - b.y); const gap = Math.min(46, (H - 60) / arr.length), y = arr.map(t => t.y); for (let i = 1; i < y.length; i++) y[i] = Math.max(y[i], y[i - 1] + gap); const over = y[y.length - 1] - (H - 34); if (over > 0) { y[y.length - 1] -= over; for (let i = y.length - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] - gap); }
      arr.forEach((t, i) => {
        const o = T[t.k], on = sel === t.k; o.dot.setAttribute('cx', t.x); o.dot.setAttribute('cy', t.y); o.b.className = 'pt' + (on ? ' on' : sel ? ' dim' : ''); o.dot.setAttribute('class', on ? 'on' : sel ? 'dim' : ''); o.line.setAttribute('class', on ? 'on' : sel ? 'dim' : '');
        if (wide) { const yy = Math.max(26, y[i]); o.w ||= o.b.offsetWidth; const x = side ? W - 14 - o.w : 14, e = side ? x : x + o.w; o.b.style.transform = `translate(${x}px,${yy}px) translateY(-50%)`; const q = side ? e - 26 : e + 26; o.line.setAttribute('d', `M${e} ${yy}H${q}L${t.x} ${t.y}`); }
        else { o.line.removeAttribute('d'); if (on) { o.w ||= o.b.offsetWidth; const x = Math.max(8, Math.min(W - o.w - 8, t.x - o.w / 2)), yy = t.y < 60 ? t.y + 30 : t.y - 30; o.b.style.transform = `translate(${x}px,${yy}px) translateY(-50%)`; } }
      });
    }
  }
  function draw(k) {
    sel = PARTS[k] ? k : null; for (const q of K) btn[q].setAttribute('aria-pressed', String(q === sel)); s?.pick(btn[sel] ? sel : null); if (sel && s && s.k < .6) { s.explode(1); sl.set(100); } if (last) frame(...last);
    const p = PARTS[sel], i = K.indexOf(sel), fix = FIX[sel], tip = fix && fix !== 'full' && advice(fix, M, I); if (btn[sel]) { const b = btn[sel]; strip.scrollTo({ left: b.offsetLeft - strip.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); }
    info.replaceChildren(...(p ? [
      h('h2', null, p.t), h('p', null, p.what), i < 0 ? h('p', { class: 'hint tip bad' }, tip?.[1] ? tip[0] : `У ${M.name} цієї деталі окремо немає.`) : tip && h('p', { class: 'hint tip' + (tip[1] ? ' bad' : '') }, tip[0]), h('h3', null, 'Як перевірити'), h('p', null, p.test), h('h3', null, 'Заміна'), h('p', null, p.swap),
      h('p', { class: 'hard h' + p.hard }, h('span', { class: 'seg', 'aria-hidden': 'true' }, [1, 2, 3].map(n => h('i', { class: n <= p.hard ? 'on' : null }))), HARD[p.hard]),
      h('div', { class: 'row' }, key('Попередня', { small: true, onclick: () => pick(K[(i - 1 + K.length) % K.length]) }), key('Наступна', { small: true, kind: 'sun', onclick: () => pick(K[(i + 1) % K.length]) })),
      fix && i >= 0 && !advice(fix, M, I)[1] && h('p', null, link('parts-fix-' + fix, `${JOBS[fix].t} у майстерні`)),
    ].filter(Boolean) : [h('h2', null, 'Виберіть деталь'), h('p', null, 'Торкніться її на ноутбуці або в списку. Побачите, як перевірити деталь перед купівлею, скільки коштує заміна і чи впорається новачок.'), h('p', null, 'Ноутбук можна крутити пальцем, а повзунком зібрати назад.'), h('p', { class: 'row' }, key('Почати з кришки', { kind: 'sun', small: true, onclick: () => pick(K[0]) }))]));
  }
  const sl = slider({ id: 'explode', min: 0, max: 100, step: 1, value: 100, label: 'Зібрати або розібрати ноутбук', text: v => v < 5 ? 'зібрано' : v > 95 ? 'розібрано' : `розібрано на ${v}%`, oninput: v => s?.explode(v / 100) });
  lazy3d(page, box, m => { s = m.anatomy(box, guts(M), { onpick: k => pick(k === sel ? null : k), onframe: frame }); s.pick(btn[sel] ? sel : null); return s; });
  const im = h('img', { class: 'hero-still', alt: 'Ноутбук, розібраний на деталі', width: 1200, height: 900 }); load3d().then(m => { if (!m || !m.has3d()) im.src = 'img/parts.webp'; }); box.append(im);
  page.update = a => { draw(a); return true; }; draw(page.arg);
  return h('div', { class: 'lab' }, h('div', { class: 'lab-l' }, box, h('div', { class: 'ends' }, h('span', null, 'Зібрати'), sl, h('span', null, 'Розібрати')), strip), info);
}
export { icon, href };
