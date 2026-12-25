// «Скільки ще прослужить»: проста й відкрита формула. Роки рахуємо від 2026-го.
// Складники видно на сторінці моделі, щоб із ними можна було сперечатися на форумі.
import { MODELS } from './data/models.js';
export const NOW = 2026;
export const num = x => (Math.round(x * 100) / 100).toString().replace('.', ',');

const razy = x => { const n = Math.round(x * 10) / 10; return Number.isInteger(n) ? `${n} ${n % 10 === 1 && n !== 11 ? 'раз' : n % 10 > 1 && n % 10 < 5 && (n < 12 || n > 14) ? 'рази' : 'разів'}` : `${num(n)} раза`; };
// швидкість словами: «у 1,6 раза швидший за T480»
export const speed = m => Math.abs(m.perf - 1) < .06 ? 'як ThinkPad T480' : m.perf > 1 ? `у ${razy(m.perf)} швидший за T480` : `у ${razy(1 / m.perf)} повільніший за T480`;

export function lifeParts(m) {
  const age = m.isNew ? 0 : NOW - m.y, old = typeof m.gen === 'number' && m.gen < 4;
  const os = m.mac || m.w11 ? 3 : m.chrome ? 2 : old ? 1 : 2;
  const cpu = m.perf < .5 ? 0 : m.perf < .9 ? .5 : m.perf < 1.4 ? 1 : m.perf < 1.9 ? 1.5 : m.perf < 3 ? 2 : 2.5;
  const fix = [0, .5, 1][m.fix];
  const wear = age <= 2 ? 1.5 : age <= 4 ? .5 : age <= 6 ? 0 : age <= 7 ? -.5 : age <= 11 ? -1 : -1.5;
  const hot = m.hot ? -1 : 0;
  return [
    { k: 'Система', v: os, d: m.chrome ? `ChromeOS оновлюється до ${m.chrome}` : m.mac ? 'macOS ще отримує оновлення' : m.w11 ? 'офіційна Windows 11' : old ? 'тільки Linux' : 'Windows 10 до жовтня 2027, далі Linux' },
    { k: 'Швидкість', v: cpu, d: speed(m) },
    { k: 'Ремонт', v: fix, d: ['усе розпаяно', 'частина розпаяна', 'міняється все'][m.fix] },
    { k: 'Вік', v: wear, d: m.isNew ? 'новий' : `${m.y} рік` },
    ...(hot ? [{ k: 'Нагрів', v: hot, d: 'ігрове залізо старіє швидше' }] : []),
  ];
}
export const life = m => Math.max(1, Math.min(9, Math.round(lifeParts(m).reduce((s, p) => s + p.v, 0) + 1e-9)));
MODELS.forEach(m => { m.life = life(m); });

export const years = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'рік' : a > 1 && a < 5 && (b < 12 || b > 14) ? 'роки' : 'років'; };
// після слова «близько»: 1 року, 4 років
export const yearsG = n => (n % 10 === 1 && n % 100 !== 11 ? 'року' : 'років');
