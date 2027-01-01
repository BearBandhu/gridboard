// Everything that can be worn or carried: what it is, who can use it, how it looks, and what a class starts with. Shared by both modes. No drawing here.
// Weights, dice and armour classes follow the D&D 5e SRD 5.1 (CC BY 4.0). people.js reads `v`, the look of a thing; the heroes files read the rest.
(function (root) {
  const SLOTS = ['weapon', 'off', 'bow', 'armour', 'head', 'hands', 'back', 'boots', 'charm'];
  const NAME = { weapon: 'Main hand', off: 'Off hand', bow: 'Ranged', armour: 'Armour', head: 'Head', hands: 'Hands', back: 'Back', boots: 'Feet', charm: 'Charm' };
  const EMPTY = { weapon: 'Bare fists', off: 'Empty', bow: 'Nothing', armour: 'Plain clothes', head: 'Nothing', hands: 'Bare hands', back: 'Nothing', boots: 'Bare feet', charm: 'Nothing' };
  const MARTIAL = ['fighter', 'paladin', 'barbarian', 'ranger'], HEAVY = ['fighter', 'paladin'], CAST = ['wizard', 'tinker', 'mindwright', 'sorcerer', 'warlock', 'druid', 'cleric', 'bard'], ALL = ['fighter', 'cleric', 'rogue', 'wizard', 'barbarian', 'ranger', 'paladin', 'druid', 'warlock', 'monk', 'bard', 'sorcerer', 'tinker', 'mindwright'], LIGHT = ['tinker', 'rogue', 'ranger', 'bard', 'warlock', 'druid', 'fighter', 'paladin', 'barbarian', 'cleric'];

  // ---------- weapons ----------
  // w: t the type, die, dt damage type, ab ability ('fin': the better of Strength and Dexterity), two: both hands, light: can be paired, r: range. v: how it is drawn.
  const TYPES = {
    longsword: { n: 'Longsword', slot: 'weapon', for: [...MARTIAL, 'bard', 'rogue'], cost: 15, w: { die: '1d8', dt: 'slashing', ab: 'str' }, v: { k: 'sword', l: .8 }, d: 'One hand, 1d8 slashing.' },
    greatsword: { n: 'Greatsword', slot: 'weapon', for: MARTIAL, cost: 50, w: { die: '2d6', dt: 'slashing', ab: 'str', two: 1 }, v: { k: 'great', l: 1.12 }, d: 'Both hands, 2d6 slashing.' },
    greataxe: { n: 'Greataxe', slot: 'weapon', for: MARTIAL, cost: 30, w: { die: '1d12', dt: 'slashing', ab: 'str', two: 1 }, v: { k: 'axe' }, d: 'Both hands, 1d12 slashing.' },
    warhammer: { n: 'Warhammer', slot: 'weapon', for: MARTIAL, cost: 15, w: { die: '1d8', dt: 'bludgeoning', ab: 'str' }, v: { k: 'hammer' }, d: 'One hand, 1d8 bludgeoning.' },
    mace: { n: 'Mace', slot: 'weapon', for: [...MARTIAL, 'cleric', 'druid', 'tinker', 'mindwright'], cost: 5, w: { die: '1d6', dt: 'bludgeoning', ab: 'str' }, v: { k: 'mace' }, d: 'One hand, 1d6 bludgeoning. Skeletons are vulnerable to it.' },
    smith: { n: 'Smith\'s hammer', slot: 'weapon', for: [...MARTIAL, 'cleric', 'tinker'], cost: 5, w: { die: '1d6', dt: 'bludgeoning', ab: 'str' }, v: { k: 'hammer', l: .4 }, d: 'One hand, 1d6 bludgeoning. Made for anvils, and not particular.' },
    rapier: { n: 'Rapier', slot: 'weapon', for: [...MARTIAL, 'bard', 'rogue'], cost: 25, w: { die: '1d8', dt: 'piercing', ab: 'fin', fin: 1 }, v: { k: 'rapier', l: .84 }, d: 'One hand, 1d8 piercing. Uses Strength or Dexterity.' },
    shortsword: { n: 'Shortsword', slot: 'weapon', for: [...MARTIAL, 'bard', 'rogue', 'monk'], cost: 10, w: { die: '1d6', dt: 'piercing', ab: 'fin', fin: 1, light: 1 }, v: { k: 'sword', l: .5 }, d: 'Light, 1d6 piercing. Uses Strength or Dexterity.' },
    handaxe: { n: 'Handaxe', slot: 'weapon', for: MARTIAL, cost: 5, w: { die: '1d6', dt: 'slashing', ab: 'str', light: 1 }, v: { k: 'hatchet' }, d: 'Light, 1d6 slashing.' },
    dagger: { n: 'Dagger', slot: 'weapon', for: ALL.filter(k => k !== 'cleric'), cost: 2, w: { die: '1d4', dt: 'piercing', ab: 'fin', fin: 1, light: 1 }, v: { k: 'sword', l: .36 }, d: 'Light, 1d4 piercing. Uses Strength or Dexterity.' },
    qstaff: { n: 'Quarterstaff', slot: 'weapon', for: ALL, cost: 2, w: { die: '1d6', dt: 'bludgeoning', ab: 'str' }, v: { k: 'staff' }, d: '1d6 bludgeoning, and something to lean on.' },
    shortbow: { n: 'Shortbow', slot: 'bow', for: [...MARTIAL, 'rogue', 'bard'], cost: 25, w: { die: '1d6', dt: 'piercing', ab: 'dex', r: [16, 64], proj: 'arrow' }, v: { k: 'bow', c: '#7a5534' }, d: '1d6 piercing at up to 80 ft.' },
    longbow: { n: 'Longbow', slot: 'bow', for: MARTIAL, cost: 50, w: { die: '1d8', dt: 'piercing', ab: 'dex', r: [30, 120], proj: 'arrow' }, v: { k: 'bow', c: '#6a4530' }, d: '1d8 piercing at up to 150 ft.' },
    javelins: { n: 'Javelins', slot: 'bow', for: MARTIAL, cost: 10, w: { die: '1d6', dt: 'piercing', ab: 'str', r: [6, 24], proj: 'spear', max: 5 }, v: { k: 'jav' }, d: 'Thrown up to 30 ft, 1d6 piercing. You carry five.' },
    axes: { n: 'Throwing axes', slot: 'bow', for: MARTIAL, cost: 10, w: { die: '1d6', dt: 'slashing', ab: 'str', r: [4, 12], proj: 'axe', max: 2 }, v: { k: 'axes' }, d: 'Thrown up to 20 ft, 1d6 slashing. You carry two.' },
    knives: { n: 'Throwing darts', slot: 'bow', for: ['monk', 'rogue', 'bard', 'sorcerer', 'wizard', 'warlock', 'mindwright', 'tinker'], cost: 5, w: { die: '1d4', dt: 'piercing', ab: 'fin', fin: 1, r: [4, 12], proj: 'spear', max: 6 }, v: { k: 'darts' }, d: 'Thrown up to 20 ft, 1d4 piercing. You carry six.' }
  };
  const ITEMS = {}, one = {}; for (const t in TYPES) ITEMS[t] = { tier: 0, ...TYPES[t], w: { t, ...TYPES[t].w } };
  // A second light weapon goes in the off hand.
  for (const t of ['shortsword', 'handaxe', 'dagger']) ITEMS[t + '_o'] = { ...ITEMS[t], n: `Off-hand ${TYPES[t].n.toLowerCase()}`, slot: 'off', for: TYPES[t].for, d: 'A second light weapon. After you strike with the first, strike with this one as a bonus action.' };
  // Magic weapons are made from the plain ones. SHAPE: which shapes a flame tongue or a frost brand comes in.
  const forge = (id, t, n, o, v) => { const T = ITEMS[t]; ITEMS[id] = { ...T, n, ...o, v: { ...T.v, ...v } }; };
  const PLUS = ['smith', 'longsword', 'greatsword', 'mace', 'shortsword', 'greataxe', 'rapier', 'dagger', 'qstaff', 'longbow', 'shortbow', 'warhammer', 'handaxe'];
  for (const t of PLUS) forge(t + '1', t, '+1 ' + TYPES[t].n.toLowerCase(), { tier: 1, cost: 300, plus: 1, d: `${TYPES[t].d} +1 to hit and damage.` }, { c: '#9cc4e4' });
  for (const [s, t] of [['', 'longsword'], ['_s', 'shortsword'], ['_g', 'greatsword']]) {
    const N = TYPES[t].n.toLowerCase(); forge('flame' + s, t, `Flame tongue ${N}`, { tier: 3, cost: 1600, extra: '2d6', xdt: 'fire', d: `${TYPES[t].d} 2d6 more fire damage.` }, { c: '#f08a3a', g: '#ffa53a' }); forge('frost' + s, t, `Frost brand ${N}`, { tier: 2, cost: 1100, extra: '1d6', xdt: 'cold', res: ['fire'], d: `${TYPES[t].d} 1d6 more cold damage. You resist fire.` }, { c: '#86d2e4', g: '#7fe6ff' });
  }
  forge('berserk', 'greataxe', 'Berserker axe', { tier: 2, cost: 700, plus: 1, tough: 1, for: ['barbarian', 'fighter'], d: 'Both hands, 1d12 slashing. +1 to hit and damage, and 1 more hit point per level.' }, { c: '#b8463a' });
  forge('disrupt', 'mace', 'Mace of disruption', { tier: 2, cost: 800, holy: '2d6', for: ['cleric', 'paladin'], d: '1d6 bludgeoning, and 2d6 more radiant damage to undead.' }, { c: '#ecd58a', g: '#ffe07a' });
  forge('staff', 'qstaff', 'Staff of healing', { tier: 3, cost: 1400, staff: 3, for: ['cleric', 'druid', 'bard'], d: '1d6 bludgeoning. Cast Cure Wounds three times each battle without a spell slot.' }, { orb: '#8fe0a4', c: '#d8cfae' });
  forge('fire_staff', 'qstaff', 'Staff of the ember', { tier: 2, cost: 700, spell: 1, for: ['wizard', 'sorcerer', 'warlock', 'druid', 'mindwright', 'tinker'], d: '1d6 bludgeoning. +1 to spell attacks, and they ignore half cover.' }, { orb: '#ff7a1c', c: '#3d3531' });
  forge('bone', 'qstaff', 'Staff of bone', { tier: 9, cost: 700, spell: 2, for: CAST.filter(k => k !== 'bard'), d: 'The zombie master\'s own. +2 to spell attacks. They ignore half cover.' }, { orb: '#a6e052', c: '#cfc4a8' });
  // The weapon a generic "+1 weapon" was, for those who still carry one from before.
  const PLAIN = { fighter: 'longsword', paladin: 'longsword', cleric: 'mace', rogue: 'shortsword', ranger: 'longbow', barbarian: 'greataxe', druid: 'qstaff', warlock: 'dagger', wizard: 'qstaff', monk: 'qstaff', bard: 'rapier', sorcerer: 'dagger', tinker: 'smith', mindwright: 'dagger' };

  // ---------- everything else ----------
  Object.assign(ITEMS, {
    shield: { n: 'Wooden shield', slot: 'off', tier: 0, for: ['fighter', 'cleric', 'paladin', 'druid', 'ranger', 'barbarian', 'tinker'], cost: 10, shield: 2, v: { k: 'round', c: '#6b5a44', rim: '#3f3a36' }, d: '+2 armour class. Leaves no hand for a two-handed weapon.' },
    kite: { n: 'Steel kite shield', slot: 'off', tier: 0, for: ['fighter', 'cleric', 'paladin'], cost: 20, shield: 2, v: { k: 'kite' }, d: '+2 armour class, painted in your own colours.' },
    shield1: { n: '+1 shield', slot: 'off', tier: 2, for: ['fighter', 'cleric', 'paladin', 'ranger', 'barbarian', 'tinker'], cost: 900, shield: 3, v: { k: 'kite', c: '#3f5f86', steel: '#9cc4e4', rim: '#d8c27a' }, d: '+3 armour class.' },
    aegis: { n: 'Nixie-kept shield', slot: 'off', tier: 9, for: ['fighter', 'cleric', 'barbarian', 'ranger', 'paladin', 'druid', 'tinker'], cost: 600, shield: 3, save: 1, v: { k: 'round', c: '#4f8f8a', rim: '#8fc4cc' }, d: 'A +1 shield from the pool\'s bottom. +3 armour class and +1 to saving throws.' },
    lute: { n: 'Lute', slot: 'off', tier: 0, for: ['bard'], cost: 35, v: { k: 'lute' }, d: 'A bard\'s own tool. It travels on your back, and leaves the hand free.' },
    darts: { n: 'Wand of magic missiles', slot: 'off', tier: 1, for: CAST, cost: 300, darts: 2, v: { k: 'wand', c: '#5a4a8a', orb: '#8fa8e4' }, d: 'Cast Magic Missile twice each battle without a spell slot.' },
    warwand: { n: 'Wand of the war mage', slot: 'off', tier: 2, for: CAST, cost: 600, spell: 1, v: { k: 'wand', c: '#4a2f3f', orb: '#b590e4' }, d: '+1 to spell attacks. They ignore half cover.' },

    leather: { n: 'Leather armour', slot: 'armour', tier: 0, for: LIGHT, cost: 10, wear: { base: 11, dex: 9 }, v: { k: 'leather' }, d: 'Light. Armour class 11 + Dexterity.' },
    studded: { n: 'Studded leather', slot: 'armour', tier: 0, for: LIGHT, cost: 45, wear: { base: 12, dex: 9 }, v: { k: 'studded' }, d: 'Light. Armour class 12 + Dexterity.' },
    hide: { n: 'Hide armour', slot: 'armour', tier: 0, for: ['fighter', 'paladin', 'barbarian', 'ranger', 'druid', 'cleric', 'tinker'], cost: 10, wear: { base: 12, dex: 2 }, v: { k: 'hide' }, d: 'Medium. Armour class 12 + Dexterity, 2 at most.' },
    chain: { n: 'Chain mail', slot: 'armour', tier: 0, for: [...HEAVY, 'cleric'], cost: 75, wear: { base: 16, loud: 1 }, v: { k: 'chain' }, d: 'Heavy. Armour class 16. Hard to sneak in.' },
    supple: { n: '+1 studded leather', slot: 'armour', tier: 1, for: LIGHT, cost: 400, wear: { base: 13, dex: 9 }, v: { k: 'supple' }, d: 'Light. Armour class 13 + Dexterity.' },
    breast: { n: 'Breastplate', slot: 'armour', tier: 1, for: ['fighter', 'paladin', 'barbarian', 'ranger', 'cleric', 'tinker'], cost: 400, wear: { base: 14, dex: 2 }, v: { k: 'breast' }, d: 'Medium. Armour class 14 + Dexterity, 2 at most. Quiet enough to sneak in.' },
    mail: { n: '+1 chain mail', slot: 'armour', tier: 1, for: [...HEAVY, 'cleric'], cost: 450, wear: { base: 17, loud: 1 }, v: { k: 'mail' }, d: 'Heavy. Armour class 17. Hard to sneak in.' },
    plate: { n: 'Plate armour', slot: 'armour', tier: 2, for: [...HEAVY, 'cleric'], cost: 1500, wear: { base: 18, loud: 1 }, v: { k: 'plate' }, d: 'Heavy. Armour class 18. Hard to sneak in.' },
    magi: { n: 'Robe of the magi', slot: 'armour', tier: 3, for: ['wizard', 'sorcerer', 'warlock', 'mindwright'], cost: 1600, wear: { base: 15, dex: 9 }, spell: 1, v: { k: 'magi' }, d: 'Armour class 15 + Dexterity, and +1 to spell attacks.' },

    // Styles from other places and trades. style: sold on the road too, though it is plain.
    surcoat: { n: 'Crusader\'s hauberk', slot: 'armour', tier: 0, style: 1, for: [...HEAVY, 'cleric'], cost: 85, wear: { base: 16, loud: 1 }, v: { k: 'crusade' }, d: 'Heavy. Armour class 16. Mail under a long white surcoat with a red cross. Hard to sneak in.' },
    gothic: { n: 'Gothic plate', slot: 'armour', tier: 3, for: [...HEAVY, 'cleric'], cost: 1900, wear: { base: 18, loud: 1 }, save: 1, v: { k: 'gothic' }, d: 'Heavy. Armour class 18, and +1 to saving throws. Fluted by a master, every edge a blade. Hard to sneak in.' },
    inquis: { n: 'Inquisitor\'s coat', slot: 'armour', tier: 1, for: LIGHT, cost: 450, wear: { base: 12, dex: 9 }, save: 1, v: { k: 'inquis' }, d: 'Light. Armour class 12 + Dexterity, and +1 to saving throws. Black leather to the ankle.' },
    trench: { n: 'Trench coat', slot: 'armour', tier: 1, for: ALL.filter(k => k !== 'monk'), cost: 350, ac: 1, quiet: 1, v: { k: 'trench' }, d: 'Counts as clothes, not armour. +1 armour class, and advantage when you hide or sneak in.' },
    night: { n: 'Nightblade leathers', slot: 'armour', tier: 2, for: ['rogue', 'ranger', 'bard', 'warlock'], cost: 750, wear: { base: 13, dex: 9 }, quiet: 1, v: { k: 'night' }, d: 'Light. Armour class 13 + Dexterity, and advantage when you hide or sneak in.' },
    embers: { n: 'Robe of embers', slot: 'armour', tier: 1, for: ['sorcerer', 'wizard', 'warlock', 'mindwright'], cost: 400, res: ['fire'], v: { k: 'embers' }, d: 'Counts as clothes, not armour. You take half damage from fire. The hem never stops glowing.' },
    stars: { n: 'Starweave robe', slot: 'armour', tier: 2, for: ['sorcerer', 'wizard', 'warlock', 'mindwright'], cost: 850, dc: 1, v: { k: 'stars' }, d: 'Counts as clothes, not armour. Your spells are 1 harder to save against.' },
    heater: { n: 'Crusader\'s shield', slot: 'off', tier: 0, style: 1, for: ['fighter', 'cleric', 'paladin'], cost: 20, shield: 2, v: { k: 'kite', c: '#ddd5c2', rim: '#8b8f92', cross: '#962a24' }, d: '+2 armour class. White, with a red cross.' },
    great: { n: 'Great helm', slot: 'head', tier: 0, style: 1, for: [...MARTIAL, 'cleric'], cost: 15, v: { hat: 'great', metal: '#9aa0a4' }, d: 'Changes no numbers. A steel bucket with a cross on it, and a very narrow view.' },
    sallet: { n: 'Gothic sallet', slot: 'head', tier: 0, style: 1, for: [...MARTIAL, 'cleric'], cost: 20, v: { hat: 'sallet', metal: '#8f969c' }, d: 'Changes no numbers. Long at the neck, with one dark slit to look through.' },
    witchhat: { n: 'Inquisitor\'s hat', slot: 'head', tier: 0, style: 1, for: ALL, cost: 12, v: { hat: 'capotain' }, d: 'Changes no numbers. Tall, black and buckled. People stop talking when it comes in.' },
    beak: { n: 'Plague mask', slot: 'head', tier: 0, style: 1, for: ALL, cost: 18, v: { hat: 'beak' }, d: 'Changes no numbers. The beak is full of herbs.' },
    patch: { n: 'Eye patch', slot: 'head', tier: 0, style: 1, for: ALL, cost: 5, v: { hat: 'patch' }, d: 'Changes no numbers. Nobody asks what happened.' },
    tricorn: { n: 'Tricorn and eye patch', slot: 'head', tier: 0, style: 1, for: ALL, cost: 14, v: { hat: 'tricorn' }, d: 'Changes no numbers. It has been overboard twice.' },
    mask: { n: 'Thief\'s mask', slot: 'head', tier: 0, style: 1, for: ALL, cost: 5, v: { hat: 'mask' }, d: 'Changes no numbers. A black cloth over nose and mouth.' },
    cinders: { n: 'Crown of cinders', slot: 'head', tier: 0, style: 1, for: ['sorcerer', 'wizard', 'warlock', 'druid', 'bard'], cost: 40, v: { hat: 'cinders' }, d: 'Changes no numbers. Small flames that go where your head goes.' },
    helmet: { n: 'Iron helm', slot: 'head', tier: 0, for: [...MARTIAL, 'cleric'], cost: 10, v: { hat: 'helm' }, d: 'Changes no numbers. Keeps the rain and the stones off.' },
    mind: { n: 'Headband of intellect', slot: 'head', tier: 1, for: ['wizard', 'tinker', 'mindwright'], cost: 400, set: ['int', 4], v: { hat: 'band', trim: '#4f7fd0' }, d: 'Your Intelligence becomes 19.' },
    blasting: { n: 'Circlet of blasting', slot: 'head', tier: 1, for: ALL, cost: 350, blasting: 1, v: { hat: 'circlet', trim: '#ff7a1c' }, d: 'Once a battle, cast Scorching Ray: three rays, +5 to hit, 2d6 fire each.' },

    gloves: { n: 'Leather gloves', slot: 'hands', tier: 0, for: ALL, cost: 3, v: { glove: '#54402f', brace: '#6a5238' }, d: 'Changes no numbers. Warm.' },
    claws: { n: 'Gothic gauntlets', slot: 'hands', tier: 0, style: 1, for: [...MARTIAL, 'cleric'], cost: 15, v: { glove: '#7f868c', brace: '#8f969c', plate: 1, big: 1.12 }, d: 'Changes no numbers. Pointed at every knuckle.' },
    black: { n: 'Long black gloves', slot: 'hands', tier: 0, style: 1, for: ALL, cost: 5, v: { glove: '#26232a', brace: '#2e2a30' }, d: 'Changes no numbers. They do not show stains.' },
    bracers: { n: 'Bracers of defense', slot: 'hands', tier: 1, for: ['wizard', 'barbarian', 'sorcerer', 'monk', 'mindwright'], cost: 600, bareac: 2, v: { brace: '#8f9fb2', plate: 1 }, d: '+2 armour class while you wear no armour and carry no shield.' },
    archery: { n: 'Bracers of archery', slot: 'hands', tier: 1, for: [...MARTIAL, 'rogue', 'bard'], cost: 350, bow: 2, v: { brace: '#4f6b3a', glove: '#5e4a39' }, d: '+2 damage with bows.' },
    ogre: { n: 'Gauntlets of ogre power', slot: 'hands', tier: 1, for: [...MARTIAL, 'cleric'], cost: 400, set: ['str', 4], v: { glove: '#6f7276', brace: '#6f7276', plate: 1, big: 1.3 }, d: 'Your Strength becomes 19.' },

    cape: { n: 'Cloak in your colours', slot: 'back', tier: 0, own: 1, for: ALL, cost: 4, v: { own: 1 }, d: 'Changes no numbers. Cut and dyed for whoever wears it.' },
    travel: { n: 'Travelling cloak', slot: 'back', tier: 0, for: ALL, cost: 5, v: { c: '#6b5f4c' }, d: 'Changes no numbers. Good wool.' },
    white: { n: 'Crusader\'s cloak', slot: 'back', tier: 0, style: 1, for: ALL, cost: 8, v: { c: '#d6cebb' }, d: 'Changes no numbers. White once, and nearly white now.' },
    crimson: { n: 'Inquisitor\'s mantle', slot: 'back', tier: 0, style: 1, for: ALL, cost: 10, v: { c: '#6e1f22' }, d: 'Changes no numbers. Deep red, and heavy.' },
    cloak: { n: 'Cloak of protection', slot: 'back', tier: 1, for: ALL, cost: 500, ac: 1, save: 1, v: { c: '#8fa6c0' }, d: '+1 to armour class and saving throws.' },
    shroud: { n: 'Cloak of elvenkind', slot: 'back', tier: 2, for: ALL, cost: 600, quiet: 1, v: { c: '#5d7355', hood: 1 }, d: 'Advantage when you hide or sneak in.' },

    shoes: { n: 'Travelling boots', slot: 'boots', tier: 0, for: ALL, cost: 5, v: {}, d: 'Changes no numbers. Dry feet, most days.' },
    tall: { n: 'High black boots', slot: 'boots', tier: 0, style: 1, for: ALL, cost: 9, v: { c: '#2b282c' }, d: 'Changes no numbers. Polished, and loud on stairs.' },
    stride: { n: 'Boots of striding', slot: 'boots', tier: 1, for: ['rogue', 'cleric', 'paladin', 'bard', 'fighter'], cost: 150, walk: 6, v: { c: '#8a5a34' }, d: 'Your speed becomes 30 ft, whatever you wear.' },
    elven: { n: 'Boots of elvenkind', slot: 'boots', tier: 1, for: ['rogue', 'ranger', 'bard', 'monk'], cost: 250, quiet: 1, v: { c: '#4f6f4a' }, d: 'Advantage when you hide or sneak in.' },
    speed: { n: 'Boots of speed', slot: 'boots', tier: 2, for: ALL, cost: 900, rush: 1, v: { c: '#7f3527' }, d: 'Gain your speed again as a bonus action.' },
    winged: { n: 'Winged boots', slot: 'boots', tier: 3, for: ALL, cost: 1200, fly: 1, v: { c: '#a8986c', wings: 1 }, d: 'Fly over water, slag, rubble and cliffs.' },

    luck: { n: 'Luckstone', slot: 'charm', tier: 1, for: ALL, cost: 250, save: 1, v: { gem: '#9fd05a' }, d: '+1 to saving throws.' },
    periapt: { n: 'Periapt of wound closure', slot: 'charm', tier: 1, for: ALL, cost: 200, stable: 1, v: { gem: '#d23a3a' }, d: 'You never make death saves. You stay stable at 0 hit points.' },
    pearl: { n: 'Pearl of power', slot: 'charm', tier: 1, for: ['cleric', 'wizard', 'ranger', 'paladin', 'druid', 'warlock', 'bard', 'sorcerer', 'tinker', 'mindwright'], cost: 350, pearl: 1, v: { gem: '#f0ece0' }, d: 'Once a battle, use an action to regain a spell slot.' },
    health: { n: 'Amulet of health', slot: 'charm', tier: 2, for: ALL, cost: 800, set: ['con', 4], v: { gem: '#e08a2a' }, d: 'Your Constitution becomes 19.' },
    ember: { n: 'Ring of fire resistance', slot: 'charm', tier: 2, for: ALL, cost: 600, res: ['fire'], v: { ring: '#ff7a1c' }, d: 'You take half damage from fire.' },
    blood: { n: 'Greater mage blood', slot: 'charm', tier: 9, for: CAST, cost: 900, dc: 2, v: { gem: '#8a1f3f' }, d: 'Your spells are 2 harder to save against.' }
  });
  // Hats and hoods in the wearer's own colours. The creator hands one over.
  for (const [h, n] of [['circlet', 'Circlet'], ['band', 'Headband'], ['hood', 'Hood'], ['cap', 'Feathered cap'], ['wizard', 'Wizard hat'], ['goggles', 'Goggles'], ['helm', 'Helm'], ['horns', 'Horned helm'], ['antlers', 'Antlers'], ['patch', 'Eye patch'], ['mask', 'Mask'], ['tricorn', 'Tricorn'], ['capotain', 'Tall black hat']]) ITEMS['h_' + h] = { n, slot: 'head', tier: 0, own: 1, for: ALL, cost: 4, v: { hat: h, own: 1 }, d: 'Changes no numbers. Worn in your own colours.' };
  // Which plain things a class sets out with. A people that goes barefoot has no boots.
  const KIT = {
    fighter: { weapon: 'longsword', off: 'shield', bow: 'axes', armour: 'chain', boots: 'shoes' }, cleric: { weapon: 'mace', off: 'shield', armour: 'chain', boots: 'shoes' }, rogue: { weapon: 'shortsword', off: 'shortsword_o', bow: 'shortbow', armour: 'leather', boots: 'shoes' }, wizard: { weapon: 'qstaff', boots: 'shoes' },
    barbarian: { weapon: 'greataxe', bow: 'javelins', boots: 'shoes' }, ranger: { weapon: 'shortsword', off: 'shortsword_o', bow: 'longbow', armour: 'studded', boots: 'shoes' }, paladin: { weapon: 'longsword', off: 'kite', bow: 'javelins', armour: 'chain', boots: 'shoes' }, druid: { weapon: 'qstaff', off: 'shield', armour: 'leather', boots: 'shoes' }, warlock: { weapon: 'dagger', armour: 'leather', boots: 'shoes' },
    monk: { weapon: 'qstaff', bow: 'knives', boots: 'shoes' }, bard: { weapon: 'rapier', off: 'lute', armour: 'leather', boots: 'shoes' }, sorcerer: { weapon: 'dagger', boots: 'shoes' }, tinker: { weapon: 'smith', armour: 'studded', boots: 'shoes' }, mindwright: { weapon: 'dagger', boots: 'shoes' }
  };
  const barefoot = race => /halfling|goblin/i.test(race || ''), OWNS = { rogue: ['hood', 1], cleric: ['none', 1], wizard: ['wizard', 0], barbarian: ['none', 1], ranger: ['none', 1], paladin: ['none', 1], druid: ['antlers', 0], bard: ['cap', 1], tinker: ['goggles', 0] };
  // look: what was picked in the creator, whose hat and cloak are real things too.
  // own: the plain things chosen there, by slot, null for an empty one. Whatever the class may not set out with is left out.
  const mayStart = (cls, s, i) => !!(i && ITEMS[i] && ITEMS[i].slot === s && ITEMS[i].tier === 0 && ITEMS[i].for.includes(cls));
  const kit = (cls, race, look, own) => {
    const g = { ...KIT[cls] }, [h, c] = look && look.hat !== undefined ? [look.hat, look.cape] : OWNS[cls] || ['none', 0]; if (barefoot(race)) delete g.boots; if (ITEMS['h_' + h]) g.head = 'h_' + h; if (c) g.back = 'cape'; if (!own || typeof own !== 'object') return g;
    for (const s of SLOTS) if (s !== 'charm' && s in own) { if (!own[s]) delete g[s]; else if (mayStart(cls, s, own[s])) g[s] = own[s]; } return hands(g);
  };
  // What hands can hold at once: nothing beside a great weapon, and a second blade only beside a light one. A lute hangs on the back.
  const hands = g => { const w = g.weapon && ITEMS[g.weapon].w, o = g.off && ITEMS[g.off]; if (o && o.v.k !== 'lute' && (w && w.two || o.w && !(w && w.light))) delete g.off; return g; };
  // Everything a class can set out with in a slot. Hats that come in the hero's own colours are not listed twice.
  const starts = (cls, s) => { const L = Object.keys(ITEMS).filter(i => mayStart(cls, s, i) && i !== 'h_patch'), own = L.filter(i => ITEMS[i].own).map(i => ITEMS[i].v.hat); return L.filter(i => ITEMS[i].own || s !== 'head' || !own.includes(ITEMS[i].v.hat) && ITEMS[i].v.hat !== 'patch'); };
  // A fighting style is a skill and brings no weapon. What it still needs to be of use with these things, in words.
  const lacks = (style, g) => { const w = g.weapon && ITEMS[g.weapon].w, o = g.off && ITEMS[g.off]; return { great: !(w && w.two) && 'a two-handed weapon', two: !(w && w.light && o && o.w) && 'a light weapon in each hand', arch: !g.bow && 'a bow or something to throw', prot: !(o && o.shield) && 'a shield', duel: (!w || w.two || o && o.w) && 'a one-handed weapon and no second one' }[style] || ''; };
  const MEET = { great: ['greatsword'], two: ['handaxe', 'handaxe_o', 'shortsword', 'shortsword_o'], arch: ['longbow', 'shortbow'], prot: ['shield'] };

  // ---------- outfits won from bosses ----------
  // Looks only. head, armour, hands, back and boots replace what is seen there; weapon is a finish, laid over whatever weapon is in the hand.
  const SETS = {
    ironjaw: { n: 'Ironjaw war gear', of: 'Gorrash Ironjaw', p: { head: ['Ironjaw helm', { hat: 'jaw', metal: '#4b4a4c' }], armour: ['Ironjaw plates', { k: 'iron' }], back: ['Wolf pelt', { c: '#5f564b', fur: '#8d8069' }], boots: ['Ironjaw boots', { c: '#3a322c' }], weapon: ['Black iron finish', { c: '#55555a', hue: '#7a2e22' }] } },
    silk: { n: 'Mother Silk\'s weave', of: 'Mother Silk', p: { head: ['Eight-eyed circlet', { hat: 'veil', trim: '#b04ad0' }], armour: ['Silk vestments', { k: 'silk' }], back: ['Web mantle', { c: '#dcdad0' }], boots: ['Silk wraps', { c: '#cfcabd' }], weapon: ['Venom finish', { c: '#d9d2ea', g: '#b04ad0' }] } },
    hollow: { n: 'Grave regalia', of: 'the Hollow King', p: { head: ['Hollow crown', { hat: 'crown', metal: '#a98544' }], armour: ['King\'s barrow plate', { k: 'barrow' }], back: ['Burial cloak', { c: '#3f5750' }], boots: ['Barrow boots', { c: '#3c453f' }], weapon: ['Grave-light finish', { c: '#7f9a86', g: '#7ff0c0' }] } },
    oathless: { n: 'Oathbreaker\'s black', of: 'Sir Aldric', p: { head: ['Black helm', { hat: 'helm', metal: '#39393f', visor: 1 }], armour: ['Black plate', { k: 'black' }], back: ['Blood-red cloak', { c: '#7a2020' }], boots: ['Black sabatons', { c: '#2c2c30' }], weapon: ['Oathbreaker finish', { c: '#3d3d46', g: '#ff4433' }] } },
    wyrm: { n: 'Wyrmscale', of: 'Vharoxa', p: { head: ['Wyrm-horn helm', { hat: 'wyrm', metal: '#8a3a2a' }], armour: ['Wyrmscale armour', { k: 'scale' }], back: ['Wing cloak', { c: '#6a2320' }], boots: ['Clawed boots', { c: '#5a2a20' }], weapon: ['Dragonfire finish', { c: '#d9703a', g: '#ffc23a' }] } },
    elder: { n: 'Regalia of the Hush', of: 'the Hushmother', p: { head: ['Crown of loud thoughts', { hat: 'thought', metal: '#6a4a7a' }], armour: ['Robe of the deep pool', { k: 'elder' }], back: ['Brine cloak', { c: '#2e1a3a' }], boots: ['Tide-black boots', { c: '#241a2c' }], weapon: ['Thought-lit finish', { c: '#8f6aa8', g: '#ff7ad8' }] } }
  };
  const LOOKS = {}; for (const s in SETS) for (const sl in SETS[s].p) { const [n, v] = SETS[s].p[sl]; LOOKS[s + '.' + sl] = { n, slot: sl, v, set: s }; }
  // What each boss leaves behind, by the name the modes know it under. Adventure bosses first.
  const SPOILS = {
    warlord: { who: 'Gorrash Ironjaw', set: 'ironjaw', cls: 'monk', t: 'Gorrash had walled up the monastery on the pass. The door is open now, and somebody inside has kept training.' }, broodmother: { who: 'Mother Silk', set: 'silk', cls: 'bard', t: 'One of the bundles in the web was still breathing. And humming.' }, hollow: { who: 'the Hollow King', set: 'hollow', cls: 'sorcerer', t: 'What lay under the crown was never the king\'s. It goes looking for warmer blood.' },
    oathless: { who: 'Sir Aldric', set: 'oathless', race: 'halfelf', t: 'Aldric had shut the road between the elves and the towns. The children of both can travel it again.' }, wyrm: { who: 'Vharoxa', set: 'wyrm', race: 'dragonborn', t: 'Her clutch was not all wyrmlings. Some of them walk upright, and want nothing to do with her.' },
    elder: { who: 'the Hushmother', set: 'elder', t: 'The pool is still. For the first time in a thousand years, everybody under the mountain is alone in their own head.' },
    hushkin: { who: 'a Hushkin', how: 'Defeat a Hushkin during a coming of the Hush in the Roguelike.', cls: 'mindwright', t: 'When it died, everything it had been holding shut came open. Somebody in the crowd can hear it, and is not afraid.' }, keeper: { who: 'the Hushkin at the camp', how: 'Now and then a Hushkin sits by a camp fire. Finish five of its quests.', race: 'hushkinfolk', t: 'Five errands, all of them done properly. It would like its people to be seen beside you.' }
  };
  const LOCKED = { cls: ['monk', 'bard', 'sorcerer', 'mindwright'], race: ['halfelf', 'dragonborn', 'hushkinfolk'] };

  // ---------- what is seen ----------
  const cat = i => { const I = ITEMS[i]; if (!I) return ''; return I.w ? I.slot + (I.w.two ? '2' : I.w.t === 'qstaff' ? 's' : I.w.proj === 'arrow' ? 'b' : I.slot === 'bow' ? i : '') : I.slot === 'off' ? 'off' + (I.shield ? 'shield' : I.v.k) : I.slot; };
  // Can this look be laid over what is worn there? Weapons only take the shape of their own sort, and an empty hand stays empty.
  const covers = (look, id, slot) => { if (look === 'none') return ['head', 'back', 'hands'].includes(slot); const L = LOOKS[look]; if (L) return L.slot === slot && !!(slot !== 'weapon' || id) || L.slot === 'weapon' && ['off', 'bow'].includes(slot) && !!id && !!ITEMS[id].w; return !!ITEMS[look] && ITEMS[look].slot === slot && (['weapon', 'off', 'bow'].includes(slot) ? !!id && cat(look) === cat(id) : true); };
  // What a hero shows: the things they wear, with transmog over it while that is switched on. A finish is written behind the weapon, 'longsword+wyrm.weapon'.
  function shown(h, cls, race, look) { const g = h && h.gear || kit(cls, race, look), M = h && h.mog, s = { _: 1 }; for (const k of SLOTS) { const id = g[k], q = M && M.on && M[k]; const v = q && covers(q, id, k) ? q === 'none' ? null : LOOKS[q] && ['weapon', 'off', 'bow'].includes(k) ? id + '+' + q : q : id; if (v) s[k] = v; } return s; }
  const look = id => { const [a, f] = String(id).split('+'), I = ITEMS[a] || LOOKS[a]; return I ? { id: a, ...I.v, ...(f && LOOKS[f] ? { ...LOOKS[f].v, fin: 1 } : {}), w: I.w, shield: I.shield } : null; };

  // ---------- putting on and taking off ----------
  const wornBy = (J, k) => J.heroes[k].gear;
  // Puts an item from the bag on a hero. Both hands are needed for a great weapon, so the other hand is emptied, and the other way round.
  function equip(J, k, slot, id, can) {
    const h = J.heroes[k], old = h.gear[slot]; if (id) { const i = J.bag.indexOf(id); if (i < 0 || !can(k, id) || ITEMS[id].slot !== slot) return false; J.bag.splice(i, 1); } if (old) J.bag.push(old); if (id) h.gear[slot] = id; else delete h.gear[slot];
    if (id) { const g = h.gear, w = g.weapon && ITEMS[g.weapon], drop = s => { if (g[s]) { J.bag.push(g[s]); delete g[s]; } }; if (slot === 'weapon' && w.w.two && g.off && ITEMS[g.off].v.k !== 'lute') drop('off'); if (slot === 'off' && w && w.w.two && ITEMS[id].v.k !== 'lute') drop('weapon'); }
    return true;
  }
  // Would this hero be glad of it? Magic weapons are only offered to those who fight with that sort.
  const suits = (cls, h, id) => { const I = ITEMS[id]; if (!I.w) return true; const g = h && h.gear || {}, now = g[I.slot] && ITEMS[g[I.slot]].w, K = KIT[cls][I.slot], own = K && ITEMS[K].w; return !!(now && now.t === I.w.t || !now && own && own.t === I.w.t || PLAIN[cls] === I.w.t && !I.w.proj); };

  // ---------- journeys from before things were physical ----------
  // Every hero gets the plain things they always used, and what they wore moves to its new place.
  function mend(J, role, race, face = () => null) {
    if (!J || J.g === 2 || !J.heroes) return J; const was = i => i === 'keen' || !ITEMS[i];
    const turn = (i, cls) => i === 'keen' ? PLAIN[cls] + '1' : /^(flame|frost)$/.test(i) && /rogue|ranger|bard|monk/.test(cls) ? i + '_s' : i, any = i => { if (i !== 'keen' && !/^(flame|frost)$/.test(i)) return i; const k = Object.keys(J.heroes).find(k => { const t = turn(i, role(k)); return ITEMS[t] && ITEMS[t].for.includes(role(k)); }); return turn(i, k ? role(k) : 'fighter'); };
    J.bag = (Array.isArray(J.bag) ? J.bag : []).map(any); if (Array.isArray(J.pick)) J.pick = [...new Set(J.pick.map(any))];
    for (const k in J.heroes) {
      const h = J.heroes[k], cls = role(k), old = h.gear || {}, g = h.gear = kit(cls, race(k), face(k)), st = ((h.picks || {}).style || [])[0]; if (!KIT[cls]) continue; if (/fighter|paladin/.test(cls) && st === 'great') { g.weapon = 'greatsword'; delete g.off; } if (cls === 'fighter' && st === 'two') { g.weapon = 'handaxe'; g.off = 'handaxe_o'; } if (st === 'arch') g.bow = 'longbow'; if (cls === 'ranger' && st === 'duel') delete g.off;
      for (const s in old) { let i = turn(old[s], cls); if (g.weapon === 'greatsword' && /^(longsword1|flame|frost)$/.test(i)) i = i === 'longsword1' ? 'greatsword1' : i + '_g'; if (g.weapon === 'handaxe' && i === 'longsword1') i = 'handaxe1'; if (!ITEMS[i]) continue; const t = ITEMS[i].slot; if (t === 'off' && g.weapon && ITEMS[g.weapon].w.two) { J.bag.push(i); continue; } if (g[t] && ITEMS[g[t]].tier) J.bag.push(g[t]); g[t] = i; }
    }
    if (J.run) for (const w of [J.run.now]) for (const s of w && w.shops || []) s.items = [...new Set((s.items || []).map(any))].filter(i => ITEMS[i]);
    J.bag = J.bag.filter(i => ITEMS[i]); J.g = 2; return J;
  }
  // The looks in a save have to be known, like everything else in it.
  const fine = h => !!(h.gear && Object.entries(h.gear).every(([s, i]) => ITEMS[i] && ITEMS[i].slot === s) && (!h.mog || typeof h.mog === 'object' && Object.entries(h.mog).every(([s, i]) => s === 'on' || SLOTS.includes(s) && (i === 'none' || ITEMS[i] || LOOKS[i]))));

  // ---------- numbers ----------
  // Armour class from what is worn. B: the class entry, whose `armour` counts only without real armour. m: ability bonuses.
  function guard(B, g, m, style, sum) {
    const A = g.armour && ITEMS[g.armour].wear, off = g.off && ITEMS[g.off], sh = off && off.shield || 0, U = B.armour && B.armour.bare ? B.armour : { base: 10, dex: 1 };
    const ac = A ? A.base + Math.min(A.dex || 0, m.dex) : U.wis && sh ? 10 + m.dex : U.base + m.dex + (U.con ? m.con : 0) + (U.wis ? m.wis : 0); return { ac: ac + sh + (A && style === 'def' ? 1 : 0) + sum('ac') + (!A && !sh ? sum('bareac') : 0), loud: A && A.loud ? 1 : 0, sh, body: !!A };
  }
  const ID = { fighter: 'long', paladin: 'long', rogue: 'ssw', cleric: 'mace', barbarian: 'great', ranger: 'blade', druid: 'qstaff', warlock: 'dag', wizard: 'qstaff', monk: 'monk', bard: 'blade', sorcerer: 'dag', tinker: 'smith', mindwright: 'dag' }, SHOT = { shortbow: 'bow', longbow: 'lbow', javelins: 'jav', axes: 'axe', knives: 'knife' };
  // The attacks that the things in the hands allow. x: {cls, g, m, style, P, free: a bonus from elsewhere, bow: more damage with bows, lv}. Returns {main, off, shot, frenzy?}, each an action or null.
  function arms(x) {
    const { cls, g, m, style, P, free = 0, lv } = x, I = s => g[s] ? ITEMS[g[s]] : null, W = I('weapon'), O = I('off') && I('off').w ? I('off') : null, R = I('bow'), dice = (d, n) => d + (n > 0 ? '+' + n : n < 0 ? n : ''), rogue = cls === 'rogue', ab = w => w.ab === 'fin' ? m.dex >= m.str ? 'dex' : 'str' : w.ab;
    const enchant = i => ({ ...(i.extra ? { extra: i.extra, xdt: i.xdt } : {}), ...(i.holy ? { holy: i.holy } : {}), ...(i.plus ? { magic: 1 } : {}) }), swing = (i, id, o = {}) => { const a = o.ab || ab(i.w), pl = free + (i.plus || 0), n = o.die || i.w.die; return { id, n: i.n, t: 'act', k: 'atk', wpn: 1, melee: 1, type: i.w.t, hit: m[a] + P + pl, dmg: dice(n, (o.half ? 0 : m[a]) + pl + (o.duel || 0)), dt: i.w.dt, ...enchant(i), ...(i.w.fin ? { fin: 1 } : {}) }; };
    const FIST = { n: 'Fists', w: { t: 'fist', die: '1d1', dt: 'bludgeoning', ab: 'str' } }, H = W || FIST, duel = W && !W.w.two && !O && style === 'duel' ? 2 : 0, monk = cls === 'monk' && !(g.armour || I('off') && I('off').shield), md = lv >= 5 ? '1d6' : '1d4', own = monk && /fist|qstaff|dagger|shortsword|handaxe|mace/.test(H.w.t), best = m.dex >= m.str ? 'dex' : 'str';
    const main = swing(H, ID[cls], { duel, ...(own ? { ab: best, die: W && +W.w.die.slice(2) > +md.slice(2) ? W.w.die : md } : {}) }); if (W && W.w.light || own) main.light = 1; if (W && W.w.two && style === 'great') main.gw = 1; if (W && W.w.t === 'qstaff') main.shil = 1; if (cls === 'barbarian' && ab(H.w) === 'str') main.rage = 2;
    main.d = (W ? W.w.two ? 'Both hands on it.' : W.w.light && O ? 'Follow it with the other hand as a bonus action.' : 'A solid swing.' : 'You have nothing in your hand.') + (duel ? ' Dueling adds 2 damage.' : '') + (main.gw ? ' Dice that show 1 or 2 are rolled again.' : '') + (main.shil && cls === 'druid' ? ' Shillelagh makes it strike with Wisdom.' : '');
    let off = null; if (monk && lv) off = { ...swing(FIST, 'off', { ab: best, die: md }), n: 'Unarmed strike', t: 'bon', off: 1, d: 'Martial Arts. A kick or a palm, after an attack with your weapon.' }; else if (O && W && W.w.light) off = { ...swing(O, 'off', { half: style !== 'two' }), n: O.n, t: 'bon', off: 1, d: 'After an attack with your main hand.' };
    let shot = null; if (R) { const w = R.w, a = ab(w), pl = free + (R.plus || 0), bow = w.proj === 'arrow'; shot = { id: SHOT[w.t], n: bow ? R.n : { axe: 'Throw handaxe', jav: 'Javelin', knife: 'Throw dart' }[SHOT[w.t]], t: 'act', k: 'atk', wpn: 1, type: w.t, range: w.r[0], long: w.r[1], hit: m[a] + P + pl + (style === 'arch' ? 2 : 0), dmg: dice(w.die, m[a] + pl + (bow ? x.bow || 0 : 0) + (w.t === 'axes' && style === 'duel' ? 2 : 0)), dt: w.dt, proj: w.proj, ...(R.plus ? { magic: 1 } : {}), ...(w.max && !(cls === 'barbarian' && w.t === 'javelins') ? { max: w.max } : {}), ...(rogue || w.fin ? { fin: 1 } : {}), d: `${w.r[0] > 20 ? 'Reaches across the whole board.' : `Past ${w.r[0] * 5} ft it has disadvantage.`}${style === 'arch' ? ' Archery adds 2 to hit.' : ''}` }; }
    return { main, off, shot, W, O };
  }
  // Spells that live in things.
  const charms = (g, dice, heal, cls) => { const L = [], I = Object.values(g).map(i => ITEMS[i]); for (const i of I) { if (i.staff) L.push({ id: 'staff', n: 'Staff of healing', t: 'act', k: 'heal', range: 1, heal: dice('1d8', heal), ...(cls === 'cleric' ? { life: 1 } : {}), max: i.staff, d: 'Cure Wounds without a spell slot.' }); if (i.darts) L.push({ id: 'darts', n: 'Missile wand', t: 'act', k: 'missile', range: 24, dmg: '1d4+1', dt: 'force', proj: 'force', max: i.darts, d: 'Three darts that never miss, without a spell slot.' }); if (i.blasting) L.push({ id: 'circlet', n: 'Circlet of blasting', t: 'act', k: 'rays', range: 24, long: 24, hit: 5, dmg: '2d6', dt: 'fire', proj: 'fire', max: 1, d: 'Three rays of fire, without a spell slot.' }); } return L; };

  root.OUTFIT = { SLOTS, NAME, EMPTY, ITEMS, TYPES, PLUS, PLAIN, KIT, SETS, LOOKS, SPOILS, LOCKED, kit, barefoot, starts, hands, lacks, MEET, shown, look, covers, equip, suits, mend, fine, guard, arms, charms };
})(typeof window === 'undefined' ? globalThis : window);
