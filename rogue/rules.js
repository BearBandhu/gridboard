// Gridboard rules engine. No drawing here: every visible thing goes through `fx`, so battles also run headless.
(function (root) {
  const { COMMON, FOES, BOARDS, START } = root.DATA; let W = 16, H = 19; // the size of the board in play
  const die = n => 1 + Math.floor((root.RND || Math.random)() * n); // RND: the shared dice of an online game (rogue/online.js)
  const parse = d => { const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(d); return [+m[1], +m[2], +(m[3] || 0)]; };
  const roll = (d, crit, gw) => { let [n, s, b] = parse(d), t = b; if (crit) n *= 2; while (n--) { let r = die(s); if (gw && r < 3) r = die(s); t += r; } return Math.max(0, t); }; // gw: ones and twos are rolled again
  const most = d => { const [n, s, b] = parse(d); return n * s + b; };
  const avg = d => { const [n, s, b] = parse(d); return n * (s + 1) / 2 + b; };
  const def = u => u.D || FOES[u.kind]; // heroes carry their own stat block
  const PHYS = ['slashing', 'piercing', 'bludgeoning'];
  const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  const NOFX = new Proxy({}, { get: () => async () => { } });
  const inert = u => u.cond.para || u.cond.sleep; // cannot act, react or dodge
  const HARM = ['atk', 'rays', 'save', 'missile', 'cone', 'burst', 'line', 'hex', 'bane', 'mark', 'turn']; // what ends Sanctuary and gives away a hidden hero
  const S1 = (S, u, t) => S.units.find(x => x.side === u.side && x.D && x.dead && x.tile === t); // the fallen hero on a hex
  const cap = s => s[0].toUpperCase() + s.slice(1);

  class Game {
    constructor(fx) { this.fx = fx || NOFX; }
    // ---------- setup ----------
    load(bi) {
      this.board = BOARDS[bi]; this.rooms = {}; this.tiles = []; this.at = {}; H = this.board.map.length; W = this.board.map[0].length;
      this.board.map.forEach((row, r) => row.forEach((c, i) => {
        const q = i - (r - (r & 1)) / 2, t = { id: r * W + i, row: r, col: i, q, r, h: +c[0], c: c[1], x: Math.sqrt(3) * (q + r / 2 - (W - .5) / 2), z: 1.5 * (r - (H - 1) / 2) };
        if ('HWF'.includes(t.c)) { t.m = t.c; t.c = t.c === 'F' ? 'o' : 'T'; } t.solid = 'LTo'.includes(t.c); t.slow = '~^'.includes(t.c);
        this.tiles.push(t); this.at[q + ',' + r] = t.id;
      }));
    }
    // Seals or opens the hex the chest stands on.
    chest() { if (!this.S.chest) return; const [r, c] = this.board.chest.at, t = this.tiles[r * W + c]; t.solid = true; t.chest = 1; this.box = t.id; }
    // The small chests of a big place, besides the one above. o: opened.
    crates() { for (const b of this.S.boxes || []) { const t = this.tiles[b.t]; t.solid = true; t.chest = 1; } }
    boxNear(u) { const b = (this.S.boxes || []).find(b => !b.o && this.dist(b.t, u.tile) === 1); return b ? b.t : this.S.chest === 1 && this.dist(u.tile, this.box) === 1 ? this.box : null; }
    // M: {party: [stat blocks], recruit: stat block or null, pots, chest, power}. Also, for what happened on the road: sore: heroes who start hurt, bless, calm: nobody has noticed you, skip: foes who stayed away,
    // allies: [{kind, name, key: must survive}]. Road battles bring their own foes, starts, grit (how much tougher than usual) and goal: {type, by}.
    // Goals. hold: last until the end of round `by`. reach: get every standing hero onto the far edge. leader: bring down one foe. guard: keep an ally alive. runner: stop one foe leaving. all: win.
    start(bi, M) {
      this.S = null; this.load(bi); const units = [];
      const mk = (kind, side, r, c, n, D) => {
        const d = D || FOES[kind], u = { id: units.length, kind, side, name: n || d.name, hp: d.hp, max: d.hp, tile: r * W + c, slots: d.slots ? [...d.slots] : null, uses: {}, cond: {}, res: { act: 0, bon: 0, move: 0, react: 1 }, t: {}, fails: 0, wins: 0, dead: false, breath: !!d.breath };
        if (D) u.D = D; units.push(u); return u;
      };
      M.party.forEach((D, i) => { const u = mk(D.kind, 'hero', ...(M.starts || this.board.start || START)[i], D.name, D); if ((M.sore || []).includes(D.kind)) u.hp = Math.ceil(u.max * .75); if (M.bless) u.cond.bless = 1; const st = M.state && M.state[D.kind]; if (st) { u.hp = Math.max(1, Math.min(u.max, st.hp)); if (u.slots) u.slots = u.slots.map((n, i) => Math.min(n, st.slots[i] ?? n)); } }); // state: health and spell slots carried from one battle of an adventure to the next
      const Q = M.foes ? null : this.board.quest; let q = null;
      if (Q && M.recruit) { const u = mk(M.recruit.kind, 'hero', ...Q.at, M.recruit.name, M.recruit); q = { type: Q.type, u: u.id, by: Q.by || 0, key: null, state: 'open' }; if (Q.type !== 'guard') u.bound = 1; }
      let foes = M.foes || this.board.foes.filter(f => (f[3] || 0) <= M.power); const count = {}, seen = {};
      if (M.skip) { const weak = foes.slice().sort((a, b) => FOES[a[0]].xp - FOES[b[0]].xp).slice(0, Math.min(M.skip, foes.length - 1)); foes = foes.filter(f => !weak.includes(f)); }
      foes.forEach(f => count[f[0]] = (count[f[0]] || 0) + 1);
      foes.forEach(([k, r, c, , calm, name, boss, den]) => { seen[k] = (seen[k] || 0) + 1; const u = mk(k, 'foe', r, c, name || FOES[k].name + (count[k] > 1 ? ' ' + seen[k] : '')); if (den != null) u.den = den; if (FOES[k].king) { u.legend = 2; if (M.soft) u.soft = 1; } if (calm) u.wait = 1; if (calm || M.calm && M.wary == null) u.calm = 1; if (M.grit && !FOES[k].king) u.hp = u.max = Math.max(1, Math.round(u.max * M.grit)); if (boss) { u.boss = 1; if (M.tough) u.hp = u.max = Math.round(u.max * M.tough); if (M.goal.type === 'runner') u.hp = u.max = Math.round(u.max * Math.min(1.7, Math.max(1, 2.6 / (M.grit || 1)))); } });
      for (const a of M.allies || []) { const at = this.reach({ tile: units[0].tile, side: 'hero', kind: 'guard' }, 99, { ghost: 1, free: 1 }), t = Object.keys(at).filter(k => !this.tiles[k].solid && !units.some(u => u.tile === +k)).sort((x, y) => at[x].cost - at[y].cost)[a.key ? 0 : 1], u = mk(a.kind, 'hero', this.tiles[t].row, this.tiles[t].col, a.name); u.npc = 1; if (a.tough) u.hp = u.max = Math.round(u.max * a.tough); if (a.key) u.key2 = 1; }
      if (q && Q.key) { const at = Q.at[0] * W + Q.at[1], k = units.filter(u => u.side === 'foe' && !FOES[u.kind].big).sort((a, b) => this.dist(a.tile, at) - this.dist(b.tile, at))[0]; if (k) { k.key = 1; q.key = k.id; } }
      units.forEach(u => { u.ini = die(20) + def(u).init; });
      const order = units.slice().sort((a, b) => b.ini - a.ini || def(b).init - def(a).init || (a.side === 'hero' ? -1 : 1)).map(u => u.id);
      this.S = { zones: [], bi, plan: this.board.plan, units, order, i: -1, round: 1, over: null, log: [], down: 0, q, pots: M.pots, chest: M.chest ? 1 : 0 }; if (M.belts) this.S.belts = { ...M.belts }; this.chest();
      if (M.goal) this.S.g = { ...M.goal, u: (units.find(u => u.boss || u.key2) || {}).id ?? null, state: 'open' }; if (M.road) this.S.road = M.road; if (M.run) this.S.run = M.run;
      if (M.traps) { this.S.traps = M.traps; this.S.sprung = 0; } if (M.boxes) this.S.boxes = M.boxes; if (M.quiet) this.S.quiet = 1; if (M.grit) this.S.grit = M.grit; this.crates(); if (root.STEALTH) root.STEALTH.set(this, M);
    }
    resume(S) { root.DATA.use(S.bi, S.plan); this.load(S.bi); this.S = S; S.zones = S.zones || []; this.chest(); this.crates(); }
    get cur() { return this.S.units[this.S.order[this.S.i]]; }
    log(t) { this.S.log.push(t); if (this.S.log.length > 80) this.S.log.shift(); this.fx.log(t); }
    // ---------- geometry ----------
    dist(a, b) { const A = this.tiles[a], B = this.tiles[b], q = A.q - B.q, r = A.r - B.r; return (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2; }
    // The far edge of a road board.
    edge(t) { return this.tiles[t].row === 0 && !this.tiles[t].solid; }
    near(t) { const T = this.tiles[t]; return DIRS.map(d => this.at[(T.q + d[0]) + ',' + (T.r + d[1])]).filter(x => x !== undefined); }
    who(t, not) { return (this.S ? this.S.units : []).find(u => u.tile === t && !u.dead && u !== not); }
    up(u) { return !u.dead && u.hp > 0 && !u.bound; }
    foesOf(u) { return this.S.units.filter(x => x.side !== u.side && this.up(x)); }
    // What a hero knows of: with line of sight on (sight.js), only foes in view can be aimed at, and the others bar no path until somebody meets them.
    spied(u) { const F = this.foesOf(u); return this.sight && u.side === 'hero' && !u.npc ? F.filter(x => x.seen) : F; }
    areaSpied(u, A) { return this.spied(u).filter(x => A.includes(x.tile)); }
    bars(t, u) { const w = this.who(t, u); return w && this.sight && u.side === 'hero' && !u.npc && w.side === 'foe' && !w.seen ? undefined : w; }
    ray(a, b, e, skip) {
      const A = this.tiles[a], B = this.tiles[b], n = this.dist(a, b); let cover = 0;
      for (let i = 1; i < n; i++) {
        const f = i / n, q = A.q + e + (B.q - A.q) * f, r = A.r + e * .7 + (B.r - A.r) * f, s = -q - r;
        let rq = Math.round(q), rr = Math.round(r), rs = Math.round(s); const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
        if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
        const id = this.at[rq + ',' + rr]; if (id === undefined || id === a || id === b) continue;
        const T = this.tiles[id], top = Math.max(A.h, B.h);
        if (T.c === 'T' && T.h + 2 > top) return 9;
        if (T.h > top + 1) return 9;
        const w = this.who(id);
        if (T.h > top || (T.c === 'o' && T.h >= top) || (w && w !== skip && w.hp > 0)) cover = 2;
      }
      return cover;
    }
    // 0 clear, 2 half cover, 9 blocked
    cover(a, b, skip) { return Math.min(this.ray(a, b, 1e-3, skip), this.ray(a, b, -1e-3, skip)); }
    reach(u, budget, o = {}) {
      const d = def(u), known = u.side === 'hero' && !d.fly ? this.traps(1).map(t => t.t) : [], mire = new Set((this.S && this.S.zones || []).filter(z => !z.light).flatMap(z => z.tiles)), out = { [u.tile]: { cost: 0, prev: null } }, open = [u.tile];
      while (open.length) {
        open.sort((a, b) => out[a].cost - out[b].cost); const c = open.shift();
        for (const [n, far] of this.ways(c, u)) {
          const T = this.tiles[n], F = this.tiles[c], w = this.bars(n, u); let k = 1; if (known.includes(n)) continue;
          if (far) { if (w && w.hp > 0) continue; k = far; } // a jump (ground.js)
          else if (d.fly) { if (w && w.side !== u.side && w.hp > 0) continue; }
          else {
            if (T.solid || Math.abs(T.h - F.h) > 1) continue;
            if (w && w.hp > 0 && w.side !== u.side && !o.ghost) continue;
            if ((T.slow && !(d.swim && T.c === '~') || mire.has(n)) && !d.climb && !d.stride) k++; if (T.h > F.h && !d.climb && !d.scale) k++; if (w && k < 2) k++;
          }
          const cost = out[c].cost + k; if (cost > budget || (out[n] && out[n].cost <= cost)) continue;
          out[n] = { cost, prev: c }; if (!open.includes(n)) open.push(n);
        }
      }
      for (const k in out) out[k].stop = +k === u.tile || (!this.tiles[k].solid && !this.bars(+k, u));
      return out;
    }
    // ---------- traps ----------
    // Traps that can still go off. seen: only those the party has found. A hero's path goes round those; foes do not know about any of them.
    traps(seen) { return (this.S && this.S.traps || []).filter(t => !t.done && (!seen || t.seen)); }
    trapNear(u) { return this.traps(1).find(t => this.dist(t.t, u.tile) === 1) || null; }
    keen(u) { return def(u).pp + ({ rogue: 5, ranger: 2 }[u.kind] || 0); }
    // A hero notices what is close enough and badly enough hidden. extra: a roll, when they search on purpose.
    async spot(u, extra = 0) { const L = this.traps().filter(t => !t.seen && this.dist(t.t, u.tile) <= (extra ? 6 : 3) && this.cover(u.tile, t.t) < 9 && this.keen(u) + extra >= t.dc); for (const t of L) t.seen = 1; if (L.length) { this.log(`${u.name} spots ${L.length > 1 ? L.length + ' traps' : 'a trap: ' + root.RAIDS.TRAPS[L[0].k].n.toLowerCase()}.`); this.fx.traps(this.S.traps); await this.fx.pop(u, L.length > 1 ? 'Traps!' : 'Trap!'); } return L; }
    // Whoever steps, falls or is thrown onto a trap sets it off, whichever side they are on. Returns true if it went off.
    async tread(u) { const t = this.traps().find(t => t.t === u.tile); if (!t || !this.up(u) || def(u).fly || t.k === 'bell' && u.side === 'foe') return false; await this.spring(t, u); return true; }
    async spring(t, u) {
      const K = root.RAIDS.TRAPS[t.k]; t.done = t.seen = 1; if (u.side === 'foe') this.S.sprung++; this.log(`${u.name} sets off a trap: ${K.n.toLowerCase()}.`); await this.fx.trap(t, K, this.S.traps);
      if (K.bell) { let n = 0; for (const f of this.S.units) if (f.calm && !f.dead && (f.den == null || Math.abs(f.den - t.den) <= 1)) { f.calm = 0; n++; this.fx.pop(f, 'Alert'); } this.log(n ? 'The bell wakes the place.' : 'The bell rings, and nobody comes.'); return; }
      const A = K.area ? this.burst(t.t, K.area) : [t.t], n = K.dt ? roll(t.dmg) : 0;
      for (const x of this.S.units.filter(x => !x.dead && !x.bound && A.includes(x.tile))) { if (this.S.over) return; const ok = await this.save(x, K.save, t.sdc, 'the trap'); if (n) await this.hurt(x, ok ? n >> 1 : n, K.dt); if (ok || !this.up(x)) continue; if (K.prone && !x.cond.prone) { x.cond.prone = 1; await this.fx.pop(x, 'Prone'); } if (K.web) { x.cond.web = 1; x.cond.wdc = 12; x.res.move = 0; await this.fx.pop(x, 'Netted'); } if (K.push && x.tile !== t.t) await this.shove(x, t.t, K.push); }
    }
    // The hexes beside one, and with their cost those a foe may jump to.
    ways(c, u) { const L = this.near(c).map(n => [n, 0]); return this.hops ? L.concat(this.hops(c, u)) : L; }
    path(R, t) { const p = []; for (let c = t; c != null; c = R[c].prev) p.unshift(+c); return p; }
    // Foes that would get an opportunity attack along a path.
    threats(u, path) {
      if (u.cond.dis) return []; const out = [];
      for (let i = 1; i < path.length; i++) for (const f of this.foesOf(u)) if (!out.includes(f) && f.res.react && !inert(f) && !u.cond.hidden && this.dist(f.tile, path[i - 1]) === 1 && this.dist(f.tile, path[i]) > 1) out.push(f);
      return out;
    }
    cone(from, to, len = 3) {
      const A = this.tiles[from], B = this.tiles[to]; let best = null, ba = 9; const ang = (p, q) => Math.atan2(q.z - p.z, q.x - p.x), gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      for (let i = 0; i < 6; i++) { const g = gap(ang(A, B), i * Math.PI / 3); if (g < ba) { ba = g; best = i * Math.PI / 3; } }
      return this.tiles.filter(T => T.id !== from && this.dist(from, T.id) <= len && gap(ang(A, T), best) < Math.PI / 6 + .01 && this.cover(from, T.id) < 9).map(T => T.id);
    }
    burst(c, r) { return this.tiles.filter(T => this.dist(c, T.id) <= r && this.cover(c, T.id) < 9).map(T => T.id); }
    // The hexes a bolt crosses, from one hex on through another, until something solid stops it.
    line(from, to, len) {
      const A = this.tiles[from], B = this.tiles[to], n = this.dist(from, to), out = []; if (!n) return out;
      for (let i = 1; i <= len; i++) { const f = i / n, q = A.q + 1e-3 + (B.q - A.q) * f, r = A.r + 7e-4 + (B.r - A.r) * f, s = -q - r; let rq = Math.round(q), rr = Math.round(r), rs = Math.round(s); const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s); if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs; const id = this.at[rq + ',' + rr]; if (id === undefined) break; if (id === from) continue; if (this.cover(from, id) >= 9) break; out.push(id); }
      return out;
    }
    area(u, a, t) { return a.k === 'cone' ? this.cone(u.tile, t) : a.k === 'line' ? this.line(u.tile, t, a.range) : this.burst(t, a.rad); }
    // ---------- odds ----------
    ac(u) { const c = u.cond; return Math.max(def(u).ac, c.bark ? 16 : 0) + (c.shield ? 5 : 0) + (c.faith ? 2 : 0) + (c.haste ? 2 : 0) - (c.slow ? 2 : 0); }
    atkInfo(a, t, w, from = a.tile) {
      const adv = [], dis = [], d = this.dist(from, t.tile), D = def(a), cv = this.cover(from, t.tile);
      if (a.cond.hidden) adv.push('hidden'); if (t.cond.para) adv.push('paralysed'); if (t.cond.sleep) adv.push('asleep'); if (t.cond.blind) adv.push('blinded target'); if (w.shock && def(t).metal) adv.push('metal armour'); if (t.cond.web) adv.push('webbed target'); if (t.cond.guided) adv.push('guiding bolt');
      if (t.hp <= 0) adv.push('helpless'); if (a.cond.reck && w.melee) adv.push('reckless'); if (t.cond.reck) adv.push('reckless target');
      if (t.cond.prone) (d <= 1 ? adv : dis).push('prone target');
      if (D.pack && this.S.units.some(x => x !== a && x.side === a.side && this.up(x) && this.dist(x.tile, t.tile) === 1)) adv.push('pack tactics');
      if (a.cond.web) dis.push('webbed'); if (a.cond.prone) dis.push('prone'); if (t.cond.dodge && !inert(t) && !t.cond.web) dis.push('dodging'); if (a.cond.blind) dis.push('blinded'); if (t.cond.blur) dis.push('blurred target'); if (D.undead && a.cond.chill === t.id + 1) dis.push('chill touch'); if (t.cond.hidden) dis.push('target hidden');
      if (!w.melee) { if (this.foesOf(a).some(f => this.dist(f.tile, from) === 1 && !inert(f))) dis.push('foe beside you'); if (d > w.range) dis.push('long range'); }
      if (this.lean) this.lean(a, t, w, d, adv, dis);
      const m = (adv.length ? 1 : 0) - (dis.length ? 1 : 0), ac = this.ac(t) + (cv === 2 && !(D.nohalf && !w.wpn) ? 2 : 0), c20 = D.crit || 20;
      let p = 0; const bl = a.cond.bless ? a.cond.bane ? [0] : [1, 2, 3, 4] : a.cond.bane ? [-1, -2, -3, -4] : [0];
      for (const b of bl) { let q = 0; for (let r = 2; r <= 20; r++) if (r >= c20 || r + w.hit + b >= ac) q++; if (D.lucky) q += q / 20; q /= 20; p += (m > 0 ? 1 - (1 - q) ** 2 : m < 0 ? q * q : q) / bl.length; }
      return { adv, dis, m, ac, cover: cv, pct: p, d };
    }
    can(w, d) { return w.melee ? d <= 1 : d <= (w.long || w.range); }
    sneaks(a, t, w, I) { return def(a).sneak && w.fin && !a.t.sneak && I.m >= 0 && (I.m > 0 || this.S.units.some(x => x !== a && x.side === a.side && this.up(x) && this.dist(x.tile, t.tile) === 1)); }
    saveMod(u, ab) { const d = def(u); return ((d.sv && d.sv[ab]) ?? d.mod[ab] ?? 0) - (ab === 'dex' && u.cond.slow ? 2 : 0); }
    // Advantage or disadvantage on a save: 1, 0 or -1.
    saveLean(u, ab, why) { const c = u.cond; return ab === 'dex' ? +!!(c.dodge || c.haste || def(u).wary) - +!!c.web : ab === 'str' && c.rage || ab === 'wis' && c.hope ? 1 : 0; }
    savePct(u, ab, dc, cv) { if (inert(u) && (ab === 'dex' || ab === 'str')) return 0; const m = this.saveLean(u, ab), f = Math.min(1, Math.max(0, (21 - dc + this.saveMod(u, ab) + (cv || 0)) / 20)); return m < 0 ? f * f : m > 0 ? 1 - (1 - f) ** 2 : f; }
    // ---------- resolution ----------
    async d20(u, label, mod, m, dc, vs, o = {}) {
      const L = def(u).lucky, one = () => { let r = die(20); if (r === 1 && L) r = die(20); return r; };
      const rolls = m ? [one(), one()] : [one()], pick = m > 0 ? Math.max(...rolls) : m < 0 ? Math.min(...rolls) : rolls[0], b = o.raw ? 0 : (u.cond.bless ? die(4) : 0) - (u.cond.bane ? die(4) : 0), total = pick + mod + b;
      const R = { u, label, rolls, pick, mod, bless: b, total, dc, vs, m, ok: total >= dc };
      if (o.attack) { R.crit = pick >= (def(u).crit || 20); if (pick === 1) R.ok = false; if (R.crit) R.ok = true; }
      if (o.before) await o.before(R); await this.fx.roll(R); return R;
    }
    async save(u, ab, dc, why, cv) {
      if (inert(u) && (ab === 'dex' || ab === 'str')) { this.log(`${u.name} is helpless and fails the save.`); return false; }
      const m = this.saveLean(u, ab, why);
      const R = await this.d20(u, `${u.name}: ${ab.toUpperCase()} save`, this.saveMod(u, ab) + (cv || 0), m, dc, 'DC'); this.log(`${u.name} ${R.ok ? 'saves' : 'fails'} against ${why} (${R.total} vs DC ${dc}).`); if (!R.ok && u.legend > 0 && !u.calm) { u.legend--; this.log(`${u.name} shrugs it off.`); await this.fx.pop(u, 'Shrugs it off'); return true; } return R.ok;
    }
    // One attack, and what others do about it: a Giant Killer strikes back at a large foe beside them.
    async attack(a, t, w) {
      const hit = await this.strike(a, t, w), D = def(t);
      if (D.giant && def(a).big && t.res.react && this.up(t) && !inert(t) && this.up(a) && this.dist(a.tile, t.tile) === 1 && !this.S.over) { t.res.react = 0; await this.fx.pop(t, 'Giant killer'); await this.strike(t, a, D.acts.find(x => x.melee && x.wpn && x.t === 'act')); }
      return hit;
    }
    async strike(a, t, w) {
      a.cond.sanct = 0; if (t.cond.sanct && a.side !== t.side && !await this.save(a, 'wis', t.cond.sanct, 'Sanctuary')) { await this.fx.pop(a, 'Turned aside'); return false; }
      const I = this.atkInfo(a, t, w), P = I.dis.length || t.hp <= 0 ? null : this.S.units.find(x => x !== t && x.side === t.side && x.side !== a.side && def(x).protect && x.res.react && this.up(x) && !inert(x) && this.dist(x.tile, t.tile) === 1);
      if (P) { P.res.react = 0; I.dis.push('protected'); I.m--; await this.fx.pop(P, 'Protection'); this.log(`${P.name} shields ${t.name}.`); } this.wake(t); await this.fx.swing(a, t, w);
      a.cond.hidden = 0; const g = t.cond.guided; if (g) t.cond.guided = 0;
      const R = await this.d20(a, `${a.name}: ${w.n}`, w.hit, I.m, I.ac, 'AC', { attack: 1 });
      if (R.ok && !R.crit && def(t).shield && t.res.react && t.hp > 0 && !inert(t) && R.total < I.ac + 5 && t.slots.some(n => n) && !t.cond.shield) {
        const sl = t.slots.findIndex(n => n);
        if (await this.fx.ask(t, `${a.name} hits with ${R.total}. Cast Shield?`, `+5 armour class turns this hit into a miss. Uses a level ${sl + 1} slot.`)) { t.slots[sl]--; t.res.react = 0; t.cond.shield = 1; R.ok = false; this.log(`${t.name} casts Shield.`); await this.fx.pop(t, 'Shield'); }
      }
      if (!R.ok) { this.log(`${a.name} misses ${t.name} with ${w.n} (${R.total} vs AC ${I.ac}).`); await this.fx.miss(a, t, w); return false; }
      const crit = R.crit || (I.d <= 1 && (inert(t) || t.hp <= 0)); let dmg = roll(w.dmg, crit, w.gw), note = '';
      if (this.sneaks(a, t, w, I)) { a.t.sneak = 1; dmg += roll(def(a).sneak, crit); note = ' with Sneak Attack'; }
      if (a.cond.rage && w.rage) dmg += w.rage; if (this.more) { const M = this.more(a, t, w, crit); dmg += M.n; note += M.note; } if (w.wpn && a.mark === t.id) dmg += roll('1d6', crit); if (w.wpn && def(a).slayer && !a.t.slayer && t.hp < t.max && t.hp > 0) { a.t.slayer = 1; dmg += roll(def(a).slayer, crit); note += ' and Colossus Slayer'; }
      if (def(t).uncanny && t.res.react && !inert(t) && t.hp > 0) { t.res.react = 0; dmg >>= 1; note += ', halved by Uncanny Dodge'; await this.fx.pop(t, 'Uncanny dodge'); }
      this.log(`${a.name} ${crit ? 'critically hits' : 'hits'} ${t.name} with ${w.n}${note}.`);
      await this.hurt(t, dmg, w.dt, { crit, by: a });
      if (w.extra && !t.dead) await this.hurt(t, roll(w.extra, crit), w.xdt, { crit, by: a });
      if (w.holy && !t.dead && def(t).undead) await this.hurt(t, roll(w.holy, crit), 'radiant', { crit, by: a });
      if (this.onHit) await this.onHit(a, t, w, crit);
      if (this.up(t)) { if (w.frost) { t.cond.frost = 1; await this.fx.pop(t, 'Slowed'); } if (w.shock) t.res.react = 0; if (w.chill) { t.cond.chill = a.id + 1; t.cond.cby = [a.id, this.S.round]; } }
      if (w.guide && this.up(t)) { t.cond.guided = 1; t.cond.gby = [a.id, this.S.round]; }
      if (this.up(t)) {
        if (w.venom) { const ok = await this.save(t, 'con', w.venom, 'venom'), v = roll('2d8'); await this.hurt(t, ok ? v >> 1 : v, 'poison', { by: a, venom: 1 }); }
        if (w.prone && !t.cond.prone && this.up(t) && !await this.save(t, 'str', w.prone, 'being knocked down')) { t.cond.prone = 1; await this.fx.pop(t, 'Prone'); this.log(`${t.name} is knocked prone.`); }
        if (w.para && !def(t).elf && !t.cond.para && !await this.save(t, 'con', w.para, 'paralysis')) { t.cond.para = w.para; t.cond.pab = 0; this.dropConc(t); await this.fx.pop(t, 'Paralysed'); this.log(`${t.name} is paralysed.`); }
        if (w.stun && !t.cond.stun && !await this.save(t, 'int', w.stun, 'losing the thread')) await this.daze(t, a);
        if (w.ignite && !t.cond.fire) { t.cond.fire = 1; await this.fx.pop(t, 'On fire'); this.log(`${t.name} catches fire.`); }
      }
      return true;
    }
    dropConc(u) {
      const k = u.conc; if (!k) return; u.conc = null; u.mark = null;
      for (const i of k.ids || []) { const x = this.S.units[i]; for (const c of k.c || ['bless']) { if (c === 'haste' && x.cond.haste) x.cond.tired = 1; x.cond[c] = 0; } }
      if (k.zone) { this.S.zones = this.S.zones.filter(z => z.by !== u.id); for (const x of this.S.units) if (x.cond.web === u.id + 2) x.cond.web = 0; this.fx.zones(this.S.zones); }
      this.log(`${u.name} is no longer concentrating on ${k.n}.`);
    }
    // Starts concentrating on something, which ends whatever came before. c: the conditions it keeps up on units ids.
    hold(u, n, c, ids, zone) { this.dropConc(u); u.conc = { n, c, ids, ...(zone ? { zone: 1 } : {}) }; }
    zoneAt(k, t) { return (this.S.zones || []).find(z => z.k === k && z.tiles.includes(t)); }
    // Webs catch whoever enters them or starts a turn there.
    async snare(u) { const z = this.zoneAt('web', u.tile), d = def(u); if (!z || u.cond.web || d.climb || !this.up(u)) return; if (!await this.save(u, 'dex', z.dc, 'the web')) { u.cond.web = z.by + 2; u.cond.wdc = z.dc; u.res.move = 0; await this.fx.pop(u, 'Webbed'); } }
    // Spirit bulwarks near a foe: the hero they circle, or nothing.
    haunt(u, t = u.tile) { return this.S.units.find(h => h.cond.guard && h.side !== u.side && this.up(h) && this.dist(h.tile, t) <= 3); }
    async spirits(u) { const h = this.haunt(u); if (!h || u.t.guard) return; u.t.guard = 1; const [dc, dmg] = h.cond.guard, n = roll(dmg); await this.fx.pop(u, 'Spirits'); const ok = await this.save(u, 'wis', dc, 'the spirits'); await this.hurt(u, ok ? n >> 1 : n, 'radiant', { by: h }); }
    // Throws a unit back, away from a hex, as far as there is room.
    async shove(t, from, n) { while (n-- > 0 && this.up(t)) { const F = this.tiles[t.tile], to = this.near(t.tile).filter(x => { const T = this.tiles[x]; return !T.solid && !this.who(x) && T.h <= F.h && this.dist(x, from) > this.dist(t.tile, from); }).sort((x, y) => { const O = this.tiles[from], g = i => { const T = this.tiles[i]; return Math.abs((T.x - O.x) * (F.z - O.z) - (T.z - O.z) * (F.x - O.x)); }; return g(x) - g(y); })[0]; if (to === undefined) return; const f = t.tile; t.tile = to; await this.fx.step(t, f, to); await this.snare(t); if (await this.tread(t)) return; } }
    // Healing dice. Beacon of Hope makes them all come up full.
    cureRoll(t, d) { return t.cond.hope ? most(d) : roll(d); }
    // Rouses a foe that was not yet aware of the party, and any others close to it.
    wake(u) { if (!u.calm) return; for (const f of this.S.units) if (f.calm && this.dist(f.tile, u.tile) <= 5 && (f.den == null || f.den === u.den)) { f.calm = 0; if (!f.dead) this.fx.pop(f, 'Alert'); } }
    async hurt(t, n, dt, o = {}) {
      if (t.dead) return; const D = def(t);
      if (D.imm && D.imm.includes(dt)) { await this.fx.pop(t, 'Immune'); return; }
      if (D.vul && D.vul.includes(dt)) n *= 2; if (D.phys && PHYS.includes(dt) || D.res && D.res.includes(dt) || t.cond.rage && PHYS.includes(dt)) n >>= 1; this.wake(t);
      if (n > 0) { t.cond.turn = 0; if (t.cond.sleep) { t.cond.sleep = 0; await this.fx.pop(t, 'Awake'); } } if (t.temp > 0 && t.hp > 0) { const s = Math.min(t.temp, n); t.temp -= s; n -= s; if (s) this.log(`${t.name}'s ward takes ${s}.`); }
      if (t.hp <= 0) { t.fails += o.crit ? 2 : 1; await this.fx.dmg(t, n, dt, o.crit); if (t.fails >= 3) await this.die(t); return; }
      if (t.was && n >= t.hp) { n -= t.hp; await this.unshape(t); if (n < 1) { if (t.conc && !await this.save(t, 'con', 10, 'losing ' + t.conc.n)) this.dropConc(t); return; } } // the beast falls away, and what is left strikes the druid
      const over = n - t.hp; t.hp = Math.max(0, t.hp - n); await this.fx.dmg(t, n, dt, o.crit); this.log(`${t.name} takes ${n} ${dt} damage.`);
      if (t.hp > 0 && D.half && !t.uses.half && t.hp <= t.max / 2) await this.turnabout(t); if (t.hp > 0) { if (t.conc && !await this.save(t, 'con', Math.max(10, n >> 1), 'losing ' + t.conc.n)) this.dropConc(t); return; }
      if (D.fort && dt !== 'radiant' && !o.crit && await this.save(t, 'con', 5 + n, 'destruction')) { t.hp = 1; await this.fx.pop(t, 'Still standing'); return; }
      if (D.relent && !t.uses.relent && over < t.max) { t.uses.relent = 1; t.hp = 1; this.log(`${t.name} refuses to fall.`); await this.fx.pop(t, 'Relentless'); return; }
      if (t.side === 'foe' || t.npc || over >= t.max) return this.die(t);
      this.dropConc(t); t.fails = t.wins = 0; t.stable = !!(o.venom || D.closed); const kept = {}; for (const c of ['bless', 'spirit', 'faith', 'bark', 'haste', 'hope', 'stride', 'tired', 'blind', 'bby']) if (t.cond[c]) kept[c] = t.cond[c]; t.cond = kept; this.S.down++; t.fell = 1; this.log(`${t.name} is down.`); await this.fx.down(t);
      await this.slip(); this.check();
    }
    // The great foes. half: what changes once they are down to half. call: who comes to help, and how often.
    async turnabout(t) { const H = def(t).half; t.uses.half = 1; this.log(H.say); if (H.rage) t.cond.rage = 1; if (H.breath) t.breath = true; await this.fx.pop(t, H.n); if (H.mend) await this.mend(t, Math.round(t.max * H.mend)); if (H.call) await this.summon(t, H.call); }
    // A blow to the mind: the next turn is lost. Someone who fights alone keeps the turn, and only aims badly.
    async daze(t, by) { if (!this.up(t) || t.cond.stun) return; if (by && by.soft || t.side === 'hero' && this.S.units.filter(x => x.side === 'hero' && !x.npc).length === 1) { t.cond.mocked = 1; await this.fx.pop(t, 'Reeling'); this.log(`${t.name} is reeling: disadvantage on the next attack.`); return; } t.cond.stun = 1; this.dropConc(t); await this.fx.pop(t, 'Stunned'); this.log(`${t.name} is stunned, and will lose a turn.`); }
    async rally(u) { const C = def(u).call; if (!C || this.S.round < 2) return; if (u.uses.call && this.S.round - u.uses.call < C.every) return; u.uses.call = this.S.round; await this.summon(u, C.n - (u.soft ? 1 : 0)); }
    async summon(u, n) {
      const C = def(u).call, live = this.S.units.filter(x => x.called && !x.dead).length; n = Math.min(n, C.max - (u.soft ? 1 : 0) - live); if (n < 1) return; const R = this.reach({ tile: u.tile, side: 'foe', kind: 'guard' }, 7, { ghost: 1 }), L = Object.keys(R).map(Number).filter(t => R[t].stop && R[t].cost >= 2 && !this.foesOf(u).some(h => this.dist(h.tile, t) < 2)).sort((a, b) => R[a].cost - R[b].cost); if (!L.length) return; this.log(C.say); await this.fx.pop(u, C.w);
      for (; n > 0 && L.length; n--) { const k = C.kinds[die(C.kinds.length) - 1], d = FOES[k], x = { id: this.S.units.length, kind: k, side: 'foe', name: d.name, hp: d.hp, max: d.hp, tile: L.splice(Math.min(L.length - 1, die(4) - 1), 1)[0], slots: null, uses: {}, cond: {}, res: { act: 0, bon: 0, move: 0, react: 1 }, t: {}, fails: 0, wins: 0, dead: false, breath: false, called: 1, ini: 0 }; if (this.S.grit) x.hp = x.max = Math.max(1, Math.round(x.max * this.S.grit)); this.S.units.push(x); this.S.order.push(x.id); await this.fx.spawn(x); }
    }
    async die(t) {
      t.dead = true; t.hp = 0; this.dropConc(t); this.log(`${t.name} ${t.side === 'foe' ? 'is defeated' : 'has died'}.`); await this.fx.die(t); if (t.side === 'hero' && !t.npc) await this.slip(); const g = this.S.g; if (g && g.u === t.id && g.state === 'open') g.state = g.type === 'guard' ? 'fail' : 'done';
      if (t.key && this.S.q.state === 'open') { this.S.q.got = 1; this.log('The cage key drops to the floor.'); await this.fx.pop(t, 'Key found'); }
      if (def(t).burst) { const A = this.burst(t.tile, 2); this.log(`${t.name} explodes.`); await this.fx.area(A, 'fire', t.tile); const n = roll('2d6'); for (const u of this.S.units.filter(u => !u.dead && u !== t && A.includes(u.tile))) { if (def(u).imm && def(u).imm.includes('fire')) continue; const ok = await this.save(u, 'dex', 11, 'the explosion'); await this.hurt(u, ok ? n >> 1 : n, 'fire'); } }
      this.check();
    }
    async mend(t, n, by) { const was = t.hp; t.hp = Math.min(t.max, t.hp + n); if (!was && t.hp) { t.fails = t.wins = 0; t.stable = false; t.cond.prone = 1; await this.fx.rise(t); } await this.fx.heal(t, t.hp - was); this.log(`${t.name} regains ${t.hp - was} hit points.`); }
    // Objectives that a fallen hero spoils.
    async slip() { const q = this.S.q; if (!q || q.state !== 'open') return; const u = this.S.units[q.u]; if (q.type === 'proud' && this.S.down + this.S.units.filter(x => x.side === 'hero' && x.dead && !x.fell).length > 1 || q.type === 'guard' && u.dead) { q.state = 'fail'; this.log(q.type === 'proud' ? `${u.name} shakes their head. Two heroes have fallen.` : `${u.name} is lost.`); if (q.type === 'proud') await this.fx.pop(u, 'Unimpressed'); } }
    async rescue(u) { const q = this.S.q; u.bound = 0; q.state = 'done'; await this.fx.free(u); this.log(`${u.name} is free and joins the party.`); }
    // Winning settles any objective still open.
    async settle() { const g = this.S.g; if (this.S.over === 'win' && g && !this.S.done) { this.S.done = 1; if (g.state === 'open') g.state = 'done'; const L = this.S.units.filter(u => u.side === 'foe' && !u.dead); if (L.length && g.type !== 'reach') { this.log('The rest scatter.'); await this.fx.flee(L); } }
      const q = this.S.q; if (!q || this.S.over !== 'win' || q.state !== 'open') return; const u = this.S.units[q.u]; if (u.bound && q.type === 'free') await this.rescue(u); else { u.bound = 0; q.state = 'done'; } }
    async late() { const q = this.S.q; if (!q || q.type !== 'free' || q.state !== 'open' || this.S.round <= q.by) return; const u = this.S.units[q.u]; q.state = 'fail'; u.dead = true; this.log(`${u.name} is dragged away.`); await this.fx.gone(u); }
    check() {
      if (this.S.over) return; const g = this.S.g, H = this.S.units.filter(u => u.side === 'hero' && !u.npc && this.up(u));
      if (!this.S.units.some(u => u.side === 'foe' && !u.dead)) this.S.over = 'win'; else if (!H.length) this.S.over = 'loss';
      else if (g && ((g.type === 'leader' || g.type === 'runner') && g.state !== 'open' || g.type === 'hold' && this.S.round > g.by || g.type === 'reach' && H.every(u => this.edge(u.tile)))) this.S.over = 'win';
    }
    async walk(u, path) {
      for (let i = 1; i < path.length; i++) {
        if (!this.up(u) || this.S.over) return false;
        const from = path[i - 1], to = path[i]; if (this.sight) { const way = await this.balk(u, path, i); if (!way) return false; if (way !== path) { path = way; i--; continue; } }
        for (const f of this.threats(u, [from, to])) {
          const w = def(f).acts ? def(f).acts.find(a => a.melee && a.wpn && a.t === 'act') : def(f).atk.find(a => a.melee); if (!w) continue;
          f.res.react = 0; await this.fx.pop(f, 'Opportunity attack'); await this.attack(f, u, w); if (!this.up(u) || this.S.over) return false;
        }
        if (this.pass) await this.pass(u, from, to); const drop = u.cond.prone || u.cond.para; u.tile = to; u.face = this.angle(from, to); await this.fx.step(u, from, to); if (this.trod) { await this.trod(u, from); if (!this.up(u) || this.S.over) return false; } if (this.zoneAt('spike', to) && !def(u).fly) await this.hurt(u, roll('2d4'), 'piercing'); if (await this.tread(u)) return false; if (u.side === 'hero' && this.S.traps && this.up(u)) { const L = await this.spot(u); if (this.sight) { if (L.length) this.found = [...(this.found || []), ...L]; } else if (L.some(t => path.slice(i + 1).includes(t.t))) { u.t.halt = 1; return false; } } if (this.up(u) && !this.zoneAt('web', from)) await this.snare(u); if (this.up(u) && u.side === 'foe' && this.haunt(u) && !this.haunt(u, from)) await this.spirits(u); if (!this.up(u) || this.S.over || u.cond.web) return false; if (drop) return false; if (u.side === 'hero') this.check();
        if (await this.glimpsed(u) && u.side === 'hero' && !u.npc) u.t.eyed = 1; if (this.sight) { path = await this.pause(u, path, i); if (!path) return false; } else if (u.t.eyed && !this.who(to, u)) { u.t.eyed = 0; if (i < path.length - 1) { u.t.halt = 1; return false; } } // on screen the player is asked (sight.js); without one, the walk ends to think again
      }
      return true;
    }
    // Nobody in the place knows the party is there yet, so they can cover more ground.
    quiet() { return !!this.S.quiet && !this.S.units.some(x => x.side === 'foe' && !x.dead && !x.calm); }
    // ---------- turns ----------
    // Advances to the next unit that needs the player. Returns that hero, or null when the battle is over.
    async next() {
      while (!this.S.over) {
        this.S.i++; if (this.S.i >= this.S.order.length) { this.S.i = 0; this.S.round++; await this.late(); this.check(); if (this.S.over) break; }
        const u = this.cur; if (u.dead || u.bound) continue; const d = def(u); if (u.npc && u.cond.hidden) { if (this.S.units.some(x => x.side === 'foe' && !x.dead && !x.calm)) u.cond.hidden = 0; else continue; } // a companion waits as long as nobody has been noticed
        if (u.calm) { if (!await this.stirs(u)) continue; if (this.S.over) break; }
        { const c = u.cond; let m = d.spd + (c.stride ? 2 : 0); if (c.haste) m *= 2; if (u.side === 'hero' && this.quiet()) m *= 3; if (c.slow) m >>= 1; if (u.side === 'foe' && this.haunt(u)) m >>= 1; if (c.frost) { m = Math.max(0, m - 2); c.frost = 0; } u.res = { act: 1, bon: 1, move: m, react: c.slow || c.turn || inert(u) ? 0 : 1 }; if (c.haste && u.D) u.res.xa = 1; } u.t = {}; for (const k of ['dodge', 'dis', 'shield', 'reck']) u.cond[k] = 0;
        await this.fx.turn(u);
        if (u.hp <= 0) { await this.deathSave(u); if (this.S.over) break; if (u.hp <= 0) continue; }
        if (u.side === 'foe') await this.spirits(u); await this.snare(u); if (this.S.over) break; if (!this.up(u)) { if (u.side === 'hero') await this.finish(); continue; }
        if (this.dawn) { const lost = await this.dawn(u); if (this.S.over) break; if (!this.up(u)) { if (u.side === 'hero') await this.finish(); continue; } if (lost) { await this.finish(); continue; } }
        if (u.cond.para) { this.log(`${u.name} is paralysed and loses the turn.`); await this.fx.pop(u, 'Paralysed'); await this.finish(); continue; }
        if (u.cond.sleep) { this.log(`${u.name} sleeps on.`); await this.fx.pop(u, 'Asleep'); await this.finish(); continue; }
        if (u.cond.tired || u.cond.daze) { const tired = u.cond.tired; u.cond.tired = u.cond.daze = 0; if (!tired) u.cond.prone = 1; this.log(`${u.name} ${tired ? 'is worn out as the haste fades, and loses the turn' : 'grovels, and loses the turn'}.`); await this.fx.pop(u, tired ? 'Worn out' : 'Grovels'); await this.finish(); continue; }
        if (u.cond.prone && !u.cond.web) { u.cond.prone = 0; u.res.move -= Math.ceil(d.spd / 2); await this.fx.rise(u); this.log(`${u.name} stands up, using half their movement.`); }
        if (u.cond.web) u.res.move = 0;
        if (u.side === 'hero' && this.S.traps) await this.spot(u);
        if (u.side === 'hero' && !u.npc) return u; if (d.king) await this.rally(u);
        if (u.boss && this.S.g.type === 'runner') await this.bolt(u); else if (u.cond.turn) await this.flee(u); else if (d.meek) await this.cower(u); else await this.ai(u); await this.finish();
      }
      await this.settle(); return null;
    }
    async deathSave(u) {
      if (u.stable) { this.log(`${u.name} is stable.`); return; }
      const R = await this.d20(u, `${u.name}: death save`, 0, u.cond.hope ? 1 : 0, 10, 'DC');
      if (R.pick === 20) { this.log(`${u.name} gets back up with a natural 20!`); await this.mend(u, 1); return; }
      if (R.ok) u.wins++; else u.fails += R.pick === 1 ? 2 : 1; this.log(`${u.name}: ${u.wins} death saves passed, ${Math.min(3, u.fails)} failed.`);
      if (u.wins >= 3) { u.stable = true; this.log(`${u.name} is stable.`); } if (u.fails >= 3) await this.die(u);
    }
    // End-of-turn effects.
    async finish() {
      const u = this.cur; if (this.S.over) return;
      for (const t of this.S.units) { const past = b => b && b[0] === u.id && this.S.round > b[1]; if (t.cond.blind && past(t.cond.bby)) t.cond.blind = 0; if (t.cond.chill && past(t.cond.cby)) t.cond.chill = 0; }
      if (!this.up(u)) return; if (u.cond.turn) u.cond.turn--;
      if (u.cond.slow && await this.save(u, 'wis', u.cond.slow, 'Slow')) { u.cond.slow = 0; await this.fx.pop(u, 'Free'); }
      if (u.cond.para && await this.save(u, u.cond.pab || 'con', u.cond.para, 'paralysis')) { u.cond.para = 0; await this.fx.pop(u, 'Free'); }
      if (u.cond.fire) { this.log(`${u.name} is burning.`); await this.hurt(u, roll('1d6'), 'fire'); }
      for (const t of this.S.units) if (t.cond.guided && t.cond.gby[0] === u.id && this.S.round > t.cond.gby[1]) t.cond.guided = 0;
    }
    // ---------- hero options ----------
    slotFor(u, a) { if (!a.slot) return 0; if (a.spirit && u.cond.spirit || a.k === 'mark' && u.mark != null && !this.up(this.S.units[u.mark])) return 0; for (let l = a.slot; l <= u.slots.length; l++) if (u.slots[l - 1] > 0) return l; return -1; }
    options(u) {
      const D = def(u), quick = a => D.hands && u.res.bon && ['pot', 'rescue', 'douse', 'disarm'].includes(a.id) ? { ...a, t: 'bon' } : a;
      return [...D.acts, ...COMMON.map(quick)].filter(a => (a.k !== 'free' || u.cond.web) && (a.k !== 'douse' || u.cond.fire) && (a.k !== 'rescue' || this.near(u.tile).some(t => { const w = this.who(t); return w && w.bound && this.S.q.type === 'free'; })) && (a.k !== 'open' || this.boxNear(u) != null) && (a.k !== 'disarm' || this.trapNear(u)) && (a.k !== 'search' || this.S.traps) && !(a.id === 'pot' && !this.S.pots)).map(a => {
        let why = ''; const left = a.id === 'pot' ? this.S.belts ? this.S.belts[u.kind] || 0 : this.S.pots : a.max ? a.max - (u.uses[a.key || a.id] || 0) : null, more = a.wpn && a.t === 'act' && u.res.xa > 0;
        if (left === 0) why = 'Used up'; else if (this.slotFor(u, a) < 0) why = 'No spell slots left';
        else if (a.t === 'act' && !u.res.act && !more) why = 'Action already used'; else if (a.t === 'bon' && !u.res.bon) why = 'Bonus action already used';
        else if (a.k === 'surge' && u.res.act) why = 'Use your action first'; else if (a.off && !u.t.ssw) why = 'Attack with your main hand first';
        else if (this.slotFor(u, a) > 0 && a.t === 'act' && u.t.bonSpell) why = 'Only cantrips after a bonus-action spell'; else if (this.slotFor(u, a) > 0 && a.t === 'bon' && u.t.actSpell) why = 'Already cast a levelled spell this turn';
        else if (a.k === 'selfheal' && u.hp >= u.max) why = 'Already at full health'; else if (a.k === 'hide' && !this.canHide(u)) why = 'A foe can see you here, or stands beside you';
        else if (a.k === 'hide' && u.cond.hidden) why = 'Already hidden'; else if (a.conc && a.k !== 'mark' && u.conc && u.conc.n === a.n) why = 'Still concentrating on it'; else if (a.k === 'self' && a.eff === 'life' && u.temp > 0) why = 'Still protected';
        else if (a.k === 'turn' && !this.unquiet(u, a).length) why = 'No undead in range'; else if (a.k === 'bane' && !this.cursable(u, a).length) why = 'No foe in range'; else if (a.k === 'aid' && !this.band(u, a).length) why = 'No ally in range'; else if (a.k === 'mark' && u.mark != null && this.up(this.S.units[u.mark])) why = 'Your quarry still stands';
        else if (a.k === 'rage' && u.cond.rage) why = 'Already raging'; else if (a.frenzy && !u.cond.rage) why = 'Only while raging'; else if (a.k === 'reck' && u.cond.reck) why = 'Already reckless'; else if (a.k === 'reck' && !u.res.act) why = 'Do this before you attack';
        else if (a.k === 'rescue' && this.S.q.key != null && !this.S.q.got) why = `${this.S.units[this.S.q.key].name} holds the key`; else if (a.k === 'pearl' && !u.slots.some((n, i) => n < def(u).slots[i])) why = 'No spent slots';
        else if (a.k === 'mass' && !this.massList(u, a).length) why = 'Nobody is hurt';
        else if (a.k === 'preserve' && !this.preserveList(u).length) why = 'Nobody nearby is below half health';
        else if (this.aims(a) && !this.targets(u, a).length) why = a.k === 'heal' ? 'Nobody hurt in range' : ['ward', 'spare', 'rest', 'revive'].includes(a.k) ? 'Nobody in range needs it' : this.sight ? 'No target in sight' : 'No target in range';
        return { ...a, why, left };
      });
    }
    aims(a) { return ['atk', 'rays', 'save', 'heal', 'missile', 'cone', 'burst', 'line', 'tele', 'mark', 'hex', 'ward', 'spare', 'rest', 'revive'].includes(a.k); }
    // Whom the spells without a chosen target reach, nearest first.
    unquiet(u, a) { return this.spied(u).filter(x => def(x).undead && !x.cond.turn && this.dist(x.tile, u.tile) <= a.range && this.cover(u.tile, x.tile) < 9); }
    cursable(u, a) { return this.spied(u).filter(x => !x.cond.bane && this.dist(x.tile, u.tile) <= a.range && this.cover(u.tile, x.tile) < 9).sort((x, y) => this.dist(x.tile, u.tile) - this.dist(y.tile, u.tile)); }
    band(u, a) { return this.S.units.filter(x => x.side === u.side && x.D && !x.dead && !x.bound && this.dist(x.tile, u.tile) <= a.range).sort((x, y) => (x.hp > 0) - (y.hp > 0) || x.hp / x.max - y.hp / y.max); }
    fits(x, a) { const d = def(x); return a.only === 'man' ? d.type === 'man' && !x.cond.para : a.only === 'living' ? !d.undead && !x.cond.daze : true; }
    massList(u, a) { return this.S.units.filter(x => x.side === u.side && !x.dead && !x.bound && x.hp < x.max && this.dist(x.tile, u.tile) <= a.range).sort((x, y) => x.hp / x.max - y.hp / y.max).slice(0, 6); }
    // Dexterity, and a rogue's tools count twice.
    knack(u) { const D = def(u); return D.mod.dex + (u.kind === 'rogue' ? D.lv >= 5 ? 6 : 4 : 0); }
    canHide(u) { return this.foesOf(u).every(f => !this.gazes(f, u.tile) && (f.calm || this.dist(f.tile, u.tile) > 1)); }
    preserveList(u) { return this.S.units.filter(x => x.side === u.side && !x.dead && !x.bound && this.dist(x.tile, u.tile) <= 6 && x.hp < x.max >> 1).sort((a, b) => a.hp / a.max - b.hp / b.max); }
    targets(u, a) {
      const S = this.S, rng = a.melee ? 1 : (a.long || a.range);
      if (a.k === 'heal') return S.units.filter(x => x.side === u.side && !x.dead && x.hp < x.max && this.dist(x.tile, u.tile) <= a.range && (a.range === 1 || x === u || this.cover(u.tile, x.tile) < 9)).map(x => x.tile);
      if (['atk', 'rays', 'save', 'missile', 'mark', 'hex'].includes(a.k)) return this.spied(u).filter(x => this.fits(x, a) && this.dist(x.tile, u.tile) <= rng && this.cover(u.tile, x.tile) < 9).map(x => x.tile);
      if (['ward', 'spare', 'rest', 'revive'].includes(a.k)) return S.units.filter(x => x.side === u.side && !x.bound && this.dist(x.tile, u.tile) <= a.range && (a.range === 1 || x === u || this.cover(u.tile, x.tile) < 9) && (a.k === 'revive' ? x.D && x.dead && !this.who(x.tile) : a.k === 'spare' ? !x.dead && x.D && x.hp <= 0 && !x.stable : a.k === 'rest' ? this.up(x) && (x.cond.para || x.cond.blind) : this.up(x) && !x.cond[a.eff] && (x.D || a.eff === 'faith' || a.eff === 'sanct'))).map(x => x.tile);
      if (a.k === 'line') return this.spied(u).map(x => x.tile).filter(t => this.areaSpied(u, this.line(u.tile, t, a.range)).length);
      if (a.k === 'cone') { return this.tiles.filter(T => T.id !== u.tile && this.dist(u.tile, T.id) <= 3).map(T => T.id).filter(t => this.areaSpied(u, this.cone(u.tile, t)).length); }
      if (a.k === 'burst') return this.tiles.filter(T => this.dist(u.tile, T.id) <= a.range && this.cover(u.tile, T.id) < 9 && this.areaSpied(u, this.burst(T.id, a.rad)).length).map(T => T.id);
      if (a.k === 'tele') return this.tiles.filter(T => !T.solid && T.id !== u.tile && !this.who(T.id) && this.dist(u.tile, T.id) <= a.range && this.cover(u.tile, T.id) < 9).map(T => T.id);
      return [];
    }
    areaFoes(u, A) { return this.foesOf(u).filter(x => A.includes(x.tile)); }
    // Everyone an area spell touches. Allies too, unless the spell picks its targets or an evoker shapes it around them.
    areaAll(u, a, A) { const F = this.areaFoes(u, A); return a.safe || def(u).sculpt && !a.raw ? F : [...F, ...this.S.units.filter(x => x.side === u.side && x !== u && this.up(x) && A.includes(x.tile))]; }
    // Who drops to a spell that counts hit points: the weakest first, for as long as the pool lasts. n: the pool.
    pooled(u, a, A, n) { const out = [], ok = x => a.eff === 'sleep' ? !def(x).undead && !def(x).elf && !x.cond.sleep : !x.cond.blind; for (const x of this.areaAll(u, a, A).filter(ok).sort((x, y) => x.hp - y.hp)) { if (x.hp > n) break; n -= x.hp; out.push(x); } return out; }
    async move(u, t) { const R = this.reach(u, u.res.move); if (!R[t] || !R[t].stop || t === u.tile) return false; u.res.move -= R[t].cost; u.t.halt = u.t.eyed = 0; this.fresh = this.found = 0; this.trip = { R }; await this.walk(u, this.path(R, t)); const W = this.trip.R; if (u.t.halt && W[u.tile]) u.res.move += W[t].cost - W[u.tile].cost; return true; } // whoever stops on the way (sight.js asks) keeps the rest of the movement
    async act(u, id, tile) {
      const a = this.options(u).find(o => o.id === id); if (!a || a.why) return false;
      if (this.aims(a) && !this.targets(u, a).includes(tile)) return false;
      const lv = this.slotFor(u, a), t = tile != null ? this.who(tile) : null;
      if (a.t === 'act') { if (a.wpn && u.res.xa > 0) u.res.xa--; else { u.res.act--; if (a.wpn && def(u).twice) u.res.xa = (u.res.xa || 0) + 1; } } if (a.id === 'pot') { this.S.pots--; if (this.S.belts) this.S.belts[u.kind]--; } if (a.t === 'bon') u.res.bon--; if (a.max) { const k = a.key || a.id; u.uses[k] = (u.uses[k] || 0) + 1; }
      if (lv > 0) { u.slots[lv - 1]--; u.t[a.t === 'bon' ? 'bonSpell' : 'actSpell'] = 1; } if (a.light) u.t.ssw = 1; if (HARM.includes(a.k)) u.cond.sanct = 0; if (a.spirit) u.cond.spirit = 1;
      const over = Math.max(0, lv - (a.slot || 0)); let up = 0; if (a.up) for (let i = 0; i < over; i++) up += a.k === 'heal' ? this.cureRoll(t, a.up) : roll(a.up);
      switch (a.k) {
        case 'atk': { const w = up ? { ...a, dmg: a.dmg.replace(/^\d+/, n => +n + over) } : a, near = def(u).horde && a.wpn && !u.t.horde ? t.tile : null; await this.attack(u, t, w);
          if (near != null && this.up(u) && !this.S.over) { const x = this.spied(u).filter(x => x !== t && this.dist(x.tile, near) === 1 && this.can(w, this.dist(u.tile, x.tile)) && this.cover(u.tile, x.tile) < 9).sort((x, y) => x.hp - y.hp)[0]; if (x) { u.t.horde = 1; await this.fx.pop(u, 'Horde breaker'); await this.attack(u, x, w); } } break; }
        case 'rays': { let x = t; for (let i = 0; i < 3 + over && !this.S.over; i++) { if (!this.up(x)) x = this.foesOf(u).filter(y => this.targets(u, a).includes(y.tile)).sort((y, z) => this.dist(y.tile, x.tile) - this.dist(z.tile, x.tile))[0]; if (!x) break; await this.attack(u, x, a); } break; }
        case 'save': { u.cond.hidden = 0; await this.fx.cast(u, a, tile, 1); const cv = this.cover(u.tile, tile); const n = roll(a.dmg), two = a.splash && this.foesOf(u).filter(x => x !== t && this.dist(x.tile, t.tile) === 1 && this.targets(u, a).includes(x.tile)).sort((x, y) => x.hp - y.hp)[0]; for (const x of two ? [t, two] : [t]) if (await this.save(x, a.save, def(u).dc, a.n, a.nocover || a.save !== 'dex' ? 0 : x === t ? cv : this.cover(u.tile, x.tile))) await this.fx.pop(x, 'Saved'); else await this.hurt(x, n, a.dt, { by: u }); break; }
        case 'missile': u.cond.hidden = 0; this.log(`${u.name} casts ${a.n} at ${t.name}.`); await this.fx.missile(u, t, 2 + (lv || 1)); { let n = 0; for (let i = 0; i < 2 + (lv || 1); i++) n += roll(a.dmg); await this.hurt(t, n, a.dt, { by: u }); } break;
        case 'cone': case 'burst': case 'line': {
          u.cond.hidden = 0; const A = this.area(u, a, tile), at = a.k === 'burst' ? tile : u.tile; this.log(`${u.name} casts ${a.n}.`); await this.fx.cast(u, a, tile, a.zone || a.pool ? 0 : (a.eff ? this.areaFoes(u, A) : this.areaAll(u, a, A)).length); await this.fx.area(A, a.dt, at);
          if (a.zone) { this.hold(u, a.n, [], [], 1); this.S.zones.push({ k: a.zone, tiles: A.filter(i => !this.tiles[i].solid), by: u.id, dc: def(u).dc }); this.fx.zones(this.S.zones); for (const x of this.areaFoes(u, A)) this.wake(x); break; }
          if (a.pool) { const L = this.pooled(u, a, A, roll(a.pool) + up); for (const x of this.areaFoes(u, A)) if (!L.includes(x) && this.up(x)) this.wake(x); for (const x of L) { this.wake(x); x.cond[a.eff] = 1; if (a.eff === 'sleep') { x.cond.prone = 1; x.res.react = 0; x.cond.dodge = 0; this.dropConc(x); } else x.cond.bby = [u.id, this.S.round]; await this.fx.pop(x, a.eff === 'sleep' ? 'Asleep' : 'Blinded'); this.log(`${x.name} ${a.eff === 'sleep' ? 'falls asleep' : 'is blinded'}.`); } if (!L.length) this.log('Nobody is weak enough to be affected.'); break; }
          if (a.eff === 'slow') { const L = []; for (const x of this.areaFoes(u, A).sort((x, y) => y.hp - x.hp).slice(0, 6)) { this.wake(x); if (await this.save(x, a.save, def(u).dc, a.n)) await this.fx.pop(x, 'Saved'); else { L.push(x.id); await this.fx.pop(x, 'Slowed'); } } if (L.length) { this.hold(u, a.n, ['slow'], L); for (const i of L) { this.S.units[i].cond.slow = def(u).dc; this.S.units[i].res.react = 0; } } break; }
          const n = roll(a.dmg) + up; for (const x of this.areaAll(u, a, A)) { const cv = a.save === 'dex' ? this.cover(at, x.tile) % 9 : 0, ok = await this.save(x, a.save, def(u).dc, a.n, cv); await this.hurt(x, ok ? n >> 1 : n, a.dt, { by: u }); if (a.push && !ok && this.up(x)) await this.shove(x, u.tile, a.push); } break;
        }
        case 'hex': {
          u.cond.hidden = 0; const T = [t, ...this.foesOf(u).filter(x => x !== t && this.fits(x, a) && this.dist(x.tile, t.tile) <= 6 && this.targets(u, a).includes(x.tile)).sort((x, y) => y.hp - x.hp).slice(0, over)], L = []; await this.fx.cast(u, a, tile, 1);
          for (const x of T) { this.wake(x); if (await this.save(x, a.save, def(u).dc, a.n)) await this.fx.pop(x, 'Resisted'); else { L.push(x.id); await this.fx.pop(x, a.eff === 'para' ? 'Paralysed' : 'Commanded'); } }
          if (a.conc && L.length) this.hold(u, a.n, [a.eff], L); for (const i of L) { const c = this.S.units[i].cond; c[a.eff] = def(u).dc; if (a.eff === 'para') { c.pab = a.save; c.dodge = 0; } } break;
        }
        case 'bane': { const L = []; await this.fx.cast(u, a, u.tile, this.cursable(u, a).length); for (const x of this.cursable(u, a).slice(0, 2 + lv)) { this.wake(x); if (await this.save(x, 'cha', def(u).dc, a.n)) await this.fx.pop(x, 'Resisted'); else { L.push(x.id); await this.fx.pop(x, 'Baned'); } } if (L.length) { this.hold(u, a.n, ['bane'], L); for (const i of L) this.S.units[i].cond.bane = 1; } break; }
        case 'turn': { await this.fx.cast(u, a, u.tile, this.unquiet(u, a).length); this.log(`${u.name} turns the undead.`); for (const x of this.unquiet(u, a)) { this.wake(x); if (await this.save(x, 'wis', def(u).dc, a.n)) await this.fx.pop(x, 'Resisted'); else if (def(u).destroy && def(x).xp <= 100) { await this.fx.pop(x, 'Destroyed'); await this.die(x); } else { x.cond.turn = 10; x.res.react = 0; await this.fx.pop(x, 'Turned'); } } break; }
        case 'ward': if (a.conc) this.hold(u, a.n, [a.eff], [t.id]); t.cond[a.eff] = a.eff === 'sanct' ? def(u).dc : 1; if (a.eff === 'haste') t.cond.tired = 0; await this.fx.cast(u, a, tile); if (t === u && a.eff === 'stride') u.res.move += 2; if (t === u && a.eff === 'haste') { u.res.move += def(u).spd; u.res.xa = (u.res.xa || 0) + 1; } this.log(`${u.name} casts ${a.n} on ${t.name}.`); await this.fx.pop(t, a.n); break;
        case 'self': await this.fx.cast(u, a, u.tile); this.log(`${u.name} casts ${a.n}.`); if (a.eff === 'life') u.temp = roll('1d4+4') + 5 * over; else { this.hold(u, a.n, [a.eff], [u.id]); u.cond[a.eff] = a.eff === 'guard' ? [def(u).dc, 3 + over + 'd8'] : 1; } await this.fx.pop(u, a.eff === 'life' ? `+${u.temp} ward` : a.n); break;
        case 'aid': await this.fx.cast(u, a, u.tile); for (const x of this.band(u, a).slice(0, 3)) { x.max += 5 + 5 * over; await this.mend(x, 5 + 5 * over, u); } break;
        case 'hope': { const L = this.S.units.filter(x => x.side === u.side && !x.dead && !x.bound && this.dist(x.tile, u.tile) <= a.range); this.hold(u, a.n, ['hope'], L.map(x => x.id)); await this.fx.cast(u, a, u.tile); for (const x of L) { x.cond.hope = 1; this.fx.pop(x, 'Hope'); } this.log(`${u.name} casts ${a.n}.`); break; }
        case 'spare': await this.fx.cast(u, a, tile); t.stable = true; this.log(`${t.name} is stable.`); await this.fx.pop(t, 'Stable'); break;
        case 'rest': await this.fx.cast(u, a, tile); t.cond.para = t.cond.blind = 0; this.log(`${t.name} is free again.`); await this.fx.pop(t, 'Restored'); break;
        case 'revive': { const x = S1(this.S, u, tile); await this.fx.cast(u, a, tile); x.dead = false; x.fails = x.wins = 0; x.stable = false; x.hp = 1; x.cond = { prone: 1 }; this.log(`${x.name} draws breath again.`); await this.fx.revive(x); break; }
        case 'heal': await this.fx.cast(u, a, tile); await this.mend(t, this.cureRoll(t, a.heal) + up + (a.life ? 2 + (lv || 1) : 0), u); break;
        case 'selfheal': await this.mend(u, this.cureRoll(u, a.heal), u); break;
        case 'preserve': { let pool = def(u).pool; await this.fx.cast(u, a, u.tile); for (const x of this.preserveList(u)) { const n = Math.min(pool, (x.max >> 1) - x.hp); if (n > 0) { pool -= n; await this.mend(x, n, u); } } break; }
        case 'bless': { const L = this.S.units.filter(x => x.side === u.side && this.up(x) && this.dist(x.tile, u.tile) <= 6).sort((x, y) => (x === u) - (y === u) || this.dist(x.tile, u.tile) - this.dist(y.tile, u.tile)).slice(0, 2 + lv); this.hold(u, 'Bless', ['bless'], L.map(x => x.id)); await this.fx.cast(u, a, u.tile); for (const x of L) { x.cond.bless = 1; this.fx.pop(x, 'Blessed'); } this.log(`${u.name} blesses ${L.map(x => x.name).join(', ')}.`); break; }
        case 'mark': if (lv > 0) this.dropConc(u); u.conc = { n: "Hunter's Mark" }; u.mark = t.id; this.wake(t); await this.fx.pop(t, 'Quarry'); this.log(`${u.name} marks ${t.name} as quarry.`); break;
        case 'mass': await this.fx.cast(u, a, u.tile); for (const x of this.massList(u, a)) await this.mend(x, this.cureRoll(x, a.heal) + 2 + lv, u); break;
        case 'rage': u.cond.rage = 1; this.log(`${u.name} flies into a rage.`); await this.fx.pop(u, 'Rage'); break;
        case 'reck': u.cond.reck = 1; this.log(`${u.name} attacks recklessly.`); await this.fx.pop(u, 'Reckless'); break;
        case 'pearl': { const i = u.slots.map((n, j) => n < def(u).slots[j] ? j : -1).filter(j => j >= 0).pop(); u.slots[i]++; this.log(`${u.name} regains a level ${i + 1} spell slot.`); await this.fx.pop(u, 'Slot regained'); break; }
        case 'rescue': { const w = this.near(u.tile).map(x => this.who(x)).find(x => x && x.bound); await this.rescue(w); break; }
        case 'open': { const t = this.boxNear(u), b = (this.S.boxes || []).find(b => b.t === t); if (b) { b.o = 1; b.by = u.kind; } else this.S.chest = 2; this.log(`${u.name} opens the chest.`); await this.fx.open(t); if (b && b.say) await this.fx.pop(u, b.say); break; }
        case 'search': { const R = await this.d20(u, `${u.name}: Perception`, this.keen(u) - 10, 0, 13, 'DC', { raw: 1 }), L = await this.spot(u, Math.max(1, R.total - this.keen(u))); if (!L.length) await this.fx.pop(u, 'Nothing here'); break; }
        case 'disarm': { const T = this.trapNear(u), R = await this.d20(u, `${u.name}: ${root.RAIDS.TRAPS[T.k].n}`, this.knack(u), 0, 13, 'DC', { raw: 1 }); if (R.ok) { T.done = 2; this.log(`${u.name} makes the trap safe.`); this.fx.traps(this.S.traps); await this.fx.pop(u, 'Disarmed'); } else if (R.total <= 8) { this.log(`${u.name}'s hand slips.`); await this.spring(T, u); } else await this.fx.pop(u, 'Not yet'); break; }
        case 'surge': u.res.act++; this.log(`${u.name} surges into another action.`); await this.fx.pop(u, 'Action surge'); break;
        case 'dash': u.res.move += u.cond.web ? 0 : (def(u).spd + (u.cond.stride ? 2 : 0)) * (u.cond.haste ? 2 : 1); this.log(`${u.name} dashes.`); await this.fx.pop(u, 'Dash'); break;
        case 'disengage': u.cond.dis = 1; this.log(`${u.name} disengages.`); await this.fx.pop(u, 'Disengage'); break;
        case 'dodge': u.cond.dodge = 1; this.log(`${u.name} dodges.`); await this.fx.pop(u, 'Dodge'); break;
        case 'hide': { const dc = Math.max(...this.foesOf(u).map(f => def(f).pp)), R = await this.d20(u, `${u.name}: Stealth`, def(u).stealth, def(u).quiet ? 1 : 0, dc, 'Perception', { raw: 1 }); u.cond.hidden = R.ok ? 1 : 0; u.sly = R.total; this.log(`${u.name} ${R.ok ? 'slips out of sight' : 'fails to hide'}.`); await this.fx.pop(u, R.ok ? 'Hidden' : 'Spotted'); break; }
        case 'free': { const R = await this.d20(u, `${u.name}: Strength`, def(u).mod.str, u.cond.rage ? 1 : 0, u.cond.wdc || 12, 'DC', { raw: 1 }); if (R.ok) { u.cond.web = 0; u.res.move = def(u).spd; await this.fx.pop(u, 'Free'); } this.log(`${u.name} ${R.ok ? 'tears free of the web' : 'is still stuck'}.`); break; }
        case 'douse': u.cond.fire = 0; this.log(`${u.name} puts out the flames.`); await this.fx.pop(u, 'Doused'); break;
        case 'tele': { u.cond.web = 0; const f = u.tile; u.tile = tile; this.log(`${u.name} steps through mist.`); await this.fx.tele(u, f, tile); await this.glimpsed(u); this.check(); break; }
        default: if (this.power) await this.power(u, a, tile, t, lv, over);
      }
      return true;
    }
    // ---------- enemy turns ----------
    // A thief weighed down by a bag heads for the far edge, three hexes at a time.
    async bolt(u) {
      if (u.cond.web) return this.ai(u); const far = u.cond.slow || u.t.guard ? 1 : 3;
      const R = this.reach(u, 99, { ghost: 1 }), to = Object.keys(R).filter(k => R[k].stop && this.edge(k)).sort((a, b) => R[a].cost - R[b].cost)[0]; if (to == null) return this.ai(u);
      const p = this.path(R, +to); let n = p.length - 1; while (n > 0 && (n > far || !R[p[n]].stop)) n--; const cut = p.findIndex((t, i) => i && this.foesOf(u).some(h => h.tile === t)); if (cut > 0 && cut <= n) { n = cut - 1; while (n > 0 && !R[p[n]].stop) n--; }
      if (n < 1) return this.ai(u); u.cond.dis = 1; if (!await this.walk(u, p.slice(0, n + 1)) || !this.up(u)) return;
      if (this.edge(u.tile)) { this.S.g.state = 'fail'; this.log(`${u.name} gets away.`); await this.fx.away(u); u.dead = true; u.away = 1; this.check(); }
    }
    // Someone who cannot fight keeps as far from the foes as they can, close to the party.
    async cower(u) {
      const F = this.foesOf(u), P = this.S.units.filter(x => x.side === u.side && x !== u && this.up(x)), R = this.reach(u, u.res.move), score = k => Math.min(5, ...F.map(f => this.dist(+k, f.tile))) * 2 + F.filter(f => this.cover(f.tile, +k) >= 9).length - (P.length ? Math.min(...P.map(x => this.dist(+k, x.tile))) * .7 : 0) - this.threats(u, this.path(R, +k)).length * 4 - R[k].cost * .05;
      const k = Object.keys(R).filter(k => R[k].stop).sort((a, b) => score(b) - score(a))[0]; if (k != null && +k !== u.tile) await this.walk(u, this.path(R, +k)); if (this.up(u) && !this.S.over) { u.cond.dodge = 1; await this.fx.pop(u, 'Taking cover'); }
    }
    // Turned undead spend the turn getting as far away as they can.
    async flee(u) { const R = this.reach(u, u.res.move * 2), F = this.foesOf(u), k = Object.keys(R).filter(k => R[k].stop).sort((a, b) => Math.min(...F.map(f => this.dist(+b, f.tile))) - Math.min(...F.map(f => this.dist(+a, f.tile))) || R[a].cost - R[b].cost)[0]; await this.fx.pop(u, 'Flees'); if (k != null && +k !== u.tile) await this.walk(u, this.path(R, +k)); }
    async ai(u) {
      const D = def(u), live = () => this.foesOf(u).filter(h => !h.cond.hidden); await this.glimpsed(u); if (!live().length) return this.search(u); let spare = D.aggr && !u.cond.web ? D.spd : 0; const multi = w => u.cond.slow ? 1 : Math.max(1, (w.multi || 1) + (u.uses.half && D.half.multi && w.melee ? 1 : 0) - (u.soft ? 1 : 0));
      // Whatever it breathes: sv is the ability that halves it, stun leaves those who fail without their next turn.
      const BR = D.breath && { sv: 'dex', n: 'Fire breath', say: 'breathes fire', why: 'the fire', ready: 'Breath ready', len: 3, ...D.breath }; 
      if (BR && !u.breath) { const r = die(6); if (r >= 5) { u.breath = true; await this.fx.pop(u, BR.ready); } }
      const R = this.reach(u, u.res.move + spare), spots = Object.keys(R).filter(k => R[k].stop).map(Number); let best = null;
      const thorns = (this.S.zones || []).some(z => z.k === 'spike'), risk = k => { const p = this.path(R, k); return (D.nimble ? 0 : 3 * this.threats(u, p).length) + (thorns && !D.fly ? 3 * p.slice(1).filter(t => this.zoneAt('spike', t)).length : 0); };
      const go = async k => { if (k === u.tile) return true; const p = this.path(R, k); if (D.nimble && this.threats(u, p).length) { u.cond.dis = 1; await this.fx.pop(u, 'Nimble escape'); } return await this.walk(u, p) && this.up(u) && !this.S.over; };
      if (u.breath) {
        for (const k of spots) { const n = R[k].cost; for (const h of live()) { if (this.dist(k, h.tile) > BR.len) continue; const A = this.cone(k, h.tile, BR.len), v = live().filter(x => A.includes(x.tile)).reduce((s, x) => s + Math.min(x.hp, 24 * (1 - this.savePct(x, BR.sv, BR.dc) / 2)) + (BR.stun ? 6 : 0), 0) - n * .1 - risk(k); if (!best || v > best.v) best = { v, k, h }; } }
        if (best) { if (!await go(best.k)) return; u.breath = false; const A = this.cone(u.tile, best.h.tile, BR.len), n = roll(BR.dmg); this.log(`${u.name} ${BR.say}.`); await this.fx.pop(u, BR.n); await this.fx.area(A, BR.dt, u.tile); for (const x of live().filter(x => A.includes(x.tile))) { if (this.S.over) return; const cv = BR.sv === 'dex' ? this.cover(u.tile, x.tile) % 9 : 0, ok = await this.save(x, BR.sv, BR.dc, BR.why, cv); await this.hurt(x, ok ? n >> 1 : n, BR.dt, { by: u }); if (BR.stun && !ok) await this.daze(x, u); } return; }
      }
      if (D.web && !u.t.web && (u.uses.web === undefined || u.uses.web)) {
        const w = { n: 'Web', range: 6, long: 12, hit: 5 }, T = live().filter(h => !h.cond.web && this.dist(u.tile, h.tile) > 1 && this.dist(u.tile, h.tile) <= 12 && this.cover(u.tile, h.tile) < 9).sort((a, b) => this.atkInfo(u, b, w).pct - this.atkInfo(u, a, w).pct)[0];
        if (T) { const I = this.atkInfo(u, T, w); u.uses.web = 0; await this.fx.swing(u, T, { ...w, proj: 'web' }); const r = await this.d20(u, `${u.name}: Web`, 5, I.m, I.ac, 'AC', { attack: 1 }); if (r.ok) { T.cond.web = 1; await this.fx.pop(T, 'Webbed'); this.log(`${T.name} is stuck in a web.`); } else { this.log(`${u.name}'s web misses ${T.name}.`); await this.fx.miss(u, T, w); } await this.close(u); return; }
      } else if (D.web && die(6) >= 5) u.uses.web = 1;
      for (const w of D.atk) for (const k of spots) for (const h of live()) {
        const d = this.dist(k, h.tile); if (!this.can(w, d) || this.cover(k, h.tile) > 2) continue;
        const I = this.atkInfo(u, h, w, k), dm = (avg(w.dmg) + (w.extra ? avg(w.extra) : 0) + (w.venom ? 6 : 0) + (w.para && !def(h).elf || w.stun ? 3 : 0)) * multi(w);
        let v = I.pct * Math.min(dm, h.hp + 3) * (dm >= h.hp ? 1.4 : 1) - R[k].cost * .06 - risk(k); if (h.key2) v *= .6; if (h.cond.sanct) v *= .5; if (!w.melee) v += Math.min(4, Math.min(...live().map(x => this.dist(k, x.tile)))) * .15;
        if (!best || v > best.v) best = { v, k, h, w };
      }
      if ((!best || !best.w) && u.cond.web) { const r = await this.d20(u, `${u.name}: Strength`, D.mod.str, 0, u.cond.wdc || 12, 'DC'); if (r.ok) u.cond.web = 0; this.log(`${u.name} ${r.ok ? 'tears free of the web' : 'is still stuck'}.`); await this.fx.pop(u, r.ok ? 'Free' : 'Stuck'); return; }
      if (!best || !best.w) return this.close(u, spare + u.res.move);
      const run = R[best.k].cost; if (!await go(best.k)) return; if (D.charge && run >= 2 && best.w.melee) best.w = D.charge;
      for (let i = 0; i < multi(best.w); i++) if (this.up(u) && this.up(best.h) && !this.S.over && this.can(best.w, this.dist(u.tile, best.h.tile))) await this.attack(u, best.h, best.w);
    }
    // Move toward the nearest hero as far as the budget allows.
    async close(u, extra = 0) {
      const b = u.res.move + extra, R = this.reach(u, 99, { ghost: 1 }), H = this.foesOf(u); let goal = null, gc = 1e9;
      for (const k in R) if (R[k].stop) { const d = Math.min(...H.map(h => this.dist(+k, h.tile))), c = R[k].cost + (d - 1) * 20; if (c < gc) { gc = c; goal = +k; } }
      if (goal == null) return; const p = this.path(R, goal); let n = p.length - 1; while (n > 0 && (R[p[n]].cost > b || !R[p[n]].stop)) n--;
      const cut = p.findIndex((t, i) => i && this.who(t, u) && this.who(t).side !== u.side && this.who(t).hp > 0); if (cut > 0 && cut <= n) { n = cut - 1; while (n > 0 && !R[p[n]].stop) n--; }
      if (n > 0) await this.walk(u, p.slice(0, n + 1));
    }
  }
  root.RULES = { Game, def, avg, roll, parse };
})(typeof window === 'undefined' ? globalThis : window);
