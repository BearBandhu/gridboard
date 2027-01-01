// An adventure: a party of one to three, a great foe to bring down, and a map of paths that leads there. No drawing here, so tests can play it in node.
// J is a journey as in heroes.js, with J.run on top: {big, map, at, path, now, st, jobs, ...}. The older journey over nine boards has no J.run.
(function (root) {
  const { FOES, BOARDS, START } = root.DATA, { BASE, ITEMS, XP, MAX, build, can } = root.HERO, Q = root.QUEST, R = root.ROADS, { TRAPS, HURT, openGround } = root.RAIDS;
  const rnd = a => a[Math.random() * a.length | 0], die = n => 1 + (Math.random() * n | 0), chance = p => Math.random() < p, board = id => BOARDS.findIndex(b => b.id === id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), first = R.first, mix = L => L.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);

  // ---------- who holds the land ----------
  const HOSTS = {
    war: { n: 'Goblins and orcs', pool: ['goblin', 'goblinbow', 'goblin', 'wolf', 'orc', 'orc', 'ogre'], lead: ['goblin', 'orc', 'ogre'], face: ['goblin', 'orc', 'ogre'] },
    dead: { n: 'The dead', pool: ['skeleton', 'skelbow', 'zombie', 'zombie', 'ghoul'], lead: ['skeleton', 'ghoul', 'ghoul'], face: ['skeleton', 'zombie', 'ghoul'] },
    men: { n: 'Bandits', pool: ['bandit', 'bandit', 'banditbow', 'thug', 'thug'], lead: ['bandit', 'thug', 'knight'], face: ['bandit', 'banditbow', 'thug'] },
    order: { n: 'The household guard', pool: ['guard', 'guard', 'banditbow', 'thug', 'knight'], lead: ['guard', 'thug', 'knight'], face: ['guard', 'thug', 'knight'] },
    brood: { n: 'Kobolds and scaled things', pool: ['kobold', 'kobold', 'kobold', 'lizard', 'lizard', 'magmin'], lead: ['kobold', 'lizard', 'ogre'], face: ['kobold', 'lizard', 'magmin'] },
    wild: { n: 'Beasts', pool: ['wolf', 'wolf', 'spiderling', 'spider'], lead: ['wolf', 'spider'], face: ['wolf', 'spider'] },
    crawl: { n: 'Spiders and what they feed', pool: ['spiderling', 'spiderling', 'spider', 'goblin', 'ghoul'], lead: ['spiderling', 'spider', 'spider'], face: ['spiderling', 'spider', 'ghoul'] }
  };
  // The great foes. at: where they stand on each layout of their lair. toll: how hard, 1 to 3.
  const BIG = [
    { id: 'warlord', kind: 'warlord', name: 'Gorrash Ironjaw', title: 'Warlord of the high pass', lair: 'pass', at: [[2, 6], [2, 8], [1, 7]], place: "Gorrash's camp", hosts: ['war', 'wild'], toll: 1, t: 'He has eaten two armies, he says, and he means it both ways.', how: 'Hits hard and rages at half health, when weapons stop hurting him much. Bring spells.', won: 'The horn lies in the snow with nobody to blow it. Down in the valley, people start arguing about who will mend the road.' },
    { id: 'broodmother', kind: 'broodmother', name: 'Mother Silk', title: 'The weaver in the marsh', lair: 'marsh', at: [[5, 7], [6, 7], [4, 6]], place: "Mother Silk's marsh", hosts: ['crawl', 'wild'], toll: 1, t: 'Whole villages have gone to look for those who went to look.', how: 'Webs, venom and eggs that hatch all through the fight. Keep moving and kill the small ones.', won: 'The webs come down in the rain. A great many things are found in them, and some of them are still breathing.' },
    { id: 'hollow', kind: 'hollow', name: 'The Hollow King', title: 'Who was buried and minded', lair: 'crypt', at: [[1, 7], [3, 7], [2, 8]], place: "the Hollow King's hall", hosts: ['dead', 'men'], toll: 2, t: 'He was a poor king alive. He has had four hundred years to think of improvements.', how: 'Raises the dead every other round and strikes from across the hall. Do not let it drag on.', won: 'The crown rolls down the steps, one at a time. Nobody in the hall gets up to fetch it.' },
    { id: 'oathless', kind: 'oathless', name: 'Sir Aldric Blackmere', title: 'The oathless knight', lair: 'castle', at: [[2, 7], [2, 7], [2, 7]], place: 'Castle Blackmere', hosts: ['order', 'men'], toll: 2, t: 'He swore to guard the gate. He never said for whom.', how: 'Hard to hit, and at half health he recovers and strikes three times a turn. Spells that ask for a save get past the armour.', won: 'The gates of Blackmere stand open for the first time in eleven years. A goat walks in.' },
    { id: 'wyrm', kind: 'wyrm', name: 'Vharoxa', title: 'The ember queen', lair: 'roost', at: [[3, 7], [4, 7], [1, 7]], place: "Vharoxa's roost", hosts: ['brood', 'war'], toll: 3, t: 'The farmers used to pay her in cattle. Then she asked for the farmers.', how: 'Flies, and breathes fire over everyone who stands together. Spread out.', won: 'The mountain goes quiet. After a while snow begins to settle on the gold, as it never could before.' }
  ];
  // The great foe as things stand: what goes on in the world may have put someone else in their place (world.js).
  const W0 = () => root.MODS && root.MODS.quiet ? null : root.WORLD, big = J => { const b = BIG.find(b => b.id === J.run.big); return W0() ? W0().boss(J, b) : b; };

  // ---------- the map ----------
  // Rows 0 to 9 are stops and row 10 is the lair. Four paths start at the bottom, and from every stop there are at least two ways on.
  const ROWS = 10, COLS = 6, NAMES = {
    fight: { track: ['Crow lane', 'The hanging oaks', 'Charcoal path', 'Widow\'s wood'], ford: ['Stony ford', 'The washing place', 'Cold crossing', 'Miller\'s shallows'], camp: ['An abandoned camp', 'The burnt wagons', 'Old picket line'], hill: ['Gallows hill', 'The sheep walk', 'Wind gap', 'Beacon rise'] },
    hard: { hollow: 'Goblin Hollow', crypt: 'The Sunken Crypt', pass: 'Frostfang Pass', marsh: 'The Drowned Marsh', forge: 'The Ember Forge', roost: 'The Red Roost', market: 'Lanternford square', warrens: 'The Iron Warrens', castle: 'Blackmere outworks' },
    raid: { dungeon: ['The Salt Gaol', 'Under Harrow Mill', 'The Debtor\'s Stair', 'Old Warden\'s Keep'], ruin: ['The Broken Abbey', 'Saint Orla\'s', 'The Thornwalls', 'Ashlar Court'], fort: ['Fort Cutter', 'The Tollhouse', 'Greywatch', 'Ravenhold'] },
    town: ['Pennywick', 'Saltmarrow', 'Three Chimneys', 'Upper Nettle', 'Lower Nettle', 'Cobb\'s End', 'Marlstone'], camp: ['A dry hollow', 'Under the big rock', 'The shepherd\'s hut', 'A ring of old stones', 'The lee of the wall'], event: ['Something on the road']
  };
  function chart(B) {
    const at = {}, id = (r, c) => r * COLS + c, stop = (r, c) => at[id(r, c)] ||= { id: id(r, c), r, c, to: [] };
    // Every stop leads on to two or three others, never more than a lane away. With two ways from everywhere some paths must cross (a row would otherwise need one stop more than the row before),
    // so neighbours may swap lanes, as seldom as it can be done and at most twice in a row of stops.
    let now = mix([...Array(COLS).keys()]).slice(0, COLS - 2).sort((a, b) => a - b); for (const c of now) stop(0, c);
    for (let r = 0; r < ROWS - 1; r++) {
      const all = []; (function lay(i, L, w, x) {
        if (i === now.length) { const n = new Set(L.flat()).size; if (n > 2 && n < COLS) all.push([L, w * (n === 4 ? 1 : n < 4 ? .3 : .008)]); return; }
        const c = now[i], last = L[i - 1], over = last && now[i - 1] === c - 1 && last.includes(c);
        for (const [D, v] of [[[-1, 0], 1], [[0, 1], 1], [[-1, 1], .8], [[-1, 0, 1], 1.6]]) if (c + D[0] >= 0 && c + D[D.length - 1] < COLS && !(over && D[0] < 0 && x > 1)) lay(i + 1, [...L, D.map(d => c + d)], w * v * (over && D[0] < 0 ? .12 : 1), x + (over && D[0] < 0));
      })(0, [], 1, 0);
      let x = Math.random() * all.reduce((t, a) => t + a[1], 0); const [L] = all.find(a => (x -= a[1]) < 0) || all[0];
      now.forEach((c, i) => { stop(r, c).to = L[i].map(k => stop(r + 1, k).id); }); now = [...new Set(L.flat())].sort((a, b) => a - b);
    }
    const N = Object.values(at).sort((a, b) => a.id - b.id), row = r => N.filter(n => n.r === r), from = n => N.filter(m => m.to.includes(n.id)), STOP = ['camp', 'shop', 'town'];
    for (const n of N) if (n.r === 0) n.t = 'fight'; else if (n.r === ROWS - 1) n.t = 'camp';
    // What else can be picked where this stop can be picked: a choice between two of the same is hardly one.
    const beside = n => from(n).flatMap(m => m.to).filter(i => i !== n.id).map(i => at[i].t);
    // The last night: always a camp within reach, and a town beside it where there is room for one.
    for (const n of mix(row(ROWS - 1))) if (from(n).every(m => m.to.every(i => i === n.id || at[i].t === 'camp'))) n.t = 'town';
    // Something for everyone halfway up: every path can shop or rest on row 4. Then the big places, then the rest by lot.
    const fits = (n, t) => !(STOP.includes(t) && (from(n).some(m => STOP.includes(m.t)) || N.some(m => n.to.includes(m.id) && STOP.includes(m.t)))) && !(['raid', 'hard'].includes(t) && n.r < 3) && !(t === 'raid' && from(n).some(m => m.t === 'raid')) && !(t === 'event' && from(n).some(m => m.t === 'event'));
    mix(row(4)).forEach((n, i) => { n.t = i === 0 ? 'town' : i === 1 ? 'shop' : rnd(['town', 'shop', 'camp']); });
    { const L = mix(row(7)); L.forEach((n, i) => { n.t = i === 0 ? 'raid' : i === 1 ? 'hard' : rnd(['raid', 'hard', 'fight']); }); } { const L = mix(N.filter(n => n.r === 3 || n.r === 5)); L.slice(0, 2).forEach((n, i) => { n.t = i ? 'raid' : rnd(['raid', 'hard']); }); }
    for (const n of N) if (!n.t) { const bag = n.r < 3 ? ['fight', 'fight', 'event', 'event', 'shop'] : ['fight', 'fight', 'fight', 'event', 'event', 'shop', 'camp', 'town', 'hard', ...(B.deep ? ['raid', 'hard', 'hard'] : [])], ok = bag.filter(t => fits(n, t)), new1 = ok.filter(t => !beside(n).includes(t)); n.t = rnd(new1.length ? new1 : ok.length ? ok : ['fight']); }
    const used = {}, name = (k, L) => { const u = used[k] ||= [], f = L.filter(x => !u.includes(x)), v = rnd(f.length ? f : L); u.push(v); return v; }, other = Object.keys(HOSTS).filter(h => !B.hosts.includes(h) && !HOSTS[h].world);
    const nm = (n, k) => (B.names && n.r > 3 ? B.names : NAMES)[k];
    for (const n of N) {
      n.dx = +(Math.random() * .5 - .25).toFixed(2); n.dy = +(Math.random() * .36 - .18).toFixed(2); if (['fight', 'hard', 'raid'].includes(n.t)) n.host = chance(n.r > 5 ? .75 : .5) ? rnd(B.hosts) : rnd(other);
      if (n.t === 'fight') { n.b = rnd(Object.keys(nm(n, 'fight'))); n.plan = root.DATA.draw(board(n.b)); n.name = name('f' + n.b, nm(n, 'fight')[n.b]); }
      else if (n.t === 'hard') { n.b = name('h', Object.keys(nm(n, 'hard')).filter(b => b !== B.lair && (n.r > 4 || !['castle', 'warrens', 'roost'].includes(b)))); n.plan = root.DATA.draw(board(n.b)); n.name = nm(n, 'hard')[n.b]; }
      else if (n.t === 'raid') { n.b = name('r', ['dungeon', 'ruin', 'fort']); n.plan = root.DATA.draw(board(n.b)); n.name = name('r' + n.b, nm(n, 'raid')[n.b]); }
      else if (n.t === 'shop') { n.who = rnd(Object.keys(TRADE)); n.name = TRADE[n.who].n; } else n.name = name(n.t, nm(n, n.t));
    }
    const lair = { id: ROWS * COLS, r: ROWS, c: (COLS - 1) / 2, dx: 0, dy: 0, t: 'boss', to: [], b: B.lair, plan: root.DATA.draw(board(B.lair)), name: B.place, host: B.hosts[0] }; for (const n of row(ROWS - 1)) n.to = [lair.id]; N.push(lair); return N;
  }
  const node = (J, id = J.run.at) => J.run.map.find(n => n.id === id) || null, open = J => J.run.over || J.run.now ? [] : J.run.at == null ? J.run.map.filter(n => n.r === 0).map(n => n.id) : node(J).to;

  // ---------- setting out ----------
  // party: one to three kinds of hero. J may already hold what the player changed about them.
  function begin(J, id) {
    const n = J.party.length, B = BIG.find(b => b.id === id); J.gold = 40 + 20 * (3 - n); J.pots = n === 1 ? 4 : 3; J.run = { v: 1, rows: ROWS, big: id, map: B.mod ? root.MODS.map(B) : chart(B), at: null, path: [], now: null, st: {}, jobs: [], kills: 0, fights: 0, sprung: 0, over: null }; J.next = {}; J.road = null; R.state(J); if (root.MODS) { root.MODS.begun(J); root.MODS.sync(J); } if (W0()) { W0().state(J); if (chance(.6)) W0().hear(J, 'start'); } state(J); J.t = Date.now(); return J;
  }
  // Health and spell slots between battles. Follows the heroes as they grow or change what they wear.
  function state(J) {
    const st = J.run.st; for (const k of J.party) { const D = Q.sheet(J, k), s = st[k] ||= { hp: D.hp, max: D.hp, slots: D.slots ? [...D.slots] : null, full: D.slots ? [...D.slots] : null }; if (s.max !== D.hp) { s.hp = clamp(s.hp + D.hp - s.max, 1, D.hp); s.max = D.hp; } if (D.slots) { const F = s.full || []; s.slots = D.slots.map((n, i) => clamp((s.slots && s.slots[i] || 0) + n - (F[i] || 0), 0, n)); s.full = [...D.slots]; } } return st;
  }
  const mend = (J, f, who = J.party) => { const st = state(J); for (const k of who) st[k].hp = Math.min(st[k].max, st[k].hp + Math.ceil(st[k].max * f)); }, ache = (J, who, f) => { const st = state(J); for (const k of who) if (st[k]) st[k].hp = Math.max(1, st[k].hp - Math.round(st[k].max * f)); };
  const slotsBack = (J, f, who = J.party) => { const st = state(J); for (const k of who) if (st[k].slots) st[k].slots = st[k].slots.map((n, i) => Math.min(st[k].full[i], n + Math.ceil(st[k].full[i] * f))); }, hurt = (J, who = J.party) => { const st = state(J); return who.some(k => st[k].hp < st[k].max); }, spent = (J, who = J.party) => { const st = state(J); return who.some(k => st[k].slots && st[k].slots.some((n, i) => n < st[k].full[i])); };
  // A short rest after every won battle: a little health, and the lowest spent spell slot.
  function breath(J) { mend(J, .15); const st = state(J); for (const k of J.party) { const s = st[k], i = s.slots ? s.slots.findIndex((n, i) => n < s.full[i]) : -1; if (i < 0) continue; if (Q.sheet(J, k).pact) s.slots = s.full.slice(); else s.slots[i]++; } }
  // Between battles: a potion, or a healer's spell.
  const alone = J => J.own ? [root.SHARES.who(J)] : J.party; // whom a bed, a bandage or a night's work is for: at a table everyone sees to their own hero
  function drink(J, k) { const s = state(J)[k]; if (!J.pots || s.hp >= s.max) return 0; J.pots--; const n = die(4) + die(4) + 2, was = s.hp; s.hp = Math.min(s.max, s.hp + n); return s.hp - was; }
  // Who can cast Cure wounds between battles, the cleric first.
  const healer = (J, who = J.party) => { const st = state(J); return ['cleric', ...who].find(k => who.includes(k) && st[k].slots && st[k].slots.some(n => n > 0) && Q.sheet(J, k).acts.some(a => a.id === 'cure')); };
  function cure(J, k, who) { const st = state(J), w = healer(J, who), c = st[w], s = st[k]; if (!c || s.hp >= s.max) return 0; const i = c.slots.findIndex(n => n > 0); if (i < 0) return 0; c.slots[i]--; const m = Q.sheet(J, w).mod; let n = w === 'cleric' ? m.wis + 3 + i : w === 'paladin' ? m.cha : m.wis; for (let q = 0; q <= i; q++) n += die(8); const was = s.hp; s.hp = Math.min(s.max, s.hp + n); return s.hp - was; }

  // ---------- how strong foes are ----------
  // Foes grow with the road, not with the party: a party that has gathered levels and gear is ahead of them.
  const TUNE = { all: 1, fight: .66, hard: .88, raid: .5, boss: .34 };
  const depth = J => { const n = node(J); return n ? n.d ?? n.r : 0; }, pace = d => Math.min(5, 1 + d * .4), gap = L => L >= MAX ? 0 : XP[L] - XP[L - 1];
  const might = (k, L) => R.might(build(k, L, {})), share = L => R.SHARE[L];
  function want(J, d = depth(J)) { const L = pace(d), a = Math.floor(L), z = Math.min(5, a + 1), f = L - a, n = J.party.length, deep = BIG.find(b => b.id === J.run.big).deep || 1, at = l => J.party.reduce((s, k) => s + might(k, l), 0) * share(l); return (at(a) * (1 - f) + at(z) * f) * (n === 1 ? .8 : n === 2 ? .95 : 1) * TUNE.all * deep; }
  const trapSet = (L, lv, n) => mix(L).slice(0, n).map(s => { const k = rnd(s.den == null ? ['pit', 'dart', 'fire', 'net', 'rune'] : ['pit', 'pit', 'dart', 'fire', 'fire', 'net', 'rune', 'bell']); return { t: s.t, k, den: s.den ?? null, dc: 12 + (Math.random() * 6 | 0), sdc: 11 + (lv >> 1), dmg: HURT[lv] }; });
  // What a battle at this stop needs to start. Fixed once the party arrives, so leaving and coming back changes nothing.
  // How well a stop is watched, 0 to 3. The map tells the player.
  const watchful = n => n.lvl != null ? (w => w < 0 ? undefined : w)(root.MODS.LV[n.lvl].l.wary) : root.STEALTH ? root.STEALTH.wary(n.t, n.id + n.name + n.plan, n.host) : undefined;
  function muster(J) {
    const n = node(J); if (n.lvl != null) { const L = root.MODS.field(J, n.lvl); L.M.run = n.t; return L; } const bi = board(n.b), B = root.DATA.use(bi, n.plan), H = HOSTS[n.host], W = want(J), P = J.party.length, lv = Math.round(pace(depth(J))), M = { party: J.party.map(k => Q.sheet(J, k)), recruit: null, pots: J.pots, chest: false, ...Q.boons(J, true), sore: [], state: state(J), run: n.t, wary: watchful(n) }, pot = J.run.jobs.find(j => j.k === 'escort' && !j.done && !j.lost); if (pot) M.allies.push({ kind: pot.kind, name: pot.name, tough: 1.4 });
    const g = new root.RULES.Game(); g.load(bi); const id = ([r, c]) => r * B.W + c;
    // One great foe and a few guards.
    const last = (X, at, spots, pool, k) => { const o = R.buy(J, { pool, want: W * k, few: P + 1 }), F = spots.slice(0, o.foes.length); Object.assign(M, { foes: [[X.kind, ...at, 0, 0, X.name, 1], ...o.foes.slice(0, F.length).map((k, i) => [k, ...F[i], 0])], grit: o.grit, tough: [.5, .78, 1.05][P - 1], soft: P === 1 ? 1 : 0, goal: { type: 'leader', n: X.name } }); };
    if (n.t === 'fight') { const o = R.buy(J, { pool: H.pool, want: W * TUNE.fight }), L = R.lay(bi, o.foes, B.mid && chance(.18) ? 'ring' : 'ahead', 0, B.mid ? {} : { zone: [0, Math.min(...(B.start || START).map(p => p[0])) - 4] }); Object.assign(M, { foes: L.foes, starts: L.starts, grit: o.grit, goal: { type: 'all' } }); if (chance(.35)) M.traps = trapSet(openGround(g, [...L.starts.map(id), ...L.foes.map(f => f[1] * B.W + f[2])]).map(t => ({ t })), lv, 1 + (Math.random() * 2 | 0)); }
    if (n.t === 'hard' && n.last) last(n.last, [...B.boss], B.spots.filter(s => !s.den).map(s => s.at), H.pool, TUNE.boss * .9);
    else if (n.t === 'hard') { const o = R.buy(J, { pool: H.pool, lead: H.lead, want: W * TUNE.hard, few: Math.ceil(P * 1.7) + 2 }), F = B.foes.slice(0, Math.max(o.foes.length, 1)), S = (B.start || START), more = openGround(g, S.map(id)).filter(t => S.every(s => g.dist(t, id(s)) > 8) && !F.some(f => id([f[1], f[2]]) === t)); Object.assign(M, { foes: o.foes.map((k, i) => { const f = F[i]; if (f) return [k, f[1], f[2], 0, f[4] || 0]; const t = more.splice(Math.random() * more.length | 0, 1)[0]; return t == null ? null : [k, g.tiles[t].row, g.tiles[t].col, 0]; }).filter(Boolean), grit: o.grit, goal: { type: 'all' } }); M.traps = trapSet(openGround(g, [...S.map(id), ...M.foes.map(f => f[1] * B.W + f[2])]).map(t => ({ t })), lv, 1 + (Math.random() * 3 | 0)); }
    if (n.t === 'raid' || n.t === 'boss' && B.raid) {
      const X = n.t === 'boss' && big(J); // the great foe may have a whole dungeon round it
      const foes = []; let grit = 0, k = 0; for (const [den, r] of X ? [[2, .6], [1, .65], [0, .5]] : [[2, .8], [1, .9], [0, 1.1]]) { const spots = mix(B.spots.filter(s => s.den === den)), o = R.buy(J, { pool: X ? HOSTS[X.hosts[0]].pool : H.pool, ...(den || X ? {} : { lead: H.lead }), want: W * TUNE.raid * r * (X && !den && W0() ? W0().few(J) : 1), few: den ? spots.length : spots.length + 1 }); grit += o.grit; k++; let L = o.foes.slice(); if (!den) { const m = X ? X.kind : L.shift(); foes.push([m, ...B.boss, 0, 1, X ? X.name : rnd(MASTER[n.host] || H.masters), 1, 0]); } const bow = L.filter(x => FOES[x].atk.some(a => a.range > 10)), rest = L.filter(x => !bow.includes(x)), up = spots.filter(s => s.high), flat = spots.filter(s => !s.high); for (const x of [...bow, ...rest]) { const s = bow.includes(x) && up.length ? up.pop() : flat.length ? flat.pop() : up.pop(); if (s) foes.push([x, ...s.at, 0, 1, null, 0, den]); } }
      Object.assign(M, { foes, grit: grit / k, goal: { type: 'leader', n: foes.find(f => f[6])[5] }, quiet: 1, traps: trapSet(B.traps.map(t => ({ t: id(t.at), den: t.den })), lv, 4 + (Math.random() * 3 | 0)) });
      if (X) { Object.assign(M, { tough: [.5, .78, 1.05][P - 1], soft: P === 1 ? 1 : 0 }); if (W0()) W0().arm(J, M); }
      else M.boxes = [...B.caches.map(c => ({ t: id(c), o: 0, ...rnd([{ gold: 15 + n.r * 6 }, { gold: 20 + n.r * 8 }, { pot: 1 }]) })), { t: id(B.big), o: 0, big: 1, gold: 60 + n.r * 22, item: loot(J, tier(depth(J))) }].map(b => ({ ...b, say: b.item ? ITEMS[b.item].n : b.pot ? 'A healing potion' : b.gold + ' gold' }));
    }
    if (n.t === 'boss' && !B.raid) {
      const X = big(J), at = X.at[B.plan] || X.at[0], o = R.buy(J, { pool: HOSTS[X.hosts[0]].pool, want: W * TUNE.boss * (W0() ? W0().few(J) : 1), few: P + 1 }), F = B.foes.filter(f => g.dist(id([f[1], f[2]]), id(at)) > 0).slice(0, o.foes.length);
      Object.assign(M, { foes: [[X.kind, ...at, 0, 0, X.name, 1], ...o.foes.slice(0, F.length).map((k, i) => [k, F[i][1], F[i][2], 0])], grit: o.grit, tough: [.5, .78, 1.05][P - 1], soft: P === 1 ? 1 : 0, goal: { type: 'leader', n: X.name } }); if (W0()) W0().arm(J, M);
    }
    return { bi, M };
  }
  const MASTER = { war: ['Skrag the Counter', 'Old Notch-Ear', 'Bitter Ulga'], dead: ['The Sexton', 'Brother Unquiet', 'The Late Reeve'], men: ['Harl Two-Coats', 'Meg Sorrow', 'The Bookkeeper'], order: ['Serjeant Vole', 'The Castellan', 'Dame Ottoline'], brood: ['Yip the Elder', 'Scald', 'Kesh-of-the-Hoard'], crown: ['Captain Hale', 'The Sheriff of Harrow'], vael: ['Captain Orsk', 'The Quartermaster'], sick: ['The First to Cough', 'Nurse Amity'], cult: ['The Candle-Warden', 'Brother Drip'], wild: ['The Grey Dam', 'Old Hunger'], crawl: ['The Spinster', 'Eight-of-Eight'] };

  // ---------- what is won ----------
  const tier = d => d >= 7 ? 3 : d >= 4 ? 2 : 1, PAY = { fight: [.5, 1], hard: [.95, 2.2], raid: [1.35, 2.6], boss: [0, 6] };
  const free = (J, t, slot, one) => { const own = Q.owned(J); return Object.keys(ITEMS).filter(i => ITEMS[i].tier <= t && ITEMS[i].tier > 0 && !own.includes(i) && (!slot || slot.includes(ITEMS[i].slot)) && (one ? [one] : J.party).some(k => can(k, i) && OUTFIT.suits(k, J.heroes[k], i))); }, loot = (J, t, one) => { const L = free(J, t, null, J.own && one), top = L.filter(i => ITEMS[i].tier === t); return rnd(top.length && chance(.65) ? top : L) || null; };
  // xp is a share of the way from one level to the next at this point on the road. Says how many levels were gained.
  function learn(J, f, d = depth(J)) { const was = Q.lv(J), n = Math.round(gap(Math.min(4, Math.floor(pace(d)))) * f / 5) * 5; J.xp += n; state(J); return { xp: n, was, now: Q.lv(J) }; }
  const purse = (J, f) => Math.round((22 + depth(J) * 13) * f * (.85 + Math.random() * .3) / 5) * 5;
  // Takes health, slots and potions back from a finished battle. Whoever fell gets up again with a quarter of their health.
  function carry(J, S) {
    const st = state(J), win = S.over === 'win'; J.pots = Math.max(0, S.pots); const fell = []; for (const u of S.units) if (u.D && u.side === 'hero' && st[u.kind]) { const s = st[u.kind], down = u.dead || u.hp <= 0; if (down || u.fell) fell.push(u.kind); s.hp = clamp(down || !win ? Math.max(1, Math.round(s.max * .25)) : u.hp, 1, s.max); if (s.slots && u.slots) s.slots = u.slots.map((n, i) => Math.min(n, s.full[i])); }
    J.run.fights++; J.run.sprung += S.sprung || 0; const dead = S.units.filter(u => u.side === 'foe' && u.dead && !u.away); J.run.kills += dead.length; J.next = J.next || {}; if (win) J.run.news = tally(J, S, dead, fell); return fell;
  }
  // A battle at a stop is over. A lost one ends the adventure.
  const mineOf = (J, k, f) => J.own && J.own[k] ? root.SHARES.as(J, k, f) : f();
  function settle(J, S) {
    const n = node(J), fell = carry(J, S), win = S.over === 'win'; J.next = {}; if (!win) { J.run.over = 'lost'; J.t = Date.now(); return { win, fell }; } const G = { win, fell, chests: [], news: J.run.news || [], t: n.t, was: Q.lv(J) }; delete J.run.news;
    if (n.lvl != null && root.MODS.LV[n.lvl].l.after) G.news = [root.MODS.LV[n.lvl].l.after, ...G.news]; const P = PAY[n.t]; Object.assign(G, learn(J, P[0])); G.gold = purse(J, P[1]); J.gold += G.gold; for (const b of S.boxes || []) if (b.o) mineOf(J, b.by, () => { if (b.gold) J.gold += b.gold; if (b.pot) J.pots += b.pot; if (b.item) J.bag.push(b.item); G.chests.push(b.say); if (J.own) (G.by ||= {})[b.say] = b.by; });
    if (n.t === 'boss') { J.run.over = 'won'; J.t = Date.now(); return G; }
    if (n.last) { G.last = n.last.kind; if (W0()) W0().fell(J); mend(J, .35); slotsBack(J, .5); } // the lair is still to come
    if (n.t === 'fight') { if (chance(.3)) { J.pots++; G.found = 'A healing potion'; } else if (chance(.3)) { const i = loot(J, tier(depth(J))); if (i) { J.bag.push(i); G.item = i; } } } else { const L = J.own ? [] : Q.offers(J, tier(depth(J))); if (J.own) root.SHARES.rewards(J, tier(n.r)); else if (L.length) J.pick = L; else { J.pots += 2; G.found = 'Two healing potions'; } }
    breath(J); J.run.now = { ...J.run.now, done: 1 }; G.now = Q.lv(J); if (W0() && n.host && W0().talks(n.host) && chance(S.units.some(u => u.snuck) ? .5 : .25)) G.heard = W0().hear(J, 'foe'); state(J); J.t = Date.now(); return G;
  }

  // ---------- side jobs ----------
  // hunt: beat so many of one sort. deliver: reach the next stop with people in it. escort: keep someone alive through the next battle. relic: win a big place. clean: win with nobody falling. sprung: foes caught in traps.
  const JOBS = [
    { k: 'hunt', host: 'war', kinds: ['goblin', 'goblinbow', 'orc', 'ogre'], n: 4, who: 'captain', t: 'Goblin ears', say: '"Four of them took my cart," the captain says. "I do not mind which four."', ask: 'Beat 4 goblins, orcs or ogres.' },
    { k: 'hunt', host: 'dead', kinds: ['skeleton', 'skelbow', 'zombie', 'ghoul'], n: 4, who: 'oracle', t: 'Put them back', say: '"They were buried properly," she says. "I did it myself. Would you kindly do it again?"', ask: 'Lay 4 of the dead to rest.' },
    { k: 'hunt', host: 'men', kinds: ['bandit', 'banditbow', 'thug', 'guard', 'knight'], n: 4, who: 'keeper', t: 'Bad customers', say: '"They drank for nine days and paid for one. I would like the other eight taken out of them."', ask: 'Beat 4 armed men.' },
    { k: 'hunt', host: 'wild', kinds: ['wolf', 'spider', 'spiderling'], n: 3, who: 'fisher', t: 'Teeth in the reeds', say: '"I had a dog," says the fisher. "I would like the dog to have been the last."', ask: 'Beat 3 wolves or spiders.' },
    { k: 'deliver', who: 'maid', t: 'A letter, not to be read', say: '"It is for my sister. She is one town on, or the next. If the seal is broken she will know, and so will I."', ask: 'Carry the letter to the next merchant or town.' },
    { k: 'deliver', who: 'peddler', t: 'The heavy little box', say: '"Do not shake it. If it starts to hum, sing to it. Any song will do. Not a sad one."', ask: 'Carry the box to the next merchant or town.' },
    { k: 'escort', kind: 'elder', name: 'Old Bettany', who: 'elder', t: 'Old Bettany wants to see it', say: '"I have lived here eighty years and never seen a battle," she says. "I shall bring my own basket."', ask: 'Keep Old Bettany alive through your next battle.' },
    { k: 'relic', who: 'oracle', t: 'The other half of the bell', say: '"We have the bottom half," she says. "It does not ring so much as complain."', ask: 'Find the bell in the next dungeon, ruin or fortress you clear.' },
    { k: 'relic', who: 'smith', t: 'My grandfather\'s hammer', say: '"He went in with it and did not come out with it. He did come out. We heard about the hammer for forty years."', ask: 'Find the hammer in the next dungeon, ruin or fortress you clear.' },
    { k: 'clean', who: 'matron', t: 'A wager on your health', say: '"I have bet good money that you will all still be standing after your next fight. Be so kind."', ask: 'Win a battle without anyone falling.' },
    { k: 'sprung', n: 1, who: 'child', t: 'I want to see one fall in', say: '"My brother says they know where the traps are," says the child. "I say they do not. We have a frog riding on it."', ask: 'Make a foe set off a trap.' }
  ];
  const JP = { hunt: [.35, 1.5], deliver: [.2, 1], escort: [.4, 1.6], relic: [.4, 1.2, 1], clean: [.25, 1.2], sprung: [.25, 1] };
  const jobPay = (J, k) => { const [f, g, i] = JP[k], d = depth(J); return { f, gold: Math.round((22 + d * 13) * g / 5) * 5, item: !!i, d }; };
  function take(J, job) { const by = J.own ? root.SHARES.who(J) : undefined; if (job.taken || J.run.jobs.filter(j => !j.done && !j.lost && j.by === by).length >= 3) return false; J.run.jobs.push({ ...job, had: 0, from: J.run.at, ...(by ? { by } : {}) }); job.taken = by || 1; return true; }
  function pay(J, j) { j.done = 1; const L = learn(J, j.pay.f, j.pay.d); let item = null; mineOf(J, j.by, () => { J.gold += j.pay.gold; if (j.pay.item) { item = loot(J, tier(depth(J)), j.by); if (item) J.bag.push(item); } }); return `${j.t}: done${J.own && J.own[j.by] ? ' by ' + (Q.made(J, j.by) || {}).name : ''}. ${L.xp ? L.xp + ' XP and ' : ''}${j.pay.gold} gold${item ? ', and ' + ITEMS[item].n : ''}.`; }
  function tally(J, S, dead, fell) {
    const out = [], t = J.run.now && node(J).t; for (const j of J.run.jobs) { if (j.done || j.lost) continue; if (j.k === 'hunt') { j.had = Math.min(j.n, j.had + dead.filter(u => !j.kinds || j.kinds.includes(u.kind)).length); if (j.had >= j.n) out.push(pay(J, j)); } if (j.k === 'clean' && !fell.length) out.push(pay(J, j)); if (j.k === 'sprung' && S.sprung) out.push(pay(J, j)); if (j.k === 'relic' && t === 'raid') out.push(pay(J, j)); if (j.k === 'escort') { const u = S.units.find(u => u.npc && u.name === j.name); if (u && !u.dead) out.push(pay(J, j)); else if (u) { j.lost = 1; out.push(`${j.t}: ${j.name} did not make it.`); } } } return out;
  }

  // ---------- merchants, towns and camps ----------
  const POT = 45, TRADE = {
    pedlar: { n: 'A pedlar', kind: 'peddler', slots: null, say: '"Everything here belonged to somebody careful," says the pedlar. "So it is hardly used."' },
    arms: { n: 'A travelling smith', kind: 'smith', slots: ['weapon', 'off', 'bow', 'armour', 'hands'], say: 'The smith does not greet you. He looks at your armour, and winces.' },
    curios: { n: 'A dealer in curios', kind: 'merchant', slots: ['boots', 'back', 'head', 'charm'], say: '"Touch nothing," says the dealer. "Or touch it and buy it. I am flexible."' }
  }, SHOPS = {
    smith: { n: 'The smithy', kind: 'smith', slots: ['weapon', 'off', 'bow', 'armour', 'hands'], say: 'It is hot and loud, and everything on the wall is sharper than it needs to be.' },
    curios: { n: 'The curio shop', kind: 'merchant', slots: ['boots', 'back', 'head', 'charm'], say: 'A bell rings when you open the door, and again, a little later, on its own.' },
    apothecary: { n: 'The apothecary', kind: 'maid', slots: [], say: 'Rows of bottles, all labelled. Some labels have been crossed out and written again in a shakier hand.' },
    inn: { n: 'The inn', kind: 'keeper', slots: [], say: '"Beds are clean," says the keeper. "I would not say that about the people in them."' },
    shrine: { n: 'The shrine', kind: 'oracle', slots: [], say: 'It is quiet in here. Someone has left a pair of boots at the altar, with a note.' }
  };
  const goods = (J, slots, n, d) => mix(free(J, tier(d), slots)).slice(0, n).sort((a, b) => ITEMS[a].cost - ITEMS[b].cost);
  // Two plain things that are only worth having for how they look.
  const styles = (J, slots, n = 2) => { const own = Q.owned(J); return mix(Object.keys(ITEMS).filter(i => ITEMS[i].style && !own.includes(i) && (!slots || slots.includes(ITEMS[i].slot)) && J.party.some(k => can(k, i)))).slice(0, n); };
  // A smith always has the plain weapon that somebody's fighting style is waiting for.
  const wanted = (J, slots) => !slots || !slots.includes('weapon') ? [] : [...new Set(J.party.flatMap(k => { const h = J.heroes[k], st = (h.picks && h.picks.style || [])[0]; return st && OUTFIT.lacks(st, h.gear) ? (OUTFIT.MEET[st] || []).filter(i => can(k, i)).slice(0, 2) : []; }))].filter(i => !Q.owned(J).includes(i));
  // Things that are not for wearing. go: what they do.
  const HELP = {
    bed: { n: 'Beds for the night', d: 'Everyone wakes with full health and all spell slots.', own: 'You wake with full health and all your spell slots.', c: J => (12 + 8 * Q.lv(J)) * alone(J).length, off: J => !hurt(J, alone(J)) && !spent(J, alone(J)) && (J.own ? 'You are rested' : 'Everyone is rested'), go: J => { mend(J, 1, alone(J)); slotsBack(J, 1, alone(J)); } },
    dress: { n: 'Dress your wounds', d: 'Everyone recovers half their health.', own: 'You recover half your health.', c: J => (5 + 5 * Q.lv(J)) * alone(J).length, off: J => !hurt(J, alone(J)) && (J.own ? 'You are not hurt' : 'Nobody is hurt'), go: J => mend(J, .5, alone(J)) },
    bless: { n: 'A blessing', d: 'In the next battle, +1d4 to every attack and save.', c: J => 25 + 10 * Q.lv(J), off: J => J.next.bless && 'Already blessed', go: J => { J.next.bless = 1; } },
    sword: { n: 'Hire a sword', d: 'Somebody large fights beside you in the next battle.', c: J => 40 + 25 * Q.lv(J), off: J => J.next.ally && 'Someone is with you already', go: J => { J.next.ally = { kind: Q.lv(J) > 3 ? 'knight' : Q.lv(J) > 1 ? 'thug' : 'guard', name: rnd(['Dunstan', 'Big Ansel', 'Wren', 'Corporal Hob']) }; } },
    word: { n: 'Buy a round and listen', d: 'You learn where the watch stands. Foes in the next battle have not noticed you.', c: J => 20 + 8 * Q.lv(J), off: J => J.next.calm && 'You know enough', go: J => { J.next.calm = 1; } }
  };
  const FIRE = {
    rest: { n: 'Sleep till morning', d: 'Everyone recovers all health and all spell slots.', own: 'You recover all your health and all your spell slots.', go: J => { mend(J, 1, alone(J)); slotsBack(J, 1, alone(J)); return J.own ? 'Nobody snores more than usual. You are whole again.' : 'Nobody snores more than usual. Everyone is whole again.'; } },
    train: { n: 'Train by the fire', d: 'A good step towards the next level. Half your health and slots back.', own: 'A step towards the next level for the whole party. Half your health and slots back.', off: J => Q.lv(J) >= MAX && 'You have learned what there is to learn', go: J => { mend(J, .5, alone(J)); slotsBack(J, .5, alone(J)); const L = learn(J, J.own ? .4 / J.party.length : .4); return `You go over the last fight, slowly, with sticks. ${L.xp} XP${L.now > L.was ? `, and level ${L.now}` : ''}.`; } },
    scout: { n: 'Scout ahead', d: 'Foes in the next battle will not have noticed you. Half your health and slots back.', off: J => J.next.calm && (J.own ? 'It has been done' : 'You have done so'), go: J => { mend(J, .5, alone(J)); slotsBack(J, .5, alone(J)); J.next.calm = 1; return 'You lie in wet grass for three hours and come back knowing where every one of them sleeps.'; } },
    brew: { n: 'Gather and brew', d: 'Two healing potions. Half your health and slots back.', own: 'A healing potion for you. Half your health and slots back.', go: J => { mend(J, .5, alone(J)); slotsBack(J, .5, alone(J)); J.pots += J.own ? 1 : 2; return `It smells of boiled socks, which is how you know that it worked. ${J.own ? 'One healing potion' : 'Two healing potions'}.`; } }
  };
  function stock(J, n) {
    if (n.t === 'shop') { const T = TRADE[n.who]; return { shops: [{ id: n.who, n: T.n, kind: T.kind, say: T.say, items: [...goods(J, T.slots, T.slots ? 4 : 5, n.d ?? n.r), ...wanted(J, T.slots), ...styles(J, T.slots)], pots: 3, help: n.who === 'pedlar' ? ['word'] : [] }] }; }
    const ids = ['inn', ...mix(['smith', 'curios', 'apothecary', 'shrine']).slice(0, 3)], had = J.run.jobs.map(j => j.t), jobs = mix(JOBS.filter(j => !had.includes(j.t) && !(j.k === 'relic' && n.r > 6) && !(j.k === 'escort' && J.run.jobs.some(x => x.k === 'escort' && !x.done && !x.lost)))), folk = []; for (const j of jobs) if (folk.length < (J.own ? J.party.length : 2) && !folk.some(f => f.k === j.k || f.who === j.who) && !ids.some(i => SHOPS[i].kind === j.who)) folk.push({ ...j, pay: jobPay(J, j.k) });
    return { folk, shops: ids.map(i => ({ id: i, n: SHOPS[i].n, kind: SHOPS[i].kind, say: SHOPS[i].say, items: SHOPS[i].slots.length ? [...goods(J, SHOPS[i].slots, 4, n.d ?? n.r), ...wanted(J, SHOPS[i].slots), ...styles(J, SHOPS[i].slots, 3)] : [], pots: i === 'apothecary' ? 5 : 0, help: { inn: ['bed', 'word'], apothecary: ['dress'], shrine: ['bless'], smith: ['sword'], curios: [] }[i] })) };
  }
  function buy(J, shop, i) { if (i === 'potion') { if (!shop.pots || J.gold < POT) return false; shop.pots--; J.gold -= POT; J.pots++; return true; } if (HELP[i]) { const H = HELP[i], c = H.c(J); if (J.gold < c || H.off(J)) return false; J.gold -= c; H.go(J); return true; } const k = shop.items.indexOf(i); if (k < 0 || J.gold < ITEMS[i].cost) return false; J.gold -= ITEMS[i].cost; shop.items.splice(k, 1); J.bag.push(i); state(J); return true; }

  // ---------- going from stop to stop ----------
  // Arrives at a stop. now: {t, news, and what the stop holds}.
  function go(J, id) {
    if (!open(J).includes(id)) return null; const u = J.run, n = node(J, id); u.at = id; u.path.push(id); u.now = { t: n.t, news: [] }; if (['shop', 'town'].includes(n.t)) for (const j of u.jobs) if (j.k === 'deliver' && !j.done && j.from !== id) u.now.news.push(pay(J, j));
    if (['shop', 'town'].includes(n.t)) { Object.assign(u.now, stock(J, n)); if (W0() && chance(n.t === 'town' ? 1 : .8)) u.now.word = 'ask'; }
    if (n.t === 'camp' && W0() && W0().caller) { const c = W0().caller(J); if (c) u.now.folk = [c]; } // somebody sits at the fire already
    const X = W0() && W0().scene(J, n); if (X) { u.now = { t: 'event', news: [], then: X.then || null }; R.begin(J, X.e, X); J.t = Date.now(); return u.now; } if (n.t === 'event' && (n.q && !root.MODS.ready(J, n.q) || !R.begin(J, n.q))) { u.now.quiet = 1; u.now.found = rnd(['pot', 'gold']); if (u.now.found === 'pot') J.pots++; else J.gold += u.now.gold = purse(J, .6); } J.t = Date.now(); return u.now;
  }
  // Leaving a stop. The world moves on a little, whether or not the party had a hand in it.
  const leave = J => { const w = J.run.now, n = node(J); if (w && w.then && !w.done) { J.run.now = { t: w.then, news: [] }; J.t = Date.now(); return; } J.run.now = null; if (W0() && n) W0().tick(J); J.t = Date.now(); };
  // On the way to a stop something may come up first. bound: where the party was going.
  const wayside = (J, id) => !!(W0() && open(J).includes(id) && W0().wayside(J, id)), rumour = J => { const w = J.run.now; if (!w || w.word !== 'ask' || !W0()) return null; const r = W0().hear(J, w.t); w.word = r ? r.id : null; J.t = Date.now(); return r; };
  function camp(J, k) { const w = J.run.now, me = J.own && root.SHARES.who(J); if (me ? w.does && w.does[me] : w.did || FIRE[k].off && FIRE[k].off(J)) return false; if (me) { if (FIRE[k].off && FIRE[k].off(J)) return false; (w.does ||= {})[me] = { k, say: FIRE[k].go(J) }; } else { w.did = k; w.say = FIRE[k].go(J); } state(J); return true; }
  // For the encounters of road.js: what lies ahead, and what a step of the way is worth.
  const ahead = J => ({ name: big(J).place, xp: Math.max(100, gap(Math.min(4, Math.floor(pace(depth(J))))) * .9) });
  const valid = J => root.MODS ? root.MODS.within(J, () => valid1(J)) : valid1(J), valid1 = J => !!(Q.valid(J) && J.party.length <= 3 && J.run && J.run.v === 1 && BIG.some(b => b.id === J.run.big) && Array.isArray(J.run.map) && J.run.map.every(n => n && Array.isArray(n.to) && (!n.b || board(n.b) >= 0)) && Array.isArray(J.run.path) && Array.isArray(J.run.jobs) && J.run.st && (J.run.at == null || node(J)));
  // About what a stop pays, for the note beside it.
  const prize = (J, n) => PAY[n.t] ? { xp: Math.round(gap(Math.min(4, Math.floor(pace(n.d ?? n.r)))) * PAY[n.t][0] / 5) * 5, gold: Math.round((22 + (n.d ?? n.r) * 13) * PAY[n.t][1] / 5) * 5 } : null;
  root.VENTURE = { jobPay, breath, wayside, rumour, watchful, prize, BIG, HOSTS, ROWS, COLS, JOBS, TRADE, SHOPS, HELP, FIRE, POT, TUNE, big, node, open, begin, state, mend, ache, drink, cure, healer, slotsBack, want, muster, carry, settle, take, go, leave, camp, buy, ahead, valid, chart, tier, hurt, learn, board };
})(typeof window === 'undefined' ? globalThis : window);
