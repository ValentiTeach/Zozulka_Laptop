// Механіка розбирання без екрана й без 3D: що за чим знімається і що кому заважає.
// Майстерня лише показує цей стан, тож майбутній симулятор може взяти його готовим.
//
//   const b = dismantle(inside(m), needs);
//   b.can('ram')      чи можна зняти зараз          b.locks('ram')   що спершу треба зняти
//   b.back('cover')   чи можна поставити назад      b.blocks('cover') що спершу треба поставити
//   b.path(['ram'])   найкоротший шлях до деталі    b.hit('ram', 0)  одна точка: гвинт, засувка, роз'єм
import { ORDER, steps } from './data/inside.js';

export function dismantle(inside, needs) {
  const n = steps(inside), all = ORDER.filter(k => n[k]), out = [], hits = new Map(); // out у порядку знімання
  const real = k => needs[k].flatMap(q => n[q] ? [q] : q === 'batcon' ? ['cover'] : []); // у цій моделі такого кроку немає
  const b = {
    all, out, count: k => n[k] || 0, has: k => !!n[k], isOut: k => out.includes(k),
    needs: k => [...new Set(k === 'screws' && n.ext ? [...real(k), 'ext'] : real(k))],
    locks: k => b.needs(k).filter(q => !out.includes(q)), can: k => !!n[k] && !out.includes(k) && !b.locks(k).length && !b.shut(k),
    shut: k => k === 'bezel' && out.includes('screws'), // екран розбирають на закритому корпусі, інакше все висипеться
    // назад: спершу все, що спирається на цю деталь. Живлення вмикають лише в зібраному
    blocks: k => k === 'plug' ? out.filter(q => q !== k) : out.filter(q => b.needs(q).includes(k)), back: k => out.includes(k) && !b.blocks(k).length,
    path(goal) { const set = new Set(), go = k => { if (!n[k] || set.has(k)) return; b.needs(k).forEach(go); set.add(k); }; goal.forEach(go); return all.filter(k => set.has(k)); },
    done: k => [...(hits.get(k) || [])], left: k => Array.from({ length: n[k] || 0 }, (_, i) => i).filter(i => !hits.get(k)?.has(i)),
    // true, коли це була остання точка й деталь вийшла
    hit(k, i) { if (!hits.has(k)) hits.set(k, new Set()); hits.get(k).add(i); if (b.left(k).length) return false; hits.delete(k); out.push(k); return true; },
    put(k) { hits.delete(k); const i = out.indexOf(k); if (i >= 0) out.splice(i, 1); },
    busy: () => [...hits.keys()].find(k => hits.get(k).size), // крок, зроблений наполовину
    reset() { out.length = 0; hits.clear(); },
  };
  return b;
}
