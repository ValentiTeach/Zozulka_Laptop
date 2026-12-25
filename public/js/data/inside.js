// НУТРОЩІ КОЖНОЇ МОДЕЛІ для майстерні. Більшість виводиться з каталогу (слоти, диск, батарея, відеокарта),
// тут лише те, чого в каталозі немає. Розташування схематичне: тип компонування справжній, сантиметри приблизні.
//
// plan   rear    знімна батарея ззаду, плата посередині (T440-T480, старі ThinkPad)
//        front   плата ззаду, вбудована батарея на всю ширину спереду (більшість нових)
//        twin    два вентилятори, процесор і відеокарта (ігрові, робочі станції)
//        cool    без вентилятора (MacBook Air, хромбуки)
// screws скільки гвинтів тримає низ; jack: cable гніздо на дроті, board на платі, usb заряджання через USB-C на платі
const X = {
  t480: { screws: 6 }, a485: { screws: 6 }, t470: { screws: 6 }, t480s: { screws: 5 }, t490: { screws: 5 }, t495: { screws: 5 }, x390: { screws: 5 }, t14g1i: { screws: 5 }, t14g1a: { screws: 5 }, t14g2: { screws: 5 }, t14g3: { screws: 5 }, x1c8: { screws: 5 },
  '840g5': { screws: 5 }, '840g6': { screws: 5 }, '840g7': { screws: 5 }, '845g7': { screws: 5 }, '840g8': { screws: 5 }, mbam1: { screws: 10 }, mbam2: { screws: 4 }, tuf15: { screws: 11 }, legion5: { screws: 10 }, nitro5: { screws: 11 }, p5540: { screws: 10 },
};
const TWIN = /^(nitro5|legion5|loq15|tuf15|p52|p53|p7540|p5540|zb15g5)$/;
export function inside(m) {
  const d = m.disk, x = X[m.id] || {}, ext = /дві/.test(m.bat) ? 'pair' : /знімна/.test(m.bat) ? 'only' : '', mini = m.kind === 'mini', cool = !!m.mac || mini, sold = /розпаян/.test(d);
  const bay = !sold && /2,5″/.test(d) && !/інколи ще/.test(d) ? 1 : 0, only = /2,5″ SATA (або|\(|і від|$)|^2,5″ SATA і mSATA|NVMe або 2,5″/.test(d) && bay;
  const usb = /^(t470|a485|t480|t480s|x280|t490|t495|x390|t14g|x1c8|l5420|cb|l300e|mbam1)/.test(m.id);
  return { plan: cool ? 'cool' : TWIN.test(m.id) ? 'twin' : ext ? 'rear' : 'front', mac: m.mac ? 1 : 0, ram: Math.min(4, m.slots), ramT: m.id === 't14g3' ? 'DDR4' : /DDR5/.test(m.ram) ? 'DDR5' : /DDR4/.test(m.ram) ? 'DDR4' : 'DDR3', chips: /розпаян/.test(m.ram) ? 4 : 0,
    m2: sold || only || !/M\.2|слоті на платі/.test(d) ? 0 : /два M\.2|кілька/.test(d) ? 2 : 1, bay, ext, bat: ext !== 'only', wifi: m.mac || mini ? 0 : 1, cmos: cool || /^(x515|aspire3|pav15|hp255)$/.test(m.id) ? 0 : 1, jack: usb || cool ? '' : 'cable', odd: /^(t440p|l440|t430|t420s|pb6460|e5440)$/.test(m.id) ? 1 : 0, screws: 8, ...x };
}
// порядок, у якому зручно розбирати
export const ORDER = ['plug', 'ext', 'screws', 'cover', 'batcon', 'ram', 'm2', 'ssd', 'wifi', 'cmos', 'jack', 'cooler', 'paste', 'battery', 'board', 'kb', 'bezel', 'panel'];
// які кроки взагалі існують у цій моделі й скільки в них точок: { крок: точок }
export function steps(i) {
  const n = { plug: 1, screws: i.screws, cover: 4, cooler: 4, paste: 3, board: 3 };
  if (i.ext) n.ext = 2; if (i.bat) { n.batcon = 1; n.battery = 3; } if (i.ram) n.ram = i.ram; if (i.m2) n.m2 = i.m2; if (i.bay) n.ssd = 1; if (i.wifi) n.wifi = 3; if (i.cmos) n.cmos = 1; if (i.jack) n.jack = 1;
  if (!i.mac) { n.kb = 4; n.bezel = 4; n.panel = 2; } // у MacBook клавіатура приклепана, а екран міняють разом із кришкою
  return n;
}
