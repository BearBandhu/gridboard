// What the elements leave on the board: flames, ice, puddles, steam, acid, grease, gas and burnt ground, and the ice around somebody frozen solid. The rules are in elements.js; this only draws S.ground.
(function () {
  const T = THREE, S = STAGE, { scene, vfx } = S, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  // Flat covers. c: the two colours its facets are mixed from, o: how much it hides, r: how wide it lies.
  const SHEET = { ice: { c: ['#7cc4e6', '#d8f2ff'], o: .86, rough: .12 }, water: { c: ['#4f8ea4', '#6fabb8'], o: .7, rough: .08 }, acid: { c: ['#6fae1f', '#c8f04a'], o: .85, rough: .2, e: '#3c6a08' }, grease: { c: ['#3a2f1c', '#54462a'], o: .86, rough: .1 }, char: { c: ['#17130f', '#3a302a'], o: .74, rough: 1 }, fire: { c: ['#2a1208', '#8a2f0c'], o: .8, rough: 1, e: '#5a1a04' } };
  const bare = g => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, p = g.attributes.position, C = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) C.fill(.78 + .22 * Math.max(0, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3) + (i / 3 * 7 % 5) * .03, i * 3, i * 3 + 9); g.setAttribute('color', new T.BufferAttribute(C, 3)); return g; };
  const flameG = bare(new T.ConeGeometry(.2, 1, 5).translate(0, .5, 0)), puffG = bare(new T.IcosahedronGeometry(1, 0)), shardG = bare(new T.OctahedronGeometry(1, 0)), basic = o => new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...o });
  const many = (g, m, n, order) => { const o = new T.InstancedMesh(g, m, n); o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); o.frustumCulled = false; o.count = 0; o.visible = false; o.renderOrder = order; scene.add(o); return o; };
  const N = 900, flames = many(flameG, basic({}), N, 3), puffs = many(puffG, basic({ transparent: true, opacity: .42, depthWrite: false }), N, 5), shards = many(shardG, basic({ transparent: true, opacity: .9 }), N, 2);
  const HOT = ['#ff6a14', '#ff9a24', '#ffd24a', '#fff0b0'].map(c => new T.Color(c).multiplyScalar(1.5)), STEAM = new T.Color('#eef4f6'), GAS = [new T.Color('#b9c832'), new T.Color('#8ea02a')], ICE = [new T.Color('#bfe9fa'), new T.Color('#f2fcff'), new T.Color('#8fcfee')], BUB = new T.Color('#d8ff6a');
  let board = null, print = '', sheets = [], F = [], P = [], coats = new Map(); const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), z = new T.Vector3();
  function clear() { for (const s of sheets) { scene.remove(s); s.geometry.dispose(); s.material.dispose(); } sheets = []; F = []; P = []; shards.count = 0; shards.visible = flames.visible = puffs.visible = false; }
  function sheet(k, L) {
    const K = SHEET[k], A = new T.Color(K.c[0]), B = new T.Color(K.c[1]), pos = [], col = [], c = new T.Color(), on = new Set(L);
    for (const t of L) {
      const p = at(t), mid = [p.x + .5 * (hash(t, 31) - .5), p.y + .02, p.z + .5 * (hash(t, 32) - .5)], R = []; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, side = i % 2 === 0, r = (side ? .87 : 1) * (.97 + .1 * hash(t, i)); R.push([p.x + Math.cos(a) * r, p.y - .03 - .02 * hash(i, t), p.z + Math.sin(a) * r]); }
      for (let i = 0; i < 12; i++) { const d = R[i], f = R[(i + 1) % 12], w = .2 + .6 * hash(t, i + 50), h = [mid[0] * w + (d[0] + f[0]) * (1 - w) / 2, p.y + .05 * hash(t, i + 20), mid[2] * w + (d[2] + f[2]) * (1 - w) / 2]; for (const tri of [[mid, f, h], [f, d, h], [d, mid, h]]) { c.copy(A).lerp(B, hash(t * 3 + i, pos.length)); for (const x of tri) { pos.push(...x); col.push(c.r, c.g, c.b); } } }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: K.o, roughness: K.rough, metalness: 0, flatShading: true, side: T.DoubleSide, depthWrite: false, emissive: K.e || '#000', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; m.renderOrder = 1; scene.add(m); sheets.push(m);
  }
  const at = t => { const p = board.pos(t); p.y = Math.max(p.y, -.1) + .1; return p; };
  function draw(G) {
    clear(); const by = {}; for (const t in G) (by[G[t].k] ||= []).push(+t); for (const k in SHEET) { const L = (by[k] || []).filter(t => !(k === 'fire' && board.tiles[t].solid)); if (L.length) sheet(k, L); }
    for (const t of by.fire || []) { const tree = board.tiles[t].solid, n = tree ? 14 : 7, p = at(t); for (let i = 0; i < n; i++) { const a = hash(t, i) * 6.283, r = (tree ? .85 : .74) * Math.sqrt(hash(i, t)), y = tree ? 3 * hash(t + 3, i) : 0; F.push({ x: p.x + Math.cos(a) * r, y: p.y - .08 + y, z: p.z + Math.sin(a) * r, s: (tree ? .9 : .55) + .55 * hash(t, i + 40), o: hash(t, i + 60) * 6.283, c: HOT[i % 4], w: i % 4 > 1 ? .7 : 1.15 }); } }
    for (const k of ['steam', 'gas']) for (const t of by[k] || []) { const p = at(t); for (let i = 0; i < (k === 'gas' ? 8 : 4); i++) { const a = hash(t, i) * 6.283, r = (k === 'gas' ? .9 : .65) * hash(i, t); P.push({ x: p.x + Math.cos(a) * r, y: p.y + .25 + hash(t, i + 9) * (k === 'gas' ? .7 : 1.1), z: p.z + Math.sin(a) * r, s: .36 + .3 * hash(t, i + 30), o: hash(t, i + 60) * 6.283, c: k === 'steam' ? STEAM : GAS[i % 2], rise: k === 'steam' ? .5 : .16 }); } }
    for (const t of by.acid || []) { const p = at(t); for (let i = 0; i < 3; i++) { const a = hash(t, i) * 6.283, r = .6 * hash(i, t); P.push({ x: p.x + Math.cos(a) * r, y: p.y + .05, z: p.z + Math.sin(a) * r, s: .09 + .06 * hash(t, i + 30), o: hash(t, i + 60) * 6.283, c: BUB, rise: .3 }); } }
    let n = 0; for (const t of by.ice || []) { const p = at(t); for (let i = 0; i < 3 && n < N; i++) { const a = hash(t, i) * 6.283, r = .55 + .35 * hash(i, t), s = .07 + .1 * hash(t, i + 30); e.set(.5 * (hash(t, i + 5) - .5), a, .5 * (hash(t, i + 7) - .5)); m4.compose(v.set(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r), q.setFromEuler(e), z.set(s, s * (1.4 + 2 * hash(t, i + 11)), s)); shards.setMatrixAt(n, m4); shards.setColorAt(n++, ICE[i]); } }
    shards.count = n; shards.visible = n > 0; shards.instanceMatrix.needsUpdate = shards.instanceColor.needsUpdate = true; F.length = Math.min(F.length, N); P.length = Math.min(P.length, N); for (const [o, L] of [[flames, F], [puffs, P]]) { L.forEach((f, i) => o.setColorAt(i, f.c)); o.count = L.length; o.visible = L.length > 0; o.instanceColor.needsUpdate = true; } move();
  }
  let now = 0; function move() {
    const t = calm ? 0 : now; F.forEach((f, i) => { const k = .72 + .28 * Math.sin(t * 9 + f.o) + .16 * Math.sin(t * 17 + f.o * 3); e.set(.14 * Math.sin(t * 5 + f.o), f.o + t * .6, .14 * Math.cos(t * 6 + f.o)); flames.setMatrixAt(i, m4.compose(v.set(f.x, f.y, f.z), q.setFromEuler(e), z.set(f.w, f.s * 1.5 * Math.max(.25, k), f.w))); }); if (F.length) flames.instanceMatrix.needsUpdate = true;
    P.forEach((f, i) => { const u = (t * .35 + f.o) % 1, s = f.s * (.75 + .35 * Math.sin(u * Math.PI)); e.set(f.o, f.o + t * .3, 0); puffs.setMatrixAt(i, m4.compose(v.set(f.x + .1 * Math.sin(t + f.o), f.y + f.rise * u, f.z + .1 * Math.cos(t * .8 + f.o)), q.setFromEuler(e), z.setScalar(s))); }); if (P.length) puffs.instanceMatrix.needsUpdate = true;
  }
  // The block of ice around a frozen figure.
  const coatG = bare(new T.IcosahedronGeometry(1, 1)), coatM = basic({ color: '#a8e2fa', transparent: true, opacity: .5, depthWrite: false });
  function coat() {
    for (const [id, m] of coats) { const x = S.minis.get(id); if (!x || x.gone || !x.u.cond || !x.u.cond.iced) { scene.remove(m); coats.delete(id); } }
    for (const [id, x] of S.minis) if (!x.gone && !x.dark && x.u.cond && x.u.cond.iced && x.u.hp > 0) { let m = coats.get(id); if (!m) { m = new T.Mesh(coatG, coatM); m.renderOrder = 4; m.rotation.y = id; scene.add(m); coats.set(id, m); } m.position.copy(x.m.position).setY(x.m.position.y + x.h * .48); m.scale.set(.62 * Math.max(1, x.h / 2), x.h * .6, .62 * Math.max(1, x.h / 2)); }
  }
  const stamp = G => Object.keys(G).map(t => t + G[t].k).join(), live = () => window.GAME && GAME.G && GAME.G.S && S.board ? GAME.G.S.ground || {} : {};
  // Looks whether the ground has changed: at once when the rules say so, and now and then for battles that are loaded.
  function check() { const G = live(), p = stamp(G); if (p === print && board === S.board) return; print = p; board = S.board; if (board) draw(Object.fromEntries(Object.entries(G).filter(([t]) => board.tiles[t]))); }
  let wait = 0; const tick = vfx.tick; vfx.tick = dt => { tick(dt); now += dt; if ((wait -= dt) < 0) { wait = .25; check(); } if (F.length || P.length) move(); coat(); };
  S.fx.ground = async () => { const was = print; check(); if (print !== was) await S.wait(160); };
  S.SURFACE = { check, get flames() { return F.length; }, get puffs() { return P.length; } };
})();
