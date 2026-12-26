// РИСИ КОЖНОЇ МОДЕЛІ для 3D: порти, клавіатура, тачпад, кнопки, петлі, матеріали.
// Розміри, діагональ і пропорції екрана беруться з каталогу. Логотипів виробників немає навмисно: на їхньому місці нейтральний знак або назва лінійки.
//
// PORTS: гнізда зліва, справа й ззаду, від заднього краю до переднього:
//   c USB-C, a USB-A, h HDMI, d mini DisplayPort, v VGA, r мережа, j навушники, p живлення, s картка пам'яті, k смарткартка, x решітка, o дисковод
// Поля LOOK:
//   deck / base / lid        колір панелі, дна, кришки; metal, rough, lidMetal, lidRough; deckTex, lidTex: brush, weave, grain
//   keys   розкладка: tp, tp7, dell, hp, mac, acer, asus, len, chrome; arr стрілки (див. laptop.js); pk кнопка живлення серед клавіш
//   cap / ink / ua           колір клавіш, літер, українських літер; enter, wasd, line - окремий колір Enter, WASD, обведення
//   well   dark чорна рамка, cut отвори просто в корпусі, tray заглибина в колір корпусу
//   stick, nub, ring         стік, його колір і обідок
//   pad [ширина, глибина] у 100 мм, padx зсув, btn кнопок зверху (0 - суцільний тачпад із зонами), low кнопок знизу, stripe червоні смужки, padline обідок
//   fp     1 квадрат біля тачпада, swipe смужка, low під стрілками, pad у кутку тачпада, 0 немає або в кнопці живлення
//   pwr    [від правого краю (мінус - від лівого), від заднього, ширина, глибина, світлодіод]
//   grill  top над клавіатурою, side обабіч; dots: dot, slot, zig; front динаміки на передньому торці
//   hinge  drop, post, steel, bar, wide, flip, in; hingec колір; rear виступ за екраном; vent решітки ззаду
//   tail   кольорова вставка ззаду; tag напис лінійки на панелі [слово, від правого краю, від переднього, висота, кут, колір]; marka кут напису на кришці
//   media  окремі кнопки над клавіатурою; chin індикатори під екраном; badge напис під екраном (порожній - назва моделі); marks знаки на кришці; shut шторка камери; trim полірована фаска
const PORTS = {
  t440: ['p a v x', 'j s a d r', ''], t440p: ['a v x d', 'j a o', 'p r'], l440: ['a r v d x', 'j a o', 'p'],
  t450: ['p a v x', 'j s a d r', ''], x250: ['p a v x', 'j a r s', ''], t460: ['p a x k', 'j a a h d r s', ''], t470: ['p c x k', 'j a a h r s', ''],
  a485: ['c c x k', 'j a a h r s', ''], t480: ['c c x k', 'j a a h r s', ''], t480s: ['c c a h s x', 'j a r', ''], x280: ['c c a h x', 'j a', ''],
  t490: ['c c a h r j x', 'a k', ''], t495: ['c c a h r j x', 'a k', ''], x390: ['c c a h j x', 'a', ''],
  t14g1i: ['c c a h r j x', 'a k', ''], t14g1a: ['c c a h r j x', 'a k', ''], t14g2: ['c c a h r j x', 'a k', ''], t14g3: ['c c a h j x', 'a r k', ''],
  x1c8: ['c c a h j', 'a x', ''], tb15: ['a h r c j', 's a a', ''],
  t430: ['a a v d x', 'o j s', 'p r a'], t420s: ['x s a', 'o', 'p r v d a'], pb6460: ['v r d a x', 'j a a o p', ''],
  e5440: ['h a x k', 'j a o', 'p v r a'], e5450: ['p v a x k', 'j a h r', ''], e7450: ['x k a', 'j a s', 'p h d r'], e7470: ['x k', 'j a a s', 'p h d r'],
  l5490: ['p c x k', 'j s a v h r', ''], l5400: ['p c a x k', 'j s a a h r', ''], l7400: ['p c h a x k', 'j a s', ''], l5420: ['c c x k', 'j s a a h r', ''],
  '840g3': ['a x k', 'j s a c d r p', ''], '840g5': ['a x k', 'c r h a j p', ''], '840g6': ['a x k', 'c r h a j p', ''], '840g7': ['x a a k', 'j h c c p', ''], '845g7': ['x a a k', 'j h c c p', ''], '840g8': ['x a a k', 'j h c c p', ''],
  mbam1: ['c c', 'j', ''], mbam2: ['p c c', 'j', ''],
  aspire3: ['r h a a c', 'j a p', ''], hp255: ['a j s', 'a c h p', ''], x515: ['p a a', 's j h a c', ''], pav15: ['a h j c', 's a a p', ''],
  nitro5: ['r a j', 'c h a a', 'p'], legion5: ['a c j', 'a', 'r c h a a p'], loq15: ['c', 'j a', 'p a a h r'], tuf15: ['p r h a a c j', 'a', ''],
  p52: ['a k x', 'j a a d s', 'p c c h r'], p53: ['a h x', 'j s a k', 'p c c r a'], p7540: ['c c x k', 'j s a a', 'p h d r'],
  p5540: ['p a h c j', 's a', ''], zb15g5: ['r a a s', 'j d h c c p', ''],
  cb3100: ['c a j', 'a c', ''], cb11g8: ['c a s j', 'c a', ''], l300e: ['c a h s', 'j a c', ''],
};

/* ---------- родини ---------- */
const tpw = ['text', .82, .86, 'ThinkPad', .13, '#b9bec4'];
const TP = { deck: '#2b2c2e', lid: '#242527', rough: .74, deckTex: 'grain', lidTex: 'grain', r: .055, keys: 'tp', cap: '#1d1e20', nub: '#c4142c', stripe: '#c4142c', stick: 1, btn: 3, fp: 1, pwr: [.3, .14, .1, .1, 1], hinge: 'drop', hingec: '#63676c', marks: [tpw], marka: .6, tag: ['ThinkPad', .34, .24, .105, .45, '#b9bec4'], badge: ['', .07, 1] };
const NEW = { ...TP, hinge: 'post' }; // з T470: короткі сріблясті петлі
const DL = { stripe: '', deck: '#2a2b2e', lid: '#2b2c2f', rough: .7, deckTex: 'grain', r: .08, keys: 'dell', cap: '#1a1b1d', nub: '#1b1c1e', ring: '#2f7fc1', stick: 1, btn: 3, low: 2, pad: [1, .5], pwr: [.28, .12, .11, .07, 1], hinge: 'drop', marks: [['disc', 0, .5, .3]] };
const HP = { stripe: '', well: 'tray', deck: '#b9bdc1', lid: '#bdc1c5', metal: .75, rough: .4, r: .1, keys: 'hp', cap: '#1c1d20', nub: '#4b4f55', stick: 1, btn: 2, fp: 'low', trim: '#e6eaed', hinge: 'bar', marks: [['disc', 0, .52, .26]] };
const MAC = { keys: 'mac', cap: '#17181a', well: 'cut', stick: 0, uni: 1, gloss: 1, hinge: 'bar', metal: .86, rough: .36, pr: .05, notch2: 1, edge: .02 };
const GAME = { rough: .55, metal: 0, stick: 0, game: 1, hinge: 'in', vent: 0 };
const LOOK = {
  // ThinkPad 2013: суцільний тачпад із п'ятьма зонами, сканер-смужка
  ...each('t440 t440p l440', { ...TP, btn: 0, stripe: '', pad: [1, .74], fp: 'swipe' }), t450: { ...TP, fp: 'swipe' }, x250: { ...TP, fp: 'swipe', pad: [.88, .48] },
  t460: { ...TP, pad: [1, .57] }, ...each('t470 a485 t480', { ...NEW, pad: [1, .57] }), ...each('t480s t490 t495 t14g1i t14g1a', { ...NEW, shut: 1, pad: [1, .57] }), ...each('x280 x390', { ...NEW, shut: 1, pad: [.98, .52] }),
  // сканер у кнопці живлення
  t14g2: { ...NEW, fp: 0, shut: 1, pad: [1.04, .58], pwr: [.3, .14, .13, .1, 1] }, t14g3: { ...NEW, fp: 0, shut: 1, pad: [1.1, .58], pwr: [.28, .14, .16, .08, 1], bt: .1 },
  x1c8: { ...TP, hingec: '', shut: 1, pad: [1, .56], grill: 'top', gd: .13, dots: 'dot', deck: '#262729', lid: '#1f2022', r: .07 },
  // старі: сталеві петлі, окремі кнопки гучності, динаміки обабіч, індикатори під екраном
  t430: { ...TP, pad: [.78, .4], low: 2, fp: 'swipe', grill: 'side', gw: .13, hinge: 'steel', thick: 1, chin: 4, media: [.36, .15, 5, .11, .06, .13, '#2b5c9e'], kt: .3, pwr: [.36, .14, .13, .09, 1] },
  t420s: { ...TP, keys: 'tp7', enter: '#2a4b7c', cap: '#202123', pad: [.76, .38], low: 2, fp: 'swipe', grill: 'side', gw: .13, hinge: 'steel', thick: 1, chin: 5, media: [.36, .15, 5, .11, .05, .1, '#2b5c9e'], kt: .22, pwr: [1.0, .11, .2, .06, 1] },
  ...each('p52 p53', { ...TP, grill: 'top', gd: .14, low: 3, pad: [1, .5], thick: 1, kt: .38, shut: 1, hinge: 'steel', pwr: [.24, .16, .1, .1, 1], hx: .62 }),
  // Latitude
  e5440: { ...DL, hingec: '#6d7176', deck: '#2c2d30', lid: '#5b5e62', lidMetal: .4, lidRough: .5, base: '#26272a' }, e5450: { ...DL, hingec: '#3c3f43', lid: '#3b3d41', lidMetal: .3, lidRough: .5 },
  e7450: { ...DL, lid: '#2a2b2d', lidRough: .8, base: '#5a5d61', baseMetal: .5 }, e7470: { ...DL, hingec: '#b3b7bc', lid: '#2c2d30', lidRough: .8 },
  l5490: { ...DL, btn: 2, lid: '#2e2f32', pad: [1, .52] }, l5400: { ...DL, btn: 2, deck: '#36383b', lid: '#3c3e42', cap: '#1e1f22', pad: [1, .52] },
  l7400: { ...DL, stick: 0, btn: 0, low: 2, well: 'tray', deck: '#a3a6a9', lid: '#a3a6a9', metal: .6, rough: .46, deckTex: '', lidTex: '', hinge: 'bar', hingec: '#8d9195', pad: [1.05, .56], pwr: [.24, .16, .14, .14, 1] },
  l5420: { ...DL, stick: 0, low: 0, well: 'tray', hingec: '#5d6165', deck: '#8f9296', lid: '#a0a3a7', base: '#7d8084', metal: .2, rough: .6, cap: '#25262a', pad: [1.15, .67], pk: 1, pwr: 0 },
  // EliteBook і ZBook
  '840g3': { ...HP, low: 2, pad: [1, .52], grill: 'top', gd: .07, dots: 'dot', pwr: [-.24, .1, .14, .06, 1] }, ...each('840g5 840g6', { ...HP, pad: [1.1, .64], grill: 'top', gd: .12, dots: 'dot', pwr: [-.24, .11, .14, .06, 1] }),
  ...each('840g7 845g7 840g8', { ...HP, pad: [1.12, .65], grill: 'side', gw: .1, dots: 'zig', pk: 1, kt: .2 }),
  pb6460: { ...HP, well: 'dark', trim: '', deck: '#5b5c5d', lid: '#626365', metal: .55, rough: .46, deckTex: 'brush', lidTex: 'brush', low: 2, pad: [.9, .46], fp: 0, hinge: 'drop', hingec: '#55585b', thick: 1, kt: .36, media: [2.45, .17, 4, .12, .05, .16], pwr: [-.3, .16, .16, .06, 1] },
  zb15g5: { ...HP, trim: '', gloss: 1, deck: '#8b8e90', lid: '#8f9294', metal: .55, rough: .48, btn: 3, low: 3, pad: [1, .52], fp: 1, grill: 'top', gd: .13, thick: 1, hinge: 'bar', hingec: '#7c7f82', kt: .36, hx: .62, pwr: [-.26, .14, .15, .06, 1] },
  // Precision: 5540 це корпус XPS з вуглеволокна, 7540 товста робоча станція
  p5540: { ...DL, metal: 0, stick: 0, low: 0, deck: '#333538', deckTex: 'weave', lid: '#b9bdc2', lidMetal: .82, lidRough: .4, base: '#b4b8bd', baseMetal: .8, ring: '', pad: [1.05, .89], pwr: [.4, .16, .12, .07, 1], hinge: 'bar', kt: .3, r: .09 },
  p7540: { ...DL, low: 3, deck: '#2c2d30', lid: '#57595d', lidMetal: .55, lidRough: .45, front: 1, thick: 1, kt: .34, hx: .62, pwr: [.24, .15, .12, .07, 1] },
  // MacBook
  mbam1: { ...MAC, deck: '#a3a6aa', lid: '#a9acb0', wedge: .55, grill: 'side', gw: .1, pad: [1.21, .81], badge: ['MacBook Air', .075, 0, '#85898e'], marks: [['disc', 0, .5, .24, '#c9cdd1']] },
  mbam2: { ...MAC, deck: '#373e49', lid: '#353c47', metal: .5, rough: .48, notch: 1, pad: [1.26, .8], padc: '#3d4450', marks: [['disc', 0, .5, .26, '#59626f']] },
  // домашні
  tb15: { deck: '#b4b7bb', lid: '#aeb1b6', metal: .6, rough: .42, keys: 'len', cap: '#3d4045', well: 'tray', pwr: [.34, .13, .13, .13, 1], hinge: 'bar', pad: [1.05, .7], marks: [['bar', .72, .84, .5, .05]], shut: 1 },
  aspire3: { deck: '#b9bcc1', lid: '#aeb2b7', metal: .35, rough: .5, keys: 'acer', cap: '#232427', well: 'tray', pk: 1, hinge: 'wide', hingec: '#1a1b1d', base: '#1f2023', pad: [1.04, .77], marks: [['bar', 0, .5, .36, .07]] },
  hp255: { deck: '#515356', lid: '#484a4d', metal: .15, rough: .6, deckTex: 'grain', keys: 'hp', cap: '#1f2023', well: 'tray', pk: 1, hinge: 'bar', pad: [1.1, .66], marks: [['disc', 0, .5, .3]] },
  x515: { deck: '#b3b6ba', lid: '#8b8f95', metal: .3, rough: .5, keys: 'asus', cap: '#3a3d42', well: 'tray', pk: 1, fp: 'pad', hinge: 'bar', pad: [1.05, .74], marks: [['bar', -.05, .5, .55, .06]] },
  pav15: { deck: '#c3c6ca', lid: '#bfc3c7', metal: .7, rough: .42, keys: 'hp', cap: '#a9adb1', ink: '#4a4f55', well: 'tray', pk: 1, fp: 'low', trim: '#e6eaed', hinge: 'bar', grill: 'top', gd: .1, dots: 'dot', pad: [1.15, .74], marks: [['disc', 0, .5, .3, '#eef1f3']] },
  // ігрові
  nitro5: { ...GAME, deck: '#1f2023', lid: '#1b1c1f', keys: 'acer', arr: 'full', ink: '#e8443a', line: '#e8443a', padline: '#b3211f', hinge: 'wide', hingec: '#141517', rear: .15, tail: '#8a1b1a', pad: [1.06, .77], pwr: [.3, .14, .1, .05, 0], badge: ['NITRO', .075, 0, '#8f959b'], marks: [['bar', 0, .55, .42, .07, '#a4aab0'], ['ridge', -.55, .06, -.38, .94, '#26272b'], ['ridge', .55, .06, .38, .94, '#26272b']] },
  legion5: { ...GAME, deck: '#2c2e33', lid: '#2a2c31', keys: 'len', arr: 'full', square: 1, rear: .22, pwr: [1.815, .12, .12, .12, 1], pad: [1.05, .69], badge: ['LEGION', .075, 0, '#8f959b'], marks: [['bar', .74, .8, .5, .06]], shut: 1 },
  loq15: { ...GAME, deck: '#46494d', lid: '#4b4e52', keys: 'len', arr: 'full', square: 1, cap: '#2a2c30', rear: .2, pwr: [1.8, .12, .12, .12, 1], pad: [1.2, .75], badge: ['LOQ', .07, 0, '#8f959b'], marks: [['bar', .8, .84, .3, .07]], shut: 1 },
  tuf15: { ...GAME, deck: '#242528', lid: '#4a4c50', lidMetal: .6, lidRough: .42, lidTex: 'brush', keys: 'asus', arr: 'half', wasd: '#c9d0d6', low: 2, rear: .15, pwr: [.3, .14, .13, .07, 1], pad: [1.04, .58], marks: [['bar', 0, .5, .34, .2, '#2a2b2e']], chin: 4 },
  // хромбуки: гумовий бортик, своя розкладка
  ...each('cb3100 cb11g8 l300e', { keys: 'chrome', stick: 0, rough: .78, deckTex: 'grain', bump: 1, cap: '#1b1c1f', pad: [1, .55], hinge: 'drop' }),
};
function each(ids, x) { return Object.fromEntries(ids.split(' ').map(id => [id, x])); }
LOOK.cb3100 = { ...LOOK.cb3100, deck: '#323438', lid: '#36383c', marks: [['disc', 0, .5, .28]] }; LOOK.cb11g8 = { ...LOOK.cb11g8, deck: '#3a3c40', lid: '#3e4145', marks: [['disc', 0, .5, .26]] }; LOOK.l300e = { ...LOOK.l300e, deck: '#232427', lid: '#1f2022', hinge: 'flip', marks: [['bar', .74, .86, .4, .05]] };
export const facts = id => { const [l = 'c a', r = 'j a', b = ''] = PORTS[id] || [], s = t => t.split(' ').filter(Boolean); return { ...LOOK[id], l: s(l), rt: s(r), b: s(b) }; };
