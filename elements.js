// The elements: how fire, frost, water, lightning, acid, thunder and gas act on creatures, on the ground and on each other. Works on the rules engine of either mode, after powers.js. No drawing here (surface.js draws it).
// What lies on the ground is in S.ground: { hex: { k, n: rounds left, by: who made it, dc } }. k: fire, ice, water, steam, acid, grease, gas, char.
// It is part of the battle's state, so it is saved, and every browser of an online game works it out alike: dice come from RND only.
(function (root) {
  const { Game, def, roll, avg } = root.RULES, P = Game.prototype, { SPELLS, SPELLBOOK, OUTFIT } = root, die = n => 1 + Math.floor((root.RND || Math.random)() * n);
  const wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { return f.call(this, (...b) => o.apply(this, b), ...a); }; };
  const LIVELY = ['fire', 'cold', 'lightning', 'acid', 'thunder'], GREEN = /^(hollow|market|castle|track|ford|camp|hill|ruin|mire|swamp|walltown|maze)$/, SNOW = /^pass$/, BURNS = ['web', 'vine', 'spike'], BARE = { fire: 1, steam: 1 };
  const NAME = { fire: 'fire', ice: 'ice', water: 'water', steam: 'steam', acid: 'acid', grease: 'grease', gas: 'foul gas' };
  const immune = (u, dt) => (def(u).imm || []).includes(dt), alone = (S, u) => u.side === 'hero' && S.units.filter(x => x.side === 'hero' && !x.npc).length === 1;

  // ---------- what the ground is ----------
  P.soil = function (t) { return (this.S && this.S.ground || {})[t]; };
  const look = g => g.board.th && !/^rogue/.test(g.board.th) ? g.board.th : g.board.id;
  const grassy = (g, t) => g.tiles[t].c === '.' && GREEN.test(look(g)) && !g.tiles[t].solid;
  const shallow = (g, t) => g.tiles[t].c === '~' && look(g) !== 'forge', deep = (g, t) => g.tiles[t].c === 'L' && look(g) !== 'forge';
  const wood = (g, t) => { const T = g.tiles[t]; if (T.chest) return false; if (g.stuff) { const s = g.stuff(t); return !!s && s.mat === 'wood'; } return T.c === 'T' && !T.m && GREEN.test(look(g)); };
  P.watery = function (t) { const s = this.soil(t); return s ? s.k === 'water' || shallow(this, t) && s.k !== 'ice' : shallow(this, t); };
  P.soaked = function (u) { return !!u.cond.wet || !def(u).fly && this.watery(u.tile); };
  // Covers a hex with something, or clears it (k null).
  P.cover1 = function (t, k, n, by, dc) { const S = this.S, T = this.tiles[t]; if (k && T.solid && k !== 'char' && !(k === 'fire' && wood(this, t))) return; S.ground ||= {}; if (!k) delete S.ground[t]; else S.ground[t] = { k, n, ...(by ? { by: by.id } : {}), ...(dc ? { dc } : {}) }; };
  P.showGround = function () { const f = this.fx.ground; if (f) return this.fx.ground(this.S.ground || {}); };

  // ---------- walking on it ----------
  // Frozen water carries; ice, grease, fire and acid slow everybody down. Nobody who is not led by a player ends a walk in flames if they can help it.
  wrap('reach', function (o, u, b, x) {
    const L = Object.entries(this.S && this.S.ground || {}); if (!L.length) return o(u, b, x); const was = [];
    for (const [t, g] of L) { const T = this.tiles[t]; was.push([T, T.slow]); if (g.k === 'ice' && T.c === '~') T.slow = false; else if (/ice|grease|fire|acid/.test(g.k)) T.slow = true; }
    let R; try { R = o(u, b, x); } finally { for (const [T, s] of was) T.slow = s; }
    if (u.side !== 'hero' || u.npc) for (const t in R) { const g = this.soil(t); if (g && +t !== u.tile && R[t].stop && (g.k === 'gas' ? !immune(u, 'poison') : /fire|acid/.test(g.k) && !def(u).fly && !immune(u, g.k))) R[t].stop = false; } return R;
  });
  // What lies there gets to whoever stands on it, once a turn. True: the turn is lost.
  async function scald(g, u, dawn) {
    const s = g.soil(u.tile); if (!s || !g.up(u) || g.S.over) return false; const fly = def(u).fly;
    if (/fire|acid/.test(s.k) && !fly && !u.t.singed && !immune(u, s.k)) { u.t.singed = 1; if (s.k === 'fire') u.cond.wet = 0; g.log(`${u.name} ${s.k === 'fire' ? 'stands in the flames' : 'stands in acid'}.`); await g.hurt(u, roll('1d4'), s.k, { el: 1, quiet: 1, by: g.S.units[s.by] }); return false; }
    if (s.k === 'gas' && dawn && !immune(u, 'poison') && !def(u).undead && !await g.save(u, 'con', s.dc || 12, 'the foul gas')) {
      await g.fx.pop(u, 'Retching'); g.log(`${u.name} retches, and can only stagger.`); if (u.side === 'hero' && !u.npc) { u.res.act = u.res.bon = 0; return false; }
      const R = g.reach(u, u.cond.web ? 0 : u.res.move), k = Object.keys(R).filter(k => R[k].stop && +k !== u.tile && (g.soil(k) || {}).k !== 'gas').sort((a, b) => R[a].cost - R[b].cost || a - b)[0]; if (k != null) await g.walk(u, g.path(R, +k)); return true;
    } return false;
  }
  async function tramp(g, u) {
    if (!g.up(u) || g.S.over) return; const s = g.soil(u.tile), c = u.cond; if (!def(u).fly && g.watery(u.tile)) { c.wet = 2; if (c.fire) { c.fire = 0; g.log(`The water puts out ${u.name}.`); await g.fx.pop(u, 'Doused'); } }
    if (s && /ice|grease/.test(s.k) && !def(u).fly && !c.prone && !u.t.slid) { u.t.slid = 1; if (!await g.save(u, 'dex', s.dc || 10, s.k === 'ice' ? 'the ice' : 'the grease')) { c.prone = 1; g.log(`${u.name} slips on the ${s.k}.`); await g.fx.pop(u, 'Slips'); } } await scald(g, u);
  }
  wrap('trod', async function (o, u, from) { await o(u, from); if (from != null && from !== u.tile) await tramp(this, u); });
  if (P.shove) wrap('shove', async function (o, t, from, n) { const was = t.tile, r = await o(t, from, n); if (t.tile !== was) await tramp(this, t); return r; });

  // ---------- creatures ----------
  wrap('ac', function (o, u) { return o(u) - (u.cond.etched || 0) - (u.cond.iced ? 2 : 0); });
  wrap('lean', function (o, a, t, w, d, adv, dis) { o(a, t, w, d, adv, dis); if (t.cond.iced) adv.push('frozen target'); if (!w.melee && [a.tile, t.tile].some(x => (this.soil(x) || {}).k === 'steam')) dis.push('steam in the way'); });
  // wetter: what soaks somebody. It also puts out flames.
  async function soak(g, u) { if (!g.up(u)) return; u.cond.wet = 2; if (u.cond.fire) { u.cond.fire = 0; await g.fx.pop(u, 'Doused'); } }
  wrap('hurt', async function (o, t, n, dt, x = {}) {
    if (!this.S || t.dead || x.el) return o(t, n, dt, x); const c = t.cond, wet = this.soaked(t), ice = c.iced; note(this, t, n, dt, x);
    if (n > 0 && !immune(t, dt)) {
      if (dt === 'lightning' && wet) { n += n >> 1; this.log(`${t.name} is wet: the lightning bites half as hard again.`); await this.fx.pop(t, 'Conducts'); }
      if (dt === 'fire' && wet && !ice) { n >>= 1; c.wet = 0; this.log(`${t.name} is wet: the fire does half.`); await this.fx.pop(t, 'Hiss'); }
      if (ice && /thunder|bludgeoning|force/.test(dt)) { n += roll('2d6'); this.log(`The ice around ${t.name} shatters.`); await this.fx.pop(t, 'Shattered'); }
      if (ice && dt === 'fire') { c.iced = 0; c.wet = 2; await this.fx.pop(t, 'Thawed'); }
    }
    await o(t, n, dt, x); if (ice && /thunder|bludgeoning|force/.test(dt)) c.iced = 0; if (n < 1 || !this.up(t) || this.S.over || immune(t, dt)) return;
    if (dt === 'cold') {
      if (c.fire) { c.fire = 0; await this.fx.pop(t, 'Doused'); }
      if (wet && !c.iced && !t.uses.iced && t.hp > 0) { t.uses.iced = 1; if (!await this.save(t, 'con', x.by && def(x.by).dc || 12, 'freezing solid')) { c.iced = 1; c.wet = 0; c.dodge = 0; t.res.react = 0; this.log(`${t.name} freezes solid.`); await this.fx.pop(t, 'Frozen'); } }
    }
    if (dt === 'acid' && def(t).metal && (c.etched || 0) < 2) { c.etched = (c.etched || 0) + 1; this.log(`Acid eats into ${t.name}'s armour.`); await this.fx.pop(t, 'Armour −1'); }
  });
  wrap('dawn', async function (o, u) {
    const c = u.cond; if (!def(u).fly && this.watery(u.tile)) { c.wet = 2; if (c.fire) { c.fire = 0; await this.fx.pop(u, 'Doused'); } } const sick = await scald(this, u, 1); if (!this.up(u) || this.S.over) return false; if (!c.iced) return await o(u) || sick;
    c.iced = 0; u.res.move = 0; if (alone(this.S, u)) { this.log(`${u.name} breaks out of the ice, and cannot walk yet.`); await this.fx.pop(u, 'Breaks free'); return o(u); } u.res.react = 0; await o(u); this.log(`${u.name} breaks out of the ice, and loses the turn.`); await this.fx.pop(u, 'Breaks free'); return true;
  });
  wrap('finish', async function (o, ...r) { const u = this.cur; await o(...r); if (u && u.cond.wet && !(this.up(u) && !def(u).fly && this.watery(u.tile))) u.cond.wet--; await settle(this); });
  // At the end of a round everything on the ground wears off a little, and fire creeps on.
  wrap('late', async function (o) {
    await o(); const S = this.S, G = S.ground; if (!G || S.over) return; const keys = Object.keys(G).map(Number), old = keys.filter(t => G[t].k === 'fire');
    for (const t of old) { const N = this.near(t).filter(x => !G[x] && !this.who(x) && (grassy(this, x) || wood(this, x))); if (G[t].n > 1 && N.length && die(4) === 1) this.cover1(N[die(N.length) - 1], 'fire', wood(this, N[0]) ? 2 : 1, S.units[G[t].by]); }
    for (const t of keys) { const s = G[t]; if (!s || --s.n > 0) continue; if (s.k !== 'fire') { delete G[t]; continue; } const tree = this.tiles[t].solid && wood(this, t); this.cover1(t, 'char', 99); if (tree && this.wreck) { await this.wreck(t, 'fire'); if (!G[t]) this.cover1(t, 'char', 99); } }
    await this.showGround();
  });
  wrap('dropConc', function (o, u) { const k = u.conc; o(u); if (!k || !k.el) return; const G = this.S.ground || {}; for (const t in G) if (G[t].k === k.el && G[t].by === u.id) delete G[t]; this.showGround(); });

  // ---------- where the elements land ----------
  // Every area of damage and every single elemental hit is noted as it happens, and the ground answers once the blow is over: struck() is called once for each.
  const book = g => { if (g.bookOf !== g.S) { g.bookOf = g.S; g.book = []; } return g.book; };
  function note(g, t, n, dt, x) { const B = book(g), e = B.slice().reverse().find(e => e.dt === dt && e.A.includes(t.tile)); if (e) { e.n = Math.max(e.n, n); e.hit.push(t.id); } else if (LIVELY.includes(dt)) B.push({ A: [t.tile], dt, n, by: x.by, at: t.tile, one: 1, hit: [t.id] }); }
  const TAPPED = new WeakSet();
  // Listens to the effects for areas, so that no rule has to report them.
  function tap(g) { if (TAPPED.has(g.fx)) return; const f = g.fx; g.fx = new Proxy(f, { get: (o, k) => k !== 'area' ? o[k] : async (A, dt, at) => { await o.area(A, dt, at); if (g.S && !g.still) book(g).push({ A: A.slice(), dt, n: 0, by: g.cur, at, hit: [] }); } }); TAPPED.add(g.fx); }
  async function settle(g, a) {
    if (!g.S || g.still || !book(g).length) return; const L = g.book, was = g.spell; g.book = []; g.still = 1; g.spell = null;
    try { for (const e of L) { if (g.S.over) break; await g.struck(e.A, e.dt, e.n || (a && a.dmg ? Math.round(avg(a.dmg)) : 0), e.by, e.at, e); } if (L.length) await g.showGround(); } finally { g.still = 0; g.spell = was; }
  }
  for (const k of ['act', 'move', 'ai', 'bolt', 'cower']) if (P[k]) wrap(k, async function (o, u, id, t) { tap(this); const a = k === 'act' && this.options(u).find(x => x.id === id), r = await o(u, id, t); await settle(this, a); return r; });
  for (const k of ['start', 'resume']) wrap(k, function (o, ...r) { tap(this); return o(...r); });

  // tiles: the hexes hit, dt: by what, n: how hard, by: whose doing, at: the middle. e.one: a hit on one creature, which does less to the ground. Other files may wrap this (breakable walls do).
  P.struck = async function (tiles, dt, n, by, at, e = {}) {
    const g = this, S = g.S, G = S.ground ||= {}, k = t => (G[t] || {}).k, web = t => (S.zones || []).some(z => BURNS.includes(z.k) && z.tiles.includes(t));
    const spark = /fire|lightning/.test(dt); if (spark && tiles.some(t => k(t) === 'gas')) await blast(g, tiles.find(t => k(t) === 'gas'), by);
    if (dt === 'fire') {
      if (tiles.some(web)) await burnWebs(g, tiles.filter(web), by);
      for (const t of tiles) {
        if (k(t) === 'grease') { for (const x of pool(g, t, 'grease')) g.cover1(x, 'fire', 2, by); } else if (k(t) === 'ice') g.cover1(t, shallow(g, t) ? null : 'water', 3); else if (k(t) === 'water' || shallow(g, t)) { if (!e.one || k(t) === 'water') g.cover1(t, 'steam', 2); }
        else if (k(t) === 'char' || k(t) === 'fire') continue; else if (g.tiles[t].solid) { if (wood(g, t)) g.cover1(t, 'fire', 3, by); } else if (SNOW.test(look(g))) { if (!e.one) g.cover1(t, 'water', 2); } else if ((grassy(g, t) || g.homeAt && t in g.homeAt && wood(g, t)) && (e.one ? die(3) === 1 : die(3) > 1)) g.cover1(t, 'fire', e.one ? 1 : 2, by);
      }
    }
    if (dt === 'cold') for (const t of tiles) { if (k(t) === 'fire' || k(t) === 'steam') g.cover1(t, null); else if (g.watery(t)) g.cover1(t, 'ice', 4, by); else if (!e.one && !G[t]) g.cover1(t, 'ice', 2, by); }
    if (dt === 'thunder') for (const t of tiles) if (/fire|steam|gas/.test(k(t))) g.cover1(t, null); else if (k(t) === 'ice') g.cover1(t, shallow(g, t) ? null : 'water', 2);
    if (dt === 'acid' && !e.one) for (const t of tiles) if (!G[t] || /char|acid/.test(k(t))) g.cover1(t, 'acid', 2, by);
    if (dt === 'lightning') {
      for (const t of tiles) { if (k(t) === 'grease') for (const x of pool(g, t, 'grease')) g.cover1(x, 'fire', 2, by); else if (g.tiles[t].solid && wood(g, t) && k(t) !== 'char') g.cover1(t, 'fire', 2, by); }
      const L = g.carried(tiles).filter(x => !(e.hit || []).includes(x.id)); if (L.length && n > 1) { await g.showGround(); g.log('The lightning runs through the water.'); for (const x of L) { if (S.over) return; if (g.wake) g.wake(x); await g.fx.pop(x, 'Shocked'); await g.hurt(x, n >> 1, 'lightning', { el: 1, quiet: 1, by }); } }
    }
  };
  // Hexes joined to this one that hold the same thing.
  function pool(g, t, k) { const out = [t]; for (const x of out) for (const y of g.near(x)) if (!out.includes(y) && (g.soil(y) || {}).k === k) out.push(y); return out; }
  // Whoever stands in the same water, up to three hexes away from where the lightning came down.
  P.carried = function (tiles) {
    const far = {}, Q = tiles.filter(t => this.watery(t)); for (const t of Q) far[t] = 0; for (const t of Q) if (far[t] < 3) for (const y of this.near(t)) if (!(y in far) && (this.watery(y) || deep(this, y))) { far[y] = far[t] + 1; Q.push(y); }
    return this.S.units.filter(x => this.up(x) && !x.safe && x.tile in far && !def(x).fly);
  };
  async function burnWebs(g, tiles, by) {
    const S = g.S, gone = new Set(tiles), L = S.units.filter(x => g.up(x) && gone.has(x.tile)); g.log('The fire runs through it.'); for (const z of S.zones) if (BURNS.includes(z.k)) z.tiles = z.tiles.filter(t => !gone.has(t)); g.fx.zones(S.zones);
    for (const t of tiles) if (!g.soil(t)) g.cover1(t, 'fire', 1, by); await g.showGround(); for (const x of L) { if (S.over) return; if (x.cond.web) { x.cond.web = x.cond.vines = x.cond.ensn = 0; await g.fx.pop(x, 'Free'); } if (!immune(x, 'fire')) await g.hurt(x, roll('2d4'), 'fire', { el: 1, quiet: 1, by }); }
  }
  async function blast(g, t, by) {
    const A = pool(g, t, 'gas').sort((a, b) => a - b), S = g.S, n = roll('3d6'); for (const x of A) g.cover1(x, null); await g.showGround(); g.log('The gas explodes.'); await g.fx.area(A, 'fire', t); for (const u of S.units) if (u.conc && u.conc.el === 'gas' && !Object.values(S.ground).some(s => s.k === 'gas' && s.by === u.id)) g.dropConc(u);
    for (const x of S.units.filter(x => g.up(x) && !x.safe && A.includes(x.tile))) { if (S.over) return; if (immune(x, 'fire')) continue; const ok = await g.save(x, 'dex', 13, 'the explosion'); await g.hurt(x, ok ? n >> 1 : n, 'fire', { el: 1, quiet: 1, by }); } if (!S.over) await g.struck(A, 'fire', n, by, t);
  }

  // ---------- new spells and flasks ----------
  const burst = (p, o) => ({ t: 'act', k: 'pow', p, aim: 'burst', free: 1, ...o });
  Object.assign(SPELLS, {
    grease: { n: 'Grease', lv: 1, d: 'Slick grease covers a 10 ft radius. Whoever stands there or walks in must pass a Dexterity save or fall. It burns.', make: () => burst('grease', { range: 12, rad: 1, save: 'dex', look: 'acid' }) },
    douse1: { n: 'Create water', lv: 1, d: 'Rain in a 15 ft radius. It puts out fire, leaves puddles, and soaks everyone: fire hurts them half as much, lightning half as much again, and cold can freeze them solid.', make: () => burst('rain', { range: 6, rad: 2, look: 'cold' }) },
    rime: { n: 'Rime burst', lv: 2, d: '3d6 cold in a 10 ft burst, half on a Constitution save. The ground turns to ice, and water freezes over.', make: () => ({ t: 'act', k: 'burst', range: 18, rad: 2, save: 'con', dmg: '3d6', up: '1d6', half: 1, dt: 'cold' }) },
    cloud: { n: 'Stinking cloud', lv: 3, d: 'Foul gas fills a 20 ft radius. Whoever starts a turn in it must pass a Constitution save or can only stagger. A flame sets it off: 3d6 fire.', make: () => burst('cloud', { range: 18, rad: 3, save: 'con', conc: 1, look: 'poison' }) },
    sleet: { n: 'Sleet storm', lv: 3, d: 'Freezing rain in a 25 ft radius. It puts out fire, soaks everyone, and covers the ground in ice.', make: () => burst('sleet', { range: 30, rad: 4, conc: 1, look: 'cold' }) }
  });
  for (const [k, L] of Object.entries({ wizard: ['rime', 'grease', 'cloud', 'sleet'], sorcerer: ['rime', 'cloud', 'sleet'], druid: ['douse1', 'rime', 'sleet'], cleric: ['douse1'], bard: ['cloud'], tinker: ['grease'] })) if (SPELLBOOK.LISTS[k]) SPELLBOOK.LISTS[k].push(...L);
  const FLASK = {
    fire: ['Fire flask', '2d6', 'dex', 'It sets grass, trees, webs and grease alight.'], cold: ['Frost flask', '2d6', 'con', 'It freezes water and leaves ice.'], acid: ['Acid flask', '2d6', 'dex', 'It eats metal armour and leaves a pool.'], lightning: ['Storm jar', '2d6', 'dex', 'The lightning runs through water.']
  };
  const flask = (n, e, cost, gem, d) => ({ n, slot: 'charm', tier: 1, for: OUTFIT.ITEMS.luck.for, cost, flask: e, v: { gem }, d });
  Object.assign(OUTFIT.ITEMS, { fireflask: flask('Satchel of fire flasks', 'fire', 180, '#ff7a1c', 'Throw two a battle: 2d6 fire in a 10 ft burst. It sets things alight.'), coldflask: flask('Satchel of frost flasks', 'cold', 180, '#8fdcff', 'Throw two a battle: 2d6 cold in a 10 ft burst. It freezes water.'), acidflask: flask('Satchel of acid flasks', 'acid', 180, '#b4e633', 'Throw two a battle: 2d6 acid in a 10 ft burst. It eats metal armour.'), stormjar: flask('Crate of storm jars', 'lightning', 220, '#8fb8ff', 'Break two a battle: 2d6 lightning in a 10 ft burst. It runs through water.') });
  const charms = OUTFIT.charms; OUTFIT.charms = (g, ...r) => { const L = charms(g, ...r); for (const i of Object.values(g)) { const f = i && OUTFIT.ITEMS[i] && OUTFIT.ITEMS[i].flask; if (f) { const [n, dmg, save, say] = FLASK[f]; L.push({ id: 'flask', n, t: 'act', k: 'pow', p: 'quake', aim: 'burst', range: 6, rad: 1, save, dc: 13, dmg, half: 1, dt: f, max: 2, d: `${dmg} ${f} in a 10 ft burst, half on a DC 13 save. ${say}` }); } } return L; };

  const inside = (g, A) => g.S.units.filter(x => g.up(x) && !x.safe && A.includes(x.tile)), keep = (g, u, a, k) => { g.hold(u, a.n, [], []); u.conc.el = k; };
  async function fall(g, u, L, dc, why) { for (const x of L) { if (g.S.over || x.cond.prone || def(x).fly) continue; if (g.wake) g.wake(x); if (!await g.save(x, 'dex', dc, why)) { x.cond.prone = 1; await g.fx.pop(x, 'Prone'); } } }
  const POW = {
    async grease(u, a, A) { const dc = def(u).dc; for (const t of A) if (!/water|ice/.test((this.soil(t) || {}).k) && !this.watery(t)) this.cover1(t, 'grease', 10, u, dc); await this.showGround(); await fall(this, u, inside(this, A), dc, a.n); },
    async rain(u, a, A) { for (const t of A) { const k = (this.soil(t) || {}).k; if (shallow(this, t)) { if (k && k !== 'ice') this.cover1(t, null); } else if (k !== 'ice') this.cover1(t, k === 'fire' ? 'steam' : 'water', k === 'fire' ? 2 : 4, u); } await this.showGround(); for (const x of inside(this, A)) { await soak(this, x); await this.fx.pop(x, 'Soaked'); } },
    async cloud(u, a, A) { keep(this, u, a, 'gas'); const lit = A.find(t => (this.soil(t) || {}).k === 'fire'); for (const t of A) this.cover1(t, 'gas', 10, u, def(u).dc); await this.showGround(); for (const x of this.areaFoes(u, A)) if (this.wake) this.wake(x); if (lit != null) await blast(this, lit, u); },
    async sleet(u, a, A) { keep(this, u, a, 'ice'); for (const t of A) this.cover1(t, 'ice', 10, u); await this.showGround(); const L = inside(this, A); for (const x of L) await soak(this, x); await fall(this, u, L, def(u).dc, a.n); }
  };
  wrap('power', async function (o, u, a, T, t, lv, over) { const f = POW[a.p]; if (!f) return o(u, a, T, t, lv, over); const A = this.burst(T, a.rad); u.cond.hidden = 0; this.log(`${u.name} casts ${a.n}.`); await this.fx.cast(u, a, T, 0); this.still = 1; try { await f.call(this, u, a, A.filter(i => !this.tiles[i].solid || (this.soil(i) || {}).k === 'fire')); } finally { this.still = 0; } if (!this.S.over) await this.fx.pop(u, a.n); });
  // An area may also be aimed where nobody stands, if it does something to the place.
  const apt = (g, a, A) => !/psychic|poison|necrotic|radiant/.test(a.dt) && A.some(t => { const k = (g.soil(t) || {}).k; return wood(g, t) || g.stuff && g.stuff(t) || a.dt === 'cold' && g.watery(t) || a.dt === 'fire' && (/grease|gas|ice/.test(k) || (g.S.zones || []).some(z => BURNS.includes(z.k) && z.tiles.includes(t))) || a.dt === 'lightning' && /grease|gas/.test(k) || a.dt === 'thunder' && /fire|gas|steam|ice/.test(k); });
  wrap('targets', function (o, u, a) {
    if (!(a.k === 'burst' && a.half || a.k === 'pow' && a.aim === 'burst' && (a.free || a.p === 'quake'))) return o(u, a); const L = a.free ? [] : o(u, a), S = new Set(L);
    return this.tiles.filter(T => S.has(T.id) || this.dist(u.tile, T.id) <= a.range && (a.free || apt(this, a, [T.id])) && this.cover(u.tile, T.id) < 9).map(T => T.id);
  });

  // ---------- words ----------
  // What the elements will add to an aimed spell, for the note beside the target.
  function omen(g, u, a, t, esc) {
    if (t == null || !a || !g.S) return ''; const A = ['cone', 'burst', 'line'].includes(a.aim || a.k) ? a.k === 'pow' ? g.zone(u, a, t) : g.area ? g.area(u, a, t) : a.k === 'cone' ? g.cone(u.tile, t) : g.burst(t, a.rad) : [t], known = x => x.side === 'hero' || !g.sight || x.seen, U = inside(g, A).filter(known), names = L => L.map(x => esc(x.name.split(' ')[0])).join(', '), k = x => (g.soil(x) || {}).k, out = [], dt = a.dt;
    if (/fire|lightning/.test(dt) && A.some(x => k(x) === 'gas')) { const B = pool(g, A.find(x => k(x) === 'gas'), 'gas'); out.push(`The gas will explode${inside(g, B).filter(known).length ? ' on ' + names(inside(g, B).filter(known)) : ''}.`); }
    const wet = U.filter(x => g.soaked(x) && (x.side !== u.side || A.length > 1)); if (dt === 'lightning') { const C = g.carried(A).filter(x => known(x) && !U.includes(x)); if (wet.length) out.push(`Wet, half as much again: ${names(wet)}.`); if (C.length) out.push(`The water carries half of it to ${names(C)}.`); }
    if (dt === 'fire' && wet.length) out.push(`Wet, only half: ${names(wet)}.`); if (dt === 'cold') { const F = wet.filter(x => !x.uses.iced); if (F.length) out.push(`Wet, may freeze solid: ${names(F)}.`); } const I = U.filter(x => x.cond.iced); if (I.length && /thunder|bludgeoning|force/.test(dt)) out.push(`The ice will shatter for 2d6 more: ${names(I)}.`);
    if (dt === 'fire' && A.some(x => k(x) === 'grease')) out.push('The grease will burn.'); return out.length ? ` <b style="color:var(--gold)">${out.join(' ')}</b>` : '';
  }
  const W = root.POWERS; if (W) {
    const marks = W.marks, note1 = W.note; W.marks = (u, S) => { const c = u.cond || {}; return [...marks(u, S), c.iced && 'Frozen solid', c.wet && 'Wet', c.etched && `Armour eaten away, −${c.etched}`]; };
    W.note = (g, u, a, t, esc) => { const N = note1(g, u, a, t, esc); return { ...N, text: N.text.replace('<b></b> in the area. ', '') + omen(g, u, a, t, esc) }; };
  }
  root.ELEMENTS = { omen, NAME };
})(typeof window === 'undefined' ? globalThis : window);
