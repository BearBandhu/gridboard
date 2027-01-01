// Houses built from pieces: walls, windows, doors, corner posts, floors and ceilings. Each piece stands, wears and breaks on its own. Rules only; houses.js draws the pieces and frame.js changes them on a finished board.
// A house covers a group of hexes (H on a map, or a shut house of a town board). All of its hexes are floor, and its walls stand on the edges between its hexes and the ones outside, so it is as roomy inside as it looks.
// S.gone: {piece: 1} what has come down, S.ajar: {piece: 1} doors that stand open, S.wear: {p<piece>: damage so far}.
(function (root) {
  const { Game, def, roll, avg } = root.RULES, P = Game.prototype, wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { return f.call(this, (...b) => o ? o.apply(this, b) : undefined, ...a); }; };
  const NONE = [], near0 = P.near, dist0 = P.dist, S3 = Math.sqrt(3), BLOCK = 9, TALL = 3; // TALL: how many steps of height a wall hides
  // [name, hit points in wood]. Stone is half as strong again.
  const K = { wall: ['house wall', 16], win: ['wall with a window', 12], door: ['door', 8], post: ['corner post', 16], floor: ['floor', 18], roof: ['ceiling', 14] };
  const FEEL = { stone: { bludgeoning: 1, thunder: 2, force: 1.5, acid: 1, lightning: .5, slashing: .5, piercing: .5, fire: .25, cold: .25, radiant: .5 }, wood: { bludgeoning: 1, slashing: 1, thunder: 1.5, force: 1, fire: 1.5, acid: 1, lightning: 1, piercing: .5, cold: .25, radiant: .5, necrotic: .5 } }, feel = (s, dt) => FEEL[s.mat][dt] || 0;
  const LOOKS = [{ roof: '#b5482f', wall: '#efe0c0', look: 'timber' }, { roof: '#4f6f9a', wall: '#a9a08e', look: 'stone' }, { roof: '#8a4a6a', wall: '#e6cfa8', look: 'timber' }, { roof: '#a8652c', wall: '#f0e6d2', look: 'timber' }, { roof: '#5a7d56', wall: '#b09a78', look: 'plank' }];
  const key = (a, b) => a < b ? a * 1000 + b : b * 1000 + a;

  // ---------- laying out ----------
  wrap('load', function (o, bi) { o(bi); this.found1(); });
  // Finds the houses of this board and cuts them into pieces. The same board always gives the same pieces, so a saved battle only keeps their numbers.
  P.found1 = function () {
    const B = this.board, T = this.tiles; this.homes = []; this.bits = []; this.edges = null; this.homeAt = {}; const W = B.map[0].length, L = [];
    if (B.houses && !B.rooms) for (const h of B.houses) { const t = []; for (let r = 0; r < h.h; r++) for (let c = 0; c < h.w; c++) t.push((h.r + r) * W + h.c + c); L.push({ tiles: t, h }); }
    const seen = new Set(); for (const t of T) if (t.m === 'H' && !seen.has(t.id)) { const q = [t.id]; seen.add(t.id); for (const a of q) for (const k of near0.call(this, a)) if (T[k].m === 'H' && !seen.has(k)) { seen.add(k); q.push(k); } L.push({ tiles: q.sort((a, b) => a - b) }); }
    if (!L.length) return; this.edges = new Map();
    for (const { tiles, h } of L) { const id = this.homes.length, n = {}; for (const t of tiles) n[T[t].h] = (n[T[t].h] || 0) + 1; const lv = +Object.keys(n).sort((a, b) => n[b] - n[a])[0], hard = (h && h.hard || []).map(([r, c]) => (h.r + r) * W + h.c + c); for (const t of tiles) { const q = T[t]; q.h = lv; q.m = 'R'; q.c = hard.includes(t) ? 'o' : ','; q.solid = q.c === 'o'; q.slow = false; this.homeAt[t] = id; } this.homes.push({ ...LOOKS[id % LOOKS.length], ...(h || {}), id, tiles, name: h && h.n, h0: lv, hard }); }
    // where people can walk outside, so that the door never opens onto water or a back yard without a way out
    const big = {}; let best = []; for (const t of T) if (!t.solid && t.c !== 'L' && !(t.id in big) && !(t.id in this.homeAt)) { const q = [t.id]; big[t.id] = q; for (const a of q) for (const k of near0.call(this, a)) if (!(k in big) && !(k in this.homeAt) && !T[k].solid && T[k].c !== 'L' && Math.abs(T[k].h - T[a].h) < 2) { big[k] = q; q.push(k); } if (q.length > best.length) best = q; } const free = new Set(best);
    this.rim = new Uint8Array(T.length); for (const H of this.homes) { this.carve(H, W, free); const X = H.tiles.map(t => T[t].x), Z = H.tiles.map(t => T[t].z); H.span = [Math.min(...X) - 1.2, Math.max(...X) + 1.2, Math.min(...Z) - 1.1, Math.max(...Z) + 1.1]; } for (const p of this.bits) if (p.edges) for (const [a, b] of p.edges) this.rim[a] = this.rim[b] = 1; this.reland && this.reland();
  };
  P.carve = function (H, W, free) {
    const T = this.tiles, IN = new Set(H.tiles), mat = /stone|mud/.test(H.look) ? 'stone' : 'wood', rows = {}; for (const t of H.tiles) (rows[T[t].row] ||= []).push(T[t].col); const R = Object.keys(rows).map(Number), r0 = Math.min(...R), r1 = Math.max(...R), c0 = Math.min(...Object.values(rows).flat()), c1 = Math.max(...Object.values(rows).flat()), box = R.every(r => rows[r].length === c1 - c0 + 1) && R.length === r1 - r0 + 1;
    const add = o => { const p = { id: this.bits.length, home: H.id, mat, hp: Math.round(K[o.k][1] * (mat === 'stone' ? 1.5 : 1)), ...o }; this.bits.push(p); (H.bits ||= []).push(p.id); return p; }, out = []; for (const a of H.tiles) for (const b of near0.call(this, a)) if (!IN.has(b)) out.push([a, b]);
    // seg: [x, z, x, z] the foot of a wall, with the outside on the left going along it. n: which way it faces
    const walls = []; H.box = box;
    if (box) {
      const one = r0 === r1, xa = T[r0 * W + c0].x, xW = one ? xa - S3 / 2 : Math.min(xa, T[(r0 + 1) * W + c0].x) + S3 / 4 - S3 / 2, xE = xW + (c1 - c0 + 1) * S3, z0 = T[r0 * W + c0].z - .75, z1 = T[r1 * W + c0].z + .75; Object.assign(H, { x0: xW, x1: xE, z0, z1, r0, r1, c0, c1 });
      const cut = (i, r) => i === c0 ? xW : i > c1 ? xE : T[r * W + i].x - S3 / 2;
      for (const [side, r, z] of [['n', r0, z0], ['s', r1, z1]]) for (let c = c0; c <= c1; c++) { const a = r * W + c, a0 = cut(c, r), a1 = cut(c + 1, r); walls.push({ side, i: c - c0, at: a, seg: side === 'n' ? [a1, z, a0, z] : [a0, z, a1, z], edges: out.filter(([x, y]) => x === a && T[y].row === r + (side === 'n' ? -1 : 1)) }); }
      for (const [side, c, x] of [['w', c0, xW], ['e', c1, xE]]) for (let r = r0; r <= r1; r++) { const a = r * W + c, z = T[a].z; walls.push({ side, i: r - r0, at: a, seg: side === 'w' ? [x, z - .75, x, z + .75] : [x, z + .75, x, z - .75], edges: out.filter(([p, q]) => p === a && T[q].row >= r0 && T[q].row <= r1) }); }
    } else for (const [a, b] of out) { const A = T[a], B = T[b], dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz), mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, ux = dx / l, uz = dz / l; walls.push({ side: Math.abs(ux) > .8 ? ux > 0 ? 'e' : 'w' : uz > 0 ? 's' : 'n', i: walls.length, at: a, seg: [mx - uz * .5, mz + ux * .5, mx + uz * .5, mz - ux * .5], edges: [[a, b]] }); }
    // One door, in the south wall if it can be: that is the side people look at. Big houses get a back door as well.
    const fit = w => w.edges.filter(([a, b]) => free.has(b) && Math.abs(T[b].h - T[a].h) < 2 && !T[a].solid && T[b].c !== '~').length, mid = w => -Math.abs(w.i - (walls.filter(x => x.side === w.side).length - 1) / 2), rank = L => L.slice().filter(w => fit(w)).sort((a, b) => 's ew n'.indexOf(a.side) / 2 - 's ew n'.indexOf(b.side) / 2 || fit(b) - fit(a) || mid(b) - mid(a) || a.i - b.i);
    const want = H.gate ? walls.find(w => w.side === 's' && w.i === H.gate[1] - c0) : rank(walls)[0], back = !H.gate && H.tiles.length > 11 && want ? rank(walls.filter(w => w.side !== want.side))[0] : null;
    const ids = walls.map(w => { const n = walls.filter(x => x.side === w.side).length, k = w === want || w === back ? 'door' : (n < 3 ? w.i === 0 : w.i % 2 === 1) && (!box ? w.i % 4 === 1 : 1) ? 'win' : 'wall'; const p = add({ k, ...w, tiles: [...new Set(w.edges.flat())] }); for (const [a, b] of w.edges) this.edges.set(key(a, b), p.id); return p; });
    // Posts where walls meet, and one in every long wall.
    const ends = {}; for (const p of ids) for (const [x, z] of [[p.seg[0], p.seg[1]], [p.seg[2], p.seg[3]]]) { const k = Math.round(x * 20) + ',' + Math.round(z * 20); (ends[k] ||= { x, z, by: [] }).by.push(p); } let n = 0;
    for (const e of Object.values(ends)) { const [a, b] = e.by, corner = b && a.side !== b.side, len = box ? walls.filter(w => w.side === a.side).length : 0; if (box ? corner || b && len > 4 && Math.max(a.i, b.i) % 3 === 0 && len - Math.max(a.i, b.i) > 1 : n++ % 3 === 0) add({ k: 'post', x: e.x, z: e.z, corner, by: e.by.map(p => p.id), tiles: [...new Set(e.by.flatMap(p => p.edges.flat()))] }); }
    for (const t of H.tiles) add({ k: 'floor', at: t, tiles: [t] });
    // Ceilings: strips from the ridge down to one wall, or one over each hex of an odd-shaped house. on: the walls that carry it.
    const W1 = ids, near = (L, k) => L.filter(p => Math.abs(p.i - k) < 2).map(p => p.id);
    if (box) { const wide = (H.x1 - H.x0) >= (H.z1 - H.z0); H.ridge = wide ? 'x' : 'z'; const m = wide ? c1 - c0 + 1 : r1 - r0 + 1; for (const side of wide ? ['n', 's'] : ['w', 'e']) for (let i = 0; i < m; i++) { const half = H.tiles.filter(t => { const q = T[t], f = wide ? (q.row - r0 + .5) / (r1 - r0 + 1) : (q.col - c0 + .5) / (c1 - c0 + 1); return (wide ? q.col - c0 : q.row - r0) === i && (f === .5 || (f < .5) === (side === 'n' || side === 'w')); }), gable = i === 0 ? wide ? 'w' : 'n' : i === m - 1 ? wide ? 'e' : 's' : null; add({ k: 'roof', side, i, m, tiles: half, on: [...near(W1.filter(p => p.side === side), i), ...(gable ? W1.filter(p => p.side === gable).slice(0, 1).map(p => p.id) : [])] }); } }
    else for (const t of H.tiles) { const L = W1.filter(p => p.at === t || near0.call(this, t).includes(p.at)); add({ k: 'roof', at: t, tiles: [t], on: (L.length ? L : W1.slice().sort((a, b) => dist0.call(this, a.at, t) - dist0.call(this, b.at, t)).slice(0, 4)).map(p => p.id) }); }
  };

  // ---------- what stands ----------
  P.stands1 = function (p) { return !((this.S && this.S.gone || {})[p.id]); };
  // The wall, window or door between two neighbouring hexes, if it still stands.
  P.between = function (a, b) { if (!this.edges || !this.rim[a] || !this.rim[b]) return null; const i = this.edges.get(key(a, b)); if (i === undefined) return null; const p = this.bits[i]; return this.stands1(p) ? p : null; };
  const shut = (g, p) => p && !(p.k === 'door' && (g.S && g.S.ajar || {})[p.id]);
  // Nobody reaches through a wall: two hexes with one between them count as 10 ft apart.
  P.dist = function (a, b) { const d = dist0.call(this, a, b); return d === 1 && this.edges && shut(this, this.between(a, b)) ? 2 : d; };
  P.near = function (t) { const L = near0.call(this, t); return this.edges && this.S ? L.filter(k => !shut(this, this.between(t, k))) : L; };
  P.near0 = near0;
  // Everybody can open a door and walk in. The largest foes do not fit: they make their own way.
  P.fitsIn = (p, u) => p.k === 'door' && !(u && u.kind && (def(u) || {}).big);
  P.ways = function (c, u) { const L = near0.call(this, c).filter(k => { const p = this.between(c, k); return !p || this.fitsIn(p, u); }).map(n => [n, 0]); return this.hops ? L.concat(this.hops(c, u)) : L; };
  const mid = (g, a, b) => { const N = near0.call(g, b); return near0.call(g, a).find(k => N.includes(k)); };
  // The pieces a straight line crosses, in order.
  P.crosses = function (a, b, e) {
    const A = this.tiles[a], B = this.tiles[b], x0 = Math.min(A.x, B.x), x1 = Math.max(A.x, B.x), z0 = Math.min(A.z, B.z), z1 = Math.max(A.z, B.z); if (!this.homes.some(({ span: s }) => x1 >= s[0] && x0 <= s[1] && z1 >= s[2] && z0 <= s[3])) return NONE; const n = dist0.call(this, a, b), out = []; let last = a; const go = (x, y) => { const p = this.between(x, y); if (p) out.push([p, x, y]); };
    for (let i = 1; i <= n; i++) { let id = b; if (i < n) { const f = i / n, q = A.q + e + (B.q - A.q) * f, r = A.r + e * .7 + (B.r - A.r) * f, s = -q - r; let rq = Math.round(q), rr = Math.round(r); const rs = Math.round(s), dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s); if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs; id = this.at[rq + ',' + rr]; } if (id === undefined || id === last) continue; if (dist0.call(this, last, id) > 1) { const m = mid(this, last, id); if (m !== undefined) { go(last, m); last = m; } } go(last, id); last = id; }
    return out;
  };
  P.roofed = function (t) { const H = this.homes && this.homes[this.homeAt[t]]; return !!H && H.bits.some(i => this.bits[i].k === 'roof' && this.bits[i].tiles.includes(t) && this.stands1(this.bits[i])); };
  // What the walls of houses do to a line of sight: 0, 2 (a window) or 9. Worked out once for each pair of hexes, until a wall or a door changes.
  const ray0 = P.ray; P.ray = function (a, b, e, skip) {
    const c = ray0.call(this, a, b, e, skip); if (c === BLOCK || !this.edges || a === b) return c; const n = this.tiles.length, M = (this.veil ||= [])[e > 0 ? 0 : 1] ||= new Int8Array(n * n).fill(-1), i = a * n + b; let k = M[i]; if (k < 0) k = M[i] = this.screen(a, b, e); return k > c ? k : c;
  };
  P.screen = function (a, b, e) { const X = this.crosses(a, b, e); let k = 0; if (!X.length) return k; const top = Math.max(this.tiles[a].h, this.tiles[b].h), under = this.roofed(a) || this.roofed(b); for (const [p] of X) { if (!shut(this, p)) continue; if (!under && this.homes[p.home].h0 + TALL <= top) continue; if (p.k !== 'win') return BLOCK; k = 2; } return k; };
  wrap('reland', function (o) { this.veil = null; o(); });
  wrap('line', function (o, a, t, len) { const L = o(a, t, len); if (!this.edges) return L; let last = a; for (let i = 0; i < L.length; i++) { if (shut(this, this.between(last, L[i]))) return L.slice(0, i); last = L[i]; } return L; });
  wrap('hop', function (o, a, b, ...r) { if (this.edges && dist0.call(this, a, b) < 9 && this.crosses(a, b, 1e-3).some(([p]) => shut(this, p))) return 0; return o(a, b, ...r); });
  // Called for each step of a walk, before it is taken.
  P.pass = async function (u, a, b) { const p = this.between(a, b); if (!p || p.k !== 'door' || (this.S.ajar || {})[p.id]) return; (this.S.ajar ||= {})[p.id] = 1; this.reland(); this.log(`${u.name} opens a door.`); await this.fx.door(p, u); };

  // ---------- breaking a piece ----------
  const show = (g, p) => ({ k: p.k, n: K[p.k][0], mat: p.mat, hp: p.hp, pid: p.id, root: 'p' + p.id, tiles: p.k === 'roof' || p.k === 'floor' ? p.tiles : [p.at ?? p.tiles[0]], left: p.hp - ((g.S && g.S.wear || {})['p' + p.id] || 0) });
  const floorAt = (g, t) => { const H = g.homes && g.homes[g.homeAt[t]]; if (!H || (g.S && g.S.land || {})[t]?.ruin) return null; const i = H.bits.find(i => g.bits[i].k === 'floor' && g.bits[i].at === t); return g.stands1(g.bits[i]) ? g.bits[i] : null; };
  wrap('stuff', function (o, t) { const s = o(t); if (s || !this.edges) return s; const p = floorAt(this, t); return p && show(this, p); });
  // What a blow from one hex toward another meets: the first wall or door on the way, then the posts of an opening, and last what stands on the hex itself, which in a house is its floor.
  P.facing = function (from, t) {
    if (!this.edges || from === t) return from === t && t in (this.homeAt || {}) ? null : this.stuff(t); const X = this.crosses(from, t, 1e-3); if (X.length) return { ...show(this, X[0][0]), hit: X[0] };
    if (dist0.call(this, from, t) === 1) { const e = this.edges.get(key(from, t)); if (e !== undefined) { const q = this.bits.find(p => p.k === 'post' && p.by.includes(e) && this.stands1(p)); if (q) return { ...show(this, q), hit: [q, from, t] }; } } return this.stuff(t);
  };
  P.breaker = function (u, t) {
    const s = this.facing(u.tile, t); if (!s) return null; const d = s.hit ? dist0.call(this, u.tile, s.hit[1]) + 1 : Math.min(...s.tiles.map(k => this.dist(k, u.tile)));
    return def(u).acts.filter(a => (a.k === 'atk' || a.p === 'blast') && a.t === 'act' && !a.slot && !a.max && a.dmg && feel(s, a.dt) && (a.melee ? d <= 1 : d <= Math.min(6, a.range) && (s.hit || this.cover(u.tile, t) < BLOCK))).map(a => ({ a, v: avg(a.dmg) * feel(s, a.dt) })).sort((x, y) => y.v - x.v)[0] || null;
  };
  wrap('brittle', function (o, u) { if (!this.edges) return o(u); const far = Math.min(6, Math.max(1, ...def(u).acts.filter(a => (a.k === 'atk' || a.p === 'blast') && !a.melee && a.t === 'act' && !a.slot && !a.max).map(a => a.range || 1))); return this.tiles.filter(T => T.id !== u.tile && dist0.call(this, T.id, u.tile) <= far && (!this.sight || !this.been || this.been[T.id] || this.between(u.tile, T.id)) && this.facing(u.tile, T.id) && this.breaker(u, T.id)).map(T => T.id); });
  P.batter1 = async function (p, n, dt, by) { if (!this.stands1(p)) return 0; const s = show(this, p), k = Math.floor(n * feel(s, dt)); if (k < 1) return 0; (this.S.wear ||= {})[s.root] = (this.S.wear[s.root] || 0) + k; if (k >= s.left) await this.fall1(p, dt, by); else await this.fx.crack(s, s.tiles[0], (s.left - k) / s.hp); return k; };
  // A blow that lands on a thing found by facing() or stuff().
  P.strike1 = function (s, t, n, dt, by) { return s.pid != null ? this.batter1(this.bits[s.pid], n, dt, by) : this.batter(t, n, dt, by); };
  wrap('batter', async function (o, t, n, dt, by) { const s = this.edges && this.stuff(t); return s && s.pid != null ? this.batter1(this.bits[s.pid], n, dt, by) : o(t, n, dt, by); });
  wrap('wreck', async function (o, t, dt, by) { const s = this.edges && this.stuff(t); if (!s || s.pid == null) return o(t, dt, by); await this.fall1(this.bits[s.pid], dt, by); return true; });
  // Everything of a house that touches these hexes.
  P.round1 = function (A) { const set = new Set(A); return !this.edges ? [] : this.bits.filter(p => this.stands1(p) && p.tiles.some(t => set.has(t)) && (p.k !== 'roof' || p.tiles.some(t => set.has(t)))); };
  // An area of damage spreads over all the pieces it reaches, so each feels about a third of it.
  wrap('strain', async function (o, A, n, dt, by, at) {
    if (!this.edges) return o(A, n, dt, by, at); await o(A.filter(t => !(t in this.homeAt) || !floorAt(this, t)), n, dt, by, at); const B = by && at != null && at !== by.tile ? { ...by, tile: at } : by; for (const p of this.round1(A)) { if (this.S.over) return; await this.batter1(p, n * .35, dt, B); }
  });
  const hurtAll = async (g, A, dice, dc, why, by, prone) => { const n = roll(dice); for (const u of g.S.units.filter(u => !u.dead && !u.bound && !u.safe && A.includes(u.tile))) { if (g.S.over) return; const ok = await g.save(u, 'dex', dc, why); await g.hurt(u, ok ? n >> 1 : n, 'bludgeoning', { by: by && by.cond ? by : undefined }); if (prone && !ok && g.up(u) && !u.cond.prone) { u.cond.prone = 1; await g.fx.pop(u, 'Prone'); } } };
  P.fall1 = async function (p, dt, by) {
    if (!this.stands1(p)) return; const S = this.S, H = this.homes[p.home], s = show(this, p), IN = new Set(H.tiles); (S.gone ||= {})[p.id] = 1; if (S.wear) delete S.wear[s.root]; if (S.ajar) delete S.ajar[p.id]; const inside = by && by.tile != null && IN.has(by.tile);
    this.log(p.k === 'floor' ? 'The floor gives way.' : p.k === 'roof' ? 'Part of the ceiling comes down.' : p.k === 'post' ? 'A corner post snaps.' : p.k === 'door' ? 'The door is smashed in.' : 'A piece of the wall comes down.');
    if (p.k === 'floor') { const t = p.at, h = this.rung(t, -1), d = h - this.tiles[t].h; this.relay(t, { h, c: '^', ruin: 1 }); await this.fx.part(p, by, S); if (d) await this.fx.land([{ t, d }], S); await hurtAll(this, [t], '1d6', 12, 'the fall', by, 1); }
    else if (p.k === 'roof') { for (const t of p.tiles) if (!this.tiles[t].solid && this.tiles[t].c !== '^') this.relay(t, { h: this.tiles[t].h, c: '^' }); this.reland(); await this.fx.part(p, by, S); await hurtAll(this, p.tiles, '2d6', 13, 'the falling ceiling', by); }
    else { this.reland(); await this.fx.part(p, by, S, inside ? 1 : -1); if (p.edges && p.k !== 'door') await hurtAll(this, p.edges.map(([a, b]) => inside ? b : a), '1d6', 12, 'the falling wall', by); }
    if (S.over) return; this.wakeNear(s.tiles[0]); await this.sag(H, by);
  };
  // What still carries the house: a wall counts one, a post two. Below half of what it was built with, all of it comes down.
  P.bears = function (H) { let all = 0, now = 0; for (const i of H.bits) { const p = this.bits[i], w = p.k === 'post' ? 2 : p.k === 'wall' || p.k === 'win' ? 1 : 0; all += w; if (w && this.stands1(p)) now += w; } return { all, now, need: all / 2 }; };
  P.sag = async function (H, by) {
    const S = this.S, B = this.bears(H); if (B.now < B.need) { if (!H.bits.some(i => this.bits[i].k === 'roof' && this.stands1(this.bits[i])) && !B.now) return; return this.raze(H, by); }
    for (const i of H.bits) { const p = this.bits[i]; if (p.k !== 'roof' || !this.stands1(p)) continue; const up = p.on.filter(k => this.stands1(this.bits[k])).length; if (up * 2 < p.on.length) { await this.fall1(p, null, by); if (S.over || this.bears(H).now < B.need) return; } }
  };
  P.raze = async function (H, by) {
    const S = this.S, left = H.bits.filter(i => this.stands1(this.bits[i])); for (const i of left) { (S.gone ||= {})[i] = 1; if (S.wear) delete S.wear['p' + i]; if (S.ajar) delete S.ajar[i]; } for (const t of H.tiles) this.relay(t, { h: this.tiles[t].h, c: '^', ruin: 1 }); this.reland();
    this.log(`${H.name || 'The house'} collapses.`); await this.fx.raze(H, left, S); const IN = new Set(H.tiles), beside = [...new Set(H.tiles.flatMap(t => near0.call(this, t)))].filter(t => !IN.has(t)); await hurtAll(this, H.tiles, '4d6', 14, 'the collapsing house', by, 1); if (!S.over) await hurtAll(this, beside, '2d6', 12, 'the falling house', by); if (!S.over) this.wakeNear(H.tiles[0]);
  };
  // Fire in or beside a wooden house eats at it, round after round.
  wrap('late', async function (o) { if (this.edges && this.S.ground) { const A = Object.keys(this.S.ground).map(Number).filter(t => this.S.ground[t].k === 'fire'); if (A.length) for (const p of this.round1(A)) { if (this.S.over) return; if (p.mat === 'wood' && p.k !== 'post') await this.batter1(p, roll('1d4'), 'fire'); } } return o(); });

  // ---------- foes ----------
  // The largest ones cannot use a door. If someone is hiding behind a wall, it has to go.
  wrap('ai', async function (o, u) {
    const D = def(u), A = (D.atk || []).find(a => a.melee); if (!this.edges || !D.big || !A || u.cond.web) return o(u); const H = this.foesOf(u).filter(h => !h.cond.hidden); if (!H.length || H.some(h => this.dist(h.tile, u.tile) <= 1)) return o(u);
    const near = H.slice().sort((a, b) => dist0.call(this, a.tile, u.tile) - dist0.call(this, b.tile, u.tile))[0]; if (D.atk.some(a => !a.melee && this.can(a, this.dist(u.tile, near.tile)) && this.cover(u.tile, near.tile) < BLOCK)) return o(u);
    const R = this.reach(u, 99, { ghost: 1 }); if (Object.keys(R).some(k => R[k].stop && this.dist(+k, near.tile) <= 1)) return o(u);
    const M = this.reach(u, u.res.move), home = this.homeAt[near.tile] ?? this.homeAt[u.tile]; if (home === undefined) return o(u); let best = null; for (const i of this.homes[home].bits) { const p = this.bits[i]; if (!p.edges || !this.stands1(p) || !feel(p, A.dt)) continue; for (const e of p.edges) for (const [a, b] of [e, [e[1], e[0]]]) if (M[a] && M[a].stop) { const v = M[a].cost + 3 * dist0.call(this, b, near.tile); if (!best || v < best.v) best = { v, a, b, p }; } } if (!best) return o(u);
    if (best.a !== u.tile && !await this.walk(u, this.path(M, best.a)) || !this.up(u) || this.S.over || u.tile !== best.a) return; this.log(`${u.name} goes for the ${K[best.p.k][0]}.`); for (let i = 0; i < (A.multi || 1) && this.stands1(best.p) && !this.S.over; i++) { await this.fx.smash(u, best.b, A); await this.batter1(best.p, roll(A.dmg) * 2, A.dt, u); }
  });

  const say = (g, s) => { const H = g.homes[g.bits[s.pid].home], p = g.bits[s.pid]; if (p.k === 'floor') return ' Whoever stands on it drops a level.'; if (p.k === 'door') return ' It leaves the doorway open.'; const B = g.bears(H), w = p.k === 'post' ? 2 : 1, n = B.now - w; return n < B.need ? ' <b style="color:var(--foe)">The whole house comes down with it.</b>' : ` The house holds as long as half its walls and posts do: ${Math.round(100 * n / B.all)}% after this.`; };
  root.HOMES = { K, say, show, key };
})(typeof window === 'undefined' ? globalThis : window);
