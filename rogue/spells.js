// The spells a hero can learn, following the D&D 5e SRD 5.1 (CC BY 4.0). Only spells that do something on a board are here. No drawing.
// Each entry: n name, lv spell level (0 is a cantrip), d what it does in a few words, make(c) the action it gives. c: {sa: spell attack, cm: casting ability, lv: hero level, dice}.
(function (root) {
  const up5 = (c, d) => (c.lv >= 5 ? '2' : '1') + d;
  const act = o => ({ t: 'act', ...o }), bon = o => ({ t: 'bon', ...o });
  const SPELLS = {
    // ---- cantrips ----
    fire: { n: 'Fire bolt', lv: 0, d: '1d10 fire at up to 120 ft.', make: c => act({ k: 'atk', cantrip: 1, range: 24, long: 24, hit: c.sa, dmg: up5(c, 'd10'), dt: 'fire', proj: 'fire' }) },
    ray: { n: 'Ray of frost', lv: 0, d: '1d8 cold at up to 60 ft, and the target moves 10 ft less next turn.', make: c => act({ k: 'atk', cantrip: 1, range: 12, long: 12, hit: c.sa, dmg: up5(c, 'd8'), dt: 'cold', proj: 'force', frost: 1 }) },
    shock: { n: 'Shocking grasp', lv: 0, d: '1d8 lightning by touch. The target cannot make opportunity attacks until its turn, so you can walk away. Advantage against metal armour.', make: c => act({ k: 'atk', cantrip: 1, melee: 1, hit: c.sa, dmg: up5(c, 'd8'), dt: 'lightning', shock: 1 }) },
    chill: { n: 'Chill touch', lv: 0, d: '1d8 necrotic at up to 120 ft. Undead it hits have disadvantage against you.', make: c => act({ k: 'atk', cantrip: 1, range: 24, long: 24, hit: c.sa, dmg: up5(c, 'd8'), dt: 'necrotic', proj: 'force', chill: 1 }) },
    acid: { n: 'Acid splash', lv: 0, d: '1d6 acid to one foe, or to two that stand side by side. Dexterity save.', make: c => act({ k: 'save', cantrip: 1, range: 12, save: 'dex', dmg: up5(c, 'd6'), dt: 'acid', splash: 1 }) },
    spray: { n: 'Poison spray', lv: 0, d: '1d12 poison within 10 ft. Constitution save.', make: c => act({ k: 'save', cantrip: 1, range: 2, save: 'con', dmg: up5(c, 'd12'), dt: 'poison' }) },
    flame: { n: 'Sacred flame', lv: 0, d: '1d8 radiant at up to 60 ft. Dexterity save. Ignores cover.', make: c => act({ k: 'save', cantrip: 1, range: 12, save: 'dex', dmg: up5(c, 'd8'), dt: 'radiant', nocover: 1 }) },
    spare: { n: 'Spare the dying', lv: 0, d: 'Touch someone at 0 hit points. They become stable.', make: () => act({ k: 'spare', cantrip: 1, range: 1, sit: 1 }) },
    // ---- level 1 ----
    miss: { n: 'Magic missile', lv: 1, d: 'Three darts of 1d4+1 that never miss. One more for each higher slot level.', make: () => act({ k: 'missile', range: 24, dmg: '1d4+1', dt: 'force', proj: 'force' }) },
    burn: { n: 'Burning hands', lv: 1, d: '3d6 fire in a 15 ft cone. Half damage on a save.', make: () => act({ k: 'cone', range: 3, save: 'dex', dmg: '3d6', up: '1d6', half: 1, dt: 'fire' }) },
    thund: { n: 'Thunderwave', lv: 1, d: '2d8 thunder in a 15 ft wave, and foes are thrown back 10 ft. A save halves it and holds them in place.', make: () => act({ k: 'cone', range: 3, save: 'con', dmg: '2d8', up: '1d8', half: 1, dt: 'thunder', push: 2 }) },
    sleep: { n: 'Sleep', lv: 1, d: 'Puts 5d8 hit points of creatures to sleep, weakest first, until they are hurt. No save. Not undead.', make: () => act({ k: 'burst', range: 18, rad: 4, pool: '5d8', up: '2d8', eff: 'sleep', raw: 1, dt: 'force' }) },
    color: { n: 'Color spray', lv: 1, d: 'Blinds 6d10 hit points of creatures in a 15 ft cone, weakest first, until your next turn ends. No save.', make: () => act({ k: 'cone', range: 3, pool: '6d10', up: '2d10', eff: 'blind', raw: 1, dt: 'radiant' }) },
    shield: { n: 'Shield', lv: 1, d: 'A reaction. When a hit lands on you, +5 armour class until your next turn can turn it aside.', make: null },
    life: { n: 'False life', lv: 1, d: 'Gain 1d4+4 temporary hit points. 5 more for each higher slot level.', make: () => act({ k: 'self', eff: 'life' }) },
    guide: { n: 'Guiding bolt', lv: 1, d: '4d6 radiant at up to 120 ft. The next attack on the target has advantage.', make: c => act({ k: 'atk', range: 24, long: 24, hit: c.sa, dmg: '4d6', up: '1d6', dt: 'radiant', guide: 1, proj: 'holy' }) },
    inflict: { n: 'Inflict wounds', lv: 1, d: '3d10 necrotic by touch.', make: c => act({ k: 'atk', melee: 1, hit: c.sa, dmg: '3d10', up: '1d10', dt: 'necrotic' }) },
    word: { n: 'Healing word', lv: 1, d: 'A bonus action. Heal 1d4 + Wisdom at up to 60 ft.', make: c => bon({ k: 'heal', range: 12, heal: c.dice('1d4', c.cm), up: '1d4', life: c.life }) },
    cure: { n: 'Cure wounds', lv: 1, d: 'Heal 1d8 + Wisdom by touch.', make: c => act({ k: 'heal', range: 1, heal: c.dice('1d8', c.cm), up: '1d8', life: c.life }) },
    bless: { n: 'Bless', lv: 1, d: 'Up to 3 allies in 30 ft add 1d4 to attacks and saves.', make: () => act({ k: 'bless', conc: 1 }) },
    bane: { n: 'Bane', lv: 1, d: 'Up to 3 foes in 30 ft take 1d4 off attacks and saves. Charisma save.', make: () => act({ k: 'bane', range: 6, conc: 1 }) },
    faith: { n: 'Shield of faith', lv: 1, d: 'A bonus action. +2 armour class for one ally within 60 ft.', make: () => bon({ k: 'ward', eff: 'faith', range: 12, conc: 1 }) },
    sanct: { n: 'Sanctuary', lv: 1, d: 'A bonus action. Foes must pass a Wisdom save to attack one ally, until that ally attacks.', make: () => bon({ k: 'ward', eff: 'sanct', range: 6 }) },
    command: { n: 'Command', lv: 1, d: 'One foe within 60 ft falls prone and loses its next turn. Wisdom save. Not undead.', make: () => act({ k: 'hex', eff: 'daze', range: 12, save: 'wis', only: 'living' }) },
    mark: { n: "Hunter's mark", lv: 1, d: 'A bonus action. Your weapon hits deal 1d6 more to one foe. When it falls, move the mark for free.', make: () => bon({ k: 'mark', conc: 1, range: 18 }) },
    stride: { n: 'Longstrider', lv: 1, d: 'By touch, one ally moves 10 ft further each turn.', make: () => act({ k: 'ward', eff: 'stride', range: 1 }) },
    // ---- level 2 ----
    shat: { n: 'Shatter', lv: 2, d: '3d8 thunder in a 10 ft burst. Half damage on a save.', make: () => act({ k: 'burst', range: 12, rad: 2, save: 'con', dmg: '3d8', up: '1d8', half: 1, dt: 'thunder' }) },
    scorch: { n: 'Scorching ray', lv: 2, d: 'Three rays of 2d6 fire, each with its own attack roll. If the target falls, the rest strike the nearest foe.', make: c => act({ k: 'rays', range: 24, long: 24, hit: c.sa, dmg: '2d6', dt: 'fire', proj: 'fire' }) },
    step: { n: 'Misty step', lv: 2, d: 'A bonus action. Teleport up to 30 ft to a space you can see.', make: () => bon({ k: 'tele', range: 6 }) },
    holdp: { n: 'Hold person', lv: 2, d: 'Paralyses one humanoid within 60 ft. Hits from beside it are critical. Wisdom save, again each turn.', make: () => act({ k: 'hex', eff: 'para', range: 12, save: 'wis', only: 'man', conc: 1 }) },
    web: { n: 'Web', lv: 2, d: 'Fills a 20 ft area with webs. Creatures that enter or start there are stuck. Dexterity save.', make: () => act({ k: 'burst', range: 12, rad: 2, zone: 'web', raw: 1, conc: 1, dt: 'force' }) },
    blur: { n: 'Blur', lv: 2, d: 'Attacks against you have disadvantage.', make: () => act({ k: 'self', eff: 'blur', conc: 1 }) },
    aid: { n: 'Aid', lv: 2, d: 'Up to 3 allies in 30 ft gain 5 hit points and 5 maximum. It lifts the fallen.', make: () => act({ k: 'aid', range: 6 }) },
    spirit: { n: 'Spiritual weapon', lv: 2, d: 'A bonus action. A floating hammer strikes for 1d8 + Wisdom. After casting it, strike again each turn for free.', make: c => bon({ k: 'atk', spirit: 1, range: 12, long: 12, hit: c.sa, dmg: c.dice('1d8', c.cm), dt: 'force', proj: 'holy' }) },
    rest: { n: 'Lesser restoration', lv: 2, d: 'By touch, end paralysis or blindness.', make: () => act({ k: 'rest', range: 1, sit: 1 }) },
    spike: { n: 'Spike growth', lv: 2, d: 'Thorns fill a 20 ft radius. Moving there is slow and deals 2d4 for every 5 ft.', make: () => act({ k: 'burst', range: 30, rad: 4, zone: 'spike', raw: 1, conc: 1, dt: 'piercing' }) },
    bark: { n: 'Barkskin', lv: 2, d: 'By touch, one ally has an armour class of at least 16.', make: () => act({ k: 'ward', eff: 'bark', range: 1, conc: 1 }) },
    // ---- level 3 ----
    ball: { n: 'Fireball', lv: 3, d: '8d6 fire in a 20 ft burst. Half damage on a save.', make: () => act({ k: 'burst', range: 30, rad: 4, save: 'dex', dmg: '8d6', up: '1d6', half: 1, dt: 'fire' }) },
    bolt: { n: 'Lightning bolt', lv: 3, d: '8d6 lightning along a 100 ft line. Half damage on a save.', make: () => act({ k: 'line', range: 20, save: 'dex', dmg: '8d6', up: '1d6', half: 1, dt: 'lightning' }) },
    haste: { n: 'Haste', lv: 3, d: 'One ally within 30 ft gets double speed, +2 armour class and one more weapon attack each turn. They lose a turn when it ends.', make: () => act({ k: 'ward', eff: 'haste', range: 6, conc: 1 }) },
    slow: { n: 'Slow', lv: 3, d: 'Up to 6 foes move at half speed, lose 2 armour class and attack only once. Wisdom save, again each turn.', make: () => act({ k: 'burst', range: 24, rad: 4, save: 'wis', eff: 'slow', safe: 1, conc: 1, dt: 'force' }) },
    mass: { n: 'Mass healing word', lv: 3, d: 'A bonus action. Heals up to 6 allies within 60 ft for 1d4 + Wisdom.', make: c => bon({ k: 'mass', range: 12, heal: c.dice('1d4', c.cm) }) },
    guard: { n: 'Spirit guardians', lv: 3, d: 'Spirits circle you to 15 ft. Foes there move at half speed and take 3d8 radiant each turn. Wisdom save for half.', make: () => act({ k: 'self', eff: 'guard', conc: 1 }) },
    hope: { n: 'Beacon of hope', lv: 3, d: 'Allies in 30 ft get the most from any healing, and have advantage on Wisdom and death saves.', make: () => act({ k: 'hope', range: 6, conc: 1 }) },
    revive: { n: 'Revivify', lv: 3, d: 'By touch, bring back a hero who has died in this battle with 1 hit point.', make: () => act({ k: 'revive', range: 1, sit: 1 }) }
  };
  // Who may choose what, best first: the first ones are what a hero uses until the player has chosen.
  const LISTS = {
    wizard0: ['fire', 'ray', 'shock', 'chill', 'acid', 'spray'],
    wizard: ['ball', 'miss', 'burn', 'shield', 'shat', 'step', 'sleep', 'thund', 'scorch', 'web', 'holdp', 'bolt', 'haste', 'slow', 'blur', 'life', 'color'],
    cleric: ['mass', 'guard', 'guide', 'word', 'faith', 'command', 'aid', 'holdp', 'bane', 'inflict', 'sanct'],
    ranger: ['mark', 'cure', 'stride', 'spike', 'bark', 'rest']
  };
  // What a spell does, in words. Cantrips double their dice at level 5.
  const say = (id, lv) => SPELLS[id].lv || lv < 5 ? SPELLS[id].d : SPELLS[id].d.replace(/\b1d/, '2d');
  const spell = (id, c) => { const s = SPELLS[id], a = s.make && s.make(c); return a && { id, n: s.n, ...a, ...(s.lv ? { slot: s.lv } : {}), d: say(id, c.lv) + (a.conc ? ' Concentration.' : '') + (a.life ? ' Life domain: 2 + slot level more.' : '') }; };
  root.SPELLS = SPELLS; root.SPELLBOOK = { LISTS, spell, say };
})(typeof window === 'undefined' ? globalThis : window);
