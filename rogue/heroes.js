// Heroes from level 1 to 5, the equipment they can wear, and the journey state. No drawing here.
// Class features, spell slots and items follow the D&D 5e SRD 5.1 (CC BY 4.0).
(function (root) {
  const { BOARDS, ROAD } = root.DATA, { LISTS, spell } = root.SPELLBOOK, SPELLS = root.SPELLS;
  const XP = [0, 300, 900, 2700, 6500], MAX = 5;
  const dice = (d, n) => d + (n > 0 ? '+' + n : n < 0 ? n : '');
  const levelOf = xp => XP.filter(x => xp >= x).length;

  // hd: hit die. main: the ability a level 4 increase goes to first. feats: what each level adds, shown on level up.
  const BASE = {
    fighter: { name: 'Bram Oakhand', race: 'Human', cls: 'Fighter', sub: 'Champion', color: '#4fa3e0', hd: 10, spd: 6, main: 'str', armour: { n: 'Chain mail and shield', base: 16, shield: 2 }, weapon: 'Longsword', mod: { str: 3, dex: 1, con: 2, int: 0, wis: 1, cha: 0 }, prof: ['str', 'con'], blurb: 'Stands in front and hits hard.',
      feats: { 1: ['Second Wind', 'Fighting Style, your choice'], 2: ['Action Surge'], 3: ['Champion: critical hits on 19 or 20'], 4: ['Raise an ability'], 5: ['Extra Attack: two attacks per action'] } },
    cleric: { name: 'Hilde Stonevow', race: 'Hill dwarf', cls: 'Cleric', sub: 'Life', color: '#f3c74b', hd: 8, tough: 1, spd: 5, main: 'wis', cast: 'wis', armour: { n: 'Chain mail and shield', base: 16, shield: 2 }, weapon: 'Mace', mod: { str: 2, dex: 0, con: 3, int: 0, wis: 3, cha: 1 }, prof: ['wis', 'cha'], blurb: 'Keeps the party standing and burns foes with radiant light.',
      feats: { 1: ['Sacred Flame, Guidance and Spare the Dying', 'Life domain: stronger healing, with Bless and Cure Wounds always ready', 'Prepared spells, your choice'], 2: ['Channel Divinity: Turn Undead or Preserve Life, once a battle', 'One more prepared spell'], 3: ['Level 2 spell slots', 'Spiritual Weapon and Lesser Restoration', 'One more prepared spell'], 4: ['Raise an ability', 'One more prepared spell'], 5: ['Level 3 spell slots', 'Beacon of Hope and Revivify', 'Turn Undead destroys the weakest undead', 'Sacred Flame deals 2d8', 'One more prepared spell'] } },
    rogue: { name: 'Pip Underbough', race: 'Halfling', cls: 'Rogue', sub: 'Thief', color: '#9bd05a', hd: 8, spd: 5, main: 'dex', armour: { n: 'Leather armour', base: 11, dex: 1 }, weapon: 'Shortswords and shortbow', mod: { str: 0, dex: 3, con: 2, int: 1, wis: 1, cha: 2 }, prof: ['dex', 'int'], blurb: 'Deals extra Sneak Attack damage with advantage or an ally beside the target. Rerolls natural 1s.',
      feats: { 1: ['Sneak Attack 1d6', 'Expertise in two skills, your choice'], 2: ['Cunning Action: hide, dash or disengage as a bonus action'], 3: ['Sneak Attack 2d6', 'Thief, Fast Hands: potions, cages and flames take a bonus action', 'Thief, Second-Story Work: climbing costs nothing extra'], 4: ['Raise an ability'], 5: ['Sneak Attack 3d6', 'Uncanny Dodge: halve one hit each round'] } },
    wizard: { name: 'Ilyra Venn', race: 'High elf', cls: 'Wizard', sub: 'Evoker', color: '#d77be8', hd: 6, spd: 6, main: 'int', cast: 'int', armour: { n: 'Mage Armor', base: 13, dex: 1, bare: 1 }, weapon: 'Staff', mod: { str: -1, dex: 3, con: 1, int: 3, wis: 1, cha: 0 }, prof: ['int', 'wis'], blurb: 'Fragile, with area spells that bend around allies. Mage Armor is already cast.',
      feats: { 1: ['Three cantrips, your choice', 'Prepared spells, your choice'], 2: ['Evocation, Sculpt Spells: your blasts leave allies unharmed', 'One more prepared spell'], 3: ['Level 2 spell slots', 'One more prepared spell'], 4: ['Raise an ability', 'A fourth cantrip', 'One more prepared spell'], 5: ['Level 3 spell slots', 'Cantrips deal double dice', 'One more prepared spell'] } },
    barbarian: { name: 'Marra Ashtusk', race: 'Half-orc', cls: 'Barbarian', sub: 'Berserker', color: '#e0603a', hd: 12, spd: 6, main: 'str', armour: { n: 'Unarmoured Defense', base: 10, dex: 1, con: 1, bare: 1 }, weapon: 'Greataxe', mod: { str: 3, dex: 2, con: 3, int: -1, wis: 1, cha: 0 }, prof: ['str', 'con'], blurb: 'Rages to shrug off blows. Once a battle, refuses to fall.',
      feats: { 1: ['Rage, twice a battle', 'Unarmored Defense'], 2: ['Reckless Attack', 'Danger Sense: advantage on Dexterity saves'], 3: ['Berserker, Frenzy: a bonus attack while raging', 'A third rage'], 4: ['Raise an ability'], 5: ['Extra Attack: two attacks per action', 'Fast Movement: 10 ft more'] } },
    ranger: { name: 'Sorrel Quickbough', race: 'Wood elf', cls: 'Ranger', sub: 'Hunter', color: '#58b88a', hd: 10, spd: 7, main: 'dex', cast: 'wis', armour: { n: 'Studded leather', base: 12, dex: 1 }, weapon: 'Longbow and shortsword', mod: { str: 1, dex: 3, con: 2, int: 0, wis: 2, cha: 0 }, prof: ['str', 'dex'], blurb: 'Shoots from across the board and marks a quarry for extra damage.',
      feats: { 1: ['Shape Earth: raise or sink soil and stone floors by a level, as often as you like', 'Favored Enemy: advantage when tracking beasts', 'Natural Explorer: twice as good at Survival in the forest'], 2: ['Fighting Style, your choice', 'Two spells, your choice'], 3: ["Hunter's Prey, your choice", 'One more spell'], 4: ['Raise an ability'], 5: ['Extra Attack: two attacks per action', 'Level 2 spell slots', 'One more spell'] } }
  };
  Object.assign(BASE, root.CLASSES.BASE);
  const SLOT = { full: [[2], [3], [4, 2], [4, 3], [4, 3, 2]], half: [null, [2], [3], [3], [4, 2]] };

  // ---------- what the player chooses ----------
  // One entry for each choice: lv when it first comes up, t the question, o the options, n how many by that level. The first options are used until the player has chosen.
  // free: may be changed between battles, as prepared spells can in 5e. up is kept in h.up, everything else in h.picks.
  const STYLE = {
    duel: { n: 'Dueling', d: '+2 damage with a one-handed weapon.' }, def: { n: 'Defense', d: '+1 armour class.' }, great: { n: 'Great Weapon Fighting', d: 'Swap longsword and shield for a greatsword, 2d6. Damage dice that show 1 or 2 are rolled again. 2 less armour class without the shield.' },
    prot: { n: 'Protection', d: 'When a foe attacks an ally beside you, your shield gives it disadvantage. Uses your reaction.' }, two: { n: 'Two-Weapon Fighting', d: 'Swap sword and shield for two handaxes, with an extra attack as a bonus action. 2 less armour class without the shield.' }, arch: { n: 'Archery', d: '+2 to hit with ranged weapons. You carry a longbow as well.' }
  };
  const FOR = { ranger: { arch: { d: '+2 to hit with your longbow.' }, two: { d: 'Your off-hand shortsword adds Dexterity to its damage.' }, duel: { d: '+2 damage with your shortsword while the other hand is empty. No off-hand attack.' } } };
  const PREY = { slayer: { n: 'Colossus Slayer', d: 'Once a turn, 1d8 more damage to a foe that is already hurt.' }, horde: { n: 'Horde Breaker', d: 'Once a turn, a weapon attack also strikes a second foe beside the first.' }, giant: { n: 'Giant Killer', d: 'When a large foe beside you attacks you, strike back as a reaction.' } };
  const EXPERT = { stealth: { n: 'Stealth', d: 'Hiding in battle, and sneaking on the road.' }, persuasion: { n: 'Persuasion', d: 'Talking people round on the road.' }, insight: { n: 'Insight', d: 'Seeing through people on the road.' }, athletics: { n: 'Athletics', d: 'Climbing and hauling on the road.' } };
  const UPS = { str: { n: 'Strength', d: 'Melee hits and damage, Strength saves.' }, dex: { n: 'Dexterity', d: 'Bows and light blades, armour class in light armour, Dexterity saves, acting first.' }, con: { n: 'Constitution', d: 'One more hit point for each level, Constitution saves, holding concentration.' }, int: { n: 'Intelligence', d: 'Wizard spells, Intelligence saves.' }, wis: { n: 'Wisdom', d: 'Cleric and ranger spells, Wisdom saves.' }, cha: { n: 'Charisma', d: 'Persuasion and intimidation on the road.' } };
  const raise = k => ({ id: 'up', lv: 4, t: 'Raise an ability', s: 'Two points, so +1 to everything it is used for.', o: () => [...new Set([BASE[k].main, 'con', 'dex', 'str', 'wis', 'int', 'cha'])], n: () => 1, info: i => UPS[i] });
  const base = (k, a, lv, h) => BASE[k].mod[a] + (lv >= 4 && h.up === a ? 1 : 0), info = i => SPELLS[i], reach = (L, top) => L.filter(i => SPELLS[i].lv <= top);
  const ready = (k, a) => ({ id: 'spells', lv: 1, free: 1, t: 'Prepare spells', s: 'You can change them between battles.', o: lv => reach(LISTS[k], (lv + 1) >> 1), n: (lv, h) => lv + base(k, a, lv, h), info });
  const PICKS = {
    fighter: [{ id: 'style', lv: 1, t: 'Fighting Style', o: () => ['duel', 'def', 'great', 'prot', 'two', 'arch'], n: () => 1, info: i => STYLE[i] }, raise('fighter')],
    cleric: [raise('cleric'), ready('cleric', 'wis')],
    rogue: [{ id: 'expert', lv: 1, t: 'Expertise', s: 'Your proficiency counts twice.', o: () => ['stealth', 'persuasion', 'insight', 'athletics'], n: () => 2, info: i => EXPERT[i] }, raise('rogue')],
    wizard: [{ id: 'cantrips', lv: 1, t: 'Cantrips', s: 'Free to cast every turn.', o: () => LISTS.wizard0, n: lv => lv >= 4 ? 4 : 3, info }, raise('wizard'), ready('wizard', 'int')],
    barbarian: [raise('barbarian')],
    ranger: [{ id: 'style', lv: 2, t: 'Fighting Style', o: () => ['arch', 'two', 'duel', 'def'], n: () => 1, info: i => ({ ...STYLE[i], ...FOR.ranger[i] }) }, { id: 'prey', lv: 3, t: "Hunter's Prey", o: () => ['slayer', 'horde', 'giant'], n: () => 1, info: i => PREY[i] }, raise('ranger'), { id: 'spells', lv: 2, t: 'Learn spells', o: lv => reach(LISTS.ranger, lv >= 5 ? 2 : 1), n: lv => [0, 2, 3, 3, 4][lv - 1], info }]
  };
  Object.assign(PICKS, root.CLASSES.picks({ STYLE, raise, base }));
  // What the player has chosen so far for one entry, and what is used: the choices, filled up with the first options.
  const chosen = (p, lv, h) => { const O = p.o(lv, h), v = p.id === 'up' ? h.up : (h.picks || {})[p.id]; return [...new Set([v].flat())].filter(i => O.includes(i)).slice(0, p.n(lv, h)); };
  const using = (k, id, lv, h) => { const p = PICKS[k].find(p => p.id === id); if (!p || lv < p.lv) return []; const c = chosen(p, lv, h); return [...c, ...p.o(lv, h).filter(i => !c.includes(i))].slice(0, p.n(lv, h)); };
  // The choices still to make, in order. When there is nothing to choose between, everything is learned at once.
  const open1 = (k, lv, h) => PICKS[k].filter(p => { if (lv < p.lv || chosen(p, lv, h).length >= p.n(lv, h)) return false; const O = p.o(lv, h); if (O.length > p.n(lv, h)) return true; choose(h, p.id, O); return false; });
  const choose = (h, id, L) => { if (id === 'up') h.up = L[0]; else (h.picks = h.picks || {})[id] = L; };

  // Equipment lives in gear.js, for both modes.
  const { ITEMS, SLOTS } = root.OUTFIT, W0 = root.OUTFIT;
  const can = (k, id) => ITEMS[id].for.includes(k);

  // Builds the full stat block for one hero. `h` is {gear, up}, where `up` is the ability raised at level 4.
  function build(kind, lv, h = {}) {
    const pick = id => using(kind, id, lv, h), style = pick('style')[0];
    const B = BASE[kind], P = lv >= 5 ? 3 : 2, m = { ...B.mod }, g = h.gear || W0.kit(kind, B.rk || B.race), I = Object.values(g).filter(Boolean).map(i => ITEMS[i]), sum = k => I.reduce((s, i) => s + (i[k] || 0), 0), free = 0;
    if (lv >= 4 && h.up) m[h.up]++;
    for (const i of I) if (i.set) m[i.set[0]] = Math.max(m[i.set[0]], i.set[1]);
    const sv = {}; for (const a of ['str', 'dex', 'con', 'int', 'wis', 'cha']) sv[a] = m[a] + (B.prof.includes(a) ? P : 0) + sum('save');
    const magic = Math.max(0, ...I.filter(i => i.slot).map(i => i.spell || 0)), cm = B.cast ? m[B.cast] : 0, sa = cm + P + magic, heal = cm, tough = (B.tough || 0) + sum('tough');
    // What is worn gives the armour class, what is held gives the attacks.
    const G = W0.guard(B, g, m, style, sum), A = { ...W0.arms({ cls: kind, g, m, style, P, free, bow: sum('bow'), lv }), ...G, free }; A.all = [A.main, A.shot, A.off].filter(Boolean);
    const D = { kind, lv, name: B.name, race: B.race, cls: B.cls, sub: B.sub, color: B.color, blurb: B.blurb, mod: m, sv, init: m.dex, pp: 10 + m.wis + (kind === 'rogue' || kind === 'cleric' ? 0 : P),
      hp: B.hd + (B.hd / 2 + 1) * (lv - 1) + (m.con + tough) * lv, ac: G.ac, spd: Math.max(B.spd + (kind === 'barbarian' && lv >= 5 ? 2 : 0), sum('walk')), gear: { ...g }, wear: W0.shown(h, kind, B.rk || B.race) }; if (G.loud) D.loud = 1; // heavy armour is hard to sneak in
    if (sum('fly')) D.fly = 1; if (sum('stable')) D.closed = 1; const res = I.flatMap(i => i.res || []); if (res.length) D.res = res; if (I.some(i => i.spell && i.w || i.spell && i.slot === 'off')) D.nohalf = 1;
    const C = { sa, cm, lv, dice, life: kind === 'cleric' ? 1 : 0 }, learn = L => L.forEach(i => { const a = spell(i, C); if (a) acts.push(a); });
    const acts = [];
    if (kind === 'fighter') {
      acts.push(...A.all); if (style === 'prot' && G.sh) D.protect = 1;
      if (lv >= 2) acts.push({ id: 'surge', n: 'Action surge', t: 'free', k: 'surge', max: 1, d: 'Take one more action this turn.' });
      acts.push({ id: 'wind', n: 'Second wind', t: 'bon', k: 'selfheal', heal: '1d10+' + lv, max: 1, d: `Regain 1d10+${lv} hit points.` }); if (lv >= 3) D.crit = 19; if (lv >= 5) D.twice = 1;
    }
    if (kind === 'rogue') {
      const sn = [1, 1, 2, 2, 3][lv - 1] + 'd6', t = `Can Sneak Attack for ${sn} more.`; D.expert = pick('expert'); D.sneak = sn; D.lucky = 1; D.stealth = m.dex + P * (D.expert.includes('stealth') ? 2 : 1); if (sum('quiet')) D.quiet = 1; if (lv >= 3) D.hands = D.scale = 1; if (lv >= 5) D.uncanny = 1;
      acts.push(...A.all.map(a => a.fin ? { ...a, d: `${a.d} ${t}` } : a));
      if (lv >= 2) acts.push({ id: 'hide', n: 'Hide', t: 'bon', k: 'hide', d: `Stealth +${D.stealth}. No foe may be looking at you or stand beside you. You stay unseen until you attack or walk into view.` }, { id: 'cdis', n: 'Cunning disengage', t: 'bon', k: 'disengage', d: 'Move away without opportunity attacks.' }, { id: 'cdash', n: 'Cunning dash', t: 'bon', k: 'dash', d: `Gain ${D.spd * 5} ft more movement.` });
    }
    // The order spells take on the buttons: cantrips, then everything by level.
    const byLevel = L => L.slice().sort((a, b) => SPELLS[a].lv - SPELLS[b].lv);
    if (kind === 'cleric') {
      D.slots = [...SLOT.full[lv - 1]]; D.dc = 8 + P + cm; D.pool = 5 * lv; D.guidance = 1; if (lv >= 5) D.destroy = 1;
      acts.push(...A.all); learn(['flame', 'spare']);
      if (lv >= 2) acts.push({ id: 'turn', n: 'Turn undead', t: 'act', k: 'turn', max: 1, key: 'cd', range: 6, sit: 1, d: `Channel Divinity. Undead within 30 ft must pass a Wisdom save or flee until hurt.${lv >= 5 ? ' Skeletons and zombies are destroyed.' : ''}` }, { id: 'pres', n: 'Preserve life', t: 'act', k: 'preserve', max: 1, key: 'cd', d: `Channel Divinity. Share ${D.pool} hit points among allies in 30 ft, up to half their maximum.` });
      learn(byLevel([...new Set(['bless', 'cure', ...(lv >= 3 ? ['spirit', 'rest'] : []), ...(lv >= 5 ? ['hope', 'revive'] : []), ...pick('spells')])]));
    }
    if (kind === 'wizard') {
      const L = pick('spells'); D.slots = [...SLOT.full[lv - 1]]; D.dc = 8 + P + cm; D.elf = 1; if (lv >= 2) D.sculpt = 1; if (L.includes('shield')) D.shield = 1; acts.push(...A.all); learn(pick('cantrips')); learn(byLevel(L));
    }
    if (kind === 'barbarian') {
      D.relent = 1; if (lv >= 2) D.wary = 1; if (lv >= 5) D.twice = 1;
      acts.push(...A.all, { id: 'rage', n: 'Rage', t: 'bon', k: 'rage', max: lv >= 3 ? 3 : 2, d: 'Take half damage from weapons and deal 2 more in melee until the battle ends or you fall. Advantage on Strength saves.' });
      if (lv >= 2) acts.push({ id: 'reck', n: 'Reckless attack', t: 'free', k: 'reck', d: 'Advantage on your melee attacks this turn. Foes get advantage against you until your next turn.' });
      if (lv >= 3) acts.push({ ...A.main, id: 'frenzy', n: 'Frenzied strike', t: 'bon', frenzy: 1, light: 0, d: 'One more swing of your weapon. Only while raging.' });
    }
    if (kind === 'ranger') {
      D.elf = 1; const prey = pick('prey')[0]; if (prey === 'slayer') D.slayer = '1d8'; if (prey === 'horde') D.horde = 1; if (prey === 'giant') D.giant = 1; if (lv >= 5) D.twice = 1;
      acts.push(...[A.shot, A.main, A.off].filter(Boolean));
      if (SLOT.half[lv - 1]) { D.slots = [...SLOT.half[lv - 1]]; D.dc = 8 + P + cm; learn(byLevel(pick('spells'))); }
    }
    if (root.CLASSES.NEW.includes(kind)) root.CLASSES.kit(kind, { D, acts, lv, m, P, pick, A, learn, sum, cm, h, magic });
    root.CLASSES.earth(kind, D, lv, acts); root.CLASSES.trait(D, B, { lv, P, acts, spell: magic });
    acts.push(...W0.charms(g, dice, heal, kind)); if (D.blade && (!g.weapon || !ITEMS[g.weapon].tier)) D.wear.weapon = 'rapier1';
    if (sum('pearl') && D.slots) acts.push({ id: 'pearl', n: 'Pearl of power', t: 'act', k: 'pearl', max: 1, d: 'Regain your highest spent spell slot.' });
    if (sum('rush')) acts.push({ id: 'rush', n: 'Boots of speed', t: 'bon', k: 'dash', d: `Gain ${D.spd * 5} ft more movement.` });
    D.acts = acts; return D;
  }

  // ---------- the journey ----------
  const RECRUITS = ['cleric', 'fighter', 'rogue', 'wizard', 'barbarian', 'ranger'];
  // The player's own character may stand in for the hero they set out with: {kind, name, pro, race, look}. Abilities stay those of the class.
  const NAME = /^[\p{L}][\p{L}' -]{0,23}$/u, mine = (m, lead) => !!(m && m.kind === lead && NAME.test(m.name) && ['he', 'she', 'they'].includes(m.pro) && /^[A-Z][a-z -]{2,11}$/.test(m.race) && (!m.cls || root.CLASSES.STORY[m.cls] === m.kind) && (!m.path || !!root.CLASSES.PATH[m.path]) && (!m.v || m.v === 2) && m.look && Object.values(m.look).every(v => Number.isInteger(v) && v >= 0 && v < 20 || /^(#[0-9a-f]{6}|[a-z]{3,12})$/i.test(v)));
  const FIRST = Object.fromEntries(Object.entries(BASE).map(([k, B]) => [k, { name: B.name, race: B.race, mod: B.mod, spd: B.spd, tough: B.tough, rk: B.rk }])), made = (J, k) => J && (J.me && J.me.kind === k ? J.me : J.made && J.made[k]) || null, embody = L => { for (const k in FIRST) Object.assign(BASE[k], FIRST[k]); for (const m of L) Object.assign(BASE[m.kind], { name: m.name, race: m.race, ...root.CLASSES.born(m) }); };
  // A hero as they first turn up, with the plain things of their class.
  const fresh1 = (k, m) => ({ gear: W0.kit(k, m ? m.race : BASE[k].race, m && m.look), up: null });
  const fresh = (lead, me) => ({ v: 1, lead, ...(me ? { me } : {}), g: 2, heroes: { [lead]: fresh1(lead, me) }, party: [lead], bag: [], gold: 25, pots: 2, xp: 0, won: [], chests: [], pick: null, t: Date.now() });
  const quests = ROAD.filter(b => BOARDS[b].quest), next = J => ROAD.find(b => !J.won.includes(BOARDS[b].id));
  const open = (J, b) => { const i = ROAD.indexOf(b); return i === 0 || J.won.includes(BOARDS[ROAD[i - 1]].id); };
  // The hero waiting on a board, or null once they have joined.
  function waiting(J, b) { const i = quests.indexOf(b); if (i < 0) return null; const k = RECRUITS.filter(x => x !== J.lead)[i]; return J.heroes[k] ? null : k; }
  const lv = J => levelOf(J.xp), sheet = (J, k) => build(k, lv(J), J.heroes[k]), todo = (J, k) => open1(k, lv(J), J.heroes[k]);
  // Everything a battle needs to start.
  // What the road left behind: aches, blessings, and for a board also surprise, absent foes and company.
  const boons = (J, here) => { const n = J.next || {}; return { sore: n.sore || [], bless: n.bless || 0, ...(!here ? {} : { calm: n.calm || 0, skip: n.skip || 0, allies: n.ally ? [n.ally] : [] }) }; };
  // Which layout a board has on this journey. It stays until the board is won; coming back finds it changed.
  function plan(J, b) { const P = J.plans = J.plans || {}, id = BOARDS[b].id; if (P[id] == null) P[id] = root.DATA.draw(b); root.DATA.use(b, P[id]); return P[id]; }
  const watchful = b => root.STEALTH ? root.STEALTH.wary(DATA.ROAD.indexOf(b) < 4 ? 'fight' : 'hard', BOARDS[b].id + (BOARDS[b].plan || 0)) : undefined;
  function muster(J, b) { plan(J, b); const k = waiting(J, b), L = lv(J); return { party: J.party.map(x => sheet(J, x)), recruit: k ? build(k, L) : null, pots: J.pots, chest: !J.chests.includes(BOARDS[b].id), power: J.party.length * L, wary: watchful(b), ...boons(J, b === next(J)) }; }
  const as = (J, k, f) => root.SHARES ? root.SHARES.as(J, k, f) : f();
  const owned = J => [...as(J, '*', () => J.bag), ...Object.values(J.heroes).flatMap(h => Object.values(h.gear))].filter(Boolean);
  function offers(J, tier, one, not = []) { const own = [...owned(J), ...not], who = one ? [one] : Object.keys(J.heroes), P = Object.keys(ITEMS).filter(i => ITEMS[i].tier && ITEMS[i].tier <= tier && ITEMS[i].tier >= tier - 1 && !own.includes(i) && who.some(k => can(k, i) && W0.suits(k, J.heroes[k], i))), out = []; while (P.length && out.length < 3) { const w = P.map(i => ITEMS[i].tier === tier ? 2 : 1); let r = Math.random() * w.reduce((a, c) => a + c, 0), j = 0; while ((r -= w[j]) > 0) j++; out.push(P.splice(j, 1)[0]); } return out; }
  // Applies a won battle and says what changed. A lost battle changes nothing.
  function settle(J, S) {
    const B = BOARDS[S.bi], first = !J.won.includes(B.id), was = lv(J), xp = first ? B.xp : Math.round(B.xp / 4), gold = first ? B.gold : Math.round(B.gold / 4), R = { first, xp, gold, was, chest: null, joined: null, missed: null }; J.plans = { ...J.plans, [B.id]: root.DATA.draw(S.bi, S.plan) }; J.next = first ? {} : { ...J.next, sore: [], bless: 0 };
    J.xp += xp; J.gold += gold; J.pots = Math.max(S.pots, 0);
    if (S.chest === 2) { J.chests.push(B.id); J.gold += B.chest.gold; if (B.chest.item) { const own = owned(J), it = B.chest.item.find(i => !own.includes(i) && Object.keys(J.heroes).some(k => can(k, i) && W0.suits(k, J.heroes[k], i))) || B.chest.item[0]; J.bag.push(it); R.item = it; } R.chest = B.chest; }
    if (S.q) { const u = S.units[S.q.u]; if (S.q.state === 'done') { J.heroes[u.kind] = fresh1(u.kind, made(J, u.kind)); if (J.party.length < 4) J.party.push(u.kind); R.joined = u.kind; } else R.missed = u.kind; }
    R.now = lv(J); J.pots = Math.max(J.pots, J.party.length + (J.party.length < 2 ? 1 : 0)); if (first) { J.won.push(B.id); J.pick = offers(J, B.tier); if (!J.pick.length) J.pick = null; } J.t = Date.now(); return R;
  }
  const equip = (J, k, slot, id) => as(J, k, () => W0.equip(J, k, slot, id, can)), learn1 = (J, k, id, L) => { choose(J.heroes[k], id, L); if (id === 'style') as(J, k, () => W0.train(J, k, L[0], can)); };
  // A hero who has not set out yet: the gear of their class, and what their first choices bring along. Done again whenever the choices change.
  const drill = (J, k, P) => { const h = J.heroes[k]; h.gear = fresh1(k, made(J, k)).gear; if (P) h.picks = P; const st = ((h.picks || {}).style || [])[0]; if (st && PICKS[k].some(p => p.id === 'style' && p.lv <= lv(J))) as(J, k, () => W0.train(J, k, st, can)); };
  const POTION = 50;
  function shop(J) { const t = J.won.length >= 7 ? 3 : J.won.length >= 4 ? 2 : 1, who = Object.keys(J.heroes); return Object.keys(ITEMS).filter(i => ITEMS[i].tier <= t && !ITEMS[i].own && who.some(k => can(k, i) && W0.suits(k, J.heroes[k], i))).sort((a, b) => ITEMS[a].cost - ITEMS[b].cost); }
  const buy = (J, id) => { const c = id === 'potion' ? POTION : ITEMS[id].cost; if (J.gold < c) return false; J.gold -= c; if (id === 'potion') J.pots++; else J.bag.push(id); return true; };
  const sell = (J, id) => { const i = J.bag.indexOf(id); if (i < 0) return false; J.bag.splice(i, 1); J.gold += ITEMS[id].cost >> 1; return true; };
  const mend = J => W0.mend(J, k => k, k => { const m = made(J, k); return m ? m.race : BASE[k] && BASE[k].race; }, k => (made(J, k) || {}).look), valid = J => !!(mend(J) && J.v === 1 && BASE[J.lead] && (!J.me || mine(J.me, J.lead)) && (!J.made || Object.entries(J.made).every(([k, m]) => BASE[k] && mine(m, k))) && J.heroes && J.heroes[J.lead] && Array.isArray(J.party) && J.party.length && J.party.every(k => J.heroes[k] && BASE[k]) && Array.isArray(J.bag) && J.bag.every(i => ITEMS[i]) && Object.values(J.heroes).every(W0.fine) && Array.isArray(J.won) && Array.isArray(J.chests) && J.xp >= 0);

  root.HERO = { PICKS, chosen, using, open: open1, choose, BASE, ITEMS, SLOTS, XP, MAX, POTION, RECRUITS, build, can, levelOf };
  root.QUEST = { drill, watchful, offers, NAME, mine, made, embody, boons, fresh, next, open, waiting, lv, sheet, todo, muster, settle, equip, fresh1, choose: learn1, shop, buy, sell, valid, owned };
})(typeof window === 'undefined' ? globalThis : window);
