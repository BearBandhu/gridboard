// Content made by players in the workshop: spells, people, quests, levels and adventures, kept together in modules. This file checks a module, turns it into what the game already plays
// (SPELLS, FOES, ROADS.E, boards, VENTURE.BIG) and takes it out again. No screens here; those are in workshop.js. Tests run it in node.
// A module comes from outside, so nothing in it is ever run as code, and check() is the only door: it builds a new object from known fields, with every text, number and name held to what it may be.
// An adventure under way carries its own copy of the modules it began with (J.run.pack), so changing or deleting one never breaks a saved game.
(function (root) {
  const D = root.DATA, { FOES, BOARDS } = D, H = root.HERO, { BASE, PICKS, ITEMS, XP } = H, Q = root.QUEST, SP = root.SPELLS, { LISTS } = root.SPELLBOOK, R = root.ROADS, V = root.VENTURE, { TRAPS, HURT } = root.RAIDS;
  const rnd = a => a[Math.random() * a.length | 0], keys = Object.keys, own = (o, k) => Object.hasOwn(o, k), signed = (d, n) => d + (n > 0 ? '+' + n : n < 0 ? n : '');
  const CAP = { mods: 24, spells: 40, people: 40, quests: 30, scenes: 30, ch: 6, fights: 6, levels: 24, rows: 10, bytes: 400000 }, SLOTS = 60;

  // ---------- what can be chosen ----------
  const CLS = keys(BASE), CASTER = ['wizard', 'cleric', 'ranger', 'paladin', 'druid', 'warlock', 'bard', 'sorcerer', 'tinker', 'mindwright'].filter(k => BASE[k]);
  const AB = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' }, DT = ['fire', 'cold', 'lightning', 'acid', 'poison', 'radiant', 'necrotic', 'thunder', 'force', 'psychic', 'bludgeoning', 'piercing', 'slashing'];
  const SIGN = { bludgeoning: 'force', piercing: 'nature', slashing: 'force' }, PROJ = { fire: 'fire', radiant: 'holy', necrotic: 'grave', poison: 'grave', acid: 'grave' };
  // Extra effects. hit: on an attack that lands. then: on a save that fails.
  const HIT = { '': 'Nothing more', frost: 'The target moves 10 ft less next turn', guide: 'The next attack on the target has advantage', shock: 'The target cannot make opportunity attacks', chill: 'Undead have disadvantage against you', ignite: 'The target catches fire' };
  const THEN = { '': 'Nothing more', flat: 'The target falls prone', lash: 'The target can only move or act next turn', numb: 'The target has disadvantage on its next attack', whis: 'The target runs from you at once', sliver: 'The target subtracts 1d4 from its next save' };
  const WARD = { faith: '+2 armour class', sanct: 'Foes must pass a Wisdom save to attack them', bark: 'Armour class of at least 16', stride: 'Moves 10 ft further each turn', haste: 'Double speed, +2 armour class and one more weapon attack', jump: 'Jumps three times as far' }, SELF = { life: '1d4+4 temporary hit points, and 5 more for each higher slot', blur: 'Attacks against you have disadvantage', guard: 'Spirits circle you: 3d8 radiant each turn to foes within 15 ft' };
  const GROUND = { grease: 'Slick grease that burns', rain: 'Rain that puts out fire and soaks everyone', cloud: 'Foul gas that explodes near fire', sleet: 'Freezing rain that leaves ice' }, HOLD = { para: 'Paralysed, and hits from beside them are critical', daze: 'Falls prone and loses a turn' };
  // Every sort of spell the workshop can make. f: the fields that matter to it. make(s, c): the action, in the terms of rules.js and powers.js.
  const sides = (s, c) => s.lv || c.lv < 5 ? s.dmg : s.dmg.replace(/^\d+/, n => n * 2), plus = (s, c) => s.mod ? add(sides(s, c), c.cm) : sides(s, c), add = (d, n) => { const m = /^(\d+d\d+)([+-]\d+)?$/.exec(d); return signed(m[1], (+m[2] || 0) + n); }, up = s => s.lv && s.up ? { up: s.up } : {}, look = s => SIGN[s.dt] ? { look: SIGN[s.dt] } : {}, rider = s => s.rider ? { [s.rider]: 1 } : {};
  const KINDS = {
    bolt: { n: 'Bolt', d: 'An attack roll against one foe at a distance.', f: ['dmg', 'mod', 'up', 'dt', 'range', 'rider'], make: (s, c) => ({ k: 'atk', range: s.range, long: s.range, hit: c.sa, dmg: plus(s, c), ...up(s), dt: s.dt, proj: PROJ[s.dt] || 'force', ...rider(s) }) },
    touch: { n: 'Touch', d: 'An attack roll against a foe beside you.', f: ['dmg', 'mod', 'up', 'dt', 'rider'], make: (s, c) => ({ k: 'atk', melee: 1, hit: c.sa, dmg: plus(s, c), ...up(s), dt: s.dt, ...rider(s) }) },
    rays: { n: 'Three rays', d: 'Three attack rolls, and one more for each higher slot.', f: ['dmg', 'dt', 'range'], make: (s, c) => ({ k: 'rays', range: s.range, long: s.range, hit: c.sa, dmg: sides(s, c), dt: s.dt, proj: PROJ[s.dt] || 'force' }) },
    darts: { n: 'Darts that never miss', d: 'Three darts at one foe, and one more for each higher slot. No roll to hit, no save.', f: ['dmg', 'dt', 'range'], make: (s, c) => ({ k: 'missile', range: s.range, dmg: sides(s, c), dt: s.dt, proj: PROJ[s.dt] || 'force' }) },
    curse: { n: 'One foe, with a save', d: 'One foe within range takes damage unless it passes a save.', f: ['dmg', 'mod', 'up', 'dt', 'range', 'save', 'half', 'then'], make: (s, c) => ({ k: 'pow', p: 'smack', aim: 'foe', range: s.range, save: s.save, dmg: plus(s, c), ...up(s), half: s.half, dt: s.dt, look: SIGN[s.dt] || s.dt, ...(s.then ? { then: s.then } : {}) }) },
    burst: { n: 'Burst', d: 'Everyone in a circle around a point, friends too.', f: ['dmg', 'up', 'dt', 'range', 'rad', 'save', 'half', 'push'], make: (s, c) => ({ k: 'burst', range: s.range, rad: s.rad, save: s.save, dmg: sides(s, c), ...up(s), half: 1, dt: s.dt, ...(s.push ? { push: s.push } : {}) }) },
    cone: { n: 'Cone', d: 'Everyone in a 15 ft cone in front of you, friends too.', f: ['dmg', 'up', 'dt', 'save', 'push'], make: (s, c) => ({ k: 'cone', range: 3, save: s.save, dmg: sides(s, c), ...up(s), half: 1, dt: s.dt, ...(s.push ? { push: s.push } : {}) }) },
    line: { n: 'Line', d: 'Everyone along a straight line, friends too.', f: ['dmg', 'up', 'dt', 'range', 'save', 'push'], make: (s, c) => ({ k: 'line', range: s.range, save: s.save, dmg: sides(s, c), ...up(s), half: 1, dt: s.dt, ...(s.push ? { push: s.push } : {}) }) },
    lull: { n: 'Sleep or blindness', d: 'The dice are hit points: the weakest creatures in a circle fall asleep or go blind until the dice run out. No save.', f: ['dmg', 'up', 'range', 'rad', 'lull'], make: (s, c) => ({ k: 'burst', range: s.range, rad: s.rad, pool: sides(s, c), ...up(s), eff: s.lull, raw: 1, dt: s.lull === 'sleep' ? 'force' : 'radiant' }) },
    slow: { n: 'Slow', d: 'Up to six foes in a circle move at half speed, lose 2 armour class and attack only once.', f: ['range', 'rad', 'save'], conc: 1, make: s => ({ k: 'burst', range: s.range, rad: s.rad, save: s.save, eff: 'slow', safe: 1, dt: 'force' }) },
    hold: { n: 'Hold or command', d: 'One foe loses control of itself unless it passes a save.', f: ['hold', 'range', 'save'], make: s => ({ k: 'hex', eff: s.hold, range: s.range, save: s.save, only: s.hold === 'para' ? 'man' : 'living', ...(s.hold === 'para' ? { conc: 1 } : {}) }) },
    web: { n: 'Webs or thorns', d: 'Fills an area with webs that hold, or thorns that hurt whoever moves.', f: ['zone', 'range', 'rad'], conc: 1, make: s => ({ k: 'burst', range: s.range, rad: s.rad, zone: s.zone, raw: 1, dt: s.zone === 'web' ? 'force' : 'piercing' }) },
    ground: { n: 'Grease, rain, gas or ice', d: 'Covers the ground with something that reacts to fire, cold and lightning.', f: ['ground', 'range', 'rad'], make: s => ({ k: 'pow', p: s.ground, aim: 'burst', free: 1, range: s.range, rad: s.rad, ...(s.ground === 'grease' ? { save: 'dex', look: 'acid' } : s.ground === 'rain' ? { look: 'cold' } : s.ground === 'cloud' ? { save: 'con', conc: 1, look: 'poison' } : { conc: 1, look: 'cold' }) }) },
    earth: { n: 'Raise or sink the ground', d: 'Shapes the board itself: a pillar, a bank of earth or a pit.', f: ['earth', 'steps', 'range'], make: s => ({ k: 'heave', look: 'nature', range: s.range, steps: s.steps, ...({ pillar: { dir: 0 }, bank: { dir: 1, shape: 'wall' }, pit: { dir: -1, shape: 'ring', rad: 1, dmg: '2d6', ruin: 1 } })[s.earth] }) },
    heal: { n: 'Heal one', d: 'One ally within range recovers hit points.', f: ['dmg', 'mod', 'up', 'range'], make: (s, c) => ({ k: 'heal', range: s.range, heal: plus(s, c), ...up(s), life: c.life }) },
    mass: { n: 'Heal many', d: 'Up to six allies within range recover hit points.', f: ['dmg', 'mod', 'range'], make: (s, c) => ({ k: 'mass', range: s.range, heal: plus(s, c) }) },
    ward: { n: 'Help an ally', d: 'One ally within range is protected or quickened.', f: ['ward', 'range'], make: s => ({ k: 'ward', eff: s.ward, range: s.range, ...(['sanct', 'stride', 'jump'].includes(s.ward) ? {} : { conc: 1 }) }) },
    self: { n: 'Protect yourself', d: 'You alone are protected.', f: ['self'], make: s => ({ k: 'self', eff: s.self, ...(s.self === 'life' ? {} : { conc: 1 }) }) },
    tele: { n: 'Teleport', d: 'You vanish and appear at a place you can see.', f: ['range'], make: s => ({ k: 'tele', range: s.range }) },
    bless: { n: 'Bless', d: 'Up to three allies within 30 ft add 1d4 to attacks and saves.', f: [], conc: 1, make: () => ({ k: 'bless' }) },
    bane: { n: 'Bane', d: 'Up to three foes within range take 1d4 off attacks and saves.', f: ['range'], conc: 1, make: s => ({ k: 'bane', range: s.range }) }
  };
  const ICON = { fire: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z', star: 'M12 3l2.6 6 6.4.5-5 4.2 1.6 6.3-5.600-3.500L6.400 20 8 13.700l-5-4.200L9.400 9z', bolt: 'M13 3L6 13h5l-1 8 8-11h-5z', frost: 'M12 3v18M4 7.500l16 9M20 7.500l-16 9', drop: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z', heart: 'M12 20C5 15 3 12 3 9a4 4 0 0 1 9-2 4 4 0 0 1 9 2c0 3-2 6-9 11z', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', burst: 'M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M19 5l-4 4M9 15l-4 4', cone: 'M4 12L19 4v16z', dart: 'M4 8h12M13 5l3 3-3 3M8 16h12M17 13l3 3-3 3', wave: 'M5 12h2M9 8a6 6 0 0 1 0 8M13 5a10 10 0 0 1 0 14M17 3a14 14 0 0 1 0 18', eye: 'M3 12c4-7 14-7 18 0-4 7-14 7-18 0M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', hand: 'M7 11V6a1.500 1.500 0 0 1 3 0v4V4a1.500 1.500 0 0 1 3 0v6V5a1.500 1.500 0 0 1 3 0v9c0 4-2 7-5 7-4 0-6-4-7-8', moon: 'M16 4a8 8 0 1 0 4 12 7 7 0 0 1-4-12z', leaf: 'M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8', skull: 'M12 4c-4.400 0-7 2.800-7 6.400 0 2.300 1 3.900 2.500 4.900V18h9v-2.700c1.500-1 2.500-2.600 2.500-4.900C19 6.800 16.400 4 12 4zM9.200 9.300v2.200M14.800 9.300v2.200', web: 'M12 3v18M4 7l16 10M20 7L4 17M12 8l4 2v4l-4 2-4-2v-4z', step: 'M5 5h6v6H5zM13 13h6v6h-6z' };
  const FIT = { bolt: 'bolt', touch: 'hand', rays: 'dart', darts: 'dart', curse: 'skull', burst: 'burst', cone: 'cone', line: 'bolt', lull: 'moon', slow: 'web', hold: 'eye', web: 'web', ground: 'drop', earth: 'leaf', heal: 'heart', mass: 'heart', ward: 'shield', self: 'shield', tele: 'step', bless: 'star', bane: 'skull' };
  const BUILT = keys(SP), PEOPLE0 = ['maid', 'keeper', 'peddler', 'merchant', 'smith', 'fisher', 'captain', 'matron', 'oracle', 'elder', 'child', 'dwarf', 'goat']; // figures with no fighting numbers of their own
  const FOLKS = [...new Set([...PEOPLE0, ...keys(FOES)])].filter(k => !/^(defender5?|hushmother)$/.test(k)), FOEK = keys(FOES).filter(k => !/^(defender5?|elder|guest)$/.test(k));
  const LOOKS = { hollow: 'Green hollow', track: 'Forest', ford: 'River land', hill: 'High hills', pass: 'Snow', marsh: 'Swamp', market: 'Town', camp: 'Camp at dusk', crypt: 'Crypt', warrens: 'Old warrens', dungeon: 'Dungeon', forge: 'Lava forge', castle: 'Castle', fort: 'Fortress', ruin: 'Ruin', roost: 'Dragon\'s roost' };
  const LAIRS = { pass: 'Snowy pass', marsh: 'Swamp', crypt: 'Crypt', castle: 'Castle', roost: 'Volcano' }, ROADB = { track: 'Forest track', ford: 'River ford', camp: 'Ruined camp', hill: 'Hill road' };
  const STOP = { level: 'One of your levels', quest: 'One of your quests', fight: 'A fight', hard: 'A hard fight', raid: 'A dungeon or fortress', camp: 'A campsite', shop: 'A merchant', town: 'A town', event: 'A chance meeting' };
  const GOAL = { all: 'Beat everyone', leader: 'Bring down the leader', hold: 'Hold out for some rounds', reach: 'Get everyone to the far edge', guard: 'Keep an ally alive' };
  const CELL = { '.': 'Ground', ',': 'Path', '~': 'Shallow water', '^': 'Rubble', L: 'Deep water or lava', T: 'Tree or pillar', o: 'Low cover', W: 'Wall', H: 'House', F: 'Fountain' }, SOLID = 'LToWF';
  const PRIZE = { xs: ['A little experience', .06], s: ['Some experience', .12], m: ['A good deal of experience', .2], l: ['A lot of experience', .35] };
  const HOSTS = { war: 1, dead: 1, men: 1, order: 1, brood: 1, wild: 1, crawl: 1 };

  // ---------- checking ----------
  const line = (v, n = 60) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029\s]+/g, ' ').replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”').replace(/&/g, '＆').trim().slice(0, n);
  const prose = (v, n = 3000) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/</g, '‹').replace(/>/g, '›').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
  const num = (v, a, b, d = a) => { v = Math.round(+v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; }, one = (v, L, d) => (Array.isArray(L) ? L.includes(v) : own(L, v)) ? v : d, flag = v => v ? 1 : 0, list = (v, n) => Array.isArray(v) ? v.slice(0, n).filter(x => x && typeof x === 'object') : [];
  const IDR = /^[a-z][a-z0-9]{0,11}$/, ID = { test: v => typeof v === 'string' && IDR.test(v) }, DICE = /^([1-9]|1\d|20)d(4|6|8|10|12|20)([+-][1-9]\d?)?$/, dice = (v, d) => { v = String(v ?? '').replace(/\s/g, '').toLowerCase(); return DICE.test(v) ? v : d; };
  const id = (v, used) => { let s = ID.test(v) ? v : 'n' + Math.random().toString(36).slice(2, 7); while (used.has(s)) s = 'n' + Math.random().toString(36).slice(2, 7); used.add(s); return s; }, ref = v => ID.test(v) ? v : '';
  const range = (v, a, b) => { const f = num(v && v[0], a, b, a); return [f, num(v && v[1], f, b, b)]; }, fine = l => l && typeof l === 'object' && !Array.isArray(l) && keys(l).length < 24 && Object.entries(l).every(([k, v]) => /^[a-z]{1,8}$/i.test(k) && (Number.isInteger(v) && v >= 0 && v < 20 || typeof v === 'string' && /^(#[0-9a-f]{6}|[a-z]{3,12})$/i.test(v)));
  const NEED = ['ab', 'race', 'path', 'item', 'spell', 'key', 'taught', 'boss'];
  function needs(L) {
    return list(L, 6).map(r => { const k = one(r.k, NEED, ''); if (k === 'ab') return { k, a: one(r.a, AB, 'int'), n: num(r.n, -1, 6, 2) }; if (k === 'race') return own(root.CLASSES.FOLK, r.v) && { k, v: r.v }; if (k === 'path') return own(root.CLASSES.PATH, r.v) && { k, v: r.v }; if (k === 'item') return own(ITEMS, r.v) && { k, v: r.v }; if (k === 'spell') return (BUILT.includes(r.v) || ref(r.v)) && { k, v: r.v }; if (k === 'key') return line(r.v, 40) && { k, v: line(r.v, 40) }; if (k === 'taught') return { k }; if (k === 'boss') return V0.includes(r.v) && { k, v: r.v }; return 0; }).filter(Boolean);
  }
  const who = w => { const o = {}; for (const k of CLS) if (w && Array.isArray(w[k])) o[k] = range(w[k], 1, H.MAX); return o; }, V0 = V.BIG.map(b => b.id);
  function spell(s, used) {
    const o = { id: '', n: line(s.n, 32) || 'New spell', d: line(s.d, 260), lv: num(s.lv, 0, 3, 1), who: who(s.who), need: needs(s.need) };
    if (BUILT.includes(s.base)) { o.base = s.base; o.id = id(s.id, used); if (!s.who) delete o.who; else o.who = who(s.who); for (const k of ['dmg', 'up']) if (s[k]) { const v = dice(s[k]); if (v) o[k] = v; } for (const [k, a, b] of [['range', 1, 40], ['rad', 1, 6], ['uses', 0, 9]]) if (s[k] != null && s[k] !== '') o[k] = num(s[k], a, b, a); if (one(s.save, AB, '')) o.save = s.save; if (one(s.dt, DT, '')) o.dt = s.dt; if (one(s.t, ['act', 'bon'], '')) o.t = s.t; if (s.conc != null) o.conc = flag(s.conc); return o; }
    const k = one(s.kind, KINDS, 'bolt'); return Object.assign(o, { id: id(s.id, used), kind: k, t: one(s.t, ['act', 'bon'], 'act'), conc: flag(s.conc), uses: num(s.uses, 0, 9, 0), cost: one(s.cost, ['slot', 'free'], 'slot'), auto: flag(s.auto), icon: one(s.icon, ICON, FIT[k]), dmg: dice(s.dmg, '1d8'), up: s.up ? dice(s.up, '') : '', mod: flag(s.mod), dt: one(s.dt, DT, 'fire'), range: num(s.range, 1, 40, 12), rad: num(s.rad, 1, 6, 2), save: one(s.save, AB, 'dex'), half: flag(s.half), push: num(s.push, 0, 4, 0), steps: num(s.steps, 1, 2, 2),
      rider: one(s.rider, HIT, ''), then: one(s.then, THEN, ''), lull: one(s.lull, ['sleep', 'blind'], 'sleep'), hold: one(s.hold, HOLD, 'para'), zone: one(s.zone, ['web', 'spike'], 'web'), ground: one(s.ground, GROUND, 'grease'), earth: one(s.earth, ['pillar', 'bank', 'pit'], 'pillar'), ward: one(s.ward, WARD, 'faith'), self: one(s.self, SELF, 'life') });
  }
  function person(p, used) {
    const o = { id: id(p.id, used), n: line(p.n, 28) || 'Someone', role: line(p.role, 60), t: prose(p.t, 1200), fig: one(p.fig, FOLKS, 'keeper') }; if (p.look && fine(p.look) && own(BASE, p.cls)) { o.cls = p.cls; o.look = { ...p.look }; }
    if (p.fight) { const f = p.fight, b = one(f.base, FOEK, 'guard'); o.fight = { base: b, hp: num(f.hp, 1, 300, FOES[b].hp), ac: num(f.ac, 5, 22, FOES[b].ac), spd: num(f.spd, 1, 14, FOES[b].spd), hit: num(f.hit, 0, 12, FOES[b].atk[0].hit), dmg: dice(f.dmg, FOES[b].atk[0].dmg), say: line(f.say, 140) }; } return o;
  }
  const spotOf = (v, W, Hh) => [num(v && v[0], 0, Hh - 1), num(v && v[1], 0, W - 1)];
  const who1 = (v, P) => typeof v === 'string' && v.startsWith('p:') ? P.has(v.slice(2)) ? v : '' : one(v, FOEK, '');
  function level(l, used, P) {
    let rows = Array.isArray(l.rows) ? l.rows.slice(0, 26).map(r => String(r)) : []; const W = num(Math.max(0, ...rows.map(r => r.length >> 1)), 9, 20, 13), Hh = num(rows.length, 9, 26, 15), map = []; for (let r = 0; r < Hh; r++) { const M = []; for (let c = 0; c < W; c++) { const q = (rows[r] || '').slice(c * 2, c * 2 + 2); M.push(/^[0-6][.,~^LToHWF]$/.test(q) ? q[1] === 'L' || q[1] === '~' ? q : q : '0.'); } map.push(M.join('')); }
    const o = { id: id(l.id, used), n: line(l.n, 40) || 'A level', t: prose(l.t, 600), after: prose(l.after, 600), look: one(l.look, LOOKS, 'hollow'), rows: map, goal: one(l.goal, GOAL, 'all'), by: num(l.by, 2, 12, 5), fit: l.fit == null ? 1 : flag(l.fit), wary: num(l.wary, -1, 3, 1), item: l.item && own(ITEMS, l.item) ? l.item : '' };
    o.start = (Array.isArray(l.start) ? l.start.slice(0, 4) : []).map(v => spotOf(v, W, Hh)); while (o.start.length < 4) o.start.push([Hh - 2, Math.min(W - 1, (W >> 1) - 1 + o.start.length)]);
    let lead = 0; o.foes = list(l.foes, 16).map(f => { const k = who1(f.k, P); if (!k) return null; const x = { k, at: spotOf(f.at, W, Hh) }; if (f.n) x.n = line(f.n, 28); if (f.wait) x.wait = 1; if (f.lead && !lead) lead = x.lead = 1; return x; }).filter(Boolean);
    o.allies = list(l.allies, 3).map(f => { const k = who1(f.k, P); return k && { k, n: line(f.n, 28) }; }).filter(Boolean); o.traps = list(l.traps, 12).map(f => ({ k: one(f.k, TRAPS, 'pit'), at: spotOf(f.at, W, Hh), dc: num(f.dc, 8, 20, 13) }));
    o.chests = list(l.chests, 6).map(f => ({ at: spotOf(f.at, W, Hh), gold: num(f.gold, 0, 999, 0), pot: num(f.pot, 0, 3, 0), item: f.item && (f.item === 'any' || own(ITEMS, f.item)) ? f.item : '' })); return o;
  }
  const need = (n, Qs) => { if (!n || typeof n !== 'object') return null; if (n.key) return { key: line(n.key, 40) }; const q = ref(n.q); return q && Qs.has(q) ? { q, s: ref(n.s), not: flag(n.not) } : null; };
  function quest(q, used, P, Ls, Qs, Ss) {
    const o = { id: q.id, n: line(q.n, 40) || 'A quest', about: prose(q.about, 400), at: one(q.at, ROADB, 'track'), road: flag(q.road), lv: range(q.lv, 1, H.MAX), after: list(q.after, 4).map(a => need(a, Qs)).filter(Boolean), lost: prose(q.lost, 1200) };
    const sid = new Set(), fid = new Set(), F = list(q.fights, CAP.fights), S = list(q.scenes, CAP.scenes); for (const s of S) s.id = id(s.id, sid); for (const f of F) f.id = id(f.id, fid);
    const to = g => { g = String(g || ''); return g === 'end' ? 'end' : g.startsWith('f:') && fid.has(g.slice(2)) ? g : sid.has(g) ? g : 'end'; }, scene = g => { g = to(g); return g.startsWith('f:') ? 'end' : g; };
    const give = g => { if (!g || typeof g !== 'object') return {}; const o = {}; if (own(PRIZE, g.xp)) o.xp = g.xp; if (g.gold) o.gold = num(g.gold, -999, 999, 0); if (g.pot) o.pot = num(g.pot, 0, 5, 0); if (g.item && (g.item === 'any' || own(ITEMS, g.item))) o.item = g.item; if (one(g.hurt, ['one', 'all'], '')) o.hurt = g.hurt; for (const k of ['heal', 'bless', 'calm']) if (g[k]) o[k] = 1; if (g.ally) { const k = who1(g.ally, P); if (k) o.ally = k; } if (g.key) o.key = line(g.key, 40); if (g.teach && (Ss.has(g.teach) || BUILT.includes(g.teach))) o.teach = g.teach; return o; };
    o.scenes = S.map(s => ({ id: s.id, n: line(s.n, 40), t: prose(s.t, 3000), cast: (Array.isArray(s.cast) ? s.cast : []).slice(0, 5).map(k => typeof k === 'string' && k.startsWith('p:') ? P.has(k.slice(2)) ? k : '' : one(k, FOLKS, '')).filter(Boolean), give: give(s.give), ch: list(s.ch, CAP.ch).map(x => { const y = { t: line(x.t, 140) || 'Go on', go: to(x.go) }; if (own(R.SKILLS, x.sk)) { y.sk = x.sk; y.dc = num(x.dc, 5, 25, 12); y.no = to(x.no); } if (x.gold) y.gold = num(x.gold, 1, 999, 10); const n = need(x.need, Qs); if (n) y.need = n; const g = give(x.give); if (keys(g).length) y.give = g; return y; }) }));
    if (!o.scenes.length) o.scenes.push({ id: 'start', n: '', t: 'Somebody is standing in the road.', cast: [], give: {}, ch: [] });
    o.fights = F.map(f => { const x = { id: f.id, n: line(f.n, 40) || 'A fight', lvl: Ls.has(f.lvl) ? f.lvl : '', foes: [...new Set((Array.isArray(f.foes) ? f.foes : []).map(k => who1(k, P)).filter(Boolean))].slice(0, 8), goal: one(f.goal, ['all', 'leader', 'hold'], 'all'), by: num(f.by, 2, 12, 5), r: num(f.r, 50, 180, 100), ring: flag(f.ring), won: scene(f.won) }; x.lead = who1(f.lead, P) || ''; if (!x.foes.length) x.foes = ['bandit']; return x; }); return o;
  }
  function venture(a, Ls, Qs, P) {
    const o = { n: line(a.n, 40) || 'An adventure', title: line(a.title, 60), t: prose(a.t, 400), how: prose(a.how, 400), won: prose(a.won, 600), place: line(a.place, 40) || 'the last stop', lair: one(a.lair, LAIRS, 'castle'), toll: num(a.toll, 1, 4, 2), lv: range(a.lv, 1, H.MAX), world: flag(a.world), last: Ls.has(a.last) ? a.last : '', rows: [] };
    o.rows = (Array.isArray(a.rows) ? a.rows : []).slice(0, CAP.rows).map(r => list(r && r.s, 3).map(s => { const t = one(s.t, STOP, 'fight'), x = { t }; if (t === 'level') { if (!Ls.has(s.v)) return null; x.v = s.v; x.hard = flag(s.hard); } if (t === 'quest') { if (!Qs.has(s.v)) return null; x.v = s.v; } if (['fight', 'hard', 'raid'].includes(t) && own(HOSTS, s.host)) x.host = s.host; if (s.n) x.n = line(s.n, 40); return x; }).filter(Boolean)).filter(r => r.length).map(s => ({ s })); return o;
  }
  // The only way in. Gives a clean module, or throws an Error with words for the player.
  function check(x) {
    if (typeof x === 'string') { if (x.length > CAP.bytes * 1.5) throw Error('This file is too large to be a module.'); try { x = JSON.parse(x); } catch { throw Error('This is not a module file. It should begin with { and end with }.'); } } else x = JSON.parse(JSON.stringify(x ?? null));
    if (!x || x.kind !== 'gridboard-module') throw Error('This file holds something else, not a module for this game.'); if (x.v !== 1) throw Error('This module was made with a newer workshop. Reload the game and try again.');
    const m = { kind: 'gridboard-module', v: 1, id: ID.test(x.id) ? x.id : 'm' + Math.random().toString(36).slice(2, 8), n: line(x.n, 40) || 'My module', by: line(x.by, 40), about: prose(x.about, 600) }, ids = () => new Set(), us = ids(), up1 = ids(), uq = ids(), ul = ids();
    m.spells = list(x.spells, CAP.spells).map(s => spell(s, us)); m.people = list(x.people, CAP.people).map(p => person(p, up1)); m.levels = list(x.levels, CAP.levels).map(l => level(l, ul, up1)); const Q0 = list(x.quests, CAP.quests); for (const q of Q0) q.id = id(q.id, uq); m.quests = Q0.map(q => quest(q, uq, up1, ul, uq, us)); m.adv = x.adv && typeof x.adv === 'object' ? venture(x.adv, ul, uq, up1) : null;
    for (const s of m.spells) s.need = s.need.filter(r => r.k !== 'spell' || BUILT.includes(r.v) || us.has(r.v)); if (JSON.stringify(m).length > CAP.bytes) throw Error('This module is too large. Split it into two.'); return m;
  }
  const blank = n => check({ kind: 'gridboard-module', v: 1, n });

  // ---------- spells ----------
  const RULE = {}, LIST0 = Object.fromEntries(keys(LISTS).map(k => [k, [...LISTS[k]]])), HELD = {}, sid = (m, v) => BUILT.includes(v) ? v : `x_${m.id}_${v}`, slugs = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const listOf = (k, lv) => lv ? LISTS[k] : LISTS[k + '0'], home = v => CLS.filter(k => (LIST0[k] || []).includes(v) || (LIST0[k + '0'] || []).includes(v)); // whose list a built-in spell is on
  const sample = { sa: 5, cm: 3, lv: 1, life: 0, dice: d => d }, peek = v => { const s = SP0(v); return s.make ? s.make(sample) : null; }, SP0 = v => HELD[v] || SP[v];
  // The first level at which a class could cast a spell of this level at all.
  const HALF = ['ranger', 'paladin', 'tinker'], first = (k, lv) => !lv ? 1 : HALF.includes(k) ? [1, 5, 9][lv - 1] + (k === 'tinker' ? 0 : lv === 1 ? 1 : 0) : lv * 2 - 1;
  function has(r, k, lv, h = {}) {
    if (r.k === 'ab') return BASE[k].mod[r.a] + (lv >= 4 && h.up === r.a ? 1 : 0) >= r.n; if (r.k === 'race') { const b = BASE[k], v = b.rk || b.race; return String(v).toLowerCase().replace(/[^a-z]/g, '') === r.v; } const P = h.picks || {}; if (r.k === 'path') return Object.values(P).flat().includes(r.v);
    if (r.k === 'item') return Object.values(h.gear || {}).includes(r.v); if (r.k === 'spell') return Object.values(P).flat().includes(r.v); if (r.k === 'key') return (h.keys || []).includes(r.v); if (r.k === 'taught') return (h.keys || []).includes('spell:' + r.id); if (r.k === 'boss') return !!(MODS.felled(r.v)); return true;
  }
  // May this hero know it? lv: the hero's level.
  const may = (v, k, lv, h) => { const r = RULE[v]; if (!r) return true; if (r.who) { const w = r.who[k]; if (!w || lv < w[0] || lv > w[1]) return false; } return r.need.every(n => has(n, k, lv, h)); };
  for (const k of keys(PICKS)) for (const p of PICKS[k]) if (['cantrips', 'spells', 'tome'].includes(p.id)) { const o = p.o; p.o = (lv, h) => { const L = o(lv, h), n = L.filter(i => may(i, k, lv, h)); return n.length === L.length ? L : n; }; }
  const time = s => s.conc || (KINDS[s.kind] || {}).conc ? { conc: 1 } : {};
  function craft(s) { const K = KINDS[s.kind]; return c => ({ t: s.t, ...K.make(s, c), ...time(s), ...(s.lv ? {} : { cantrip: 1 }), ...(s.uses ? { max: s.uses } : {}), ...look2(s), ...(s.cost === 'free' && s.lv ? { gratis: 1 } : {}) }); }
  const look2 = s => K2.has(s.kind) ? look(s) : {}, K2 = new Set(['bolt', 'touch', 'rays', 'darts']);
  // A built-in spell with some of its numbers changed.
  function alter(make, s) {
    return make && (c => { const a = { ...make(c) }; if (s.dmg) for (const k of ['dmg', 'heal', 'pool']) if (k in a) { const d = !s.lv && c.lv >= 5 && k === 'dmg' ? s.dmg.replace(/^\d+/, n => n * 2) : s.dmg; a[k] = k === 'heal' ? add(d, c.cm) : d; } if (s.up && 'up' in a) a.up = s.up; if (s.range && 'range' in a) { if ('long' in a) a.long = s.range; a.range = s.range; } for (const k of ['rad', 'save', 'dt']) if (s[k] && k in a) a[k] = s[k]; if (s.dt && a.look) a.look = SIGN[s.dt] || s.dt; if (s.t) a.t = s.t; if (s.conc != null) { if (s.conc) a.conc = 1; else delete a.conc; } if (s.uses) a.max = s.uses; if (s.lv) delete a.cantrip; else a.cantrip = 1; return a; });
  }
  // Spells that everyone who meets the terms simply knows, and everything a class without spells can be given. Called at the end of HERO.build.
  function grant(k, lv, h, acts, D, c) {
    for (const v in RULE) { const r = RULE[v]; if (!r.auto || !may(v, k, lv, h) || acts.some(a => a.id === v)) continue; if (r.lv && D.slots && lv < first(k, r.lv)) continue;
      const m = D.mod, cm = BASE[k].cast ? c.cm : Math.max(m.int, m.wis, m.cha), P = lv >= 5 ? 3 : 2, a = root.SPELLBOOK.spell(v, { ...c, cm, sa: BASE[k].cast ? c.sa : cm + P, lv, life: c.life || 0, dice: signed }); if (!a) continue; if (D.dc == null) D.dc = 8 + P + cm; if (!D.slots && a.slot) { delete a.slot; a.max ||= 1; } acts.push(a); }
    for (const a of acts) if (a.gratis) { delete a.slot; a.max ||= 1; }
  }
  const FT = n => n * 5 + ' ft', DTN = s => s.dt;
  // What a spell does, in words, when its maker has not written anything.
  function tell(s) {
    if (s.base) return s.d || SP0(s.base).d; if (s.d) return s.d; const d = s.dmg + (s.mod ? ' + casting ability' : ''), ab = AB[s.save], more = s.lv && s.up ? ` ${s.up} more for each higher slot.` : '', r = s.rider ? ` ${HIT[s.rider]}.` : '', hv = ' Half on a save.', pu = s.push ? ` Whoever fails is thrown back ${FT(s.push)}.` : '';
    return ({ bolt: () => `${d} ${DTN(s)} at up to ${FT(s.range)}.${more}${r}`, touch: () => `${d} ${DTN(s)} by touch.${more}${r}`, rays: () => `Three rays of ${d} ${DTN(s)} at up to ${FT(s.range)}, each with its own attack roll.`, darts: () => `Three darts of ${d} ${DTN(s)} that never miss, at up to ${FT(s.range)}.`, curse: () => `${d} ${DTN(s)} to one foe within ${FT(s.range)}. ${ab} save${s.half ? ' for half' : ''}.${more}${s.then ? ' On a failure: ' + THEN[s.then][0].toLowerCase() + THEN[s.then].slice(1) + '.' : ''}`,
      burst: () => `${d} ${DTN(s)} in a ${FT(s.rad)} radius, within ${FT(s.range)}. ${ab} save for half.${more}${pu}`, cone: () => `${d} ${DTN(s)} in a 15 ft cone. ${ab} save for half.${more}${pu}`, line: () => `${d} ${DTN(s)} along a ${FT(s.range)} line. ${ab} save for half.${more}${pu}`, lull: () => `${s.lull === 'sleep' ? 'Puts to sleep' : 'Blinds'} ${d} hit points of creatures in a ${FT(s.rad)} radius, weakest first.${more}`, slow: () => `Up to 6 foes in a ${FT(s.rad)} radius are slowed. ${ab} save, again each turn.`, hold: () => `One ${s.hold === 'para' ? 'humanoid' : 'living foe'} within ${FT(s.range)}: ${HOLD[s.hold][0].toLowerCase() + HOLD[s.hold].slice(1)}. ${ab} save.`, web: () => `${s.zone === 'web' ? 'Webs that hold whoever enters' : 'Thorns that hurt whoever moves'}, in a ${FT(s.rad)} radius within ${FT(s.range)}.`,
      ground: () => `${GROUND[s.ground]}, in a ${FT(s.rad)} radius within ${FT(s.range)}.`, earth: () => `${{ pillar: 'One hex rises or sinks', bank: 'A bank of earth five hexes long rises', pit: 'The ground around a point falls in' }[s.earth]} by ${s.steps === 1 ? 'one step' : 'two steps'}, within ${FT(s.range)}.`, heal: () => `Heals ${d} ${s.range === 1 ? 'by touch' : 'within ' + FT(s.range)}.${more}`, mass: () => `Heals up to 6 allies within ${FT(s.range)} for ${d}.`, ward: () => `One ally ${s.range === 1 ? 'by touch' : 'within ' + FT(s.range)}: ${WARD[s.ward][0].toLowerCase() === 'd' || s.ward !== 'faith' ? WARD[s.ward][0].toLowerCase() + WARD[s.ward].slice(1) : WARD[s.ward]}.`, self: () => SELF[s.self] + '.', tele: () => `Teleport up to ${FT(s.range)} to a place you can see.`, bless: () => KINDS.bless.d, bane: () => `Up to 3 foes within ${FT(s.range)} take 1d4 off attacks and saves. Charisma save.` })[s.kind]() + (s.t === 'bon' ? ' A bonus action.' : '');
  }
  const needText = r => r.k === 'ab' ? `${AB[r.a]} bonus of ${signed('', r.n) || '0'} or more` : r.k === 'race' ? `${(root.PEOPLE && root.PEOPLE.RACES[r.v] || {}).n || r.v} heroes only` : r.k === 'path' ? root.CLASSES.PATH[r.v].n : r.k === 'item' ? `wearing: ${ITEMS[r.v].n}` : r.k === 'spell' ? `knows ${SP[r.v] ? SP[r.v].n : r.v}` : r.k === 'key' ? `has the key “${r.v}”` : r.k === 'taught' ? 'taught in a quest' : `has beaten ${(V.BIG.find(b => b.id === r.v) || {}).name || r.v}`;

  // ---------- people ----------
  const kid = (m, v) => v.startsWith('p:') ? `x_${m.id}_${v.slice(2)}` : v, ALIAS = {}, shots = {};
  function cast(m, p) {
    const k = kid(m, 'p:' + p.id), f = p.fight, b = f ? f.base : FOES[p.fig] ? p.fig : 'guard', B = FOES[b], A = B.atk.map((a, i) => f && !i ? { ...a, hit: f.hit, dmg: f.dmg } : { ...a });
    FOES[k] = { ...B, name: p.n, atk: A, ...(f ? { hp: f.hp, ac: f.ac, spd: f.spd, trait: f.say || B.trait } : {}), mod2: 1 }; R.FM[k] = R.might(FOES[k]); ALIAS[k] = p.look ? { k: p.cls, look: p.look } : { k: p.fig }; if (root.PICS && !p.look) root.PICS[k] = root.PICS[p.fig];
  }
  // Figures: another name for one that exists, or a hero's figure in a look of its own.
  function figures() {
    const M = root.MINIS; if (!M || M.modded) return; M.modded = 1; const { mini, warm, aimed, slack, stood } = M, as = k => ALIAS[k], wear = a => root.OUTFIT.shown(null, a.k, a.look.race, a.look), name = (k, a, v) => { M.FRAME[k] = M.FRAME[a.k]; return v; };
    M.mini = (k, rim, earth, gear, look, fine) => { const a = as(k); return !a ? mini(k, rim, earth, gear, look, fine) : name(k, a, a.look ? mini(a.k, rim, earth, wear(a), a.look, fine) : mini(a.k, rim, earth, gear, look, fine)); }; M.warm = k => { const a = as(k); return a ? a.look ? null : warm(a.k) : warm(k); };
    const geo = k => M.mini(k, '#ff5a48', '#6b5a50').geometry; M.aimed = (k, g, aim) => { const a = as(k); return !a ? aimed(k, g, aim) : a.look ? aimed(a.k, wear(a), aim) : aimed(a.k, g, aim); }; M.slack = (k, g) => { const a = as(k); return !a ? slack(k, g) : a.look ? geo(k) : slack(a.k, g); }; M.stood = (k, g) => { const a = as(k); return !a ? stood(k, g) : a.look ? geo(k) : stood(a.k, g); };
  }
  function portrait(k) { const a = ALIAS[k]; if (!a || !root.PICS) return ''; if (!a.look) return root.PICS[k] = root.PICS[a.k] || ''; const s = JSON.stringify(a); if (!shots[s] && root.STAGE) { figures(); shots[s] = root.STAGE.portraits([k])[k]; } return root.PICS[k] = shots[s] || root.PICS[a.k]; }

  // ---------- levels ----------
  // A row of empty boards at the end of the list, filled as modules come and go, so that a saved battle always finds its board at the same place.
  const S0 = BOARDS.length, LV = []; for (let i = 0; i < SLOTS; i++) BOARDS.push({ id: 'mod' + i, name: 'A level', map: [], plans: [] });
  const at0 = v => BOARDS.findIndex(b => b.id === v), cells = l => l.rows.map(r => r.match(/../g));
  function shape(i, l) { const B = BOARDS[S0 + i], O = BOARDS[at0(l.look)], map = cells(l); Object.assign(B, { name: l.n, th: O.th, rise: O.rise, plans: [{ map, tall: 0, text: l.t, start: l.start, foes: [], lamps: undefined, bridge: undefined }], start: l.start }); D.use(S0 + i, 0); return B; }
  for (let i = 0; i < SLOTS; i++) shape(i, { look: 'hill', n: 'A level', t: '', start: [[7, 4], [8, 3], [8, 5], [8, 4]], rows: Array(9).fill('0.'.repeat(9)) });
  const open = (g, used, rc) => { const W = g.board.W, w = rc[0] * W + rc[1], T = g.tiles.filter(t => !t.solid && !used.has(t.id)).sort((a, b) => g.dist(a.id, w) - g.dist(b.id, w))[0]; if (!T) return null; used.add(T.id); return [T.row, T.col]; };
  // What a battle on a level needs to start, for the party of J.
  function field(J, i, o = {}) {
    const bi = S0 + i, { l, m } = LV[i], g = new root.RULES.Game(), B = D.use(bi, 0), used = new Set(), P = J.party.length, lv = Q.lv(J), id1 = ([r, c]) => r * B.W + c; g.load(bi); const starts = l.start.map(s => open(g, used, s)), foes = l.foes.map(f => { const p = open(g, used, f.at), k = kid(m, f.k); return p && [k, ...p, 0, f.wait ? 1 : 0, f.n || (f.k.startsWith('p:') ? FOES[k].name : null), f.lead ? 1 : 0]; }).filter(Boolean); if (!foes.length) foes.push(['bandit', ...open(g, used, [1, B.W >> 1]), 0, 0, null, 0]);
    // Made to fit: first the plain foes stay away one by one, the last placed first, then the rest get weaker or stronger.
    const mightOf = () => foes.reduce((s, f) => s + (FOES[f[0]].king ? 0 : R.FM[f[0]]), 0), W = (J.run ? V.want(J) : R.partyMight(J) * R.SHARE[lv]) * .62; if (l.fit) for (let i = foes.length; i-- && foes.length > P + 1 && mightOf() > W * 1.25;) if (!foes[i][5] && !foes[i][6]) foes.splice(i, 1);
    const sum = mightOf(), grit = l.fit && sum ? Math.min(1.8, Math.max(.5, (W / sum) ** 2)) : 1, lead = foes.find(f => f[6]);
    const allies = l.allies.map((a, j) => ({ kind: kid(m, a.k), name: a.n || FOES[kid(m, a.k)].name, ...(l.goal === 'guard' && !j ? { key: 1, tough: 1.4 } : {}) })), type = l.goal === 'leader' && !lead || l.goal === 'guard' && !allies.length ? 'all' : l.goal, boons = o.road ? Q.boons(J) : Q.boons(J, true);
    return { bi, M: { party: J.party.map(k => Q.sheet(J, k)), recruit: null, pots: J.pots, chest: false, ...boons, sore: J.run ? [] : boons.sore, ...(J.run ? { state: V.state(J) } : {}), starts, foes, grit, ...(l.fit && lead && FOES[lead[0]].king ? { tough: [.5, .78, 1.05][P - 1], soft: P === 1 ? 1 : 0 } : {}), allies: [...(boons.allies || []), ...allies], goal: { type, ...(type === 'leader' ? { n: lead[5] || FOES[lead[0]].name } : type === 'guard' ? { n: allies[0].name } : type === 'hold' ? { by: l.by } : {}) }, ...(l.wary < 0 ? {} : { wary: l.wary }),
      traps: l.traps.map(t => ({ t: id1(open(g, used, t.at) || [0, 0]), k: t.k, den: null, dc: t.dc, sdc: 11 + (lv >> 1), dmg: HURT[lv] })), boxes: l.chests.map(b => { const p = open(g, used, b.at); if (!p) return null; const item = b.item === 'any' ? rnd(keys(ITEMS).filter(k => ITEMS[k].tier && ITEMS[k].tier <= Math.ceil(lv / 2) && J.party.some(h => H.can(h, k)))) : b.item; const v = item ? { item } : b.pot ? { pot: b.pot } : { gold: b.gold || 20 }; return { t: id1(p), o: 0, ...v, ...(item ? { big: 1 } : {}), say: item ? ITEMS[item].n : b.pot ? 'A healing potion' : v.gold + ' gold' }; }).filter(Boolean) } };
  }
  // What was found in chests during a battle on the road, where the older code knows of none.
  function loot(J, S) { const say = t => J.road.on && J.road.on.news.push(t); for (const b of S.boxes || []) if (b.o) { if (b.gold) J.gold += b.gold; if (b.pot) J.pots += b.pot; if (b.item) J.bag.push(b.item); say(b.say); } }

  // ---------- quests ----------
  const qid = (m, v) => `x_${m.id}_${v}`, fill = (t, c) => t.replace(/\{(a|b|hero|lead|place)\}/g, (_, k) => k === 'hero' ? c.who : k === 'place' ? c.to : c[k]), SEAT = { other: [[7, 5], [7, 4], [7, 6], [6, 5], [8, 3]], foe: [[5, 5], [4, 3], [4, 7], [3, 5], [3, 4]] }, kf = k => 'k_' + slugs(k);
  const holds = (m, n, c) => n.key ? !!c.f[kf(n.key)] : !!c.f[(n.s ? 's_' : 'q_') + qid(m, n.q) + (n.s ? '_' + n.s : '')] !== !!n.not;
  function give(m, g, c) {
    const J = c.J, news = t => J.road.on && J.road.on.news.push(t); if (g.xp) c.xp(PRIZE[g.xp][1]); if (g.gold) c.gold(g.gold); if (g.pot) c.pot(g.pot); if (g.item === 'any') c.item(); else if (g.item) { J.bag.push(g.item); news(ITEMS[g.item].n); } if (g.hurt) c.sore(g.hurt === 'all' ? 'all' : rnd(J.party)); if (g.heal) c.heal(); if (g.bless) c.bless(); if (g.calm) c.calm(); if (g.ally) { const k = kid(m, g.ally); c.ally(k, FOES[k].name); }
    if (g.key) { c.f[kf(g.key)] = 1; teach(J, g.key); news(`You now have: ${g.key}`); } if (g.teach) { const v = sid(m, g.teach); teach(J, 'spell:' + v); if (SP[v]) news(`${SP[v].n} can now be learned`); }
  }
  const teach = (J, k) => { for (const h of Object.values(J.heroes)) if (!(h.keys ||= []).includes(k)) h.keys.push(k); };
  function script(m, q, slot) {
    const e = qid(m, q.id), s = {}, side = k => k.startsWith('p:') ? 'other' : PEOPLE0.includes(k) ? 'other' : 'foe', go = (g, y, k, kf1) => { if (g.startsWith('f:')) y[kf1] = g.slice(2); else y[k] = g === 'end' ? '_end' : g; };
    q.scenes.forEach((x, i) => { const S = s[i ? x.id : 'start'] = { t: c => fill(x.t, c) || '…', cast: () => x.cast.map((k, j) => [kid(m, k), ...SEAT[side(k)][j], side(k)]), in: c => { c.f[`s_${e}_${x.id}`] = 1; give(m, x.give, c); if (!x.ch.length) c.f['q_' + e] = 1; } };
      if (x.ch.length) { S.ch = x.ch.map(h => { const y = { t: h.t }; if (h.sk) { y.sk = h.sk; y.dc = h.dc; go(h.no, y, 'no', 'nofight'); } go(h.go, y, 'go', 'fight'); if (h.gold) y.gold = h.gold; if (h.need) y.if = c => holds(m, h.need, c); if (h.give) y.do = c => give(m, h.give, c); return y; }); if (x.ch.every(h => h.need)) S.ch.push({ t: 'Leave it', go: '_end', if: c => !x.ch.some(h => holds(m, h.need, c)) }); S.ch = S.ch.map((y, i) => ({ i, ...y })); } });
    const a0 = q.scenes[0].id, fix = y => { for (const k of ['go', 'no']) if (y[k] === a0) y[k] = 'start'; }; for (const k in s) for (const y of s[k].ch || []) fix(y);
    s._end = { cast: [], in: c => { c.f['q_' + e] = 1; }, t: () => 'You go on your way.' }; s.beaten = { cast: [], in: c => { c.f['l_' + e] = 1; }, t: c => fill(q.lost, c) || 'You wake by the side of the road. They have taken a fifth of your gold, and left you your boots.' };
    const fights = {}; for (const f of q.fights) { const won = f.won === 'end' ? '_end' : f.won === a0 ? 'start' : f.won, lead = f.lead && kid(m, f.lead); fights[f.id] = f.lvl ? { lvl: slot(f.lvl), won, goal: { type: 'all' } } : { goal: { type: f.goal === 'leader' && !lead ? 'all' : f.goal, ...(f.goal === 'leader' && lead ? { n: FOES[lead].name } : {}), ...(f.goal === 'hold' ? { by: f.by } : {}) }, ...(lead ? { lead: FOES[lead].name } : {}), foes: { pool: f.foes.map(k => kid(m, k)), r: f.r / 100, ...(lead ? { lead: [lead] } : {}) }, place: f.ring ? 'ring' : 'ahead', won }; }
    R.E[e] = { mod: m.id, n: q.n, at: q.at, cast: [], s, fights, ...(q.road ? { owed: 1, if: c => ready(m, q, c) } : { apart: 1 }), ready: c => ready(m, q, c) };
  }
  const ready = (m, q, c) => c.lv >= q.lv[0] && c.lv <= q.lv[1] && q.after.every(a => holds(m, a, c));

  // ---------- adventures ----------
  const PLACES = { fight: ['Crow lane', 'The stony ford', 'Gallows hill', 'An abandoned camp', 'Wind gap', 'The sheep walk'], hard: ['The old workings', 'The far bank', 'The narrow way', 'The watch post'], raid: ['The salt gaol', 'The broken abbey', 'Fort Cutter', 'Under Harrow mill'], camp: ['A dry hollow', 'Under the big rock', 'The lee of the wall'], town: ['Pennywick', 'Saltmarrow', 'Three Chimneys', 'Marlstone'], event: ['Something on the road'] };
  function entry(m, slot) {
    const a = m.adv, L = a.last && m.levels.find(l => l.id === a.last); if (!L) return; const f = L.foes.find(f => f.lead) || L.foes[0], k = f ? kid(m, f.k) : 'bandit', O = V.BIG.find(b => b.lair === a.lair);
    V.BIG.push({ id: 'x_' + m.id, mod: m.id, kind: k, name: a.n, foe: f && f.n || FOES[k].name, title: a.title || (m.by ? 'A module by ' + m.by : 'A module'), lair: a.lair, at: O.at, place: a.place, hosts: ['war'], toll: a.toll, t: a.t, how: a.how || `${a.rows.length + 1} stops. ${GOAL[L.goal]} at the last one.`, won: a.won || 'It is over, and you are still here.', seat: FOES[k].big ? 1.6 : 1.9, adv: a, m, last: slot(a.last) });
  }
  const host = (m, l, i) => { const h = 'x_' + i, K = [...new Set(l.foes.map(f => kid(m, f.k)))], F = K.length ? K : ['bandit']; V.HOSTS[h] = { mod: 1, world: 1, n: 'Whoever holds it', pool: F, lead: F.slice(0, 1), face: F.slice(0, 4) }; return h; };
  // The map of an adventure: every stop leads to every stop of the next row.
  function map(B) {
    const a = B.adv, N = a.rows.length, out = [], deep = i => N ? ((a.lv[0] + (a.lv[1] - a.lv[0]) * i / N) - 1) / .4 : (a.lv[1] - 1) / .4, lane = { 1: [2.5], 2: [1.5, 3.5], 3: [.5, 2.5, 4.5] }, used = [], name = k => { const L = PLACES[k].filter(x => !used.includes(x)), v = rnd(L.length ? L : PLACES[k]); used.push(v); return v; }, draw = b => D.draw(at0(b)), slotOf = v => LV.findIndex(x => x && x.m === B.m && x.l.id === v);
    a.rows.forEach((r, i) => r.s.forEach((s, j) => { const n = { id: i * 6 + j, r: i, c: lane[r.s.length][j], y: +(i * (N > 1 ? Math.min(1.8, 9 / (N - 1)) : 0) + (N === 1 ? 4 : 0)).toFixed(2), d: +deep(i).toFixed(2), dx: +(Math.random() * .4 - .2).toFixed(2), dy: +(Math.random() * .3 - .15).toFixed(2), to: [] };
      if (s.t === 'level') { const q = slotOf(s.v), l = LV[q].l; Object.assign(n, { t: s.hard ? 'hard' : 'fight', b: 'mod' + q, plan: 0, lvl: q, name: s.n || l.n, host: 'x_' + q, say: l.t }); } else if (s.t === 'quest') { const q = B.m.quests.find(q => q.id === s.v); Object.assign(n, { t: 'event', q: qid(B.m, q.id), name: s.n || q.n, say: q.about }); }
      else { n.t = s.t; if (s.t === 'fight') n.b = rnd(['track', 'ford', 'camp', 'hill']); if (s.t === 'hard') n.b = rnd(['hollow', 'pass', 'marsh', 'market', 'crypt']); if (s.t === 'raid') n.b = rnd(['dungeon', 'ruin', 'fort']); if (n.b) { n.plan = draw(n.b); n.host = s.host || rnd(keys(HOSTS)); } if (s.t === 'shop') n.who = rnd(keys(V.TRADE)); n.name = s.n || (s.t === 'shop' ? V.TRADE[n.who].n : name(s.t)); } out.push(n); }));
    const end = { id: N * 6 + 6, r: N, c: 2.5, d: +deep(N).toFixed(2), dx: 0, dy: 0, t: 'boss', to: [], b: 'mod' + B.last, plan: 0, lvl: B.last, name: B.place, host: 'x_' + B.last, say: LV[B.last].l.t }; for (const n of out) n.to = n.r === N - 1 ? [end.id] : out.filter(x => x.r === n.r + 1).map(x => x.id); return [...out, end];
  }
  // Sets an adventure up once the map is there.
  function begun(J) { const B = V.BIG.find(b => b.id === J.run.big); if (active) J.run.pack = active; if (!B.mod) return; J.run.mod = B.mod; J.run.rows = B.adv.rows.length; if (B.adv.lv[0] > 1) J.xp = Math.max(J.xp, XP[B.adv.lv[0] - 1]); if (!B.adv.world && root.WORLD) { J.run.w = null; const w = root.WORLD.state(J); w.ev = null; w.st = 0; } }

  // ---------- taking modules in and out ----------
  let active = '', mods = [], IC = null;
  function clear() {
    for (const k in HELD) { Object.assign(SP[k], HELD[k]); delete HELD[k]; } for (const k of keys(SP)) if (k.startsWith('x_')) { delete SP[k]; if (IC) delete IC[k]; } for (const k in RULE) delete RULE[k]; for (const k in LIST0) LISTS[k].splice(0, LISTS[k].length, ...LIST0[k]); for (const k in ALIAS) { delete ALIAS[k]; delete FOES[k]; delete R.FM[k]; if (root.PICS) delete root.PICS[k]; }
    for (const k of keys(R.E)) if (R.E[k].mod) delete R.E[k]; for (const k of keys(V.HOSTS)) if (V.HOSTS[k].mod) delete V.HOSTS[k]; for (let i = V.BIG.length; i--;) if (V.BIG[i].mod) V.BIG.splice(i, 1); LV.length = 0; mods = [];
  }
  function add1(m) {
    figures(); for (const p of m.people) cast(m, p); const slot = v => LV.findIndex(x => x && x.m === m && x.l.id === v);
    for (const s of m.spells) {
      const v = s.base || sid(m, s.id), W = s.who || null, rule = { lv: s.lv, who: W, need: s.need.map(r => r.k === 'spell' ? { ...r, v: sid(m, r.v) } : r.k === 'taught' ? { ...r, id: v } : r), auto: s.auto || 0 };
      if (s.base) { if (!HELD[v]) HELD[v] = { ...SP[v] }; Object.assign(SP[v], { n: s.n, lv: s.lv, d: s.d || HELD[v].d, make: alter(HELD[v].make, s) }); } else { SP[v] = { n: s.n, lv: s.lv, d: tell(s), make: craft(s), mod: 1 }; if (IC) IC[v] = ICON[s.icon]; }
      RULE[v] = rule; if (W || s.base) for (const k of CLS) { const was = [LISTS[k], LISTS[k + '0']].map(L => L && L.indexOf(v)), in1 = W ? W[k] : home(v).includes(k); [LISTS[k], LISTS[k + '0']].forEach((L, i) => { const right = !!L && in1 && !rule.auto && (i === 1) === !s.lv; if (!L) return; if (!right && was[i] >= 0) L.splice(L.indexOf(v), 1); if (right && was[i] < 0) L.push(v); }); }
      if (W) for (const k in W) if (!listOf(k, s.lv)) rule.lone = (rule.lone || []).concat(k); if (rule.lone && !rule.auto) { const L = rule.lone; rule.auto = 1; rule.only = L; }
    }
    for (const l of m.levels) { if (LV.length >= SLOTS) break; const i = LV.length; LV.push({ m, l }); shape(i, l); host(m, l, i); } for (const q of m.quests) script(m, q, slot); if (m.adv) entry(m, slot); mods.push(m);
  }
  // Makes exactly these modules part of the game. s: JSON of a list of modules, '' for none.
  function use(s) { s ||= ''; if (s === active) return; clear(); active = ''; if (!s) return; const L = JSON.parse(s); for (const m of L) try { add1(check(m)); } catch (e) { console.warn('A module was left out.', e); } active = s; for (const k in ALIAS) if (ALIAS[k].look && root.STAGE && root.STAGE.portraits) portrait(k); }
  const KEY = 'gridboard.mods', shelf = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && Array.isArray(v.L) ? v : { v: 1, L: [] }; } catch { return { v: 1, L: [] }; } }, stow = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };
  const library = () => { if (typeof localStorage === 'undefined') return ''; let n = 0; const L = shelf().L.filter(x => x && x.on && x.m).slice(0, CAP.mods).map(x => x.m).filter(m => (n += JSON.stringify(m).length) < CAP.bytes * 1.5); return L.length ? JSON.stringify(L) : ''; }; // a journey carries these with it, so there is a limit to how much can be on at once
  // The modules that belong to a journey: those it set out with. Before that, whatever is switched on. At a table with friends there are none, since every browser must know the same rules.
  const table = () => root.ONLINE && (root.ONLINE.code || root.ONLINE.lobby), packOf = J => table() ? '' : J && J.run && !(J.run.over && J.run.seen) ? J.run.pack || '' : trial ? JSON.stringify(trial.mods) : library();
  const sync = J => { try { use(packOf(J)); } catch (e) { console.warn('The modules of this adventure could not be read.', e); use(''); } quiet = !!(J && J.run && J.run.mod && !(V.BIG.find(b => b.id === J.run.big) || { adv: {} }).adv.world); };
  // Looks at a journey with its own modules in place, and puts things back.
  const within = (J, f) => { if (!J || !J.run || table()) return f(); const was = active; try { use(J.run.pack || ''); return f(); } catch (e) { console.warn(e); return false; } finally { use(was); } };
  let quiet = false;

  // ---------- keeping them ----------
  // One document for each module in the player's own space, so two devices have the same shelf. What changed last wins.
  let link = null; const doc = k => link.db.doc(`data/users/${link.id}/mod-${k}`);
  async function connect(db, me, done) {
    try { const all = await db.collection('data/users/' + me).get(), V1 = shelf(), by = Object.fromEntries(V1.L.map(x => [x.id, x])), gone = V1.gone || {}; if (all.metadata && all.metadata.fromCache) return; link = { db, id: me }; let n = 0; const far = {};
      for (const d of all.docs) { const x = d.data(); if (!d.id.startsWith('mod-') || !x) continue; const k = d.id.slice(4), here = by[k], t = +x.t || 0; far[k] = t; if (x.gone) { if (here && here.t <= t) { V1.L = V1.L.filter(y => y !== here); n = 1; } continue; } if (here && here.t >= t || !here && gone[k] >= t) continue; try { const m = check(x.j), y = { id: m.id, on: x.on ? 1 : 0, t, m }; if (here) V1.L[V1.L.indexOf(here)] = y; else V1.L.push(y); n = 1; } catch { } }
      if (n) stow(V1); for (const x of V1.L) if ((far[x.id] || 0) < x.t) await send(x); for (const k in gone) if (k in far && far[k] < gone[k]) await send({ id: k, gone: 1, t: gone[k] }); if (n && done) done();
    } catch (e) { console.warn('Modules are kept on this device only.', e && e.code); }
  }
  async function send(x) { if (!link) return; try { await doc(x.id).set(x.gone ? { gone: 1, t: x.t } : { j: JSON.stringify(x.m), on: x.on, t: x.t }); } catch (e) { console.warn('Modules are kept on this device only.', e && e.code); } }

  // ---------- trying something out ----------
  // The workshop leaves a note for the next page: what to try, with whom. The run is kept apart from every other saved game.
  let trial = null; try { trial = JSON.parse(sessionStorage.getItem('gridboard.trial')); if (trial) trial.mods = trial.mods.map(check); } catch { trial = null; }
  const YARD = { n: 'The yard', look: 'hill', goal: 'all', rows: Array.from({ length: 13 }, (_, r) => Array.from({ length: 11 }, (_, c) => r === 6 && (c === 2 || c === 8) ? '0o' : (r === 3 || r === 9) && (c === 1 || c === 9) ? '0T' : '0.').join('')), start: [[10, 5], [11, 4], [11, 6], [11, 5]], wary: -1, foes: [['thug', 3, 5], ['bandit', 4, 3], ['bandit', 4, 7], ['bandit', 2, 6]].map(([k, r, c]) => ({ k, at: [r, c] })) };
  // A journey that begins right at what is to be tried. what: {t: level | quest | spell | adv, v}.
  function attempt(T) {
    const m = check(T.mods[0]), w = T.what; if (w.t !== 'adv') { const c = JSON.parse(JSON.stringify(m)); if (w.t !== 'level') c.levels.push({ ...YARD, id: 'yard' }); c.adv = { n: m.n, place: w.t === 'level' ? (m.levels.find(l => l.id === w.v) || {}).n : w.t === 'spell' ? 'the yard' : 'the end of the test', lair: 'castle', lv: [T.lv, T.lv], last: w.t === 'level' ? w.v : 'yard', rows: w.t === 'quest' ? [{ s: [{ t: 'quest', v: w.v }] }] : [] }; if (w.t === 'quest') for (const q of c.quests) { if (q.id === w.v) { q.after = []; q.lv = [1, 5]; } } T.mods[0] = check(c); }
    use(JSON.stringify(T.mods)); const P = T.party.filter(k => BASE[k]).slice(0, 3); if (!P.length) P.push('fighter'); const J = Q.fresh(P[0]); for (const k of P.slice(1)) { J.heroes[k] = Q.fresh1(k); J.party.push(k); } J.xp = XP[T.lv - 1]; const sp = w.t === 'spell' && m.spells.find(s => s.id === w.v), v = sp && (sp.base || sid(m, sp.id));
    if (v) for (const h of Object.values(J.heroes)) for (const r of RULE[v].need) { if (r.k === 'key') (h.keys ||= []).push(r.v); if (r.k === 'taught') (h.keys ||= []).push('spell:' + r.id); }
    for (const k of P) for (let n = 0, L; n < 30 && (L = Q.todo(J, k)).length; n++) { const p = L[0], h = J.heroes[k], O = p.o(Q.lv(J), h), c = H.chosen(p, Q.lv(J), h), want = O.includes(v) ? [v] : []; Q.choose(J, k, p.id, [...new Set([...want, ...c, ...O])].slice(0, p.n(Q.lv(J), h))); }
    V.begin(J, 'x_' + m.id); J.trial = 1; return J;
  }

  // ---------- what may be wrong with a module ----------
  // Gives [{w: where, id, t: words, bad: cannot be played}].
  function faults(m) {
    const out = [], say = (w, v, t, bad) => out.push({ w, id: v, t, ...(bad ? { bad: 1 } : {}) });
    for (const s of m.spells) { const W = s.who && keys(s.who); if (s.who && !W.length) say('spells', s.id, `Nobody can learn ${s.n} yet. Choose at least one class.`); for (const k of W || []) if (s.lv && listOf(k, s.lv) && s.who[k][1] < first(k, s.lv)) say('spells', s.id, `${s.n}: a ${BASE[k].cls.toLowerCase()} gets level ${s.lv} slots at level ${first(k, s.lv)}, after the range you set.`); if (s.need.some(r => r.k === 'taught') && !m.quests.some(q => JSON.stringify(q).includes(`"teach":"${s.id}"`))) say('spells', s.id, `${s.n} must be taught in a quest, and no quest teaches it.`); for (const r of s.need) if (r.k === 'key' && !m.quests.some(q => JSON.stringify(q).includes(`"key":${JSON.stringify(r.v)}`))) say('spells', s.id, `${s.n} needs the key “${r.v}”, and no quest gives it.`); }
    for (const q of m.quests) { const seen = new Set([q.scenes[0].id]), L = [q.scenes[0].id], hop = g => { if (g.startsWith('f:')) { const f = q.fights.find(f => 'f:' + f.id === g); if (f) hop(f.won); } else if (g !== 'end' && !seen.has(g)) { seen.add(g); L.push(g); } }; while (L.length) { const k = L.pop(), s = q.scenes.find(s => s.id === k); for (const c of s.ch) { hop(c.go); if (c.sk) hop(c.no); } } for (const s of q.scenes) { if (!s.t) say('quests', q.id, `${q.n}: the scene “${s.n || 'without a name'}” has no text.`); if (!seen.has(s.id)) say('quests', q.id, `${q.n}: nothing leads to the scene “${s.n || s.t.slice(0, 24)}”.`); } }
    for (const l of m.levels) for (const t of terrain(l)) say('levels', l.id, `${l.n}: ${t}`);
    if (m.adv) { if (!m.adv.last) say('adv', '', 'The adventure needs a last level, where it is won or lost.', 1); if (!m.adv.rows.length) say('adv', '', 'The adventure has no stops before its last level.'); } else if (!m.quests.some(q => q.road) && !m.spells.length && (m.quests.length || m.levels.length)) say('adv', '', 'Nothing here can be met in the game yet. Build an adventure, or let a quest appear on the road.');
    return out;
  }
  function terrain(l) {
    const out = [], W = l.rows[0].length / 2, M = cells(l), solid = ([r, c]) => SOLID.includes(M[r][c][1]), near = ([r, c]) => { const o = r & 1; return [[r, c - 1], [r, c + 1], [r - 1, c - 1 + o], [r - 1, c + o], [r + 1, c - 1 + o], [r + 1, c + o]].filter(([a, b]) => a >= 0 && b >= 0 && a < M.length && b < W); };
    if (!l.foes.length) out.push('there is nobody to fight.'); const s = l.start.find(p => !solid(p)) || l.start[0], seen = new Set([s + '']), L = [s]; while (L.length) { const p = L.pop(); for (const q of near(p)) if (!seen.has(q + '') && !solid(q) && Math.abs(M[q[0]][q[1]][0] - M[p[0]][p[1]][0]) < 2) { seen.add(q + ''); L.push(q); } }
    const cut = l.foes.filter(f => !seen.has(f.at + '') && !solid(f.at)); if (cut.length) out.push(`${cut.length === 1 ? 'one foe stands' : cut.length + ' foes stand'} where nobody can walk.`); if (l.goal === 'reach' && !M[0].some((c, i) => seen.has([0, i] + ''))) out.push('the far edge cannot be reached.'); if (l.goal === 'leader' && !l.foes.some(f => f.lead)) out.push('choose which foe is the leader.'); if (l.goal === 'guard' && !l.allies.length) out.push('choose an ally to keep alive.'); return out;
  }

  const MODS = { check, blank, use, sync, within, library, shelf, stow, connect, send, grant: (k, lv, h, acts, D, c) => grant(k, lv, h, acts, D, c), map, begun, field, loot, peek, home, first, tell, needText, faults, terrain, attempt, portrait, may, KINDS, ICON, FIT, CLS, CASTER, AB, DT, HIT, THEN, WARD, SELF, GROUND, HOLD, FOLKS, FOEK, PEOPLE0, LOOKS, LAIRS, ROADB, STOP, GOAL, CELL, SOLID, PRIZE, HOSTS, CAP, DICE, BUILT, RULE, BIG0: V0, SP0, kid, sid, qid, S0, LV, YARD,
    icons(I) { IC = I; for (const m of mods) for (const s of m.spells) if (!s.base) I[sid(m, s.id)] = ICON[s.icon]; }, felled: () => false, ready: (J, e) => { const E = R.E[e]; if (!E || !E.ready) return !!E; const f = R.state(J).f; return E.ready({ f, lv: Q.lv(J) }); }, get active() { return active; }, get mods() { return mods; }, get trial() { return trial; }, get quiet() { return quiet; }, get link() { return link; } };
  root.MODS = MODS;
})(typeof window === 'undefined' ? globalThis : window);
