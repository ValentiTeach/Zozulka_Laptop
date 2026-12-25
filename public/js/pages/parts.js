// Розбір: «Майстерня» (розібрати власноруч за завданням) і «Деталі» (усе одразу в повітрі, з довідкою).
import { h, key, press, icon, href, go, link, lazy3d, slider, load3d, scope } from '../ui.js';
import { PARTS, HARD } from '../data/guide.js';
import bench from './workshop.js';

const K = Object.keys(PARTS), SVG = 'http://www.w3.org/2000/svg';
// адреси: parts і parts-fix-завдання відкривають майстерню, parts-view і parts-деталь огляд
const isView = a => a === 'view' || !!PARTS[a];
export default function parts(page) {
  page.title = 'Розбір ноутбука'; let sub = null, mode = null; const body = h('div'), say = h('p', { class: 'lead' });
  const tabs = [['work', 'Майстерня', 'parts'], ['view', 'Деталі', 'parts-view']].map(([k, t, r]) => [k, key(t, { pressed: false, onclick: () => go(r, { replace: true }) })]);
  page.update = a => {
    const m = isView(a) ? 'view' : 'work';
    if (m !== mode) { mode = m; sub?.close(); sub = scope(page); sub.arg = a; body.replaceChildren(m === 'view' ? overview(sub) : bench(sub)); tabs.forEach(([k, b]) => press(b, k === m)); say.textContent = m === 'view' ? 'Тринадцять деталей бізнес-ноутбука класу 14″: як перевірити, скільки коштує заміна.' : 'Потренуйтеся тут, перш ніж відкривати справжній: ті самі гвинти, засувки й порядок кроків.'; } else sub.update?.(a);
    return true;
  };
  page.update(page.arg);
  return h('section', { class: 'band' }, h('div', { class: 'in' }, h('header', { class: 'phead' }, h('div', { class: 'phead2' }, h('h1', { tabindex: -1 }, 'Розбір ноутбука'), h('div', { class: 'row tabs', role: 'group', 'aria-label': 'Режим' }, tabs.map(t => t[1]))), say), body,
    h('p', { class: 'hint wide' }, 'Модель узагальнена: клас T480 чи Latitude 5400. Перш ніж відкривати справжній ноутбук, знайдіть його hardware maintenance manual. Допоможуть також ', link('guide-repair-cost', 'ціни на запчастини'), ' і ', link('forum-repair', 'теми про ремонт'), '.')));
}

function overview(page) {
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
    sel = PARTS[k] ? k : null; for (const q of K) btn[q].setAttribute('aria-pressed', String(q === sel)); s?.pick(sel); if (sel && s && s.k < .6) { s.explode(1); sl.set(100); } if (last) frame(...last);
    const p = PARTS[sel], i = K.indexOf(sel); if (sel) { const b = btn[sel]; strip.scrollTo({ left: b.offsetLeft - strip.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); }
    info.replaceChildren(...(p ? [
      h('h2', null, p.t), h('p', null, p.what), h('h3', null, 'Як перевірити'), h('p', null, p.test), h('h3', null, 'Заміна'), h('p', null, p.swap),
      h('p', { class: 'hard h' + p.hard }, h('span', { class: 'seg', 'aria-hidden': 'true' }, [1, 2, 3].map(n => h('i', { class: n <= p.hard ? 'on' : null }))), HARD[p.hard]),
      h('div', { class: 'row' }, key('Попередня', { small: true, onclick: () => pick(K[(i - 1 + K.length) % K.length]) }), key('Наступна', { small: true, kind: 'sun', onclick: () => pick(K[(i + 1) % K.length]) })),
    ] : [h('h2', null, 'Виберіть деталь'), h('p', null, 'Торкніться її на ноутбуці або в списку. Побачите, як перевірити деталь перед купівлею, скільки коштує заміна і чи впорається новачок.'), h('p', null, 'Ноутбук можна крутити пальцем, а повзунком зібрати назад.'), h('p', { class: 'row' }, key('Почати з кришки', { kind: 'sun', small: true, onclick: () => pick(K[0]) }))]));
  }
  const sl = slider({ id: 'explode', min: 0, max: 100, step: 1, value: 100, label: 'Зібрати або розібрати ноутбук', text: v => v < 5 ? 'зібрано' : v > 95 ? 'розібрано' : `розібрано на ${v}%`, oninput: v => s?.explode(v / 100) });
  lazy3d(page, box, m => { s = m.anatomy(box, { onpick: k => pick(k === sel ? null : k), onframe: frame }); s.pick(sel); return s; });
  const im = h('img', { class: 'hero-still', alt: 'Ноутбук, розібраний на тринадцять деталей', width: 1200, height: 900 }); load3d().then(m => { if (!m || !m.has3d()) im.src = 'img/parts.webp'; }); box.append(im);
  page.update = a => { draw(a); return true; }; draw(page.arg);
  return h('div', { class: 'lab' }, h('div', { class: 'lab-l' }, box, h('div', { class: 'ends' }, h('span', null, 'Зібрати'), sl, h('span', null, 'Розібрати')), strip), info);
}
export { icon, href };
