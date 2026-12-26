// Відмінювання: 1 гвинт, 2 гвинти, 5 гвинтів. Окремо від ui.js, щоб працювало й на сервері.
export const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a > 1 && a < 5 && (b < 12 || b > 14) ? few : many; };
