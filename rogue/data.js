// Gridboard data: creatures, shared actions and the nine boards. Heroes and equipment live in heroes.js.
// Stats follow the D&D 5e System Reference Document 5.1 (CC BY 4.0). 1 hex = 5 ft.
(function (root) {
  // Every hero also gets these.
  const COMMON = [
    { id: 'rescue', n: 'Set free', t: 'act', k: 'rescue', d: 'Cut the captive loose. They join the fight at once.' },
    { id: 'open', n: 'Open chest', t: 'free', k: 'open', d: 'See what is inside.' },
    { id: 'disarm', n: 'Disarm trap', t: 'act', k: 'disarm', d: 'Dexterity check, DC 13. Rogues are far better at it. A bad slip sets it off on you.' },
    { id: 'search', n: 'Search for traps', t: 'act', k: 'search', d: 'Look closely at everything within 30 ft.' },
    { id: 'pot', n: 'Healing potion', t: 'act', k: 'heal', range: 1, heal: '2d4+2', d: 'Drink it or give it to someone beside you. The party shares its potions.' },
    { id: 'dash', n: 'Dash', t: 'act', k: 'dash', d: 'Gain your speed again as movement.' },
    { id: 'dis', n: 'Disengage', t: 'act', k: 'disengage', d: 'Move away without opportunity attacks.' },
    { id: 'dodge', n: 'Dodge', t: 'act', k: 'dodge', d: 'Attacks against you have disadvantage until your next turn.' },
    { id: 'free', n: 'Break the web', t: 'act', k: 'free', d: 'Strength check, DC 12.' },
    { id: 'douse', n: 'Douse the flames', t: 'act', k: 'douse', d: 'Stop burning.' }];

  const bow = { n: 'Shortbow', range: 16, long: 64, hit: 4, dmg: '1d6+2', dt: 'piercing', proj: 'arrow' };
  const FOES = {
    goblin: { name: 'Goblin', hp: 7, ac: 15, spd: 6, init: 2, pp: 9, xp: 50, nimble: 1, mod: { str: -1, dex: 2, con: 0, wis: -1 }, atk: [{ n: 'Scimitar', melee: 1, hit: 4, dmg: '1d6+2', dt: 'slashing' }], trait: 'Nimble Escape: slips out of melee as a bonus action.' },
    goblinbow: { name: 'Goblin archer', hp: 7, ac: 15, spd: 6, init: 2, pp: 9, xp: 50, nimble: 1, mod: { str: -1, dex: 2, con: 0, wis: -1 }, atk: [{ n: 'Scimitar', melee: 1, hit: 4, dmg: '1d6+2', dt: 'slashing' }, bow], trait: 'Nimble Escape: slips out of melee as a bonus action.' },
    wolf: { name: 'Wolf', hp: 11, ac: 13, spd: 8, init: 2, pp: 13, xp: 50, pack: 1, mod: { str: 1, dex: 2, con: 1, wis: 1 }, atk: [{ n: 'Bite', melee: 1, hit: 4, dmg: '2d4+2', dt: 'piercing', prone: 11 }], trait: 'Pack Tactics: advantage when another foe is beside the target. Its bite can knock you prone.' },
    skeleton: { name: 'Skeleton', hp: 13, ac: 13, spd: 6, init: 2, pp: 9, xp: 50, undead: 1, vul: ['bludgeoning'], imm: ['poison'], mod: { str: 0, dex: 2, con: 2, wis: -1 }, atk: [{ n: 'Shortsword', melee: 1, hit: 4, dmg: '1d6+2', dt: 'piercing' }], trait: 'Takes double damage from bludgeoning weapons.' },
    skelbow: { name: 'Skeleton archer', hp: 13, ac: 13, spd: 6, init: 2, pp: 9, xp: 50, undead: 1, vul: ['bludgeoning'], imm: ['poison'], mod: { str: 0, dex: 2, con: 2, wis: -1 }, atk: [{ n: 'Shortsword', melee: 1, hit: 4, dmg: '1d6+2', dt: 'piercing' }, bow], trait: 'Takes double damage from bludgeoning weapons.' },
    zombie: { name: 'Zombie', hp: 22, ac: 8, spd: 4, init: -2, pp: 8, xp: 50, undead: 1, fort: 1, imm: ['poison'], mod: { str: 1, dex: -2, con: 3, wis: -2 }, sv: { wis: 0 }, atk: [{ n: 'Slam', melee: 1, hit: 3, dmg: '1d6+1', dt: 'bludgeoning' }], trait: 'Undead Fortitude: may stay up at 1 hit point, unless the blow is radiant or a critical hit.' },
    ghoul: { name: 'Ghoul', hp: 22, ac: 12, spd: 6, init: 2, pp: 10, xp: 200, undead: 1, imm: ['poison'], mod: { str: 1, dex: 2, con: 0, wis: 0 }, atk: [{ n: 'Claws', melee: 1, hit: 4, dmg: '2d4+2', dt: 'slashing', para: 10 }], trait: 'Its claws can paralyse anyone but an elf.' },
    orc: { name: 'Orc', hp: 15, ac: 13, spd: 6, init: 1, pp: 10, xp: 100, aggr: 1, mod: { str: 3, dex: 1, con: 3, wis: 0 }, atk: [{ n: 'Greataxe', melee: 1, hit: 5, dmg: '1d12+3', dt: 'slashing' }, { n: 'Javelin', range: 6, long: 24, hit: 5, dmg: '1d6+3', dt: 'piercing', proj: 'spear' }], trait: 'Aggressive: moves its speed again toward a foe as a bonus action.' },
    lizard: { name: 'Lizardfolk', hp: 22, ac: 15, spd: 6, init: 0, pp: 13, xp: 100, swim: 1, mod: { str: 2, dex: 0, con: 1, wis: 1 }, atk: [{ n: 'Bite and club', melee: 1, hit: 4, dmg: '1d6+2', dt: 'piercing', multi: 2 }, { n: 'Javelin', range: 6, long: 24, hit: 4, dmg: '1d6+2', dt: 'piercing', proj: 'spear' }], trait: 'Attacks twice in melee and wades through water freely.' },
    spider: { name: 'Giant spider', hp: 26, ac: 14, spd: 6, init: 3, pp: 10, xp: 200, big: 1, climb: 1, mod: { str: 2, dex: 3, con: 1, wis: 0 }, atk: [{ n: 'Bite', melee: 1, hit: 5, dmg: '1d8+3', dt: 'piercing', venom: 11 }], web: 1, trait: 'Shoots webs that hold a hero in place. Its bite carries venom.' },
    ogre: { name: 'Ogre', hp: 59, ac: 11, spd: 8, init: -1, pp: 8, xp: 450, big: 1, mod: { str: 4, dex: -1, con: 3, wis: -2 }, atk: [{ n: 'Greatclub', melee: 1, hit: 6, dmg: '2d8+4', dt: 'bludgeoning' }, { n: 'Javelin', range: 6, long: 24, hit: 6, dmg: '2d6+4', dt: 'piercing', proj: 'spear' }], trait: 'Slow-witted and easy to hit, but every blow is heavy.' },
    magmin: { name: 'Magmin', hp: 9, ac: 14, spd: 6, init: 2, pp: 10, xp: 100, burst: 1, imm: ['fire'], phys: 1, mod: { str: -2, dex: 2, con: 1, wis: 0 }, atk: [{ n: 'Touch', melee: 1, hit: 4, dmg: '2d6', dt: 'fire', ignite: 1 }], trait: 'Resists ordinary weapons, sets you alight, and explodes when it dies.' },
    kobold: { name: 'Kobold', hp: 5, ac: 12, spd: 6, init: 2, pp: 8, xp: 25, pack: 1, mod: { str: -2, dex: 2, con: -1, wis: -2 }, atk: [{ n: 'Dagger', melee: 1, hit: 4, dmg: '1d4+2', dt: 'piercing' }, { n: 'Sling', range: 6, long: 24, hit: 4, dmg: '1d4+2', dt: 'bludgeoning', proj: 'stone' }], trait: 'Pack Tactics: advantage when another foe is beside the target.' },
    bandit: { name: 'Bandit', hp: 11, ac: 12, spd: 6, init: 1, pp: 10, xp: 25, mod: { str: 0, dex: 1, con: 1, int: 0, wis: 0, cha: 0 }, atk: [{ n: 'Scimitar', melee: 1, hit: 3, dmg: '1d6+1', dt: 'slashing' }], trait: 'Weak alone, dangerous in a crowd.' },
    banditbow: { name: 'Bandit archer', hp: 11, ac: 12, spd: 6, init: 1, pp: 10, xp: 25, mod: { str: 0, dex: 1, con: 1, int: 0, wis: 0, cha: 0 }, atk: [{ n: 'Scimitar', melee: 1, hit: 3, dmg: '1d6+1', dt: 'slashing' }, { n: 'Light crossbow', range: 16, long: 64, hit: 3, dmg: '1d8+1', dt: 'piercing', proj: 'arrow' }], trait: 'Shoots from far across the square.' },
    thug: { name: 'Thug', hp: 32, ac: 11, spd: 6, init: 0, pp: 10, xp: 100, pack: 1, mod: { str: 2, dex: 0, con: 2, int: 0, wis: 0, cha: 0 }, atk: [{ n: 'Mace', melee: 1, hit: 4, dmg: '1d6+2', dt: 'bludgeoning', multi: 2 }, { n: 'Heavy crossbow', range: 20, long: 80, hit: 2, dmg: '1d10', dt: 'piercing', proj: 'arrow' }], trait: 'Pack Tactics: advantage when another foe is beside the target. Attacks twice in melee.' },
    guard: { name: 'Guard', hp: 11, ac: 16, spd: 6, init: 1, pp: 12, xp: 25, mod: { str: 1, dex: 1, con: 1, int: 0, wis: 0, cha: 0 }, atk: [{ n: 'Spear', melee: 1, hit: 3, dmg: '1d6+1', dt: 'piercing' }, { n: 'Thrown spear', range: 4, long: 12, hit: 3, dmg: '1d6+1', dt: 'piercing', proj: 'spear' }], trait: 'Mail and a shield make guards hard to hit.' },
    knight: { name: 'Knight', hp: 52, ac: 18, spd: 6, init: 0, pp: 10, xp: 700, mod: { str: 3, dex: 0, con: 2, int: 0, wis: 0, cha: 2 }, sv: { con: 4, wis: 2 }, atk: [{ n: 'Greatsword', melee: 1, hit: 5, dmg: '2d6+3', dt: 'slashing', multi: 2 }, { n: 'Heavy crossbow', range: 20, long: 80, hit: 2, dmg: '1d10', dt: 'piercing', proj: 'arrow' }], trait: 'Full plate, and two greatsword attacks each turn.' },
    minotaur: { name: 'Minotaur', hp: 76, ac: 14, spd: 8, init: 0, pp: 17, xp: 700, big: 1, mod: { str: 4, dex: 0, con: 3, int: -2, wis: 3, cha: -1 }, atk: [{ n: 'Greataxe', melee: 1, hit: 6, dmg: '2d12+4', dt: 'slashing' }], charge: { n: 'Charging gore', melee: 1, hit: 6, dmg: '4d8+4', dt: 'piercing', prone: 14 }, trait: 'Charge: after moving 10 ft or more it gores for extra damage and can knock you down.' },
    elder: { name: 'Old woman', hp: 22, ac: 12, spd: 5, init: -3, pp: 12, xp: 0, meek: 1, mod: { str: -1, dex: 1, con: 1, int: 1, wis: 3, cha: 2 }, atk: [{ n: 'Basket', melee: 1, hit: 2, dmg: '1d4', dt: 'bludgeoning' }], trait: 'No fighter. Keeps away from trouble if you give her the room.' },
    dragon: { name: 'Red dragon wyrmling', hp: 75, ac: 17, spd: 12, init: 0, pp: 14, xp: 1100, fly: 1, big: 1, imm: ['fire'], mod: { str: 4, dex: 0, con: 3, wis: 0 }, sv: { dex: 2, con: 5, wis: 2 }, atk: [{ n: 'Bite', melee: 1, hit: 6, dmg: '1d10+4', dt: 'piercing', extra: '1d6', xdt: 'fire' }], breath: { dc: 13, dmg: '7d6', dt: 'fire' }, trait: 'Flies, and breathes a 15 ft cone of fire that recharges on a 5 or 6.' }
  };

  // The great foes that wait at the end of an adventure. king: shrugs off two failed saves, calls for help, and changes at half health.
  Object.assign(FOES, {
    wyrm: { name: 'Vharoxa', hp: 125, ac: 17, spd: 10, init: 1, pp: 16, xp: 2900, king: 1, fly: 1, big: 1, imm: ['fire'], mod: { str: 5, dex: 1, con: 4, int: 1, wis: 1, cha: 3 }, sv: { dex: 4, con: 7, wis: 4 }, atk: [{ n: 'Bite', melee: 1, hit: 7, dmg: '1d10+4', dt: 'piercing', extra: '1d6', xdt: 'fire', multi: 2 }], breath: { dc: 14, dmg: '6d6', dt: 'fire' }, call: { kinds: ['kobold'], every: 3, n: 2, max: 4, w: 'Calls her brood', say: 'Kobolds pour out of the cracks.' }, half: { n: 'Fire rises', breath: 1, say: 'Vharoxa rears up. Her throat glows white.' }, trait: 'Flies. Breathes a 15 ft cone of fire that recharges on a 5 or 6, and again at half health. Kobolds come when she calls.' },
    hollow: { name: 'The Hollow King', hp: 115, ac: 16, spd: 6, init: 0, pp: 14, xp: 2900, king: 1, undead: 1, imm: ['poison'], mod: { str: 4, dex: 0, con: 4, int: 3, wis: 2, cha: 4 }, sv: { con: 7, wis: 5, cha: 7 }, atk: [{ n: 'Grave blade', melee: 1, hit: 7, dmg: '1d10+4', dt: 'necrotic', multi: 2 }, { n: 'Grave bolt', range: 14, long: 28, hit: 6, dmg: '2d8+3', dt: 'necrotic', proj: 'grave' }], call: { kinds: ['skeleton', 'skelbow', 'zombie'], every: 2, n: 1, max: 4, w: 'Rise', say: 'Something under the floor remembers its king.' }, half: { n: 'The court wakes', call: 3, say: 'The Hollow King lifts one hand, and the whole court gets up.' }, trait: 'Raises the dead every other round, and three at once at half health. His bolts reach across the hall.' },
    warlord: { name: 'Gorrash Ironjaw', hp: 118, ac: 16, spd: 6, init: 2, pp: 11, xp: 2900, king: 1, aggr: 1, big: 1, mod: { str: 5, dex: 1, con: 4, int: 0, wis: 1, cha: 3 }, sv: { str: 8, con: 7, wis: 4 }, atk: [{ n: 'Cleaver', melee: 1, hit: 7, dmg: '1d12+5', dt: 'slashing', multi: 2 }, { n: 'Thrown axe', range: 6, long: 18, hit: 7, dmg: '1d8+5', dt: 'slashing', proj: 'axe' }], call: { kinds: ['goblin', 'goblinbow', 'orc'], every: 3, n: 2, max: 4, w: 'War horn', say: 'Gorrash blows the horn. Somebody answers.' }, half: { n: 'Blood up', rage: 1, say: 'Gorrash laughs, and stops feeling it.' }, trait: 'Charges as a bonus action. At half health he rages: weapons do half damage to him, spells do not.' },
    broodmother: { name: 'Mother Silk', hp: 115, ac: 15, spd: 7, init: 3, pp: 13, xp: 2900, king: 1, big: 1, climb: 1, web: 1, mod: { str: 4, dex: 3, con: 3, int: -1, wis: 2, cha: -1 }, sv: { dex: 6, con: 6 }, atk: [{ n: 'Bite', melee: 1, hit: 7, dmg: '1d8+4', dt: 'piercing', venom: 12 }], call: { kinds: ['spiderling'], every: 2, n: 2, max: 5, w: 'The eggs open', say: 'An egg sac splits. Then another.' }, half: { n: 'Frenzy', multi: 1, say: 'Mother Silk stops playing with her food.' }, trait: 'Webs heroes and bites them. Her venom hurts more than her teeth. Eggs hatch every other round, and at half health she bites twice.' },
    oathless: { name: 'Sir Aldric Blackmere', hp: 105, ac: 18, spd: 6, init: 1, pp: 13, xp: 2900, king: 1, metal: 1, mod: { str: 5, dex: 0, con: 3, int: 1, wis: 2, cha: 3 }, sv: { con: 6, wis: 5 }, atk: [{ n: 'Black greatsword', melee: 1, hit: 7, dmg: '2d6+4', dt: 'slashing', multi: 2 }, { n: 'Heavy crossbow', range: 20, long: 80, hit: 4, dmg: '1d10+2', dt: 'piercing', proj: 'arrow' }], call: { kinds: ['guard'], every: 3, n: 2, max: 3, w: 'To me!', say: 'Boots on the stairs. More of the household guard.' }, half: { n: 'Second wind', mend: .2, multi: 1, say: 'Sir Aldric plants his sword, breathes once, and gets up again.' }, trait: 'Plate armour that turns most blows. At half health he recovers and strikes three times a turn.' },
    spiderling: { name: 'Spiderling', hp: 7, ac: 13, spd: 7, init: 3, pp: 9, xp: 25, climb: 1, mod: { str: -2, dex: 3, con: 0, wis: 0 }, atk: [{ n: 'Bite', melee: 1, hit: 5, dmg: '1d4+2', dt: 'piercing' }], trait: 'Small, quick and hungry.' }
  });
  // What kind of creature each foe is, for spells and turning. Metal armour matters to Shocking Grasp.
  const TYPE = { goblin: 'man', goblinbow: 'man', orc: 'man', lizard: 'man', kobold: 'man', bandit: 'man', banditbow: 'man', thug: 'man', guard: 'man', knight: 'man', elder: 'man', wolf: 'beast', spider: 'beast', ogre: 'giant', magmin: 'elemental', minotaur: 'monstrosity', dragon: 'dragon', wyrm: 'dragon', warlord: 'giant', broodmother: 'beast', oathless: 'fiend', spiderling: 'beast' };
  for (const k in FOES) { FOES[k].type = FOES[k].undead ? 'undead' : TYPE[k]; if (k === 'guard' || k === 'knight') FOES[k].metal = 1; }

  // The maps, with where the foes, the chest and the hero to win over stand, are in layouts.js.
  const BOARDS = [
    { id: 'hollow', name: 'Goblin Hollow', lv: 1,
      xp: 300, gold: 60, tier: 1, chest: { gold: 30, item: ['studded', 'stride', 'luck'] },
      quest: { type: 'free', by: 10 } },
    { id: 'crypt', name: 'Sunken Crypt', lv: 2,
      xp: 400, gold: 120, tier: 1, chest: { gold: 80, item: ['pearl', 'longsword1', 'greataxe1', 'mace1', 'shortsword1', 'qstaff1', 'longbow1', 'supple'] },
      quest: { type: 'free', by: 8 } },
    { id: 'pass', name: 'Frostfang Pass', lv: 3,
      xp: 800, gold: 180, tier: 2, chest: { gold: 120, item: ['bracers', 'mail', 'cloak'] },
      quest: { type: 'proud' } },
    { id: 'marsh', name: 'Drowned Marsh', lv: 3,
      xp: 900, gold: 240, tier: 2, chest: { gold: 160, item: ['speed', 'health'] } },
    { id: 'forge', name: 'Ember Forge', lv: 4,
      xp: 2100, gold: 420, tier: 3, chest: { gold: 300, item: ['ember', 'plate'] } },
    { id: 'roost', name: "Dragon's Roost", lv: 5,
      xp: 3000, gold: 1000, tier: 3, chest: { gold: 1500, item: ['flame', 'winged'] } },
    { id: 'market', name: 'Lanternford', lv: 2,
      xp: 300, gold: 90, tier: 1, chest: { gold: 60, item: ['cloak', 'ogre', 'archery'] },
      quest: { type: 'guard' } },
    { id: 'warrens', name: 'Iron Warrens', lv: 4,
      xp: 1700, gold: 300, tier: 2, chest: { gold: 220, item: ['frost', 'warwand', 'berserk'] },
      quest: { type: 'free', by: 12, key: 1 } },
    { id: 'castle', name: 'Castle Blackmere', lv: 5,
      xp: 2400, gold: 600, tier: 3, chest: { gold: 400, item: ['winged', 'flame', 'staff'] } }
  ];
  // Small boards for encounters on the road, never travelled to on their own. start and mid: where the party stands, at the near edge or in the middle. The far edge is row 0.
  BOARDS.push(
    { id: 'track', name: 'Forest track', road: 1, start: [[10, 5], [11, 4], [11, 6], [11, 5]], mid: [[7, 5], [8, 4], [8, 5], [7, 6]] },
    { id: 'ford', name: 'River ford', road: 1, start: [[10, 5], [11, 4], [11, 6], [11, 5]], mid: [[7, 5], [8, 4], [8, 5], [7, 6]] },
    { id: 'camp', name: 'Ruined camp', road: 1, start: [[10, 5], [11, 4], [11, 6], [11, 5]], mid: [[7, 5], [6, 6], [7, 6], [6, 5]] },
    { id: 'hill', name: 'Hill road', road: 1, start: [[10, 5], [11, 4], [11, 6], [11, 5]], mid: [[7, 5], [8, 4], [8, 5], [7, 6]] });
  // The order boards are travelled in.
  // quest: the hero to win over. free: cut them loose before the round in `by`. guard: keep them alive. proud: let no more than one hero fall.
  const ROAD = [0, 6, 1, 2, 3, 7, 4, 8, 5];
  const START = [[16, 8], [17, 7], [17, 9], [17, 8]];
  root.DATA = { COMMON, FOES, BOARDS, ROAD, START, W: 16, H: 19 };
})(typeof window === 'undefined' ? globalThis : window);
