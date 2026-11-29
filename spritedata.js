// All art lives here as character grids. '.' is transparent. The outline is added automatically.
// Humanoid frame layout (14x14): head+body rows at (2,1), legs at (2,11).

export const COMMON = { e: '#1a1a1a', m: '#b5654a', c: '#4f7fb0', C: '#3a5f87', t: '#e8c35a', i: '#aeb8c0', I: '#7f8a93', w: '#f4efe2', g: '#caa33a', k: '#e8eef2', K: '#ffe9a0', r: '#d63a3a', b: '#3a2a1b', p: '#5b4630' };

export const HUMANOID = {
  human: { pal: { h: '#6b4423', H: '#4a2e18', s: '#f0c49a', S: '#cf9d72', p: '#5b4630', b: '#3a2a1b', t: '#e8c35a' }, top: [
    '..hhhhhh..',
    '.hhhhhhhh.',
    '.hhsssshh.',
    '.hsessesh.',
    '.ssssssss.',
    '..ssmmss..',
    '...cccc...',
    '..cccccc..',
    '.sccttccs.',
    '.sccccccs.'] },
  elf: { pal: { h: '#f0e08a', H: '#c9b45a', s: '#f6dcb8', S: '#d9b88c', p: '#5e7a45', b: '#6b4a2a', t: '#cfe8a0' }, top: [
    '..hhhhhh..',
    '.hhhhhhhh.',
    'shhsssshhs',
    '.hsessesh.',
    'hssssssssh',
    'hhssmmsshh',
    'h..cccc..h',
    'h.cccccc.h',
    '.sccttccs.',
    '.sccccccs.'] },
  dwarf: { pal: { h: '#c0661f', H: '#8e4512', s: '#e0ad86', S: '#bf8760', p: '#4a3b32', b: '#2d2420', t: '#c9a85a' }, top: [
    'w.iiiiii.w',
    '.iiiiiiii.',
    '.IIIIIIII.',
    '.ssessess.',
    '.hhsssshh.',
    '.hhhhhhhh.',
    '..hhhhhh..',
    '..hcccch..',
    '.sccttccs.',
    '.sccccccs.'] },
  orc: { pal: { H: '#2a2a2a', s: '#6fa85a', S: '#4d8040', p: '#5a4a3a', b: '#2d2420', t: '#b0a070' }, top: [
    '....HH....',
    '.ssssssss.',
    '.sSSssSSs.',
    '.ssessess.',
    '.swssssws.',
    '..ssmmss..',
    '.IIccccII.',
    '.IccccccI.',
    'sSccttccSs',
    '.sccccccs.'] }
};
export const LEGS = [
  ['..pp..pp..', '.bbb..bb..'],
  ['..pp..pp..', '..bb..bbb.']
];

// Overlays use the same 14x14 canvas as the body.
export const WEAPON = {
  1: ['.', '.', '.', '............k.', '............k.', '............k.', '............k.', '............k.', '...........ggg', '............b.'],
  2: ['.', '............K.', '............K.', '............K.', '............K.', '............K.', '............K.', '............K.', '...........gGg', '............b.']
};
export const ARMOR = {
  1: ['.', '.', '.', '.', '.', '.', '.', '.', '....iiiiii....', '....iiIIii....', '....IiiiiI....'],
  2: ['.', '.', '.', '.', '.', '.', '.', '...iiiiiiii...', '...iiiiiiii...', '....iiIIii....', '....IiiiiI....'],
  3: ['.', '....iiiiii....', '...iiiiiiii...', '...iIIIIIIi...', '.', '.', '.', '...iiiiiiii...', '...iiiiiiii...', '....iiIIii....', '....IiiiiI....']
};

export const SHEEP = {
  pal: { w: '#f6f4ee', W: '#d9d3c4', f: '#4a4646', F: '#2e2b2b', e: '#ffffff', l: '#3b3636' },
  body: [
    '..wwwwwww......',
    '.wwwwwwwwww.ff.',
    'wwwWwwwwwwwffff',
    'wwwwwwwWwwwfeff',
    'wwwwwwwwwwwwfff',
    '.wwWwwwwwww.fF.',
    '..wwwwwwww.....'],
  legsA: ['..l.l...l.l....', '..l.l...l.l....'],
  legsB: ['...l.l...l.l...', '...l.l...l.l...']
};

export const WOLF = {
  pal: { g: '#8c97a3', G: '#5f6a75', d: '#6b7681', l: '#c9d1d8', y: '#ffd54f', n: '#1c1c1c', w: '#ffffff', p: '#d98a8a' },
  body: [
    '...............GG..',
    '.G............ggG..',
    'GG.dddddddd..ggggg.',
    '.GddddddddddgggyGgn',
    '..gggggggggggggggnn',
    '..gggggggggggggwpg.',
    '...ggllllllgg.gg...'],
  legsA: ['...d..d.....d..d...', '...G..G.....G..G...'],
  legsB: ['....d..d...d..d....', '....G..G...G..G....']
};

export const UNICORN = {
  pal: { w: '#f8e8f4', W: '#e3c4d8', h: '#ffd166', H: '#fff0a8', e: '#3a2a4a', n: '#d79bb8', a: '#ff7aa8', b: '#ffd166', c: '#7ef0b0', d: '#6ec6ff', o: '#e6bf55' },
  body: [
    '..................H.',
    '..................h.',
    '.................hh.',
    '.......aaa.....wwwww',
    '......bwwwwwwwwwwwwe',
    '.....cwwwwwwwwwwwwwn',
    '..a..dwwwwwwwwwwwww.',
    '.ab..dwwWWWWwwwww...',
    '.bc...wwwwwwwww.....'],
  legsA: ['....ww..ww..ww.ww...', '....ww..ww..ww.ww...', '....oo..oo..oo.oo...'],
  legsB: ['.....ww..ww.ww..ww..', '.....ww..ww.ww..ww..', '.....oo..oo.oo..oo..']
};

// Dragon: wings are separate layers so they can flap; the body is drawn over them.
export const DRAGON = {
  pal: { r: '#c0392b', R: '#8e2b20', D: '#6a1c15', b: '#e3a15a', y: '#ffe066', n: '#1a0d0d', w: '#efe3c7', m: '#a62d25', M: '#7d241d' },
  wingUp: [
    '..........m...........',
    '.........mmM..........',
    '........mmmmM.........',
    '.......mmMmmmM........',
    '......mmmMmmmmM.......',
    '.....mmmmMmmmmmM......',
    '....mmmmmMmMmmmmM.....',
    '.....mmmmMmmMmmmM.....'],
  wingDown: [
    '......................',
    '......................',
    '......................',
    '.....mmM..............',
    '....mmmmM.............',
    '...mmmmmmM............',
    '...mmMmmmmM...........',
    '....mmMmmmmM..........',
    '.....mmMmmmmM.........',
    '......mmMmmmmM........',
    '.......mmMmmM.........'],
  body: [
    '.............................',
    '.......................w.w...',
    '.......................rrrw..',
    '.....................rrrrrr..',
    '....................rrryrrrr.',
    '.......rrrrrrr.....rrrrrrrnn.',
    '......rrrrrrrrr...rrrrrrrrr..',
    '.....rrrrrrrrrrr.rrrrrrwrw...',
    '....rrrrrrrrrrrrrrrrrr.......',
    '...RRrrrrrrrrrrrrrrr.........',
    '..RRRrrrrrrrrrrrrr...........',
    '.RRR.rbbbbbbbbbbrr...........',
    '.RR..rrbbbbbbbbrr............',
    'RR....RRrr...RRrr............',
    '......RR.R...RR.R............',
    '......RR.R...RR.R............']
};

// ---- buildings: palette keys r/R roof, w/W wall, d door, y window, t trim ----
export const STRUCT_PAL = {
  human: { r: '#a8552f', R: '#7d3a1f', w: '#c79a5e', W: '#9b7340', d: '#4a2e18', y: '#ffe9a0', t: '#e8c98a', s: '#8d8d92', S: '#6d6d75' },
  elf: { r: '#3f9a63', R: '#2c7248', w: '#e3dab2', W: '#b9ad84', d: '#6b4a2a', y: '#e8ffd0', t: '#f6efc8', s: '#c8c0a0', S: '#a39b7c' },
  dwarf: { r: '#566272', R: '#3a4452', w: '#9a9aa2', W: '#6f6f78', d: '#3a2a1b', y: '#ffcf70', t: '#d9b868', s: '#9a9aa2', S: '#6f6f78' },
  orc: { r: '#7a4a2a', R: '#5a3318', w: '#8a6a45', W: '#5f4630', d: '#2d1c10', y: '#ff9a3c', t: '#c9a85a', s: '#7a7468', S: '#55504a' }
};
export const STRUCTS = {
  shelter: [
    '......rr......',
    '.....rrrR.....',
    '....rrrrrR....',
    '...rrrrrrrR...',
    '..rrrrddrrrR..',
    '.rrrrrdddrrrR.',
    'rrrrrrdddrrrRR',
    'RRRRRRdddRRRRR'],
  home: [
    '.........RR.....',
    '..rrrrrr.RR.rrr.',
    '.rrrrrrrrrrrrrrR',
    'rrrrrrrrrrrrrrRR',
    '.rrrrrrrrrrrRRR.',
    '..wwwwwwwwwwWW..',
    '..wyywwwwwyyWW..',
    '..wyywwddwyyWW..',
    '..wwwwwddwwwWW..',
    '..WWWWWddWWWWW..'],
  stone_hall: [
    '.RR.........rrrr.........RR.',
    'RrrR.....rrrrrrrrrr.....RrrR',
    'RrrR...rrrrrrrrrrrrrr...RrrR',
    '.ss..rrrrrrrrrrrrrrrrr..ss..',
    '.sS.rrrrrrrrrrrrrrrrrrr.sS..',
    '.ss.RRRRRRRRRRRRRRRRRRR.ss..',
    '.sSwwwwwwwwwwwwwwwwwwwwwwsS.',
    '.ssWwwyywwwwttttwwwwyywwWss.',
    '.sSWwwyywwwtddddtwwwyywwWsS.',
    '.ssWwwwwwwwtddddtwwwwwwwWss.',
    '.sSWWWWWWWWtddddtWWWWWWWWsS.'],
  tower: [
    '.rr.rr.rr.',
    '.ssssssss.',
    '..ssSSss..',
    '..ssssss..',
    '..ssyyss..',
    '..ssssss..',
    '..ssSSss..',
    '..ssssss..',
    '..ssssss..',
    '..sssdds..',
    '..SSSddS..']
};

// ---- world objects ----
export const TREES = [
  { pal: { a: '#2a7a3a', b: '#1d5c2b', c: '#3f9a4c', t: '#5a3b1f' }, rows: [
    '.....aa.....',
    '....aaca....',
    '...aaccaa...',
    '....aaaab...',
    '...aaacaab..',
    '..aaaccaaab.',
    '....aaaabb..',
    '..aaaacaaabb',
    '.aaaaccaaabb',
    'aaaabbbbbbbb',
    '.....tt.....',
    '.....tt.....'] },
  { pal: { a: '#2f7d3b', b: '#1f5a2a', c: '#55b85a', t: '#6a4524' }, rows: [
    '...aaaaaa...',
    '..aacccaaa..',
    '.aaccaaaaab.',
    '.aacaaaaaab.',
    'aaaaaaaaaabb',
    'aaaaaaaaabbb',
    '.aaaaaaabbb.',
    '..bbbbbbbb..',
    '.....tt.....',
    '.....tt.....'] }
];
export const PEAKS = [
  { pal: { s: '#f4f8fb', S: '#cbd8e2', a: '#8d8e94', b: '#6a6b72', d: '#4c4d53' }, rows: [
    '.......ss.......',
    '......ssss......',
    '.....sssSSs.....',
    '....ssaSSSSs....',
    '....aaabbbbb....',
    '...aaaabbbbbb...',
    '..aaaaaabbdbbb..',
    '..aaaaaabbbbbb..',
    '.aaaaaaabbbdbbb.',
    '.aaaaaaabbbbbbb.',
    'aaaaadaaabbbbbbb',
    'aaaaaaaabbbbbbbb',
    'aaaaaaabbbbbdbbb',
    'bbbbbbbbbbbbbbbb'] },
  { pal: { s: '#f4f8fb', S: '#cbd8e2', a: '#8d8e94', b: '#6a6b72', d: '#4c4d53' }, rows: [
    '................',
    '.....ss.........',
    '....ssSs....ss..',
    '...ssaSSs..ssSs.',
    '...aaabbbb.aaabb',
    '..aaaabbbbbaaabb',
    '..aaaaabbbbbaabb',
    '.aaaadabbbbbbabb',
    '.aaaaaabbbbbbbbb',
    'aaaaaaabbdbbbbbb',
    'aaadaaabbbbbbbbb',
    'bbbbbbbbbbbbbbbb'] }
];
export const BUSH = [
  { pal: { a: '#3c8a3f', b: '#2c6e30', p: '#8d5bc2', q: '#caa4f2' }, rows: [
    '...aaaa...',
    '..aaapaaa.',
    '.aapaaaqaa',
    'aaaaaqaaab',
    'aaqaaaapab',
    '.bbbbbbbb.'] },
  { pal: { a: '#3c8a3f', b: '#2c6e30', p: '#8d5bc2', q: '#caa4f2' }, rows: [
    '...aaaa...',
    '..apaaaaa.',
    '.aaaaqaaa.',
    'aapaaaaapb',
    'aaaaqaaaab',
    '.bbbbbbbb.'] }
];
export const FLAMES = [
  { pal: { r: '#e8541a', o: '#ff7a1f', y: '#ffb83a', w: '#fff0a0' }, rows: ['....y.....', '...oy.....', '...oyo..r.', '..rooyo.r.', '..roywor..', '.rroywwor.', '.rooywwyor', '.roywwwyor', '.rooywwyor', '..rooyyor.'] },
  { pal: { r: '#e8541a', o: '#ff7a1f', y: '#ffb83a', w: '#fff0a0' }, rows: ['.....y....', '.....yo...', '..r..oyo..', '..r.oyoor.', '..rooywor.', '.rroywwor.', '.rooywwyor', '.roywwwyor', '.rooywwyor', '..rooyyor.'] },
  { pal: { r: '#e8541a', o: '#ff7a1f', y: '#ffb83a', w: '#fff0a0' }, rows: ['..........', '....y.....', '...yo.r...', '..roooyr..', '..rooywor.', '.rroywwor.', '.rooywwyor', '.roywwwyor', '.rooywwyor', '..rooyyor.'] },
  { pal: { r: '#e8541a', o: '#ff7a1f', y: '#ffb83a', w: '#fff0a0' }, rows: ['...y......', '...yo.....', '.r.oyo....', '.roooyor..', '..rooywor.', '.rroywwor.', '.rooywwyor', '.roywwwyor', '.rooywwyor', '..rooyyor.'] }
];
export const SHADOW = { pal: { s: '#000000' }, rows: ['..ssssss..', '.ssssssss.', '..ssssss..'] };
