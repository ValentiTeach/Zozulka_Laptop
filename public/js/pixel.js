// Піксельні малюнки: іконки 10×10 і зозулька. X - піксель; у спрайта літера означає колір.
// Щоб змінити іконку, перемалюйте її тут: сторінка підхопить сама.
const I = {
  search: '.XXXX|X....X|X....X|X....X|X....X|.XXXX|.....XX|......XX|.......XX|........X',
  close: '|.X......X|..X....X|...X..X|....XX|....XX|...X..X|..X....X|.X......X',
  plus: '|....XX|....XX|....XX|.XXXXXXXX|.XXXXXXXX|....XX|....XX|....XX',
  minus: '||||.XXXXXXXX|.XXXXXXXX',
  check: '||.........X|........XX|.......XX|X.....XX|XX...XX|.XX.XX|..XXX|...X',
  alert: '.XXXXXXXX|XXXX..XXXX|XXXX..XXXX|XXXX..XXXX|XXXX..XXXX|XXXXXXXXXX|XXXX..XXXX|XXXX..XXXX|XXXXXXXXXX|.XXXXXXXX',
  scale: '....XX|.XXXXXXXX|.X..XX..X|.X..XX..X|X.X.XX.X.X|XXX.XX.XXX|....XX|....XX|..XXXXXX',
  lid: '..XXXXXX|..X....X|..X....X|..X....X|..X....X|..XXXXXX||XXXXXXXXXX|.XXXXXXXX',
  size: '|..X....X|.X......X|XXXXXXXXXX|.X......X|..X....X||X.X.X.X.XX|X.X.X.X.XX|XXXXXXXXXX',
  sheet: '.XXXXXX|.X....XX|.X....XXX|.X......X|.X.XXXX.X|.X......X|.X.XXXX.X|.X......X|.XXXXXXXX',
  turn: '..XXXX..X|.X....XXX|X......XX|X.....XXX|X|X........X|X........X|.X......X|..XXXXXX',
  copy: 'XXXXXXX|X.....X|X.....X|X..XXXXXXX|X..X.....X|X..X.....X|XXXX.....X|...X.....X|...X.....X|...XXXXXXX',
  sound: '...X...X|..XX....X|XXXX.X..X|XXXX..X.X|XXXX..X.X|XXXX..X.X|XXXX.X..X|..XX....X|...X...X',
  mute: '...X|..XX|XXXX.X...X|XXXX..X.X|XXXX...X|XXXX..X.X|XXXX.X...X|..XX|...X',
  up: '....XX|....XX|...XX|XX.XXXXXX|XX.XXXXXXX|XX.XXXXXX|XX.XXXXXX|XX.XXXXX|XX.XXXXX',
  catalog: 'XXXX..XXXX|X..X..X..X|X..X..X..X|XXXX..XXXX|||XXXX..XXXX|X..X..X..X|X..X..X..X|XXXX..XXXX',
  parts: '...XXXX|.XXXXXXXX|...XXXX||XX......XX|..XXXXXX||XX......XX|..XXXXXX|....XX',
  guide: 'XXXX..XXXX|X...XX...X|X.X.XX.X.X|X...XX...X|X.X.XX.X.X|X...XX...X|X...XX...X|XXXXXXXXXX|....XX',
  bird: '.....XXX|....XX.XX|....XXXXXX|...XXXXX|XXXXXXXX|.XXXXXXX|..XXXXX|...X.X|...X.X|.XXXXXXX',
  forum: 'XXXXXXXX|X......X|X.XXXX.X|X......X|X.XX...X|X......X|XXXXXXXX|.XX|.X',
  dots: '||||XX..XX..XX|XX..XX..XX', trash: '...XXXX|XXXXXXXXXX|.X......X|.X.X.X.X|.X.X.X.XX|.X.X.X.XX|.X.X.X.XX|.X......X|.XXXXXXXX',
  pin: '..XXXXXX|...XXXX|...XXXX|...XXXX|..XXXXXX|.XXXXXXXX|....XX|....XX|....XX', link: '.....XXXX|....X....X|.......X.X|..XX..X..X|.X...X..X|X..X...X|X.X..XX|X.X|X....X|.XXXX',
  music: '...XXXXXXX|...X.....X|...XXXXXXX|...X.....X|...X.....X|...X.....X|.XXX...XXX|XXXX..XXXX|XXXX..XXXX|.XX....XX',
  play: '.XX|.XXXX|.XXXXXX|.XXXXXXXX|.XXXXXXXXX|.XXXXXXXXX|.XXXXXXXX|.XXXXXX|.XXXX|.XX', stop: '|.XXXXXXXX|.XXXXXXXX|.XXXXXXXX|.XXXXXXXX|.XXXXXXXX|.XXXXXXXX|.XXXXXXXX|.XXXXXXXX',
};
const runs = (rows, ch) => { let d = ''; rows.forEach((r, y) => { for (const m of r.matchAll(new RegExp(ch + '+', 'g'))) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`; }); return d; };
export const iconPath = n => runs((I[n] || I.dots).split('|'), 'X');

// b спинка, d крило й хвіст, w черевце, k темне, y жовте
const BIRD = ['..............bbbb', '.............bbbbbb', '.............bbbykbkk', '............bbbbbbbyy', '..........bbbbbbww', '.......bbbbbbbwwww', '....dddddbbbwkwkw', '.ddddddddbbwwwwww', 'wddddd.bbbwkwkww', 'wwd......wwwwww', '...........y.y', '...........y.y'];
export const BIRD_W = 21, BIRD_H = 12;
const NATURAL = { b: '#8ea5b8', d: '#5f7488', w: '#ffffff', k: '#14181c', y: '#ffc933' };
export const WHITE = { b: '#ffffff', d: '#cfe2f1', w: '#ffffff', k: '#14181c', y: '#ffc933' };
export const birdPaths = (pal = NATURAL) => Object.entries(pal).map(([k, c]) => `<path fill="${c}" d="${runs(BIRD, k)}"/>`).join('');
// малює зозульку на canvas; open: дзьоб відкрито
export function drawBird(c, x, y, open = false, pal = NATURAL) {
  BIRD.forEach((r, j) => [...r].forEach((k, i) => { if (k === '.') return; c.fillStyle = pal[k]; c.fillRect(x + i, y + j + (open && j === 3 && i > 18 ? 1 : 0), 1, 1); }));
}
