// ФУНКЦІЙНІ ОСОБЛИВОСТІ МОДЕЛЕЙ для 3D: порти, клавіатура, тачпад, колір, петлі.
// Розміри, діагональ і пропорції екрана беруться з каталогу. Логотипів немає навмисно, решта якнайближче до справжніх.
// Риси серії (look): nub колір стіка, stripe смужки на кнопках, keys форма клавіш і розкладка (tp ThinkPad, pc звичайна, mac),
// cap / ink колір клавіш і літер, ua колір українських літер, fp сканер пальця, low нижні кнопки тачпада,
// grill динаміки (top смуга над клавіатурою, side обабіч), notch виріз камери, wasd кольорові клавіші
// Порти зліва, справа й ззаду, від заднього краю до переднього:
// c USB-C, a USB-A, h HDMI, d mini DisplayPort, v VGA, r мережа, j навушники, p живлення, s картка пам'яті, k смарткартка, x решітка, o дисковод
const blk = { deck: '#28292c', lid: '#1e1f22' }, gry = { deck: '#3a3d42', lid: '#34373c' }, slv = { deck: '#b7bbc0', lid: '#bcc1c6', metal: .8, rough: .36 };
const F = {
  t440: ['p a v x', 'j s a d r', '', { ...blk, btn: 0 }], t440p: ['a v x d', 'j a o', 'p r', { ...blk, btn: 0 }], l440: ['a r v d x', 'j a o', 'p', { ...blk, btn: 0 }],
  t450: ['p a v x', 'j s a d r', '', blk], x250: ['p a v x', 'j a r s', '', blk], t460: ['p a x k', 'j a a h d r s', '', blk], t470: ['p c x k', 'j a a h r s', '', blk],
  a485: ['c c x k', 'j a a h r s', '', blk], t480: ['c c x k', 'j a a h r s', '', blk], t480s: ['c c a h s x', 'j a r', '', blk], x280: ['c c a h x', 'j a', '', blk],
  t490: ['c c a h r j x', 'a k', '', blk], t495: ['c c a h r j x', 'a k', '', blk], x390: ['c c a h j x', 'a', '', blk],
  t14g1i: ['c c a h r j x', 'a k', '', blk], t14g1a: ['c c a h r j x', 'a k', '', blk], t14g2: ['c c a h r j x', 'a k', '', blk], t14g3: ['c c a h j x', 'a r k', '', blk],
  x1c8: ['c c a h j', 'a x', '', { deck: '#232427', lid: '#1a1b1d' }], tb15: ['a h r c j', 's a a', '', { ...slv, metal: .6, stick: 0 }],
  t430: ['a a v d x', 'o j s', 'p r a', { ...blk, thick: 1 }], t420s: ['x s a', 'o', 'p r v d a', { ...blk, thick: 1 }], pb6460: ['v r d a x', 'j a a o p', '', { deck: '#4a4c50', lid: '#5a5d61', metal: .5, thick: 1 }],
  e5440: ['h a x k', 'j a o', 'p v r a', gry], e5450: ['p v a x k', 'j a h r', '', gry], e7450: ['x k a', 'j a s', 'p h d r', { deck: '#2b2d31', lid: '#6b6f74', metal: .55 }], e7470: ['x k', 'j a a s', 'p h d r', { deck: '#2a2c30', lid: '#33363a' }],
  l5490: ['p c x k', 'j s a v h r', '', gry], l5400: ['p c a x k', 'j s a a h r', '', gry], l7400: ['p c h a x k', 'j a s', '', { deck: '#2f3236', lid: '#3a3e43', metal: .4 }], l5420: ['c c x k', 'j s a a h r', '', { ...gry, stick: 0 }],
  '840g3': ['a x k', 'j s a c d r p', '', { ...slv, stick: 1 }], '840g5': ['a x k', 'c r h a j p', '', slv], '840g6': ['a x k', 'c r h a j p', '', slv], '840g7': ['x a a k', 'j h c c p', '', slv], '845g7': ['x a a k', 'j h c c p', '', slv], '840g8': ['x a a k', 'j h c c p', '', slv],
  mbam1: ['c c', 'j', '', { deck: '#a4a7ab', lid: '#a9acb0' }], mbam2: ['p c c', 'j', '', { deck: '#2b313b', lid: '#262c36', flat: 1, padc: '#333a46' }],
  aspire3: ['r h a a c', 'j a p', '', { deck: '#b9bdc2', lid: '#aeb3b9' }], hp255: ['a j s', 'a c h p', '', { deck: '#3d4044', lid: '#36393d', metal: .15 }], x515: ['p a a', 's j h a c', '', { deck: '#a7abb1', lid: '#84898f', metal: .3 }], pav15: ['a h j c', 's a a p', '', { deck: '#c3c6ca', lid: '#c0c4c8', metal: .75 }],
  nitro5: ['r a j', 'c h a a', 'p', { deck: '#222327', lid: '#17181b' }], legion5: ['a c j', 'a', 'r c h a a p', { deck: '#2a2b30', lid: '#232428' }], loq15: ['c', 'j a', 'p a a h r', { deck: '#3a3c41', lid: '#37393e' }], tuf15: ['p r h a a c j', 'a', '', { deck: '#2a2b2e', lid: '#3a3c41', rear: .16 }],
  p52: ['a k x', 'j a a d s', 'p c c h r', { ...blk, thick: 1 }], p53: ['a h x', 'j s a k', 'p c c r a', { ...blk, thick: 1 }], p7540: ['c c x k', 'j s a a', 'p h d r', { deck: '#2c2e32', lid: '#4a4e54', metal: .5, thick: 1 }],
  p5540: ['p a h c j', 's a', '', { deck: '#1e1f22', lid: '#b9bec3', lidMetal: .82, stick: 0 }], zb15g5: ['r a a s', 'j d h c c p', '', { deck: '#4c5056', lid: '#5a5f66', metal: .65, thick: 1 }],
  cb3100: ['c a j', 'a c', '', { deck: '#2a2c30', lid: '#26282c', bump: 1 }], cb11g8: ['c a s j', 'c a', '', { deck: '#34373d', lid: '#30333a', bump: 1 }], l300e: ['c a h s', 'j a c', '', { deck: '#222326', lid: '#1c1d20', bump: 1, turn: 1 }],
};
const TP = { nub: '#c4142c', stripe: '#c4142c', keys: 'tp', fp: 1 }, DL = { nub: '#2c3b4d', keys: 'pc' }, HP = { nub: '#54585e', keys: 'pc', fp: 1 }, MAC = { keys: 'mac', cap: '#1a1b1d', well: 1, stick: 0 };
const set = (o, ids, x) => ids.split(' ').forEach(id => { o[id] = { ...o[id], ...x }; });
const LOOK = {};
set(LOOK, 't440 t440p l440 t450 x250 t460 t470 a485 t480 t480s x280 t490 x390 t495 t14g1i t14g1a t14g2 t14g3 x1c8 t430 t420s p52 p53', TP);
set(LOOK, 'e5440 e5450 e7450 e7470 l5490 l5400 l7400 l5420 p5540 p7540 cb3100', DL);
set(LOOK, '840g3 840g5 840g6 840g7 845g7 840g8 pb6460 zb15g5', HP);
set(LOOK, 'mbam1 mbam2', MAC);
set(LOOK, 't440 t440p l440', { stripe: '' }); // суцільний тачпад без окремих кнопок
set(LOOK, 't14g2 t14g3', { fp: 0 }); // сканер у кнопці живлення
set(LOOK, 'e5440 e5450 e7450 e7470 l5490 l5400 840g3 pb6460 p7540 zb15g5 t430 t420s', { low: 1 });
set(LOOK, '840g5 840g6 840g7 845g7 840g8 zb15g5 x1c8 p52 p53 pav15', { grill: 'top' });
set(LOOK, 't430 t420s mbam1 p5540', { grill: 'side' });
set(LOOK, 'mbam2', { notch: 1 });
set(LOOK, '840g7 845g7 840g8', { cap: '#2b2d31' });
set(LOOK, 'pav15', { cap: '#c4c8cc', ink: '#3a3f45', well: 0 }); set(LOOK, 'x515', { cap: '#3b3e43' });
set(LOOK, 'nitro5', { ink: '#ff4b3a', wasd: '#ff4b3a' }); set(LOOK, 'tuf15', { wasd: '#e9eef2' });
export const facts = id => { const [l = 'c a', r = 'j a', b = '', x = {}] = F[id] || []; const s = t => t.split(' ').filter(Boolean); return { l: s(l), r: s(r), b: s(b), ...LOOK[id], ...x }; };
