// Jumping, ground that rises and sinks, and things that break: trees, pillars, cover, walls and houses. Works on the rules engine of either mode. No drawing here; stage.js and terrain.js do that.
// S.land: {hex: {h, c, ruin}}, the ground as it is now wherever a battle has changed it. S.wear: {hex: damage taken so far}; a house counts as one thing, under its first hex.
(function (root) {
  const { Game, def, roll, avg } = root.RULES, P = Game.prototype, { SPELLS, SPELLBOOK } = root, LOW = -2, HIGH = 6, TALL = 9, rnd = () => (root.RND || Math.random)();
  const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { return f.call(this, (...b) => o ? o.apply(this, b) : undefined, ...a); }; };

  // ---------- what stands on a hex ----------
  // [name, material, hit points, how it comes down: topple, or nothing for falling apart where it is]. By board, tall cover first, then low, in the order scenery.js and rogue/boards.js put them up.
  const K = { tree: ['tree', 'wood', 16, 'topple'], pillar: ['pillar', 'stone', 20, 'topple'], basalt: ['basalt column', 'stone', 22, 'topple'], rib: ['rib', 'stone', 16, 'topple'], tent: ['tent', 'wood', 6], log: ['fallen log', 'wood', 12], rock: ['boulder', 'stone', 20], tomb: ['tomb', 'stone', 18], anvil: ['anvil', 'stone', 22], barrels: ['barrels', 'wood', 8], crates: ['crates', 'wood', 8], stall: ['market stall', 'wood', 8], hoard: ['heap of gold', 'stone', 14], wagon: ['wagon', 'wood', 12], fire: ['campfire', 'wood', 4], polyp: ['polyp', 'wood', 9], carcass: ['carcass', 'wood', 9], wall: ['wall', 'stone', 20], house: ['house', 'wood', 34], fountain: ['fountain', 'stone', 22] };
  const all = k => () => k, turns = (...L) => i => L[i % L.length], tree = all('tree'), pillar = all('pillar');
  const STAND = {
    hollow: [tree, turns('rock', 'log')], crypt: [pillar, all('tomb')], pass: [tree, all('rock')], marsh: [tree, turns('rock', 'log')], forge: [all('basalt'), all('anvil')], roost: [pillar, i => i === 0 || i > 2 ? 'rock' : 'hoard'], market: [tree, turns('stall', 'barrels')], warrens: [pillar, turns('tomb', 'barrels', 'crates')], castle: [i => i < 4 ? 'pillar' : 'tree', turns('crates', 'barrels')],
    track: [tree, turns('rock', 'log', 'log')], ford: [tree, turns('rock', 'log')], camp: [all('tent'), i => i === 3 ? 'fire' : i % 2 ? 'wagon' : 'crates'], hill: [tree, all('rock')], dungeon: [pillar, turns('tomb', 'barrels', 'crates')], ruin: [turns('tree', 'pillar', 'pillar'), turns('tomb', 'rock')], fort: [turns('pillar', 'barrels', 'barrels'), turns('barrels', 'crates')], hive: [all('rib'), all('polyp')], ship: [all('rib'), all('polyp')],
    mire: [tree, all('rock')], swamp: [tree, turns('rock', 'log')], walltown: [tree, turns('stall', 'barrels')], arena: [pillar, all('crates')], cave: [pillar, all('rock')], float: [tree, all('carcass')], gut: [tree, all('carcass')], maze: [tree, turns('rock', 'log')], iron: [pillar, turns('barrels', 'crates', 'crates')]
  };
  const wild = b => /^(cave|gut|maze)$/.test(b.th || ''); // walls that are living rock, flesh or thorn: nothing brings those down
  // Everything on this board that can be broken, by hex. Worked out once from the board as it was drawn.
  P.standing = function () {
    if (this.standOf === this.tiles) return this.stands; const B = this.board, L = STAND[B.id] || STAND[B.th] || [tree, all('rock')], n = { T: 0, o: 0 }, out = {}, done = new Set(); this.standOf = this.tiles; this.stands = out;
    for (const T of this.tiles) {
      const m = T.was ? T.was.m : T.m, c = T.was ? T.was.c : T.c; if (T.id in (this.rooms || {})) continue;
      if (m === 'H' || m === 'F') { if (done.has(T.id)) continue; const q = [T.id], all = []; done.add(T.id); while (q.length) { const a = q.pop(); all.push(a); for (const k of this.near(a)) { const o = this.tiles[k]; if ((o.was ? o.was.m : o.m) === m && !done.has(k)) { done.add(k); q.push(k); } } } all.sort((a, b) => a - b); const [name, mat, hp] = K[m === 'H' ? 'house' : 'fountain']; for (const a of all) out[a] = { k: m === 'H' ? 'house' : 'fountain', n: name, mat, hp, root: all[0], tiles: all }; }
      else if (m === 'W' ? !wild(B) : !m && (c === 'T' || c === 'o')) { const k = m === 'W' ? 'wall' : L[c === 'T' ? 0 : 1](n[c]++), [name, mat, hp, fall] = K[k]; out[T.id] = { k, n: name, mat, hp, fall, root: T.id, tiles: [T.id] }; }
    }
    return out;
  };
  // What stands on a hex now, and what is left of it: null if there is nothing that can be broken.
  P.stuff = function (t) { const s = this.standing()[t]; if (!s || (this.S && this.S.land || {})[t]?.ruin) return null; return { ...s, left: s.hp - ((this.S && this.S.wear || {})[s.root] || 0) }; };
  // How much of a blow something feels.
  const FEEL = { stone: { bludgeoning: 1, thunder: 2, force: 1.5, acid: 1, lightning: .5, slashing: .5, piercing: .5, fire: .25, cold: .25, radiant: .5 }, wood: { bludgeoning: 1, slashing: 1, thunder: 1.5, force: 1, fire: 1.5, acid: 1, lightning: 1, piercing: .5, cold: .25, radiant: .5, necrotic: .5 } }, feel = (s, dt) => FEEL[s.mat][dt] || 0;

  // ---------- changing the ground ----------
  const write = (T, l) => { T.was ||= { h: T.h, c: T.c, m: T.m }; T.h = l.h; T.c = l.c; if (l.ruin) T.m = undefined; T.solid = 'LTo'.includes(T.c) || !!T.chest; T.slow = '~^'.includes(T.c); };
  P.reland = function () { this.seenOf = null; this.hopAt = null; };
  P.relay = function (t, l) { const T = this.tiles[t]; write(T, l); (this.S.land ||= {})[t] = { h: T.h, c: T.c, ...(l.ruin || (this.S.land[t] || {}).ruin ? { ruin: 1 } : {}) }; if (this.S.ground && this.S.ground[t]) delete this.S.ground[t]; for (const r of this.S.traps || []) if (r.t === t && !r.done) { r.done = 2; } this.reland(); };
  wrap('resume', function (o, S) { o(S); for (const t in S.land || {}) write(this.tiles[t], S.land[t]); if (S.clear) for (const T of this.tiles) if (T.c === '^') T.slow = false; this.reland(); });
  wrap('load', function (o, bi) { o(bi); this.reland(); this.standOf = null; });
  // Ground that stays as it is: under anything standing, chests, captives, bridges and rooms.
  P.firm = function (t) { const T = this.tiles[t], B = this.board, br = B.bridge; return !T || !!T.m || 'To'.includes(T.c) || !!T.chest || t in (this.rooms || {}) || !!br && T.row === br[0] && T.col === br[1] || B.id === 'castle' && (T.row === 12 || T.row === 13) && (T.col === 7 || T.col === 8) || /^(mire|swamp)$/.test(B.th || '') && T.c === ',' || this.S.units.some(u => u.tile === t && u.bound && !u.dead); };
  // How high a hex would be after n steps up or down. A hole never goes below the water beside it.
  P.rung = function (t, n) { const T = this.tiles[t]; if (n > 0 && '~L'.includes(T.c)) return Math.min(HIGH, T.h + n - 1); const wet = n < 0 && ('~L'.includes(T.c) || this.near(t).some(k => '~L'.includes(this.tiles[k].c))); return Math.max(wet ? Math.min(0, T.h) : LOW, Math.min(HIGH, T.h + n)); };
  P.heavable = function (t, n) { if (this.firm(t)) return false; const T = this.tiles[t]; return this.rung(t, n) !== T.h || n > 0 && '~L'.includes(T.c); };
  // Raises or sinks ground. n: steps, or {hex: steps}. o.dc: the save of whoever stands there, o.dmg: what a bad fall costs, o.rough: leaves rubble, o.by: who did it.
  P.heave = async function (tiles, n, o = {}) {
    const L = [], S = this.S; for (const t of tiles) { const k = typeof n === 'object' ? n[t] : n; if (!k || !this.heavable(t, k)) continue; const T = this.tiles[t], h = this.rung(t, k); L.push({ t, d: h - T.h }); this.relay(t, { h, c: o.rough ? '^' : '~L'.includes(T.c) ? '.' : T.c }); }
    if (!L.length) return []; if (this.fx.ground && S.ground) this.fx.ground(S.ground); await this.fx.land(L, S);
    for (const { t, d } of L) for (const u of S.units.filter(x => x.tile === t && !x.dead)) {
      if (S.over) return L; if (def(u).fly || !this.up(u)) continue; const pal = o.by && o.by.side === u.side && d > 0; if (Math.abs(d) < 2 || pal) continue;
      if (await this.save(u, 'dex', o.dc || 13, d > 0 ? 'the heaving ground' : 'the fall')) continue; if (d < 0) await this.hurt(u, roll(o.dmg || (-d >> 1) + 'd6'), 'bludgeoning', { by: o.by }); if (this.up(u) && !u.cond.prone) { u.cond.prone = 1; await this.fx.pop(u, 'Prone'); }
    }
    this.wakeNear(L[0].t); return L;
  };
  P.wakeNear = function (t) { for (const f of this.S.units) if (f.calm && !f.dead && this.dist(f.tile, t) <= 6) { f.calm = 0; this.fx.pop(f, 'Alert'); } };

  // ---------- breaking things ----------
  // Takes a blow: n damage of a kind, by someone or nobody. Returns what it felt.
  P.batter = async function (t, n, dt, by) { const s = this.stuff(t); if (!s) return 0; const k = Math.floor(n * feel(s, dt)); if (k < 1) return 0; (this.S.wear ||= {})[s.root] = (this.S.wear[s.root] || 0) + k; if (k >= s.left) await this.wreck(t, dt, by); else await this.fx.crack(s, t, (s.left - k) / s.hp); return k; };
  // An area of damage reaches everything standing in it. A house feels it once.
  P.strain = async function (A, n, dt, by, at) { const seen = new Set(); for (const t of A) { if (this.S.over) return; const s = this.stuff(t); if (!s || seen.has(s.root)) continue; seen.add(s.root); await this.batter(t, n, dt, by && at != null && at !== by.tile ? { ...by, tile: at } : by); } };
  wrap('struck', async function (o, A, dt, n, by, at, e = {}) { await o(A, dt, n, by, at, e); if (e.one) return; if (!this.S.over) await this.strain(A, n, dt, by, at); });
  // Brings something down at once and leaves rubble. What falls over falls away from whoever struck it.
  P.wreck = async function (t, dt, by) {
    const s = this.stuff(t); if (!s) return false; const S = this.S, T = this.tiles[t]; let way = [];
    if (s.fall && dt !== 'fire') { const F = by && by.tile != null && by.tile !== t ? this.tiles[by.tile] : null, x = F ? T.x - F.x : rnd() - .5, z = F ? T.z - F.z : rnd() - .5, l = Math.hypot(x, z) || 1, d = DIRS.map(([q, r]) => [q, r, (Math.sqrt(3) * (q + r / 2) * x + 1.5 * r * z) / l]).sort((a, b) => b[2] - a[2])[0]; for (let i = 1; i <= 2; i++) { const k = this.at[(T.q + d[0] * i) + ',' + (T.r + d[1] * i)]; if (k === undefined || this.tiles[k].h > T.h + 1 || 'TL'.includes(this.tiles[k].c)) break; way.push(k); } }
    for (const k of s.tiles) this.relay(k, { h: this.tiles[k].h, c: '^', ruin: 1 }); if (S.wear) delete S.wear[s.root]; this.log(`The ${s.n} ${s.fall ? 'topples over' : s.k === 'house' ? 'collapses' : 'breaks apart'}.`); await this.fx.wreck(s, way, dt, S);
    const A = s.k === 'house' ? [...new Set(s.tiles.flatMap(k => this.near(k)))].filter(k => !s.tiles.includes(k)) : way; if (A.length) { const n = roll('2d6'); for (const u of S.units.filter(u => !u.dead && !u.bound && !u.safe && A.includes(u.tile))) { if (S.over) return true; const ok = await this.save(u, 'dex', 12, `the falling ${s.n}`); await this.hurt(u, ok ? n >> 1 : n, 'bludgeoning', { by: by && by.cond ? by : undefined }); } }
    this.wakeNear(t); return true;
  };
  // What a hero would strike a thing with: the attack it feels the most, among those that cost no spell slot.
  P.breaker = function (u, t) { const s = this.stuff(t); if (!s) return null; const d = Math.min(...s.tiles.map(k => this.dist(k, u.tile))); return def(u).acts.filter(a => (a.k === 'atk' || a.p === 'blast') && a.t === 'act' && !a.slot && !a.max && a.dmg && feel(s, a.dt) && (a.melee ? d <= 1 : d <= Math.min(6, a.range) && this.cover(u.tile, t) < TALL)).map(a => ({ a, v: avg(a.dmg) * feel(s, a.dt) })).sort((x, y) => y.v - x.v)[0] || null; };
  P.brittle = function (u) { return this.tiles.filter(T => this.dist(T.id, u.tile) <= 6 && this.stuff(T.id) && (!this.sight || !this.been || this.been[T.id]) && this.breaker(u, T.id)).map(T => T.id); };

  // ---------- jumping ----------
  // After the 5e rules: a long jump clears as many feet as your Strength, a high one 3 feet and your bonus; half of it without a run of 10 feet. A figure also catches a ledge with its hands, so everyone gets up a cliff of two steps.
  P.spring1 = function (u) { const D = def(u), m = (D.mod || {}).str || 0, run = !!(u.t && u.t.ran), x = (u.cond && u.cond.jump || D.spry ? 3 : 1) * (run ? 1 : .5), clear = (10 + 2 * m) * x; return { far: Math.min(8, 1 + Math.max(x >= 1 || m >= 0 ? 1 : 0, Math.floor(clear / 5))), up: 2 + (run && m >= 2 ? 1 : 0) + (x >= 1.5 ? 2 : 0), run }; };
  const cells = (g, a, b, e) => { const A = g.tiles[a], B = g.tiles[b], n = g.dist(a, b), L = []; for (let i = 1; i < n; i++) { const f = i / n, q = A.q + e + (B.q - A.q) * f, r = A.r + e * .7 + (B.r - A.r) * f, s = -q - r; let rq = Math.round(q), rr = Math.round(r), rs = Math.round(s); const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s); if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs; const id = g.at[rq + ',' + rr]; if (id !== undefined && id !== a && id !== b) L.push(id); } return L; };
  // What a jump from one hex to another costs, or 0 if the ground does not allow it. mob: with figures in the way.
  P.hop = function (a, b, far, up, u) {
    const A = this.tiles[a], B = this.tiles[b], d = this.dist(a, b), rise = B.h - A.h; if (!d || d > far || B.solid || rise > up || d === 1 && Math.abs(rise) < 2) return 0; const top = Math.max(A.h, B.h);
    const clear = e => cells(this, a, b, e).every(t => { const T = this.tiles[t]; if (T.h + (T.c === 'T' ? TALL : T.c === 'o' || T.chest ? 1 : 0) > top + 1) return false; const w = u && this.bars(t, u); return !w || w.side === u.side || w.hp <= 0 || top >= T.h + 2; });
    return d === 1 || clear(1e-3) || clear(-1e-3) ? d + Math.max(0, rise) : 0;
  };
  P.leaps = function (u) { const J = this.spring1(u), out = {}; if (u.cond.web) return out; for (const T of this.tiles) { if (this.dist(u.tile, T.id) > J.far || this.bars(T.id, u)) continue; const c = this.hop(u.tile, T.id, J.far, J.up, u); if (c && c <= u.res.move) out[T.id] = c; } return out; };
  // Foes and companions jump on their own, from a stand, if they are made for it. Used by reach(): [[hex, cost]].
  const light = D => !D.fly && !D.aqua && D.mod && (D.mod.dex >= 1 || D.mod.str >= 2);
  P.hops = function (t, u) { if (u.side !== 'foe' && !u.npc || !u.res || !light(def(u))) return []; const H = this.hopAt ||= {}; return H[t] ||= this.tiles.filter(T => this.dist(t, T.id) <= 2 && T.h >= this.tiles[t].h - 3).map(T => [T.id, this.hop(t, T.id, 2, 2)]).filter(x => x[1]).map(([k, c]) => [k, c + 1]); };
  wrap('walk', async function (o, u, path) { const a = u.tile, r = await o(u, path); if (u.t) u.t.ran = !u.t.air && this.dist(a, u.tile) >= 2 ? 1 : 0; return r; });
  async function leap(u, t) {
    const cost = this.leaps(u)[t], from = u.tile, drop = this.tiles[from].h - this.tiles[t].h; if (!cost) return; u.res.move -= cost; u.t.air = 1; u.t.halt = u.t.eyed = 0; this.fresh = this.found = 0; this.trip = { R: {} }; this.log(`${u.name} jumps.`); await this.walk(u, [from, t]); u.t.air = 0;
    if (u.tile !== t || drop < 4 || !this.up(u) || this.S.over || def(u).fly || u.cond.jump) return; const R = await this.d20(u, `${u.name}: Acrobatics`, def(u).mod.dex, 0, 8 + drop, 'DC', { raw: 1 }); if (R.ok) return; await this.hurt(u, roll((drop >> 1) + 'd6'), 'bludgeoning'); if (this.up(u)) { u.cond.prone = 1; await this.fx.pop(u, 'Prone'); }
  }

  // ---------- spells ----------
  // k heave. shape: one hex, a ring around it (rad), or a wall of five across the line of sight. dir: 1 up, -1 down, 0 either way, chosen when casting.
  const act = o => () => ({ t: 'act', k: 'heave', look: 'nature', ...o });
  Object.assign(SPELLS, {
    mould: { n: 'Shape earth', lv: 0, d: 'One hex of floor within 30 ft, soil or stone, rises or sinks by one level. Fill a ford, cut a step in a cliff, or make a ledge too high to walk up.', make: act({ cantrip: 1, range: 6, steps: 1, dir: 0 }) },
    jump: { n: 'Jump', lv: 1, d: 'A bonus action. By touch, one ally jumps three times as far for the rest of the battle, and lands safely.', make: () => ({ t: 'bon', k: 'ward', eff: 'jump', range: 1 }) },
    column: { n: 'Earth pillar', lv: 1, d: 'One hex within 60 ft shoots up or drops by two steps, with whoever stands on it. A foe that fails a Dexterity save is knocked down, and falling hurts.', make: act({ range: 12, steps: 2, dir: 0 }) },
    sink: { n: 'Sinkhole', lv: 2, d: 'The ground within 5 ft of a point falls in by two steps. Trees, walls and houses there come down. Whoever fails a Dexterity save takes 2d6 and falls.', make: act({ range: 12, steps: 2, dir: -1, shape: 'ring', rad: 1, dmg: '2d6', ruin: 1 }) },
    rampart: { n: 'Rampart', lv: 2, d: 'A bank of earth five hexes long rises two steps, across your line of sight. Nobody sees through it from below.', make: act({ range: 12, steps: 2, dir: 1, shape: 'wall' }) },
    upheave: { n: 'Upheaval', lv: 3, d: 'The ground within 10 ft of a point breaks up: 4d8 bludgeoning, half on a Dexterity save. It is left uneven and hard to cross, and walls there take double.', make: act({ range: 18, steps: 1, dir: 1, shape: 'ring', rad: 2, dmg: '4d8', up: '1d8', quake: 1, save: 'dex' }) }
  });
  { const L = SPELLBOOK.LISTS, put = (k, ...s) => { if (L[k]) L[k].push(...s); }; for (const k of ['wizard0', 'sorcerer0', 'tinker0']) put(k, 'mould'); put('wizard', 'jump', 'column', 'sink', 'rampart', 'upheave'); put('druid', 'column', 'rampart', 'sink', 'upheave', 'jump'); put('sorcerer', 'column', 'sink', 'jump', 'upheave'); put('tinker', 'column', 'rampart', 'jump'); put('ranger', 'jump'); }
  // The hexes a spell would move.
  P.plot = function (u, a, t) {
    if (a.shape === 'ring') return this.tiles.filter(T => this.dist(T.id, t) <= a.rad).map(T => T.id); if (a.shape !== 'wall') return [t];
    const A = this.tiles[u.tile], T = this.tiles[t], x = T.x - A.x, z = T.z - A.z, [q, r] = DIRS.slice(0, 3).map(([q, r]) => [q, r, Math.abs(Math.sqrt(3) * (q + r / 2) * x + 1.5 * r * z)]).sort((a, b) => a[2] - b[2])[0]; return [0, 1, -1, 2, -2].map(i => this.at[(T.q + q * i) + ',' + (T.r + r * i)]).filter(k => k !== undefined);
  };
  const moved = (g, u, a, t) => g.plot(u, a, t).filter(k => k !== u.tile || a.shape !== 'ring').filter(k => a.quake || a.ruin && (g.stuff(k) || g.round1 && g.round1([k]).length) || g.heavable(k, a.steps * (a.dir || 1)));
  async function heave(u, a, t, lv, over) {
    const A = moved(this, u, a, t), dc = def(u).dc; this.log(`${u.name} casts ${a.n0 || a.n}.`); await this.fx.cast(u, a, t, 0);
    if (a.ruin) for (const k of A) if (this.stuff(k)) { await this.wreck(k, 'force', { side: u.side, tile: u.tile }); if (this.S.over) return; }
    if (a.ruin && this.round1) for (const p of this.round1(A)) { if (this.S.over) return; await this.fall1(p, 'force', { side: u.side, tile: t }); }
    if (!a.quake) { await this.heave(A, a.steps * a.dir, { dc, dmg: a.dmg, by: u }); return; }
    let n = roll(a.dmg); for (let i = 0; i < over; i++) n += roll(a.up); const H = {}; for (const k of A) H[k] = rnd() < .5 ? 1 : -1; await this.heave(A, H, { dc, rough: 1, by: u }); await this.strain(A, 2 * n, 'bludgeoning', u, t);
    for (const x of this.S.units.filter(x => x !== u && this.up(x) && A.includes(x.tile) && !(x.side === u.side && (def(u).sculpt || u.t.careful)))) { if (this.S.over) return; const ok = await this.save(x, 'dex', dc, a.n); await this.hurt(x, ok ? n >> 1 : n, 'bludgeoning', { by: u }); }
  }

  // ---------- what a hero may do ----------
  const MINE = ['leap', 'smash', 'heave'], mine = a => MINE.includes(a.k);
  wrap('aims', function (o, a) { return mine(a) || o(a); });
  wrap('targets', function (o, u, a) {
    if (a.k === 'leap') return Object.keys(this.leaps(u)).map(Number); if (a.k === 'smash') return this.brittle(u); if (a.k !== 'heave') return o(u, a);
    return this.tiles.filter(T => this.dist(T.id, u.tile) <= a.range && (T.id === u.tile ? !a.shape : this.cover(u.tile, T.id) < TALL) && (!this.sight || !this.been || this.been[T.id]) && moved(this, u, a, T.id).length).map(T => T.id);
  });
  wrap('options', function (o, u) {
    const L = o(u).flatMap(a => a.k !== 'heave' ? [a] : (a.dir ? [a.dir] : [1, -1]).map(d => { const b = { ...a, n0: a.n, dir: d, ...(a.dir ? {} : { id: a.id + (d > 0 ? '' : '2'), n: d > 0 ? a.n + ': raise' : a.n + ': sink' }) }; if (!b.why && !this.targets(u, b).length) b.why = 'No ground in range can move that way'; return b; }));
    const J = this.spring1(u), ft = J.far * 5 - 5, can = Object.keys(this.leaps(u)).length, hit = u.res.act || u.res.xa > 0;
    L.push({ id: 'leap', n: 'Jump', t: 'free', k: 'leap', range: J.far, d: `Clear ${ft} ft of water, pits or low cover${J.run ? ' with this run' : ''}, or get up a ledge ${J.up} steps high. It uses movement: 5 ft for each hex and each step up.${J.run ? '' : ' Walk 10 ft first and you jump further.'}`, why: u.cond.web ? 'Held fast' : !(u.res.move > 0) ? 'No movement left' : can ? '' : 'Nothing to jump over or onto here' });
    if (def(u).acts.some(a => a.k === 'atk' || a.p === 'blast')) L.push({ id: 'smash', n: 'Break', t: 'act', k: 'smash', wpn: 1, range: 6, d: 'Strike a tree, wall, door, floor or other cover until it comes down. To break a piece of a house, tap the hex behind it. Blunt weapons and thunder work best on stone, blades and fire on wood. Trees and pillars fall away from you, onto whoever stands there.', why: !hit ? 'Action already used' : this.brittle(u).length ? '' : 'Nothing breakable in reach' });
    return L;
  });
  wrap('power', async function (o, u, a, t, w, lv, over = 0) {
    if (a.k === 'leap') return leap.call(this, u, t); if (a.k === 'heave') return heave.call(this, u, a, t, lv, over); if (a.k !== 'smash') return o(u, a, t, w, lv, over);
    const b = this.breaker(u, t), s = this.facing ? this.facing(u.tile, t) : this.stuff(t); if (!b) return; u.cond.hidden = 0; if (u.t) u.t.ssw = b.a.wpn ? 1 : u.t.ssw; await this.fx.smash(u, t, b.a); const n = roll(b.a.dmg), k = await (this.strike1 ? this.strike1(s, t, n, b.a.dt, u) : this.batter(t, n, b.a.dt, u)); this.log(`${u.name} strikes the ${s.n} with ${b.a.n}: ${k} damage.`); this.wakeNear(t);
  });

  // ---------- foes ----------
  // The big ones do not walk round a wall when everyone is behind it: they go through.
  wrap('ai', async function (o, u) {
    const D = def(u), A = (D.atk || []).find(a => a.melee); if (!D.big || D.fly || !A || u.cond.web) return o(u); const H = this.foesOf(u).filter(h => !h.cond.hidden); if (!H.length || H.some(h => this.dist(h.tile, u.tile) <= 1)) return o(u);
    const R = this.reach(u, 99, { ghost: 1 }), near = H.slice().sort((a, b) => this.dist(a.tile, u.tile) - this.dist(b.tile, u.tile))[0], way = Math.min(...Object.keys(R).filter(k => R[k].stop && this.dist(+k, near.tile) <= 1).map(k => R[k].cost), 99); if (way <= this.dist(u.tile, near.tile) + 8 || D.atk.some(a => !a.melee && this.can(a, this.dist(u.tile, near.tile)) && this.cover(u.tile, near.tile) < TALL)) return o(u);
    const t = cells(this, u.tile, near.tile, 1e-3).find(k => { const s = this.stuff(k); return s && this.tiles[k].solid && feel(s, A.dt); }); if (t == null) return o(u); const M = this.reach(u, u.res.move), at = Object.keys(M).filter(k => M[k].stop && this.dist(+k, t) === 1).sort((a, b) => M[a].cost - M[b].cost)[0]; if (at == null) return o(u);
    if (+at !== u.tile && !await this.walk(u, this.path(M, +at)) || !this.up(u) || this.S.over) return; const s = this.stuff(t); if (!s) return; this.log(`${u.name} goes for the ${s.n}.`); for (let i = 0; i < (A.multi || 1) && this.stuff(t) && !this.S.over; i++) { await this.fx.smash(u, t, A); await this.batter(t, roll(A.dmg) * 2, A.dt, u); }
  });

  // ---------- words for the screens ----------
  // The note beside a target: {odds, text}.
  function note(g, u, a, t, esc) {
    if (a.k === 'leap') { const c = g.leaps(u)[t], drop = g.tiles[u.tile].h - g.tiles[t].h, th = g.threats(u, [u.tile, t]).filter(f => !root.SIGHT || !root.SIGHT.dark(f)); return { odds: c * 5 + ' ft', text: th.length ? `<b style="color:var(--foe)">${th.map(f => esc(f.name)).join(', ')} will get an opportunity attack.</b>` : drop > 3 && !u.cond.jump ? `<b style="color:var(--foe)">A long way down: Acrobatics, DC ${8 + drop}, or ${drop >> 1}d6 damage.</b>` : 'No one can strike you on the way.' }; }
    if (a.k === 'smash') { const s = g.facing ? g.facing(u.tile, t) : g.stuff(t), b = g.breaker(u, t), d = Math.max(0, Math.round(b.v)); return { odds: s.left + ' left', text: `<b>${s.n[0].toUpperCase() + s.n.slice(1)}</b>, ${s.mat}. ${b.a.n} takes about ${d} off it.${s.fall ? ' It falls away from you, two hexes long.' : s.pid != null ? root.HOMES.say(g, s) : ''}` }; }
    const A = moved(g, u, a, t), L = g.S.units.filter(x => g.up(x) && A.includes(x.tile) && (x.side === u.side || !g.sight || x.seen)), who = L.length ? ` <b>${L.map(x => esc(x.name.split(' ')[0])).join(', ')}</b> ${L.length > 1 ? 'stand' : 'stands'} there.` : ''; return { odds: L.length ? L.length + '' : '', text: `${a.quake ? 'The ground breaks up' : a.dir > 0 ? `${A.length > 1 ? A.length + ' hexes rise' : 'It rises'} ${a.steps > 1 ? a.steps + ' levels' : 'one level'}` : `${A.length > 1 ? A.length + ' hexes sink' : 'It sinks'} ${a.steps > 1 ? a.steps + ' levels' : 'one level'}`}.${who}` };
  }
  const ICON = { leap: 'M3 20c2-12 12-15 16-7M19 13l-5-.5M19 13l1.5-5M2 20h6M16 20h6', jump: 'M12 20V6M7 11l5-5 5 5M4 20h3M17 20h3M7 3h10', smash: 'M13 3l6 6-3 3-6-6zM11.5 7.500L3 16l3 3 8.5-8.500M15 16l2 5M19 14l3 3M18 18h3', mould: 'M3 20h18M6 20l3-7h6l3 7M12 9V2M9 5l3-3 3 3', mould2: 'M3 9h3l3 8h6l3-8h3M12 2v9M9 8l3 3 3-3', column: 'M8 21V9h8v12M5 21h14M12 6V1M9.5 3.500L12 1l2.5 2.5', column2: 'M3 8h5v12h8V8h5M12 2v12M9.5 11.500L12 14l2.5-2.5', sink: 'M2 7h5c0 8 2 13 5 13s5-5 5-13h5M12 3v10M9 10l3 3 3-3', rampart: 'M2 20h20M3 20v-9h4v9M10 20V8h4v12M17 20v-9h4v9M12 5V2', upheave: 'M2 20l4-7 3 4 3-11 3 9 3-5 4 10z' };
  // How to play.
  const HELP = `<li><b>Jumping.</b> Jump, under Movement, carries a hero over water, pits, low cover and up a ledge that is too high to step onto. It costs movement. Walk 10 ft first and you jump further. Strong heroes jump furthest. Foes can jump too.</li><li><b>Breaking things.</b> Break, under Attacks, brings down trees, pillars, crates and walls. Blunt weapons and thunder are best on stone, blades and fire on wood. Trees and pillars fall away from whoever strikes them and hurt whoever is under them. Rubble is slow to cross but no longer hides anyone. The largest foes go straight through walls.</li><li><b>Houses.</b> Every house can be entered through its door, which opens as you walk in. The roof lifts away while someone you can see is inside. A house is made of pieces: walls, windows, doors, corner posts, floors and ceilings. Break takes down one piece at a time: tap the hex behind a wall or door to strike it, tap it again to strike the post beside the gap, and then the floor. Ceilings fall when the walls under them are gone. When less than half of the walls and posts stand, the whole house comes down on everyone in it. Windows can be seen and shot through, but give cover.</li><li><b>Moving the ground.</b> Some spells raise or sink the ground. High ground blocks sight and steps of two or more must be jumped or climbed round. Whoever stands on it goes with it. It stays that way for the rest of the battle.</li>`;
  root.GROUND = { ICON, HELP, mine, note, moved, kind: a => a.k === 'leap' ? 'step' : a.k === 'smash' ? 'hit' : null, hint: a => a.k === 'leap' ? 'Tap a lit hex to jump there.' : a.k === 'smash' ? 'Tap what you want to break.' : 'Tap a lit hex.', good: a => a.k === 'leap' };
})(typeof window === 'undefined' ? globalThis : window);
