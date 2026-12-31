// The paladin, druid, warlock, monk, bard and sorcerer, and what each people brings: choices, spells and stat blocks for both modes. No drawing here.
// Rules follow the D&D 5e SRD 5.1 (CC BY 4.0). The oaths of the Ancients and of Vengeance and the Archfey patron are described in our own words.
// New powers use k: 'pow'. p names the power in powers.js, aim says what it is pointed at: foe, ally, burst, cone, or nothing.
(function (root) {
  const { SPELLS, SPELLBOOK } = root, { LISTS, spell } = SPELLBOOK, AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const dice = (d, n) => d + (n > 0 ? '+' + n : n < 0 ? n : ''), row = (...v) => Object.fromEntries(AB.map((a, i) => [a, v[i]])), up5 = (c, d) => (c.lv >= 5 ? '2' : '1') + d;
  const act = (p, o) => ({ t: 'act', k: 'pow', p, ...o }), bon = (p, o) => ({ t: 'bon', k: 'pow', p, ...o });

  // ---------- spells ----------
  Object.assign(SPELLS, {
    pflame: { n: 'Produce flame', lv: 0, d: '1d8 fire, thrown up to 30 ft.', make: c => ({ t: 'act', k: 'atk', cantrip: 1, range: 6, long: 6, hit: c.sa, dmg: up5(c, 'd8'), dt: 'fire', proj: 'fire' }) },
    shil: { n: 'Shillelagh', lv: 0, d: 'A bonus action. Until the battle ends your staff strikes with Wisdom, for a d8 of damage.', make: () => bon('shil', { cantrip: 1 }) },
    whip: { n: 'Thorn whip', lv: 0, d: '1d6 piercing at up to 30 ft, and the target is pulled 10 ft closer.', make: c => act('whip', { aim: 'foe', cantrip: 1, melee: 1, far: 6, range: 6, hit: c.sa, dmg: up5(c, 'd6'), dt: 'piercing', look: 'nature' }) },
    blast: { n: 'Eldritch blast', lv: 0, d: '1d10 force at up to 120 ft. Two beams from level 5.', make: c => act('blast', { aim: 'foe', cantrip: 1, range: 24, long: 24, hit: c.sa, dmg: '1d10', dt: 'force', proj: 'force', beams: c.lv >= 5 ? 2 : 1 }) },
    favor: { n: 'Divine favor', lv: 1, d: 'A bonus action. Your weapon hits deal 1d4 more radiant damage.', make: () => bon('favor', { conc: 1, look: 'radiant' }) },
    hero: { n: 'Heroism', lv: 1, d: 'By touch, one ally cannot be frightened and gains temporary hit points equal to your Charisma each turn.', make: () => act('hero', { aim: 'ally', range: 1, conc: 1, look: 'radiant' }) },
    pfe: { n: 'Protection from evil', lv: 1, d: 'By touch, one ally: fiends, fey, elementals and undead have disadvantage against them and cannot frighten them.', make: () => act('pfe', { aim: 'ally', range: 1, conc: 1, look: 'radiant' }) },
    mweap: { n: 'Magic weapon', lv: 2, d: 'A bonus action. By touch, +1 to hit and damage with one ally\'s weapons.', make: () => bon('mweap', { aim: 'ally', range: 1, conc: 1, look: 'force' }) },
    ensnare: { n: 'Ensnaring strike', lv: 1, d: 'A bonus action. The next foe your weapon hits is held by thorny vines and takes 1d6 each turn. Strength save.', make: () => bon('ensnare', { conc: 1, look: 'nature' }) },
    entangle: { n: 'Entangle', lv: 1, d: 'Vines fill a 10 ft radius. Foes there are held fast on a failed Strength save, and moving there is slow.', make: () => act('entangle', { aim: 'burst', range: 18, rad: 2, save: 'str', conc: 1, safe: 1, look: 'nature' }) },
    glow: { n: 'Faerie fire', lv: 1, d: 'Outlines foes in a 10 ft radius with light. Attacks against them have advantage. Dexterity save.', make: () => act('glow', { aim: 'burst', range: 12, rad: 2, save: 'dex', conc: 1, safe: 1, look: 'radiant' }) },
    moon: { n: 'Moonbeam', lv: 2, d: 'A pillar of pale light, 5 ft around. Whoever enters it or starts a turn there takes 2d10 radiant, half on a Constitution save. Later turns: an action moves it, without a slot.', make: () => act('moon', { aim: 'burst', range: 24, rad: 1, save: 'con', dmg: '2d10', dt: 'radiant', conc: 1, again: 1, look: 'radiant' }) },
    storm: { n: 'Call lightning', lv: 3, d: 'A storm cloud. Lightning strikes a point and everyone within 5 ft for 3d10, half on a Dexterity save. Later turns: an action calls it again, without a slot.', make: () => act('storm', { aim: 'burst', range: 24, rad: 1, save: 'dex', dmg: '3d10', dt: 'lightning', conc: 1, again: 1 }) },
    hexc: { n: 'Hex', lv: 1, d: 'A bonus action. Every attack of yours that hits the cursed foe deals 1d6 more necrotic damage. When it falls, move the curse for free.', make: () => bon('hexc', { aim: 'foe', range: 18, conc: 1, look: 'curse' }) },
    rebuke: { n: 'Hellish rebuke', lv: 1, d: 'A reaction. When a foe within 60 ft hurts you, it burns for 2d10 fire, half on a Dexterity save.', make: null },
    agath: { n: 'Armor of Agathys', lv: 1, d: 'Gain 5 temporary hit points. While they last, foes that hit you in melee take 5 cold damage. Both grow by 5 for each higher slot level.', make: () => act('agath', { look: 'cold' }) },
    arms: { n: 'Arms of Hadar', lv: 1, d: 'Dark tendrils strike everyone within 10 ft of you for 2d6 necrotic, and they lose their reactions. Strength save for half.', make: () => act('arms', { rad: 2, save: 'str', dmg: '2d6', dt: 'necrotic' }) },
    dread: { n: 'Fear', lv: 3, d: 'Foes in a 30 ft cone flee from you in terror. Wisdom save, again at the end of each turn.', make: () => act('dread', { aim: 'cone', range: 6, save: 'wis', conc: 1, safe: 1, look: 'curse' }) },
    vamp: { n: 'Vampiric touch', lv: 3, d: '3d6 necrotic by touch, and you heal for half of it. Later turns: an action does it again, without a slot.', make: c => act('vamp', { aim: 'foe', melee: 1, range: 1, hit: c.sa, dmg: '3d6', dt: 'necrotic', conc: 1, again: 1 }) },
    mock: { n: 'Vicious mockery', lv: 0, d: '1d4 psychic at up to 60 ft, and disadvantage on its next attack. Wisdom save. It has to be able to hear you.', make: c => act('mock', { aim: 'foe', cantrip: 1, range: 12, save: 'wis', dmg: up5(c, 'd4'), dt: 'psychic', look: 'curse' }) },
    hypno: { n: 'Hypnotic pattern', lv: 3, d: 'Foes in a 15 ft radius stand and stare until they are hurt. Wisdom save. Elves have advantage.', make: () => act('hypno', { aim: 'burst', range: 24, rad: 3, save: 'wis', conc: 1, safe: 1, look: 'curse' }) }
  });
  Object.assign(LISTS, {
    paladin: ['bless', 'cure', 'favor', 'faith', 'hero', 'command', 'pfe', 'aid', 'mweap', 'rest'],
    druid0: ['pflame', 'shil', 'whip', 'spray'],
    druid: ['moon', 'word', 'entangle', 'glow', 'storm', 'cure', 'thund', 'bark', 'spike', 'holdp', 'rest', 'stride'],
    warlock0: ['blast', 'chill', 'spray'],
    warlock: ['hexc', 'rebuke', 'holdp', 'shat', 'dread', 'agath', 'step', 'vamp', 'hypno', 'arms'],
    bard0: ['mock'],
    bard: ['word', 'sleep', 'glow', 'cure', 'holdp', 'shat', 'hypno', 'thund', 'hero', 'bane', 'dread', 'rest'],
    sorcerer0: ['fire', 'ray', 'shock', 'acid', 'chill', 'spray'],
    sorcerer: ['shield', 'burn', 'ball', 'scorch', 'step', 'thund', 'sleep', 'shat', 'holdp', 'web', 'miss', 'bolt', 'haste', 'slow', 'blur', 'color', 'life', 'dread', 'hypno'],
    tome: ['flame', 'shock', 'ray', 'fire', 'acid', 'whip']
  });

  // ---------- the paths a class can take ----------
  const PATH = {
    devotion: { n: 'Oath of Devotion', of: 'Devotion', d: 'Honesty, courage, mercy. Your word is worth more than your sword. Sacred Weapon adds Charisma to your attacks, and Turn the Unholy scatters undead and fiends.', s: { 3: ['pfe', 'sanct'], 5: ['rest'] } },
    ancients: { n: 'Oath of the Ancients', of: 'the Ancients', d: 'Kindle the light, shelter what is living and green, and take joy where you find it. Nature\'s Wrath binds a foe in vines, and Turn the Faithless scatters fey, fiends and elementals.', s: { 3: ['ensnare'], 5: ['moon', 'step'] } },
    vengeance: { n: 'Oath of Vengeance', of: 'Vengeance', d: 'Fight the greater evil, and give it no mercy. Vow of Enmity gives you advantage against one foe, and Abjure Enemy roots a foe to the spot in fear.', s: { 3: ['bane', 'mark'], 5: ['holdp', 'step'] } },
    land: { n: 'Circle of the Land', of: 'the Land', d: 'One more cantrip, spells of the country you come from, and once a battle you regain a spent spell slot.', s: {} },
    moon: { n: 'Circle of the Moon', of: 'the Moon', d: 'Wild Shape is a bonus action and takes the form of a brown bear or a dire wolf. As a beast you can spend a spell slot to heal.', s: {} },
    fiend: { n: 'The Fiend', of: 'the Fiend', d: 'Whenever you bring down a foe you gain temporary hit points: your Charisma and level together. Burning Hands and Command join your spells, later Scorching Ray and Fireball.', s: { 1: ['burn', 'command'], 3: ['scorch'], 5: ['ball'] } },
    fey: { n: 'The Archfey', of: 'the Archfey', d: 'Once a battle, everyone within 10 ft of you must pass a Wisdom save or be frightened. Faerie Fire and Sleep join your spells.', s: { 1: ['glow', 'sleep'], 3: [], 5: [] } }
  };
  const LAND = { forest: { n: 'Forest', d: 'Barkskin. At level 5, Call Lightning.', s: { 3: ['bark'], 5: ['storm'] } }, mountain: { n: 'Mountain', d: 'Spike Growth. At level 5, Lightning Bolt.', s: { 3: ['spike'], 5: ['bolt'] } }, arctic: { n: 'Arctic', d: 'Hold Person and Spike Growth. At level 5, Slow.', s: { 3: ['holdp', 'spike'], 5: ['slow'] } }, coast: { n: 'Coast', d: 'Misty Step.', s: { 3: ['step'], 5: [] } }, desert: { n: 'Desert', d: 'Blur.', s: { 3: ['blur'], 5: [] } }, grassland: { n: 'Grassland', d: 'Longstrider at once. At level 5, Haste.', s: { 3: ['stride'], 5: ['haste'] } } };
  const INVOKE = { agon: { n: 'Agonizing Blast', d: 'Eldritch Blast adds your Charisma to its damage.' }, repel: { n: 'Repelling Blast', d: 'Eldritch Blast throws its target back 10 ft.' }, vigor: { n: 'Fiendish Vigor', d: 'Cast False Life on yourself without a spell slot.' }, shadows: { n: 'Armor of Shadows', d: 'Mage Armor is always on: armour class 13 + Dexterity.' }, spear: { n: 'Eldritch Spear', d: 'Eldritch Blast reaches 300 ft.' }, thirst: { n: 'Thirsting Blade', d: 'Attack twice with your pact weapon.' } };
  const BOON = { blade: { n: 'Pact of the Blade', d: 'A magic rapier appears in your hand: 1d8, using Dexterity.' }, tome: { n: 'Pact of the Tome', d: 'A book of shadows with three more cantrips, from any class.' } };

  // ---------- classes ----------
  const BASE = {
    paladin: { name: 'Isaura Vane', race: 'Human', rk: 'human', cls: 'Paladin', sub: 'Oath', color: '#e8dcae', hd: 10, spd: 6, main: 'str', cast: 'cha', armour: { n: 'Chain mail and shield', base: 16, shield: 2 }, weapon: 'Longsword', mod: row(3, 0, 2, -1, 1, 2), prof: ['wis', 'cha'], blurb: 'Heals with a touch, and turns spell slots into holy damage when a blow lands. Swears an oath at level 3.',
      feats: { 1: ['Lay on Hands: a pool of 5 hit points per level', 'Divine Sense'], 2: ['Divine Smite: spend a slot on a hit for 2d8 radiant', 'Fighting Style, your choice', 'Prepared spells, your choice'], 3: ['Sacred Oath, your choice: Devotion, the Ancients or Vengeance', 'Channel Divinity, once a battle', 'Oath spells, always prepared'], 4: ['Raise an ability', 'One more prepared spell'], 5: ['Extra Attack: two attacks per action', 'Level 2 spell slots and oath spells'], 6: ['Aura of Protection: you and allies within 10 ft add your Charisma to saves'] } },
    druid: { name: 'Nib Mossfoot', race: 'Goblin', rk: 'goblin', cls: 'Druid', sub: 'Circle', color: '#8fbf4d', hd: 8, spd: 6, main: 'wis', cast: 'wis', armour: { n: 'Leather and wooden shield', base: 11, dex: 1, shield: 2 }, weapon: 'Quarterstaff', mod: row(-1, 2, 2, 1, 2, 0), prof: ['int', 'wis'], blurb: 'Calls vines, moonlight and storms, and fights as a wolf or a bear.',
      feats: { 1: ['Two cantrips, your choice, and Guidance', 'Prepared spells, your choice'], 2: ['Wild Shape, twice a battle', 'Druid Circle, your choice: Land or Moon', 'One more prepared spell'], 3: ['Level 2 spell slots', 'Circle of the Land: spells of your homeland', 'One more prepared spell'], 4: ['Raise an ability', 'A black bear joins your shapes', 'One more cantrip and prepared spell'], 5: ['Level 3 spell slots', 'Cantrips deal double dice', 'One more prepared spell'], 6: ['Land: rough ground no longer slows you. Moon: a polar bear, and your claws count as magic'] } },
    warlock: { name: 'Zaress Vael', race: 'Drow', rk: 'drow', cls: 'Warlock', sub: 'Patron', color: '#a45be0', hd: 8, spd: 6, main: 'cha', cast: 'cha', armour: { n: 'Leather armour', base: 11, dex: 1 }, weapon: 'Dagger and eldritch blast', mod: row(-1, 3, 1, 0, 1, 3), prof: ['wis', 'cha'], blurb: 'Few spell slots, but each at full strength and back after a short rest. Eldritch Blast does the rest.',
      feats: { 1: ['Otherworldly Patron, your choice: the Fiend or the Archfey', 'Pact Magic: slots return after every battle', 'Eldritch Blast and one more cantrip', 'Two spells, your choice'], 2: ['Two Eldritch Invocations, your choice', 'A second spell slot', 'One more spell'], 3: ['Pact Boon, your choice: Blade or Tome', 'Slots become level 2', 'One more spell'], 4: ['Raise an ability', 'One more cantrip and spell'], 5: ['Slots become level 3', 'Eldritch Blast: two beams', 'A third invocation', 'One more spell'], 6: ['The Fiend: once a battle, add 1d10 to a failed save. The Archfey: when hurt, vanish in mist once a battle'] } },
    monk: { name: 'Oren Stillwater', race: 'Human', rk: 'human', cls: 'Monk', sub: 'Open Hand', color: '#e0a04a', hd: 8, spd: 6, main: 'dex', armour: { n: 'Unarmoured Defense', base: 10, dex: 1, wis: 1, bare: 1 }, weapon: 'Quarterstaff and bare hands', mod: row(1, 3, 2, 0, 2, -1), prof: ['str', 'dex'], blurb: 'No armour and no hurry. Strikes with staff, palm and heel, and spends ki to do more of it.',
      feats: { 1: ['Unarmoured Defense: armour class 10 + Dexterity + Wisdom', 'Martial Arts: Dexterity for monk weapons, and an unarmed strike as a bonus action'], 2: ['Ki, one point per level: Flurry of Blows, Patient Defense, Step of the Wind', 'Unarmoured Movement: 10 ft more'], 3: ['Open Hand: Flurry of Blows can knock a foe down', 'Deflect Missiles: a reaction that turns arrows aside'], 4: ['Raise an ability'], 5: ['Extra Attack: two attacks per action', 'Stunning Strike: spend ki on a hit', 'Martial Arts deal 1d6'], 6: ['Your fists count as magic', 'Wholeness of Body: heal yourself once a battle', '5 ft more movement'] } },
    bard: { name: 'Corvin Ashlark', race: 'Half-elf', rk: 'halfelf', cls: 'Bard', sub: 'Lore', color: '#e56a9a', hd: 8, spd: 6, main: 'cha', cast: 'cha', armour: { n: 'Leather armour', base: 11, dex: 1 }, weapon: 'Rapier', mod: row(-1, 2, 2, 0, 1, 3), prof: ['dex', 'cha'], blurb: 'Talks allies into greatness and foes out of it. Heals, charms, and is good with a rapier.',
      feats: { 1: ['Vicious Mockery', 'Bardic Inspiration: an ally may add 1d6 to a roll that would have failed', 'Spells, your choice'], 2: ['One more spell', 'Jack of All Trades'], 3: ['College of Lore, Cutting Words: take a die off a foe\'s attack as a reaction', 'Level 2 spell slots', 'One more spell'], 4: ['Raise an ability', 'One more spell'], 5: ['Level 3 spell slots', 'Inspiration grows to 1d8', 'One more spell'], 6: ['Magical Secrets: Fireball', 'One more level 3 slot'] } },
    sorcerer: { name: 'Sazra Emberscale', race: 'Dragonborn', rk: 'dragonborn', cls: 'Sorcerer', sub: 'Dragon blood', color: '#ff6a3a', hd: 6, tough: 1, spd: 6, main: 'cha', cast: 'cha', armour: { n: 'Draconic Resilience', base: 13, dex: 1, bare: 1 }, weapon: 'Dagger', mod: row(0, 2, 2, 0, 1, 3), prof: ['con', 'cha'], blurb: 'Magic by birth, not by study. Knows few spells, and bends them with sorcery points.',
      feats: { 1: ['Four cantrips, your choice', 'Two spells, your choice', 'Draconic Resilience: armour class 13 + Dexterity, and 1 more hit point per level'], 2: ['Sorcery points, one per level: make spell slots from them', 'One more spell'], 3: ['Metamagic: Quickened Spell and Careful Spell', 'Level 2 spell slots', 'One more spell'], 4: ['Raise an ability', 'A fifth cantrip and one more spell'], 5: ['Level 3 spell slots', 'Cantrips deal double dice', 'One more spell'], 6: ['Elemental Affinity: your Charisma is added to fire spells', 'One more level 3 slot'] } }
  };
  const NEW = Object.keys(BASE), SLOT = { paladin: [null, [2], [3], [3], [4, 2], [4, 2]], druid: [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3]], bard: [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3]], sorcerer: [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3]], monk: [], warlock: [[1], [2], [0, 2], [0, 2], [0, 0, 2], [0, 0, 2]] };
  // Whose story each class lives in the campaign.
  const STORY = { paladin: 'fighter', druid: 'ranger', warlock: 'wizard', monk: 'barbarian', bard: 'rogue', sorcerer: 'wizard' };

  // What the player chooses in the roguelike. K: helpers from heroes.js.
  const has = (h, id, v) => (((h || {}).picks || {})[id] || []).includes(v), one = (h, id, d) => (((h || {}).picks || {})[id] || [])[0] || d, info = i => SPELLS[i], top = (L, n) => L.filter(i => SPELLS[i].lv <= n);
  const pathSpells = (P, lv) => P ? Object.entries(P.s).filter(([l]) => lv >= l).flatMap(([, s]) => s) : [];
  const always = (k, lv, h) => k === 'paladin' ? lv >= 3 ? pathSpells(PATH[one(h, 'path', 'devotion')], lv) : [] : k === 'druid' ? lv >= 3 && one(h, 'path', 'land') === 'land' ? pathSpells(LAND[one(h, 'land', 'forest')], lv) : [] : k === 'warlock' ? pathSpells(PATH[one(h, 'path', 'fiend')], lv) : [];
  const free = (k, L, lv, h) => { const A = always(k, lv, h); return L.filter(i => !A.includes(i)); };
  const picks = K => ({
    paladin: [{ id: 'style', lv: 2, t: 'Fighting Style', o: () => ['duel', 'def', 'great', 'prot'], n: () => 1, info: i => K.STYLE[i] }, { id: 'path', lv: 3, t: 'Swear a Sacred Oath', s: 'It decides your oath spells and your Channel Divinity.', o: () => ['devotion', 'ancients', 'vengeance'], n: () => 1, info: i => PATH[i] }, K.raise('paladin'),
      { id: 'spells', lv: 2, free: 1, t: 'Prepare spells', s: 'You can change them between battles.', o: (lv, h) => free('paladin', top(LISTS.paladin, lv >= 5 ? 2 : 1), lv, h), n: (lv, h) => Math.max(1, (lv >> 1) + K.base('paladin', 'cha', lv, h)), info }],
    druid: [{ id: 'cantrips', lv: 1, t: 'Cantrips', s: 'Free to cast every turn.', o: () => LISTS.druid0, n: (lv, h) => Math.min(4, (lv >= 4 ? 3 : 2) + (lv >= 2 && has(h, 'path', 'land') ? 1 : 0)), info }, { id: 'path', lv: 2, t: 'Join a Druid Circle', o: () => ['land', 'moon'], n: () => 1, info: i => PATH[i] }, { id: 'land', lv: 3, t: 'Your homeland', s: 'Its spells are always prepared.', o: (lv, h) => has(h, 'path', 'land') ? Object.keys(LAND) : [], n: (lv, h) => has(h, 'path', 'land') ? 1 : 0, info: i => LAND[i] }, K.raise('druid'),
      { id: 'spells', lv: 1, free: 1, t: 'Prepare spells', s: 'You can change them between battles.', o: (lv, h) => free('druid', top(LISTS.druid, (lv + 1) >> 1), lv, h), n: (lv, h) => lv + K.base('druid', 'wis', lv, h), info }],
    warlock: [{ id: 'path', lv: 1, t: 'Choose your patron', s: 'Whose power is it that you borrow?', o: () => ['fiend', 'fey'], n: () => 1, info: i => PATH[i] }, { id: 'cantrips', lv: 1, t: 'Cantrips', s: 'Free to cast every turn.', o: () => LISTS.warlock0, n: lv => lv >= 4 ? 3 : 2, info }, { id: 'boon', lv: 3, t: 'Pact Boon', o: () => ['blade', 'tome'], n: () => 1, info: i => BOON[i] }, { id: 'tome', lv: 3, t: 'Your Book of Shadows', s: 'Three cantrips from any class.', o: (lv, h) => has(h, 'boon', 'tome') ? LISTS.tome : [], n: (lv, h) => has(h, 'boon', 'tome') ? 3 : 0, info }, { id: 'invoke', lv: 2, t: 'Eldritch Invocations', o: (lv, h) => Object.keys(INVOKE).filter(i => i !== 'thirst' || lv >= 5 && has(h, 'boon', 'blade')), n: lv => lv >= 5 ? 3 : 2, info: i => INVOKE[i] }, K.raise('warlock'),
      { id: 'spells', lv: 1, t: 'Learn spells', o: (lv, h) => free('warlock', top(LISTS.warlock, (lv + 1) >> 1), lv, h), n: (lv, h) => Math.min(lv + 1, free('warlock', top(LISTS.warlock, (lv + 1) >> 1), lv, h).length), info }],
    monk: [K.raise('monk')],
    bard: [K.raise('bard'), { id: 'spells', lv: 1, t: 'Learn spells', o: lv => top(LISTS.bard, (lv + 1) >> 1), n: lv => Math.min(lv + 3, top(LISTS.bard, (lv + 1) >> 1).length), info }],
    sorcerer: [{ id: 'cantrips', lv: 1, t: 'Cantrips', s: 'Free to cast every turn.', o: () => LISTS.sorcerer0, n: lv => lv >= 4 ? 5 : 4, info }, K.raise('sorcerer'), { id: 'spells', lv: 1, t: 'Learn spells', o: lv => top(LISTS.sorcerer, (lv + 1) >> 1), n: lv => lv + 1, info }]
  });
  // The campaign has no level-up choices beyond the path taken at the start, so each class has a fixed kit there.
  const KIT = {
    paladin: lv => ({ style: ['duel'], spells: ['bless', 'cure', 'faith', 'favor', 'command', ...(lv >= 5 ? ['mweap', 'rest'] : [])] }),
    druid: lv => ({ cantrips: ['pflame', 'shil', 'whip'], land: ['forest'], spells: ['word', 'entangle', 'glow', 'cure', 'thund', ...(lv >= 3 ? ['moon', 'bark', 'holdp'] : []), ...(lv >= 5 ? ['storm'] : [])] }),
    warlock: lv => ({ cantrips: ['blast', 'chill'], boon: ['blade'], invoke: ['agon', 'repel', ...(lv >= 5 ? ['thirst'] : [])], spells: ['hexc', 'rebuke', 'agath', ...(lv >= 3 ? ['holdp', 'step', 'shat'] : []), ...(lv >= 5 ? ['dread', 'vamp'] : [])] }),
    monk: () => ({}), bard: lv => ({ spells: ['word', 'cure', 'sleep', 'glow', 'thund', ...(lv >= 3 ? ['holdp', 'shat'] : []), ...(lv >= 5 ? ['hypno', 'dread'] : []), ...(lv >= 6 ? ['ball'] : [])] }), sorcerer: lv => ({ cantrips: ['fire', 'ray', 'shock'], spells: ['shield', 'burn', 'thund', ...(lv >= 3 ? ['scorch', 'step', 'holdp'] : []), ...(lv >= 5 ? ['ball'] : [])] })
  };

  // ---------- beasts a druid can become ----------
  const claw = (id, n, hit, dmg, dt, o = {}) => ({ id, n, t: 'act', k: 'atk', wpn: 1, melee: 1, hit, dmg, dt, ...o });
  const BEASTS = {
    wolf: { n: 'Wolf', hp: 11, ac: 13, spd: 8, pack: 1, mod: [1, 2, 1], acts: [claw('bite', 'Bite', 4, '2d4+2', 'piercing', { prone: 11, d: 'It may knock the target down.' })], d: 'Fast, 11 hit points. Bites drag foes to the ground, and it hunts best beside allies.' },
    bear: { n: 'Black bear', hp: 19, ac: 11, spd: 8, climb: 1, multi: 1, mod: [2, 0, 2], acts: [claw('bite', 'Bite', 3, '1d6+2', 'piercing', { pair: 1, d: 'Bite once and claw once with one action.' }), claw('claws', 'Claws', 3, '2d4+2', 'slashing', { pair: 1, d: 'Bite once and claw once with one action.' })], d: 'Climbs well, 19 hit points. Bites and claws in one action.' },
    brown: { n: 'Brown bear', hp: 34, ac: 11, spd: 8, climb: 1, multi: 1, big: 1, mod: [4, 0, 3], acts: [claw('bite', 'Bite', 5, '1d8+4', 'piercing', { pair: 1, d: 'Bite once and claw once with one action.' }), claw('claws', 'Claws', 5, '2d6+4', 'slashing', { pair: 1, d: 'Bite once and claw once with one action.' })], d: '34 hit points and the hardest claws in the forest. Bites and claws in one action.' },
    dire: { n: 'Dire wolf', hp: 37, ac: 14, spd: 10, pack: 1, big: 1, mod: [3, 2, 2], acts: [claw('bite', 'Bite', 5, '2d6+3', 'piercing', { prone: 13, d: 'It may knock the target down.' })], d: 'Very fast, 37 hit points. Bites drag foes to the ground.' },
    polar: { n: 'Polar bear', hp: 42, ac: 12, spd: 8, swim: 1, multi: 1, big: 1, mod: [5, 0, 3], acts: [claw('bite', 'Bite', 7, '1d8+5', 'piercing', { pair: 1, d: 'Bite once and claw once with one action.' }), claw('claws', 'Claws', 7, '2d6+5', 'slashing', { pair: 1, d: 'Bite once and claw once with one action.' })], d: '42 hit points, and it swims. Bites and claws in one action.' }
  };
  const shapes = (lv, moon) => moon ? ['brown', 'dire', ...(lv >= 6 ? ['polar'] : [])] : ['wolf', ...(lv >= 4 ? ['bear'] : [])];

  // ---------- peoples ----------
  // b: ability scores. t: what the creator shows. SCORE: a class's scores before its people are added.
  const SCORE = { fighter: row(15, 11, 13, 9, 11, 9), cleric: row(14, 10, 14, 10, 15, 12), rogue: row(10, 15, 14, 12, 12, 13), wizard: row(8, 14, 12, 15, 12, 10), barbarian: row(15, 14, 15, 8, 12, 10), ranger: row(12, 15, 14, 10, 13, 10), paladin: row(15, 10, 13, 8, 12, 14), druid: row(8, 13, 14, 12, 15, 10), warlock: row(8, 14, 13, 10, 12, 15), monk: row(12, 15, 13, 10, 14, 8), bard: row(8, 14, 13, 10, 12, 15), sorcerer: row(8, 14, 14, 10, 12, 15) };
  const FOLK = {
    human: { b: row(1, 1, 1, 1, 1, 1), spd: 6, t: ['+1 to every ability score'] },
    elf: { b: { dex: 2, int: 1 }, spd: 6, t: ['+2 Dexterity, +1 Intelligence', 'Fey Ancestry: magic cannot put you to sleep, and you resist charms', 'One more cantrip: Fire Bolt, or Ray of Frost for a wizard', 'Keen Senses: trained in Perception'] },
    woodelf: { b: { dex: 2, wis: 1 }, spd: 7, t: ['+2 Dexterity, +1 Wisdom', 'Fey Ancestry: magic cannot put you to sleep, and you resist charms', 'Fleet of foot: 35 ft', 'Keen Senses: trained in Perception'] },
    drow: { b: { dex: 2, cha: 1 }, spd: 6, t: ['+2 Dexterity, +1 Charisma', 'Fey Ancestry: magic cannot put you to sleep, and you resist charms', 'Drow Magic: Faerie Fire once a battle, from level 3', 'Keen Senses: trained in Perception'] },
    dwarf: { b: { con: 2, wis: 1 }, spd: 5, t: ['+2 Constitution, +1 Wisdom', 'Dwarven Toughness: 1 more hit point per level', 'Half damage from poison, and advantage on saves against it', '25 ft, even in heavy armour'] },
    halfling: { b: { dex: 2, cha: 1 }, spd: 5, t: ['+2 Dexterity, +1 Charisma', 'Lucky: roll natural 1s again', 'Brave: advantage against being frightened', '25 ft'] },
    gnome: { b: { int: 2, con: 1 }, spd: 5, t: ['+2 Intelligence, +1 Constitution', 'Gnome Cunning: advantage on Intelligence, Wisdom and Charisma saves', '25 ft'] },
    halforc: { b: { str: 2, con: 1 }, spd: 6, t: ['+2 Strength, +1 Constitution', 'Relentless Endurance: once a battle, stay up with 1 hit point', 'Savage Attacks: one more weapon die on a critical hit in melee', 'Menacing: trained in Intimidation'] },
    tiefling: { b: { cha: 2, int: 1 }, spd: 6, t: ['+2 Charisma, +1 Intelligence', 'Half damage from fire', 'Infernal Legacy: Hellish Rebuke once a battle, from level 3'] },
    goblin: { b: { dex: 2, con: 1 }, spd: 6, t: ['+2 Dexterity, +1 Constitution', 'Nimble Escape: hide or disengage as a bonus action', 'Fury of the Small: once a battle, add your level to the damage against a bigger foe'] },
    halfelf: { b: { cha: 2, dex: 1, con: 1 }, spd: 6, t: ['+2 Charisma, +1 Dexterity and Constitution', 'Fey Ancestry: magic cannot put you to sleep, and you resist charms', 'Skill Versatility: trained in Persuasion'] },
    dragonborn: { b: { str: 2, cha: 1 }, spd: 6, t: ['+2 Strength, +1 Charisma', 'Breath Weapon: once a battle, 2d6 in a 15 ft cone', 'Half damage from the element of your scales: red and gold fire, blue lightning, white cold, green poison, black acid'] }
  };
  // The colour of a dragonborn's scales decides what they breathe.
  const SCALES = { '#8f3a2c': 'fire', '#b08a3c': 'fire', '#3f6488': 'lightning', '#c9cdcc': 'cold', '#4f7a4a': 'poison', '#3a3b42': 'acid' };
  const mods = (cls, rk) => Object.fromEntries(AB.map(a => [a, Math.floor((SCORE[cls][a] + (FOLK[rk].b[a] || 0) - 10) / 2)]));
  // What a character of the player's own changes in their class entry. Characters made before peoples had rules (no v) stay as they were.
  const RKS = { fighter: 'human', cleric: 'dwarf', rogue: 'halfling', wizard: 'elf', barbarian: 'halforc', ranger: 'woodelf' };
  const born = m => { const rk = m.v === 2 && m.look && FOLK[m.look.race] ? m.look.race : null, cls = m.cls || m.kind; return rk ? { mod: mods(cls, rk), spd: FOLK[rk].spd, tough: (rk === 'dwarf' ? 1 : 0) + (cls === 'sorcerer' ? 1 : 0), rk, ...(rk === 'dragonborn' ? { breath: SCALES[m.look.skin] || 'fire' } : {}) } : NEW.includes(cls) ? { rk: null } : {}; };

  // Traits of the people, added once the class is built. D: the stat block, B: its class entry, acts: what it can do.
  function trait(D, B, x) {
    const { rk } = B, { lv, P, acts, learn } = x, m = D.mod; if (!rk) return; D.rk = rk; delete D.elf; delete D.lucky; delete D.relent; D.small = +['halfling', 'gnome', 'goblin'].includes(rk);
    if (/elf|drow/.test(rk)) { D.elf = 1; D.knows = rk === 'halfelf' ? 'persuasion' : 'perception'; } if (rk === 'dragonborn') { const dt = B.breath || 'fire'; D.res = [...(D.res || []), dt]; D.dc = D.dc || 8 + P + m.con; acts.push({ id: 'breath', n: 'Breath weapon', t: 'act', k: 'cone', range: 3, save: /cold|poison/.test(dt) ? 'con' : 'dex', dmg: '2d6', half: 1, dt, max: 1, d: `Once a battle, 2d6 ${dt} in a 15 ft cone. Half damage on a save.` }); } if (rk === 'halforc') D.knows = 'intimidation';
    if (rk === 'elf') { const id = acts.some(a => a.id === 'fire') ? 'ray' : 'fire'; if (!acts.some(a => a.id === id)) { const C = { sa: m.int + P + x.spell, cm: m.int, lv, dice }, a = spell(id, C); acts.push(a); } }
    if (rk === 'dwarf') { D.res = [...(D.res || []), 'poison']; D.hardy = 1; } if (rk === 'halfling') D.lucky = D.brave = 1; if (rk === 'gnome') D.cunning = 1; if (rk === 'halforc') D.relent = D.savage = 1;
    if (rk === 'tiefling') { D.res = [...(D.res || []), 'fire']; if (lv >= 3) { D.rebuke1 = 1; } } if (rk === 'drow' && lv >= 3 && !acts.some(a => a.id === 'glow')) acts.push({ ...spell('glow', { lv }), slot: 0, max: 1, n: 'Drow faerie fire', dc: 8 + P + m.cha });
    if (rk === 'goblin') { D.fury = lv; if (!acts.some(a => a.k === 'hide')) { D.stealth = m.dex; acts.push({ id: 'hide', n: 'Hide', t: 'bon', k: 'hide', d: `Nimble Escape. Stealth ${m.dex < 0 ? '' : '+'}${m.dex}. Hide where no foe sees you clearly, and stay unseen until you attack.` }); } if (!acts.some(a => a.id === 'cdis')) acts.push({ id: 'cdis', n: 'Nimble disengage', t: 'bon', k: 'disengage', d: 'Nimble Escape. Move away without opportunity attacks.' }); }
    if (D.rebuke1 || D.rebuke) D.rdc = 8 + P + m.cha;
  }

  // Builds what a new class can do. x: {D, acts, lv, m, P, pick, A: what its hands can do, from gear.js, learn, sum, cm, camp}.
  const byLevel = L => [...new Set(L)].filter(i => SPELLS[i]).sort((a, b) => SPELLS[a].lv - SPELLS[b].lv);
  function kit(kind, x) {
    const { D, acts, lv, m, P, pick, A, learn, sum, cm, h, camp } = x, first = { paladin: 'devotion', druid: 'land', warlock: 'fiend' }[kind], hh = camp ? { picks: { ...(first ? { path: [h.path || first] } : {}), ...KIT[kind](lv) } } : { picks: Object.fromEntries(['path', 'land', 'boon'].map(i => [i, pick(i)])) }, get = id => camp ? hh.picks[id] || [] : pick(id), path = get('path')[0], extra = always(kind, lv, hh);
    D.slots = SLOT[kind][lv - 1] ? [...SLOT[kind][lv - 1]] : null; if (!D.slots) delete D.slots; D.dc = 8 + P + (kind === 'monk' ? m.wis : cm) + (camp ? sum('dc') : 0); if (path) D.path = path; const at = { paladin: 3, druid: 2, warlock: 1 }[kind]; D.sub = path && lv >= at ? PATH[path].n : D.sub; const L = byLevel([...extra, ...get('spells')]); if (L.includes('shield')) D.shield = 1;
    if (kind === 'paladin') {
      const st = lv >= 2 ? get('style')[0] : null; if (st === 'prot' && A.sh) D.protect = 1; if (lv >= 2) D.smite = 1; if (lv >= 5) D.twice = 1; if (lv >= 6) D.aura = Math.max(1, m.cha);
      acts.push(...A.all, act('lay', { id: 'lay', n: 'Lay on hands', aim: 'ally', hurt: 1, range: 1, max: 5 * lv, look: 'heal', d: `By touch, heal from a pool of ${5 * lv} hit points, as much as is needed.` }));
      if (lv >= 3) { const cd = { max: 1, key: 'cd', look: 'radiant' }; D.pure = 1;
        if (path === 'devotion') acts.push(act('sacred', { id: 'sacred', n: 'Sacred weapon', ...cd, d: `Channel Divinity. Your weapons shine, and you add ${Math.max(1, m.cha)} to hit until the battle ends.` }), act('unholy', { id: 'unholy', n: 'Turn the unholy', ...cd, range: 6, sit: 1, d: 'Channel Divinity. Undead and fiends within 30 ft must pass a Wisdom save or flee until hurt.' }));
        if (path === 'ancients') acts.push(act('wrath', { id: 'wrath', n: 'Nature\'s wrath', ...cd, aim: 'foe', range: 2, look: 'nature', d: 'Channel Divinity. Vines hold one foe within 10 ft. Strength or Dexterity save, again each turn.' }), act('faithless', { id: 'faithless', n: 'Turn the faithless', ...cd, range: 6, sit: 1, d: 'Channel Divinity. Fey, fiends and elementals within 30 ft must pass a Wisdom save or flee until hurt.' }));
        if (path === 'vengeance') acts.push(bon('vow', { id: 'vow', n: 'Vow of enmity', ...cd, aim: 'foe', range: 2, look: 'curse', d: 'Channel Divinity. Advantage on every attack against one foe within 10 ft until the battle ends.' }), act('abjure', { id: 'abjure', n: 'Abjure enemy', ...cd, aim: 'foe', range: 12, look: 'curse', d: 'Channel Divinity. One foe within 60 ft is frightened and cannot move until it is hurt. Wisdom save, and undead and fiends have disadvantage.' })); }
      if (D.slots) learn(L);
    }
    if (kind === 'druid') {
      const C = [...get('cantrips')]; D.guidance = 1; if (lv >= 6 && path === 'land') D.scaleSlow = 1; acts.push(...A.all); learn(C);
      if (lv >= 2) { const moon = path === 'moon'; for (const b of shapes(lv, moon)) acts.push({ ...(moon ? bon : act)('shape', { id: 'be_' + b, n: BEASTS[b].n, form: b, max: 2, key: 'shape', look: 'nature' }), d: 'Wild Shape. ' + BEASTS[b].d + ' No spells in this form, but you keep concentrating.' }); if (path === 'land') acts.push({ id: 'natrec', n: 'Natural recovery', t: 'free', k: 'pow', p: 'natrec', max: 1, look: 'nature', d: `Once a battle, regain a spent spell slot of level ${Math.max(1, (lv + 1) >> 1)} or lower.`, top: Math.max(1, (lv + 1) >> 1) }); }
      learn(L);
    }
    if (kind === 'warlock') {
      const V = lv >= 2 ? get('invoke') : [], boon = lv >= 3 ? get('boon')[0] : null, C = [...new Set([...get('cantrips'), ...(boon === 'tome' ? get('tome') : [])])]; D.pact = 1; if (V.includes('shadows')) D.ac = Math.max(D.ac, 13 + m.dex + sum('ac')); D.patron = path; if (L.includes('rebuke')) { D.rebuke = 1; D.rdc = D.dc; }
      if (boon === 'blade') { const pl = A.free + (A.W && A.W.plus || 0); D.blade = 1; acts.push({ id: 'pact', n: 'Pact rapier', t: 'act', k: 'atk', wpn: 1, melee: 1, type: 'rapier', hit: m.dex + P + pl, dmg: dice('1d8', m.dex + pl), dt: 'piercing', magic: 1, d: 'A blade called out of the air.' }); if (V.includes('thirst')) D.twice = 1; if (A.W && A.W.tier) acts.push(...A.all); else acts.push(...A.all.filter(a => !a.melee)); } else acts.push(...A.all); learn(C);
      const b = acts.find(a => a.id === 'blast'); if (b) { if (V.includes('agon')) b.dmg = dice(b.dmg, m.cha); if (V.includes('repel')) b.push = 2; if (V.includes('spear')) b.range = b.long = 60; b.d = `${b.beams > 1 ? 'Two beams' : 'A beam'} of ${b.dmg} force at up to ${b.range * 5} ft.${b.push ? ' Each hit throws the target back 10 ft.' : ''}`; }
      if (V.includes('vigor')) acts.push(act('vigor', { id: 'vigor', n: 'Fiendish vigor', look: 'necrotic', d: 'Gain 1d4+4 temporary hit points, as often as you like.' })); if (path === 'fey') acts.push(act('presence', { id: 'presence', n: 'Fey presence', max: 1, rad: 2, look: 'curse', d: 'Once a battle, foes within 10 ft must pass a Wisdom save or be frightened until your next turn ends.' }));
      if (lv >= 6 && path === 'fiend') D.ownluck = 1; if (lv >= 6 && path === 'fey') D.mist = 1; learn(L);
    }
    if (kind === 'monk') {
      const bare = !A.body && !A.sh, ki = { max: lv, key: 'ki' }, fist = A.off; acts.push(...A.all); if (lv >= 5) D.twice = 1;
      if (lv >= 2 && bare) D.spd += lv >= 6 ? 3 : 2;
      if (lv >= 2) acts.push(...(fist ? [bon('flurry', { id: 'flurry', n: 'Flurry of blows', aim: 'foe', melee: 1, wpn: 1, off: 1, range: 1, hit: fist.hit, dmg: fist.dmg, dt: 'bludgeoning', ...(lv >= 3 ? { trip: 1 } : {}), ...(lv >= 6 ? { magic: 1 } : {}), ...ki, d: `1 ki, after an attack with your weapon. Two unarmed strikes.${lv >= 3 ? ' A foe that is hit must pass a Dexterity save or fall.' : ''}` })] : []), { id: 'patient', n: 'Patient defense', t: 'bon', k: 'dodge', ...ki, d: '1 ki. Attacks against you have disadvantage until your next turn.' }, { id: 'wind2', n: 'Step of the wind', t: 'bon', k: 'dash', ...ki, d: `1 ki. Gain ${D.spd * 5} ft more movement.` });
      if (lv >= 3) D.deflect = m.dex + lv; if (lv >= 5) D.stun = lv; if (lv >= 6) { for (const a of acts) if (a.id === 'off') a.magic = 1; acts.push({ id: 'wholeb', n: 'Wholeness of body', t: 'act', k: 'selfheal', heal: `1d1+${3 * lv - 1}`, max: 1, d: `Once a battle, regain ${3 * lv} hit points.` }); }
    }
    if (kind === 'bard') {
      acts.push(...A.all); learn(['mock']); D.insp = lv >= 5 ? 8 : 6; const n = Math.max(1, m.cha), key = 'insp'; acts.push(bon('inspire', { id: 'inspire', n: 'Bardic inspiration', aim: 'ally', range: 12, max: n, key, look: 'radiant', d: `One ally within 60 ft may add 1d${D.insp} to the next attack or save that would have failed.` })); if (lv >= 3) D.cutting = n; learn(L);
    }
    if (kind === 'sorcerer') {
      acts.push(...A.all); learn(get('cantrips')); learn(L); if (lv >= 6) for (const a of acts) if (a.dt === 'fire' && a.dmg && !a.wpn) a.dmg = dice(a.dmg.replace(/\+\d+$/, ''), m.cha + (+(a.dmg.match(/\+(\d+)$/) || [])[1] || 0));
      const sp = c => ({ max: lv, key: 'points', cost: c }); if (lv >= 2) acts.push(bon('font', { id: 'font1', n: 'Make a level 1 slot', give: 1, look: 'force', ...sp(2), d: '2 sorcery points become a level 1 spell slot.' }), ...(lv >= 3 ? [bon('font', { id: 'font2', n: 'Make a level 2 slot', give: 2, look: 'force', ...sp(3), d: '3 sorcery points become a level 2 spell slot.' })] : []));
      if (lv >= 3) acts.push(bon('quicken', { id: 'quicken', n: 'Quickened spell', look: 'force', ...sp(2), d: '2 sorcery points. One more action this turn for a spell. Only one spell a turn may use a slot.' }), { id: 'careful', n: 'Careful spell', t: 'free', k: 'pow', p: 'careful', look: 'force', ...sp(1), d: '1 sorcery point. This turn your blasts leave allies unharmed.' });
    }
  }
  // The campaign: a new class steps into an older hero's story. Puts its entry in that hero's place, or the hero's own entry back.
  let kept = null; function become(ROLL, me) { kept = kept || Object.fromEntries(Object.entries(ROLL).map(([k, v]) => [k, { ...v }])); for (const k in ROLL) { for (const f in ROLL[k]) delete ROLL[k][f]; Object.assign(ROLL[k], kept[k]); } if (me && me.cls && BASE[me.cls]) { const { name } = ROLL[me.kind], n = { ...BASE[me.cls], name, as: me.cls }; for (const f in ROLL[me.kind]) delete ROLL[me.kind][f]; Object.assign(ROLL[me.kind], n, { feats: Object.fromEntries(Object.entries(n.feats).map(([l, t]) => [l, t.join('. ').replace(/, your choice/g, '')])) }); } }
  const TRAINED = { stealth: ['monk'], athletics: ['paladin', 'monk'], survival: ['druid'], perception: ['druid'], medicine: ['paladin', 'druid'], religion: ['paladin'], arcana: ['warlock', 'sorcerer'], persuasion: ['paladin', 'bard'], deception: ['warlock', 'bard'], intimidation: ['warlock', 'sorcerer'], insight: ['druid', 'monk', 'bard'] };
  const train = SK => { for (const s in SK) if (TRAINED[s] && Array.isArray(SK[s])) for (const k of TRAINED[s]) if (!SK[s].includes(k)) SK[s].push(k); };

  root.CLASSES = { BASE, NEW, PATH, LAND, STORY, BEASTS, FOLK, RKS, SCORE, SLOT, picks, SCALES, kit, trait, born, become, train, mods, shapes };
})(typeof window === 'undefined' ? globalThis : window);
