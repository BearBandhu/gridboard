// The tavern where players wait for each other: one small board, a floor of planks and the furniture of houses.js. online.js brings the people.
(function () {
  const D = DATA, S = SCENERY, { box, G } = MINIS.h, T = THREE, none = () => new T.Group();
  const map = ['WWWWWWWWW', 'WooooT.o.', 'W.ooo....', 'W........', 'Wo....oo.', 'Woo......', 'W.....oo.', 'W.o......'].map(r => [...r].map(c => '0' + (c === 'T' ? 'o' : c)));
  // [what, row, column, quarter turns]
  const THINGS = [['shelf', 1, 2, 0], ['shelf', 1, 4, 0], ['barrel', 1, 1, 0], ['barrel', 1, 5, 0], ['counter', 2, 2, 0], ['counter', 2, 3, 0], ['counter', 2, 4, 0], ['hearth', 1, 7, 0], ['rug', 3, 6, 0], ['stool', 4, 1, 0], ['table', 5, 1, 0], ['stool', 5, 2, 0], ['table', 4, 6, 0], ['stool', 4, 7, 0], ['table', 6, 6, 0], ['stool', 6, 7, 0], ['barrel', 7, 2, 0], ['map1', 3, 0, 1], ['candles', 6, 0, 1]], KEEP = [1, 3], AT = [[4, 4], [5, 5], [6, 4]];
  const B = { id: 'tavern', name: 'The tavern', th: 'rogue-tavern', rise: .82, text: '', start: AT, plans: [{ map, tall: 0, text: '', start: AT, foes: [] }] };
  map[KEEP[0]][KEEP[1]] = '0.';
  S.THEMES[B.th] = { a: ['#5a4632', '#6a543c'], b: ['#5a4632', '#6a543c'], bed: '#3a2c20', cliff: '#4a3828', side: '#33261a', liq: ['#2b7f96', '#7fd0d3', .8], tex: 'slab', sky: ['#1c1410', '#5a3a24'], sun: ['#ffd9a4', 2.7], amb: ['#e8bc90', '#6a4028', 1.8], air: ['#ffc070', 30, .25], earth: '#6b4a30', grass: [0, 1, 1], wall: ['#b89468', 2.1], dark: 1, scat: none, pebble: '#6a543c' }; S.COVER[B.th] = [none, none];
  B.dress = ({ dec, tiles, top, W, X, Z }) => {
    const w = [], n = Math.round(2 * Z / .46), tint = ['#a5744a', '#986a42', '#b08054', '#a06e46']; for (let j = 0; j < n; j++) { const z = -Z + (j + .5) * 2 * Z / n, cut = -X + ((j * 7) % 5 + 1.5) * X / 3.4; for (const [a, b, i] of [[-X, cut, 0], [cut, X, 1]]) w.push(box(b - a - .03, .1, 2 * Z / n - .03, tint[(j * 3 + i * 2) % 4], [(a + b) / 2, .03, z])); } dec.add(box(2 * X, .06, 2 * Z, '#4a3424', [0, .0, 0]), ...w); for (const t of tiles) top[t.id] = .09;
    for (const [r, c] of [[5, 1], [4, 6], [6, 6]]) { const t = tiles[r * W + c]; dec.add(G([t.x + .16, .93, t.z + .2], null, null, MINIS.h.cyl(.03, .035, .18, '#f4ead0', [0, .09, 0]), MINIS.h.cone(.035, .12, '#ffc23a', [0, .25, 0]))); }
    THINGS.forEach(([k, r, c, q], i) => { const t = tiles[r * W + c]; dec.add(G([t.x + (c ? 0 : .9), .08, t.z], [0, q * Math.PI / 2, 0], null, ...HOUSES.PIECE[k](i))); });
  };
  B.at = D.BOARDS.length; D.BOARDS.push(B); D.use(B.at, 0);
  window.TAVERN = { at: B.at, KEEP, start: B.start, W: 9 };
})();
