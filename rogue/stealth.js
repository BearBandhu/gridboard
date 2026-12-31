// Getting in unseen. How watchful a place is decides what each hero must roll before a battle. Whoever makes it picks where to stand and acts first, unseen until a foe looks their way.
// Rules first (nothing drawn, so they also run in node, after rules.js and sight.js), then the screens of the approach.
// S.wary: how watchful the place is, 0 to 3. S.app: the approach while it lasts, {st: 'roll' or 'place', r: the rolls}. Heroes: cond.hidden (unseen), snuck (got in unseen), sly (their last stealth total). Foes: calm (unaware), wait (unaware even when the party is noticed).
(function (root) {
  const P = root.RULES.Game.prototype, { def } = root.RULES, { HALF, FAR } = root.SIGHT, RND = () => (root.RND || Math.random)(), die = n => 1 + Math.floor(RND() * n), rnd = a => a[RND() * a.length | 0], bend = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  // dc: what a hero must roll. eye: how far an unaware foe takes in what it sees, in hexes. ear: how close anyone who is not sneaking gets before they are heard. way: how many look toward the way in. turns: how often a foe looks round.
  const LEVELS = [
    { n: 'Off guard', dc: 8, eye: 5, ear: 2, way: 0, turns: 0, t: 'Half of them doze, and nobody is on watch.' },
    { n: 'At ease', dc: 11, eye: 7, ear: 2, way: .25, turns: .2, t: 'They are busy with each other. Now and then one looks up.' },
    { n: 'Watchful', dc: 14, eye: 9, ear: 3, way: .5, turns: .4, t: 'Sentries are posted, and they look around.' },
    { n: 'On alert', dc: 17, eye: 12, ear: 4, way: .8, turns: .6, t: 'They expect someone, and most of them watch the way in.' }
  ];
  const HOSTS = { order: 1, dead: -1 }, BY = { fight: [0, 1, 1, 2], hard: [1, 1, 2, 3], raid: [0, 1, 1, 2], boss: [2, 2, 3] }; // soldiers keep a better watch, and the dead a worse one
  const hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return (h ^ h >>> 13) >>> 0; };
  // The same place is always as watchful, so the map can say so beforehand.
  const wary = (sort, seed, host) => { const L = BY[sort] || BY.fight; return Math.max(0, Math.min(3, L[hash(seed) % L.length] + (HOSTS[host] || 0))); };
  // What a hero adds, and whether they roll twice: 1 keeps the higher, -1 the lower.
  const craft = D => { const S = root.ROADS && root.ROADS.SKILLS.stealth || [], lv = D.lv || 1, L = D.loud ? 1 : 0; return { mod: D.stealth ?? D.mod.dex + (S.includes(D.kind) ? lv >= 5 ? 3 : 2 : 0), m: (D.quiet ? 1 : 0) - L, loud: L }; };
  const odds = (c, m, dc) => { const p = Math.max(0, Math.min(1, (21 - dc + c.mod) / 20)); return m > 0 ? 1 - (1 - p) ** 2 : m < 0 ? p * p : p; };

  Object.assign(P, {
    level() { return LEVELS[this.S.wary ?? 1]; },
    scouts() { const q = this.S.q; return this.S.units.filter(u => u.side === 'hero' && u.D && !u.npc && !u.bound && !(q && q.u === u.id)); },
    // Which way everyone looks before anything has happened.
    pose() {
      const S = this.S, H = this.scouts(), L = this.level(), n = H.length, X = H.reduce((s, h) => s + this.tiles[h.tile].x, 0) / n, Z = H.reduce((s, h) => s + this.tiles[h.tile].z, 0) / n;
      for (const f of S.units) if (f.side === 'foe') { const T = this.tiles[f.tile]; if (RND() < L.way) { f.face = Math.atan2(X - T.x, Z - T.z) + (RND() - .5) * .9; continue; } const seen = a => this.tiles.reduce((s, t) => s + (this.spots(f, t.id, a) ? 1 : 0), 0); f.face = [0, 1, 2].map(() => RND() * 6.28).map(a => [seen(a), a]).sort((a, b) => b[0] - a[0])[0][1]; }
    },
    // Would this foe see someone who stands there and tries not to be seen? Its own cone, clear ground between them, and no further than its mind is on it. Even beside it, behind its back is unseen.
    gazes(f, t) { if (f.dead || f.hp <= 0 || f.cond.sleep || f.cond.blind) return false; const d = this.dist(f.tile, t); return d <= (f.calm ? this.level().eye : FAR) && bend(this.angle(f.tile, t) - (f.face ?? 0)) <= HALF && this.cover(f.tile, t) === 0; },
    // The same for anyone: those who do not hide are also seen over cover, and heard.
    notices(f, h) { if (h.cond.hidden) return this.gazes(f, h.tile); const d = this.dist(f.tile, h.tile), L = this.level(); return d <= L.ear || d <= L.eye && !f.cond.blind && this.sees(f, h.tile); },
    async spotted(h, f) { if (f.calm) this.wake(f); if (!h.cond.hidden) return; h.cond.hidden = 0; f.face = this.angle(f.tile, h.tile); this.log(`${f.name} sees ${h.name}.`); await this.fx.spotted(h, f); },
    // Every step in the open may be seen. Returns true if this one was.
    async glimpsed(u) {
      if (this.S.over || !this.up(u)) return false; let got = false;
      if (u.side === 'foe') { for (const h of this.foesOf(u)) if (h.cond.hidden && this.gazes(u, h.tile)) { await this.spotted(h, u); got = true; } return got; }
      for (const f of this.foesOf(u)) if ((u.cond.hidden || f.calm && this.S.wary != null) && this.gazes(f, u.tile)) { if (u.cond.hidden) await this.spotted(u, f); else this.wake(f); got = true; } return got;
    },
    // An unaware foe's turn: does it notice anyone now? If not, it may look another way, and that can be enough.
    async stirs(f) {
      const look = async () => { const h = this.foesOf(f).filter(h => this.notices(f, h)).sort((a, b) => this.dist(a.tile, f.tile) - this.dist(b.tile, f.tile))[0]; if (!h) return false; await this.spotted(h, f); return true; };
      if (await look()) return true; if (this.S.wary == null || f.cond.sleep || RND() >= this.level().turns) return false; f.face = (f.face ?? 0) + rnd([-1, 1]) * Math.PI / 3; await this.fx.glance(f); return look();
    },
    // A foe that knows someone is there but sees nobody: it goes to look, and searches.
    async search(u) {
      const H = this.foesOf(u); if (!H.length) return; const h = H.sort((a, b) => this.dist(a.tile, u.tile) - this.dist(b.tile, u.tile))[0]; await this.fx.pop(u, 'Searching'); u.res.move = Math.ceil(u.res.move / 2); await this.close(u); if (!this.up(u) || this.S.over || !h.cond.hidden || !this.up(h)) return;
      const n = die(20) + (def(u).pp || 10) - 10; if (this.dist(u.tile, h.tile) <= FAR && this.cover(u.tile, h.tile) < 9 && n >= (h.sly || 12)) return this.spotted(h, u); u.face = (u.face ?? 0) + (RND() - .5) * 3; await this.fx.glance(u); await this.glimpsed(u);
    },
    // ---------- before the battle ----------
    // Everyone rolls for themselves. slip: the party has already earned it, on the road.
    sneak() {
      const S = this.S, A = S.app, L = this.level(), H = this.scouts(); A.st = 'place';
      A.r = H.map(u => { const c = craft(u.D), m = Math.sign(c.m + (S.easy ? 1 : 0)), rolls = m ? [die(20), die(20)] : [die(20)], one = u.D.lucky ? rolls.map(r => r === 1 ? die(20) : r) : rolls, pick = m > 0 ? Math.max(...one) : m < 0 ? Math.min(...one) : one[0], total = pick + c.mod, ok = !!A.slip || total >= L.dc; u.sly = total; return { u: u.id, rolls: one, pick, mod: c.mod, m, total, dc: L.dc, ok }; });
      const up = H.filter(u => A.r.find(r => r.u === u.id).ok), all = up.length === H.length, foes = S.units.filter(u => u.side === 'foe'), first = Math.max(...foes.map(f => f.den ?? 0));
      for (const u of up) { u.cond.hidden = 1; u.snuck = 1; } for (const u of S.units) if (u.npc && all) u.cond.hidden = 1;
      // One clumsy hero is enough to rouse them. In a big place, that is only the nearest room.
      for (const f of foes) f.calm = all || (f.den != null ? f.den !== first : f.wait) ? 1 : 0; if (!all) for (const f of foes) if (!f.calm) { const h = H.filter(u => !u.snuck).sort((a, b) => this.dist(a.tile, f.tile) - this.dist(b.tile, f.tile))[0]; f.face = this.angle(f.tile, h.tile); }
      S.order = [...S.order.filter(i => S.units[i].snuck), ...S.order.filter(i => !S.units[i].snuck)]; return A.r;
    },
    snuck() { return this.S.units.filter(u => u.snuck); },
    // Where someone who got in unseen may wait: up to two turns' walk from the way in, not beside a foe, and nowhere a foe is looking.
    berths(u) {
      const home = this.S.app.home[u.id], was = u.tile; u.tile = home; const R = this.reach(u, 12), F = this.S.units.filter(f => f.side === 'foe' && !f.dead), T = this.traps().map(t => t.t); u.tile = was;
      return Object.keys(R).map(Number).filter(t => t === home ? !this.who(t, u) : !this.tiles[t].solid && !this.who(t, u) && !T.includes(t) && F.every(f => this.dist(f.tile, t) > 1 && !this.gazes(f, t)));
    },
    settleIn(u, t) { if (!this.berths(u).includes(t)) return false; u.tile = t; return true; },
    begin() { const S = this.S; delete S.app; for (const f of S.units) if (f.side === 'foe') f.shown = 0; }
  });

  // What a battle needs to know before it starts. M.wary comes from whoever sets the battle up; M.calm is a scouting gained beforehand.
  function set(g, M) { const S = g.S; if (M.wary == null && !M.slip) return; S.wary = M.calm || M.slip ? 0 : M.wary; if (M.calm) S.easy = 1; S.app = { st: 'roll', home: Object.fromEntries(S.units.map(u => [u.id, u.tile])), ...(M.slip ? { slip: 1 } : {}) }; g.pose(); }
  root.STEALTH = { LEVELS, wary, craft, odds, set };
})(typeof window === 'undefined' ? globalThis : window);
// ---------- on screen ----------
(function (root) {
  const X = root.STEALTH, { LEVELS, craft, odds } = X, RED = '#ff5a48', MINT = '#66e6c4', GOLD = '#ffd35a'; let G = null, S3 = null;
  const sg = n => (n < 0 ? '−' : '+') + Math.abs(n), EYE = 'M2 12c4-7 16-7 20 0-4 7-16 7-20 0M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6';
  X.join = (game, stage) => {
    G = game; S3 = stage;
    S3.fx.glance = async f => { if (SIGHT.dark(f)) { const e = S3.minis.get(f.id); if (e) e.m.rotation.y = f.face; return; } turn(f); await S3.wait(260); };
    S3.fx.spotted = async (h, f) => { SFX.play('miss'); if (S3.minis.has(f.id)) turn(f); S3.mark(h); await S3.fx.pop(h, 'Spotted'); if (root.UI) UI.refresh(); };
  };
  const turn = f => { const T = G.tiles[f.tile], a = f.face ?? 0; S3.turn(f, S3.board.pos(f.tile).clone().add(new THREE.Vector3(Math.sin(a), 0, Math.cos(a)))); };
  // How watchful a place is, as four eyes and a word.
  X.badge = w => { if (w == null) return ''; const L = LEVELS[w]; return `<p class="wary w${w}"><span aria-hidden="true">${[0, 1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= w ? 'on' : ''}"><path d="${EYE}"/></svg>`).join('')}</span><b>${L.n}</b><small>Stealth roll ${L.dc}+</small></p>`; };
  // The ground that foes in view are watching, for a hero who is still unseen. Each hex holds the foe who looks there.
  X.watched = u => { const W = {}; if (u.side !== 'hero' || !u.cond.hidden) return W; for (const f of G.foesOf(u)) if (f.seen) for (const T of G.tiles) if (!W[T.id] && G.gazes(f, T.id)) { W[T.id] = f; W.any = 1; } return W; };
  X.screen = o => {
    let sel = null, my = 0, free = [], eyes = {};
    const mine = u => !window.ONLINE || ONLINE.mine(u.kind), name = u => o.esc(o.hero1(u.kind)), unit = id => G.S.units[id];
    const scouted = () => { for (const f of G.S.units) if (f.side === 'foe' && !f.dead && G.scouts().some(h => G.dist(G.S.app.home[h.id], f.tile) <= 18)) f.shown = 1; SIGHT.look({ quick: 1, quiet: 1 }); };
    const frame = () => S3.frame([...new Set([...G.S.units.filter(u => u.side === 'hero' && !u.dead).map(u => u.tile), ...free, ...G.S.units.filter(f => f.side === 'foe' && f.seen && !f.dead && (f.den == null || f.den === Math.max(...G.S.units.map(x => x.den ?? 0)))).map(f => f.tile)])], 1);
    const head = () => { const L = G.level(); return `<h2>${o.esc(cap1(o.place()))}</h2>${X.badge(G.S.wary)}<p>${L.t}${G.S.easy ? ' You scouted ahead, so everyone rolls with advantage.' : ''}</p>`; }, cap1 = s => s[0].toUpperCase() + s.slice(1);
    const row = (u, r) => { const c = craft(u.D), m = Math.sign(c.m + (G.S.easy ? 1 : 0)), dc = G.level().dc, need = Math.max(1, dc - c.mod); return `<li class="${r ? r.ok ? 'in' : 'out' : ''}"><img src="${o.PIC(u.kind)}" alt=""><span class="grow"><b>${name(u)}</b><small>Stealth ${sg(c.mod)}${m < 0 ? ', keeps the lower of two rolls' + (c.loud ? ' in heavy armour' : '') : m > 0 ? ', keeps the higher of two rolls' : ''}</small></span><em>${r ? `${r.total}<small>${r.ok ? 'Unseen' : 'Noticed'}</small>` : `${need > 20 ? '–' : need + '+'}<small>${Math.round(odds(c, m, dc) * 100)}%</small>`}</em></li>`; };
    function ask(done = 0, busy) { const A = G.S.app; o.put(`${head()}<ul class="sneak">${G.scouts().map((u, i) => row(u, A.r && i < done ? A.r[i] : null)).join('')}</ul>${busy ? '' : '<button class="btn go" data-do="sneak">Roll to get in unseen</button>'}`); }
    async function roll() {
      if (o.mode !== 'plan' || G.S.app.st !== 'roll') return; const m = my; o.mode = 'busy'; const R = G.sneak(); o.keep(); if (!G.S.app.slip) for (let i = 0; i < R.length; i++) { ask(i, 1); const r = R[i], u = unit(r.u); await S3.fx.roll({ ...r, u, label: `${name(u)}: Stealth`, bless: 0, vs: 'DC' }); if (!o.live(m)) return; } ask(R.length, 1); await S3.wait(700); if (o.live(m)) return after();
    }
    function after() { for (const u of G.S.units) if (!u.dead) { S3.mark(u); if (u.side === 'foe') turn(u); } o.order(); if (!G.snuck().length) return ready(); o.mode = 'plan'; scouted(); sel = G.snuck().find(mine) || null; show(true); }
    function show(first) {
      if (!sel) { free = []; if (first) frame(); S3.grid(null); S3.active(null); return o.put(`<h2>The others choose where to wait</h2><p>${G.scouts().filter(mine).map(name).join(' and ')} was noticed and must start at the way in.</p>`); }
      free = G.berths(sel); eyes = {}; for (const f of G.S.units) if (f.side === 'foe' && f.seen && !f.dead) for (const T of G.tiles) if (!eyes[T.id] && !T.solid && G.gazes(f, T.id)) eyes[T.id] = f; if (first) frame(); S3.active(sel.id);
      S3.grid(id => id === sel.tile ? { line: '#ffffff', la: 1, fill: GOLD, fa: .75 } : free.includes(id) ? { line: MINT, la: 1, fill: '#a8fff0', fa: .42 } : eyes[id] ? { line: RED, la: .8, fill: RED, fa: .26 } : { la: .14 });
      const N = G.snuck().filter(mine), out = G.scouts().filter(u => !u.snuck); o.put(`<h2>Choose where ${name(sel)} waits</h2><p>Tap a lit hex. Red ground is being watched. ${out.length ? `${out.map(name).join(' and ')} ${out.length > 1 ? 'were' : 'was'} noticed and must start at the way in.` : 'Nobody knows you are here.'}</p>${N.length > 1 ? `<div class="lurk">${N.map(u => `<button data-do="lurk" data-u="${u.id}" aria-pressed="${u === sel}"><img src="${o.PIC(u.kind)}" alt="">${name(u)}</button>`).join('')}</div>` : ''}<button class="btn go" data-do="ready">${N.length > 1 ? 'All in place' : 'In place'}</button>`);
    }
    function ready() { if (!G.S.app) return; for (const u of G.snuck()) { const f = G.S.units.filter(f => f.side === 'foe' && !f.dead).sort((a, b) => G.dist(a.tile, u.tile) - G.dist(b.tile, u.tile))[0]; if (f) { u.face = G.angle(u.tile, f.tile); S3.turn(u, f.tile); } } G.begin(); SIGHT.look({ quiet: 1 }); S3.active(null); sel = null; return o.go(my); }
    return {
      open(m) { my = m; o.mode = 'plan'; if (G.S.app.st === 'place') return after(); if (G.S.app.slip) return roll(); S3.frame(G.scouts().map(u => u.tile), 1); ask(); },
      roll, settled(u, t) { const w = unit(u); if (!w || !G.S.app || !G.settleIn(w, t)) return; SFX.play('step'); S3.minis.get(u).m.position.copy(S3.board.pos(t)); S3.puff(t); scouted(); o.keep(); show(); }, again() { if (G.S.app && G.S.app.st === 'place') { if (!sel || !mine(sel)) sel = G.snuck().find(mine) || null; show(); } },
      ready() { if (o.mode === 'plan' && G.S.app.st === 'place') return ready(); }, pick(id) { sel = unit(id); SFX.play('tap'); show(); },
      tap(x, y) { if (!sel || G.S.app.st !== 'place') return; const h = S3.hit(x, y, [...free, ...G.snuck().map(u => u.tile)], true); if (h == null) return; const w = G.who(h); if (w && w !== sel && w.snuck && mine(w)) return this.pick(w.id); if (window.ONLINE && ONLINE.on) return h !== sel.tile && free.includes(h) && ONLINE.op('settle', [sel.id, h]); if (h === sel.tile || !G.settleIn(sel, h)) return; SFX.play('step'); S3.minis.get(sel.id).m.position.copy(S3.board.pos(h)); S3.puff(h); scouted(); o.keep(); show(); }
    };
  };
})(typeof window === "undefined" ? { STEALTH: {} } : window);
