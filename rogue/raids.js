// The big places of an adventure: a dungeon, a ruin and a fortress, each put together from rooms, one behind the other. Also where traps may lie on any board.
// Rooms use the letters of layouts.js, and these marks on level ground: f a foe, x a place for a trap, c a small chest, C the big chest, b the master of the place, s where the party starts.
// g is an archer on a ledge (level 2), h one on the ledge above it (level 4), B the master up there. A room is 16 wide. Its first and last rows stay open at columns 3-4, 7-8 and 11-12, where doors may be.
(function (root) {
  const D = root.DATA, { BOARDS } = D;
  const UP = { 1: '1.', '!': '1,', t: '1T', q: '1o', 2: '2.', '@': '2,', Y: '2T', p: '2o', g: '2.', 3: '3.', 4: '4.', h: '4.', B: '4.', f: '0.', x: '0.', c: '0.', C: '0.', b: '0.', s: '0.' }, DOORS = [[7, 8], [3, 4], [11, 12]];
  const ROOMS = {
    dungeon: {
      end: [`W......,,......W
        W.b..T....T.C..W
        W......xx......W
        W.o..f....f..o.W
        W....T....T....W
        W..x...f....x..W
        W......,,......W`,
      `W..............W
        W.C.oo.b..oo...W
        W......f.......W
        W.LLL..,,..LLL.W
        W.LLL.x,,x.LLL.W
        W...f......f...W
        W......,,......W`,
      `W.22244444222C.W
        W.222444B4222..W
        W..2224334222..W
        W..2g222222g2..W
        W...!222222!...W
        W.x.f......f.x.W
        W......,,......W`],
      mid: [`W......W.......W
        W.o.f..W..f..o.W
        W......,....x..W
        WWW.WWWW.......W
        W......x.,..f..W
        W.oc...W....o..W
        W......W.......W`,
      `W..............W
        W.T..T....T..T.W
        W...x..f...x...W
        W.f..........f.W
        W......xx......W
        W.T..T..c.T..T.W
        W..............W`,
      `W......,,......W
        W.LLL..,,..LLL.W
        W.LLLL.,,.LLLL.W
        W.f..x.,,.x..f.W
        W.LLLL.,,.LLLL.W
        W.LLL..f...cLL.W
        W......,,......W`,
      `W....W....W....W
        W.f..W.oo.W..f.W
        W.........x....W
        WWW.WW.xx.WW.WWW
        W....f.........W
        W.c..W.oo.W....W
        W....W....W....W`,
      `W......,,......W
        W.22222..22222.W
        W.2g222!!222g2.W
        W.22222xx22222.W
        W......f.......W
        W..oc......f.o.W
        W..............W`,
      `W..............W
        W..f.......x...W
        W!22g222222g22!W
        W.222222222222.W
        W..x..c...f.x..W
        W..T........T..W
        W..............W`],
      start: [`W......,,......W
        W..o...,,...o..W
        W......ss......W
        W......ss......W`]
    },
    ruin: {
      end: [`T..............T
        ..T.o..b...o.C..
        .......,,....T..
        .f..^.x,,x.^..f.
        ..T....,,....T..
        ....o..f...o....
        ^......,,......^`,
      `T..222....222..T
        ...2g2.b..2g2...
        .C.2!2....2!2...
        ....!.xffx.!....
        ..T....,,....T..
        ..x.o..,,..o.x..
        .......,,.......`,
      `T..22444422.C..T
        ...2244B422.....
        .T.2g4334g2...T.
        ...222222222....
        ..x.2!22!2.x....
        ..T..f....f..T..
        .......,,.......`],
      mid: [`^......,,......^
        ..T..o.....T....
        .f....x..x...f..
        ...oo..,,..oo...
        .T.....f......T.
        ...c.x...x...^..
        ^..............^`,
      `................
        .TT.~~~..~~~.TT.
        .f.~~LL~~LL~~.f.
        ..x~LLL,,LLL~x..
        ...~~LL,,LL~~...
        .TTc.~~f.~~..TT.
        .......,,.......`,
      `T......,,......T
        .222...x...222..
        .2g2!..,,.!2g2..
        .222...,,..222..
        ..T..f....x..T..
        .o...x..o.....c.
        T......,,......T`,
      `.......,,.......
        .WW.WWW..WWW.WW.
        .W.f...,,...f.W.
        ...x..o..o..x...
        .W.c...,,.....W.
        .WW.WWWf.WWW.WW.
        ................`,
      `.......,,.......
        .T..22222222..T.
        ..x.22444422.x..
        .f..22h44h22..f.
        ....2!2332!2....
        ..T...2222...c..
        .......,,.......`,
      `^......,,......^
        222!..f....!222.
        2g22..x....22g2.
        22Y2...,,..2Y22.
        .222!......!222.
        ..T..f..o..x.Tc.
        ................`],
      start: [`T......,,......T
        ..T..^.,,.^..T..
        .......ss.......
        T......ss......T`]
    },
    fort: {
      end: [`W2222@@@@@@2222W
        W22222@@@@22222W
        W1!....b.....!1W
        W.T..f.,,.f..T.W
        W..x...,,...x..W
        W.T..C.f..o..T.W
        W......,,......W`,
      `W..............W
        W.oo.C.bT...oo.W
        W......f.......W
        WWW.WWW,,WWW.WWW
        W.f..x.,,.x..f.W
        W..o........o..W
        W......,,......W`,
      `WC.2244444422..W
        W..2244B44422..W
        W..2g243342g2..W
        W..2222222222..W
        W.x.!222222!.x.W
        W.f..T....T..f.W
        W......,,......W`],
      mid: [`W......,,......W
        W222...,,...222W
        W2g2!..,,..!2g2W
        W222.x.,,.x.222W
        W......f.......W
        W.oo.c....oo.x.W
        W......,,......W`,
      `W..............W
        W.o.o.o..o.o.o.W
        W..f...xx...f..W
        W.o.o.o..o.o.o.W
        W......f.......W
        W.oc..x..x..oo.W
        W..............W`,
      `W......,,......W
        W.HHH..,,..HHH.W
        W.HHH.x,,x.HHH.W
        W..f...,,...f..W
        W......oo......W
        W.T.x..f...c.T.W
        W......,,......W`,
      `W......,,......W
        WLLLLL.,,.LLLLLW
        WLLLL..x...LLLLW
        W.f....,,....f.W
        WLLLL...x..LLLLW
        WLLLLL.,,.LLLLcW
        W......,,......W`,
      `W......,,......W
        W.222222222222.W
        W.22g4h44h4g22.W
        W.!2224334222!.W
        W...x.2222.x...W
        W.oo..f....c.o.W
        W......,,......W`],
      start: [`LLLLLL.,,.LLLLLL
        ~~~~~..,,..~~~~~
        .T.....ss.....T.
        ....o..ss..o....`]
    }
  };
  for (const id in ROOMS) for (const k in ROOMS[id]) ROOMS[id][k] = ROOMS[id][k].map(s => s.trim().split(/\s+/));
  BOARDS.push({ id: 'dungeon', name: 'Dungeon', raid: 1, tier: 2 }, { id: 'ruin', name: 'Ruin', raid: 1, tier: 2 }, { id: 'fort', name: 'Fortress', raid: 1, tier: 2 });
  // A layout is named by its rooms and doors, from the far end to the entrance: end, middle, middle, start, then one door for each wall. '0102-021'.
  // Broken walls in a ruin have a second gap. Everything about the place follows from the name, so a saved battle only keeps the name.
  function build(B, key) {
    const R = ROOMS[B.id], [a, d] = key.split('-'), pick = [R.end[+a[0]], R.mid[+a[1]], R.mid[+a[2]], R.start[+a[3]]], rooms = B.short ? [pick[0], pick[3]] : pick, map = [], spots = [], traps = [], caches = [], start = []; let boss = null, chest = null;
    const wall = i => { const o = DOORS[B.id === 'fort' && i === 2 ? 0 : +d[i]] /* the drawbridge */, alt = B.id === 'ruin' ? DOORS[(+d[i] + 1) % 3] : [], ends = B.id === 'ruin' ? '.' : 'W'; return [...'W'.repeat(16)].map((w, c) => o.includes(c) || alt.includes(c) ? ',' : (c === 0 || c === 15) && ends === '.' ? '^' : 'W').join(''); };
    if (B.id !== 'ruin') map.push('W'.repeat(16));
    rooms.forEach((room, den) => { room.forEach(row => { const r = map.length; [...row].forEach((c, i) => { if ('fgh'.includes(c)) spots.push({ at: [r, i], den, high: c !== 'f' }); if (c === 'x') traps.push({ at: [r, i], den }); if (c === 'c') caches.push([r, i]); if (c === 'C') chest = [r, i]; if (c === 'b' || c === 'B') boss = [r, i]; if (c === 's') start.push([r, i]); }); map.push(row); }); if (den < rooms.length - 1) map.push(wall(den)); });
    start.sort((p, q) => p[0] - q[0]); return { map: map.map(s => [...s].map(c => UP[c] || '0' + c)), text: '', start, foes: [], spots, traps, caches, big: chest, boss };
  }
  const memo = {}, use = D.use, draw = D.draw, n = L => Math.random() * L.length | 0;
  const plan = (B, k) => memo[B.id + k] ||= build(B, k), good = (B, k) => { const R = ROOMS[B.id], m = /^(\d)(\d)(\d)(\d)-([0-2]{3})$/.exec(k); return !!m && !!R.end[m[1]] && !!R.mid[m[2]] && !!R.mid[m[3]] && !!R.start[m[4]]; };
  D.use = (bi, k) => { const B = BOARDS[bi]; if (!B.raid) return use(bi, k); if (!good(B, k)) k = '0010-000'; const P = plan(B, k); return Object.assign(B, P, { plan: k, H: P.map.length, W: 16 }); };
  D.draw = (bi, not) => { const B = BOARDS[bi], R = ROOMS[B.id]; if (!B.raid) return draw(bi, not); const a = n(R.mid), b = (a + 1 + n(R.mid.slice(1))) % R.mid.length; return `${n(R.end)}${a}${b}${n(R.start)}-${[0, 1, 2].map(() => n(DOORS)).join('')}`; };
  BOARDS.forEach((B, i) => { if (B.raid) D.use(i, '0010-000'); });

  // ---------- traps ----------
  // save: the ability that halves it. dmg by party level. area: everyone within that many hexes. After: what else it does.
  const TRAPS = {
    pit: { n: 'Pit', save: 'dex', dt: 'piercing', prone: 1, d: 'A covered pit with stakes. Whoever falls in is hurt and lands prone.' },
    dart: { n: 'Dart plate', save: 'dex', dt: 'poison', d: 'A loose stone and a row of holes in the wall. The darts are poisoned.' },
    fire: { n: 'Fire vent', save: 'dex', dt: 'fire', area: 1, d: 'Burns whoever steps on it, and everyone beside them.' },
    net: { n: 'Net', save: 'dex', web: 1, d: 'Holds whoever steps on it until they tear free.' },
    rune: { n: 'Thunder rune', save: 'con', dt: 'thunder', area: 1, push: 2, d: 'Hurts everyone close by and throws them back.' },
    bell: { n: 'Alarm bell', bell: 1, d: 'Wakes everyone in this room and the next.' }
  }, HURT = [0, '1d6', '1d10', '2d6', '2d8', '3d6'];
  // Open ground with nothing but open ground around it, so that a trap there never blocks the only way.
  function openGround(g, away = []) { return g.tiles.filter(t => { if (t.solid || t.slow || t.h) return false; const N = g.near(t.id); return N.length === 6 && N.every(k => !g.tiles[k].solid && !g.tiles[k].h) && away.every(a => g.dist(a, t.id) >= 3); }).map(t => t.id); }
  root.RAIDS = { ROOMS, TRAPS, HURT, DOORS, openGround, build, good };
})(typeof window === 'undefined' ? globalThis : window);
