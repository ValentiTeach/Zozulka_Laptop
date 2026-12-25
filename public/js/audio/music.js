// Програвач мелодій із songs.js: чотири голоси, як у восьмибітній приставці (мелодія, перебір, бас, шум).
import { sound, save, wake, tone, noise, hz, bus } from './engine.js';
import { SONGS } from './songs.js';
export { SONGS };
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], at = (n, oct) => 440 * 2 ** ((n + (oct - 4) * 12 - 9) / 12);

export function compile(song) { // -> масив кроків, у кожному список голосів
  const S = [], add = (i, f) => (S[i] ||= []).push(f), beat = 15 / song.bpm;
  song.chords.split(' ').forEach((c, b) => {
    const [, r, m] = /^([A-G]#?)(m?)$/.exec(c), root = NOTES.indexOf(r), T = [0, m ? 3 : 4, 7, 12], o = b * 16; let n = 0;
    for (const x of song.notes[b].split(' ')) { const [k, l] = x.split(':'), d = +l; if (k !== '-') add(o + n, t => tone({ f: hz(k), len: beat * d * .92, v: song.lead, duty: song.duty, at: t, hold: .7, a: .008, vib: true, bus: 'music' })); n += d; }
    if (n !== 16) throw new Error(`${song.name}, такт ${b + 1}: ${n} кроків замість 16`);
    const low = root >= 9 ? 1 : 2; [[0, 5, 0], [6, 2, 0], [8, 4, 7], [12, 3, 12]].forEach(([i, d, s]) => add(o + i, t => tone({ f: at(root + s, low), len: beat * d, v: .3, type: 'triangle', at: t, hold: .8, bus: 'music' })));
    for (let i = 0; i < 16; i += song.arp === 'run' ? 1 : 2) { const s = T[(song.arp === 'run' ? i : i / 2) % 4]; add(o + i, t => tone({ f: at(root + s, 4), len: beat * .8, v: .035, duty: .25, at: t, hold: .3, bus: 'music' })); }
    [...song.drums].forEach((d, i) => { if (d === 'k') add(o + i, t => tone({ f: 150, to: 45, len: .11, v: .34, type: 'triangle', at: t, bus: 'music' })); if (d === 's') add(o + i, t => noise({ len: .12, v: .1, hp: 900, at: t, bus: 'music' })); if (d === 'h') add(o + i, t => noise({ len: .035, v: .045, hp: 6000, lp: 15000, at: t, bus: 'music' })); });
  });
  return { S, beat, n: song.notes.length * 16 };
}
let timer = 0, cur = null, step = 0, next = 0; const marks = [];
export const playing = () => !!timer;
// чи припала щойно сильна доля: під неї кланяється зозулька в програвачі
export function beatAge() { const ac = wake(); if (!ac || !timer) return 9; while (marks.length > 1 && marks[1] <= ac.currentTime) marks.shift(); return marks[0] <= ac.currentTime ? ac.currentTime - marks[0] : 9; }
function pump() {
  const ac = wake(); if (!ac || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .06;
  while (next < ac.currentTime + .35) { (cur.S[step] || []).forEach(f => f(next)); if (step % 4 === 0) marks.push(next); step = (step + 1) % cur.n; next += cur.beat; }
}
function run() { if (timer || !wake()) return; cur ||= compile(SONGS[sound.track] || SONGS[0]); next = 0; marks.length = 0; bus('music').gain.setValueAtTime(1, wake().currentTime); timer = setInterval(pump, 80); pump(); }
function halt() { clearInterval(timer); timer = 0; }
export function start() { sound.music = true; run(); save(); }
export function stop() { sound.music = false; halt(); step = 0; save(); }
export function choose(i) { sound.track = i; halt(); cur = null; step = 0; start(); }

document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); else if (sound.music) run(); });
// музику було ввімкнено минулого разу: продовжуємо з першим натисканням, раніше браузер не дозволить
const again = () => { if (sound.music && !timer) run(); if (timer || !sound.music) ['pointerup', 'keydown'].forEach(e => removeEventListener(e, again, true)); };
['pointerup', 'keydown'].forEach(e => addEventListener(e, again, true));
