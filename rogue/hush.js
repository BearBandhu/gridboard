// The Hush: Hushkin who collect voices, as a fourth world event (world.js), their belfry as a second last battle beside the boss, the adventure against the Hushmother, and the one Hushkin who only wants some errands run.
(function (root) {
  const D = root.DATA, { FOES, BOARDS } = D, V = root.VENTURE, W = root.WORLD, R = root.ROADS, { ROOMS } = root.RAIDS, chance = p => Math.random() < p, LV = c => c.lv > 3;
  const mild = { str: 1, dex: 1, con: 1, int: -2, wis: -2, cha: -2 };
  Object.assign(FOES, {
    hushed: { ...FOES.guard, name: 'One of the hushed', hp: 15, ac: 13, type: 'man', mod: mild, atk: [{ n: 'Whatever was to hand', melee: 1, hit: 4, dmg: '1d8+2', dt: 'bludgeoning' }], trait: 'A farmer, a week ago. The mouth still moves now and then, out of habit.' },
    hushbow: { ...FOES.banditbow, name: 'Hushed archer', hp: 13, ac: 13, type: 'man', mod: { ...mild, dex: 2 }, trait: 'You will not hear the string. That is rather the point.' },
    mutebell: { name: 'Mute bell', hp: 21, ac: 12, spd: 8, init: 2, pp: 12, xp: 450, type: 'aberration', mod: { str: -1, dex: 2, con: 1, int: 1, wis: 0, cha: 0 }, sv: { int: 3 }, atk: [{ n: 'The rim', melee: 1, hit: 4, dmg: '2d4+2', dt: 'slashing', stun: 11 }], trait: 'A bell on four legs. It does not ring. When it touches you, for a moment neither do you, and you lose your turn: Intelligence save.' },
    hushkin: { name: 'Hushkin', hp: 92, ac: 15, spd: 6, init: 1, pp: 16, xp: 2900, king: 1, type: 'aberration', mod: { str: 0, dex: 1, con: 1, int: 4, wis: 3, cha: 3 }, sv: { int: 7, wis: 6, cha: 6 }, atk: [{ n: 'Cold hands', melee: 1, hit: 7, dmg: '2d10+4', dt: 'psychic', stun: 13 }, { n: 'A pointed silence', range: 12, long: 24, hit: 6, dmg: '2d8+3', dt: 'psychic', proj: 'mind' }],
      breath: { dc: 14, dmg: '4d8', dt: 'psychic', sv: 'int', stun: 1, len: 4, n: 'The quiet', say: 'lifts one finger, and everything stops', why: 'the quiet', ready: 'Lifts a finger' },
      call: { kinds: ['hushed', 'hushed', 'hushbow'], every: 3, n: 2, max: 4, w: 'Come here', say: 'It beckons. It makes no sound, and neither do the two who come.' }, half: { n: 'It has had enough noise', breath: 1, say: 'All its lights go out at once, and come back brighter. It has had enough noise from you.' }, trait: 'Its quiet stuns everyone in a cone who fails an Intelligence save, and comes back on a 5 or 6. Spread out, and do not let the hushed gather round it.' },
    hushmother: { name: 'The Hushmother', hp: 128, ac: 12, spd: 1, init: 0, pp: 20, xp: 5900, king: 1, big: 1, type: 'aberration', imm: ['psychic'], mod: { str: 2, dex: -1, con: 5, int: 5, wis: 4, cha: 7 }, sv: { int: 9, wis: 8, cha: 10, con: 8 }, atk: [{ n: 'A long hand', range: 3, long: 3, hit: 7, dmg: '2d8+4', dt: 'bludgeoning', multi: 2 }, { n: 'A word she kept', range: 14, long: 28, hit: 7, dmg: '2d8+4', dt: 'psychic', proj: 'mind' }],
      breath: { dc: 15, dmg: '5d8', dt: 'psychic', sv: 'int', stun: 1, len: 5, n: 'The quiet', say: 'breathes in, and takes every sound in the hall with it', why: 'the quiet', ready: 'The pool goes smooth as glass' },
      call: { kinds: ['mutebell', 'hushed', 'hushbow'], every: 3, n: 2, max: 5, w: 'Little ones', say: 'Something climbs out of the pool on four small legs, and shakes itself, and does not chime.' }, half: { n: 'She has heard enough', breath: 1, multi: 0, say: 'Every light in the hall goes down to a thread. She has heard enough, and would like you to stop now.' }, trait: 'She hardly moves, and she does not have to. Her quiet reaches further than a Hushkin\'s, her hands are longer than the hall is wide, and things keep climbing out of the pool.' }
  });
  for (const k of ['hushed', 'hushbow', 'mutebell', 'hushkin', 'hushmother']) R.FM[k] ??= R.might(FOES[k]);
  const POOL = ['hushed', 'hushed', 'hushbow', 'mutebell'];
  V.HOSTS.mind = { n: 'The hushed', world: 1, pool: POOL, lead: ['hushed', 'mutebell', 'mutebell'], face: ['hushed', 'mutebell', 'hushed'], masters: ['Alderman Pell, who used to give speeches', 'The One Who Points', 'Mother Prewitt, once a gossip'] };
  const cut = L => L.map(s => s.trim().split(/\s+/)), mids = [`W......,,......W
        W.LLL..,,..LLL.W
        W.LLf..xx..fLL.W
        W.LL.o....o.LL.W
        W......f.......W
        W..o.x....x.oc.W
        W......,,......W`,
      `W..T...,,...T..W
        W.f............W
        WWW.WW.xx.WW.WWW
        W......f.......W
        W.cW.o....o.W..W
        W..W..x..f..W..W
        W......,,......W`,
      `W......,,......W
        W.222..,,..222.W
        W.2g2!....!2g2.W
        W.222.LLLL.222.W
        W..x..LLLL..x..W
        W.T....f....cT.W
        W......,,......W`,
      `W......,,......W
        W.~~~.f..f.~~~.W
        W.~L~~....~~L~.W
        W.~L~~.xx.~~L~.W
        W.~~~......~~~.W
        W..o...f...x.c.W
        W......,,......W`];
  ROOMS.hive = {
    end: cut([`W.C..LLLLLL....W
        W..LLLL.LLLLL..W
        W..LL..b..LL.T.W
        W.T.L......L...W
        W..f..x..x..f..W
        W.o....f.....o.W
        W......,,......W`,
      `W....LLLLLL..C.W
        W.f.LL.b..LL.f.W
        W.....,..,.....W
        W.LL........LL.W
        W.LL.x.ff.x.LL.W
        W..T........T..W
        W......,,......W`]), mid: cut(mids), start: cut([`W......,,......W
        W.T.o..,,..o.T.W
        W......ss......W
        W......ss......W`])
  };
  ROOMS.ship = {
    end: cut([`W..T...b....T.CW
        W......,,......W
        W.LL.o.,,.o.LL.W
        W.LL..f..f..LL.W
        W...x..,,..x...W
        W.o....f....o..W
        W......,,......W`,
      `W.222..b...222CW
        W.2g2..,,..2g2.W
        W.22!..,,..!22.W
        W..x..f..f..x..W
        W.LL...,,...LL.W
        W.LL.o.f..o.LL.W
        W......,,......W`]), mid: ROOMS.hive.mid, start: cut([`T......,,......T
        ..^.o..,,..o.^..
        T......ss......T
        .......ss.......`])
  };
  BOARDS.push({ id: 'hive', name: 'The still hall', raid: 1, tier: 3 }, { id: 'ship', name: 'The grey belfry', raid: 1, short: 1, tier: 3 }); const hive = V.board('hive'), ship = V.board('ship'); D.use(ship, '0010-000'); const pool = D.use(hive, '0010-000').boss;
  const WARDEN = { kind: 'hushkin', name: 'Sss, a Hushkin', t: 'It brought the belfry here, and it would like you to keep your voice down.' }, SHIP = 'The belfry in the barley';
  function settle(J) {
    const u = J.run, end = u.map.find(n => n.t === 'boss'), last = u.map.filter(n => n.to.includes(end.id)); if (!last.length || u.map.some(n => n.last)) return null;
    const side = last.reduce((s, n) => s + n.c - end.c, 0) > 0 ? -1 : 1, n = { id: Math.max(...u.map.map(n => n.id)) + 1, r: end.r, c: end.c + side * 1.95, dx: 0, dy: .16, t: 'hard', to: [end.id], b: 'ship', plan: D.draw(ship), name: SHIP, host: 'mind', last: { ...WARDEN }, w: { e: 'mind_lair', who: null, quest: 1, art: 'ship' } };
    for (const m of last) m.to.push(n.id); u.map.push(n); return n.id;
  }
  const beat = (t, go) => ({ in: c => { if (go) go(c); }, t: c => `${t} It costs you your pride and a fifth of your purse.` });
  W.add('mind', {
    n: 'The Hush', icon: 'mind', face: 'hushkin', sign: 'mind_sign', mid: ['mind_road', 'mind_town'], quest: 'mind_lair', spot: SHIP, art: 'ship', host: 'mind', settle, few: 1.3, marks: [['mind_road', null], ['mind_town', null]], names: { mind_road: ['People walking without a sound', 'The soft column'], mind_town: ['A village with nothing to say', 'The quiet market'] },
    fate: { p: w => .3 + .14 * w.foil, good: 'driven', bad: 'stayed' }, guard: b => ({ ...b, hosts: ['mind', ...b.hosts], how: b.how + ' The Hushkin have lent out some of the hushed, for as long as their belfry is here.' }),
    st: ['', 'In some places the dogs have started to bark without any noise.', 'The Hushkin are going through the villages and taking people\'s voices. The ones who have lost theirs are walking the roads.', 'The Hushkin have put up their belfry beside the lair. The one who brought it is upstairs.'],
    rise: ['', '', ['The Hush', 'At breakfast the innkeeper opens her mouth to say good morning, and nothing comes. She tries again. The cook drops a pan, and it lands like a feather. Then they go out, get in line with the rest of the street, and walk away. Nobody has taken a coat.\n\nPeople have a name for it, and they only say it once: the Hush. The Hushkin have come for the voices here. They do not burn anything. They collect.\n\nWhere their people have been seen is marked on your map.'], ['The belfry in the barley', b => `Yesterday there was only barley beside ${b.place}. Today there is a tall grey belfry in it, without a door or a bell, and everybody they have taken is walking towards it.\n\nAs long as the one who brought it lives, they will not stop. It is marked on your map, next to the lair. You can go there first, or leave it be. But it has already sent people over to help with the guarding.`]],
    cold: ['They have heard enough', 'You meet a man on the road in a nightshirt, a long way from anywhere, talking to himself for the pure pleasure of it. Behind him come some others, all talking. Whatever had their voices has given them back, perhaps because of what it heard. The grey tower that stood on the hill this morning is not there now.'],
    rum: [p => `My sister-in-law comes from ${p}, and she has not said a word in three days. You have not met my sister-in-law. I tell you it is not natural.`, p => `There is a new tower near ${p}. Nobody built it. My cousin shouted at it, and it kept the shout.`, p => `The cock at ${p} crows every morning, very punctual. You can see him do it. That is the only way you can tell.`]
  }, {
    mind_sign: {
      n: 'Everybody in the field', at: 'hill', world: 1, battle: 1, cast: [['hushed', 4, 4], ['hushed', 4, 6], ['hushed', 6, 5]],
      s: {
        start: { t: c => `There are forty people standing in the barley with their mouths a little open, all facing the same way. There is a baker, by the flour. There is a man with half a beard and soap on the other half. A dog is running up and down the row, barking at one of them, over and over, and it makes no sound at all.\n\nNobody minds the dog. Nobody minds you.`, ch: [
          { t: 'Try to wake the one the dog is barking at', sk: 'medicine', dc: 12, go: 'woke', nofight: 'turn' }, { t: 'Look where they are all looking', sk: 'perception', dc: 12, go: 'sky', no: 'cloud' }, { t: 'Push one over, and see', fight: 'turn' }, { t: 'Walk round the field, on tiptoe', go: 'round' }] },
        woke: { in: c => { c.xp(.09); c.foil(2); }, t: c => `${c.who} pinches, and claps, and finally sings, badly. The woman winces, which is the first thing her face has done all day.\n\n"I had to stop that," she says, and claps both hands over her mouth, because it was her own voice. "It was keeping mine in a jar," she says through her fingers. "With a label." Then she sees the dog and sits down in the barley, and that is the end of any sense for a while.\n\nThe others find theirs one after another, like a yawn going round.` },
        sky: { in: c => { c.xp(.07); c.foil(1); }, t: c => `There is a tower at the edge of the wood, tall and grey. ${c.who} looks away, and looks back, and it is a field closer. It has no door. It has a sort of patience.\n\nYou bang every pot you own until your arms give out. By the time you stop it is only a smudge on the far hill, and people have started to cough.` },
        cloud: { t: c => `It is a wood. It has trees in it. ${c.who} looks until it hurts, and for a moment has the strong impression of having been listened to.\n\nWhen you turn round, all forty of them have gone, and so has the dog.` },
        round: { in: c => c.stoke(1), t: c => `You go round. It takes a good while, and none of them turns a head. But when you are nearly past, a small boy at the end of the row bends down and writes in the dust with one finger, very neatly: "Three. Armed. Not yet."`.replace('Three', ['One', 'Two', 'Three'][c.n - 1]) },
        won: { in: c => { c.xp(.15); c.foil(2); c.gold(15 + c.lv * 10); }, t: c => `It is the quietest fight you have ever been in. When the last of them goes down, somebody says "Ow", and it is as if a window had been opened. They sit up, one after another, saying "Ow" in different voices, and ask you very reasonably why you hit them.\n\nThere is a collection for your trouble. The baker gives you a bun as well.` },
        beaten: beat('They carry you to the side of the road, lay you out in a row, by height, put a finger to your lips, and go back to standing.', c => c.stoke(1))
      }, fights: { turn: { goal: { type: 'all' }, foes: { pool: ['hushed', 'hushed', 'hushbow'], r: .95 }, place: 'ahead', won: 'won' } }
    },
    mind_road: {
      n: 'The soft column', at: 'track', world: 1, battle: 1, cast: [['hushed', 4, 5], ['hushed', 5, 6], ['hushbow', 3, 6], ['mutebell', 6, 5]],
      s: {
        start: { t: c => `Eleven people are coming down the road in step. They are carrying a wardrobe, and their boots make no noise. In front of them trots something the size of a dog, and it is not a dog. It is a church bell, with legs.\n\nThe first of the eleven holds up a piece of card. In a neat round hand it says: "Please stand still. This will not take long."`, ch: [
          { t: 'Fight for them', fight: 'column' }, { t: 'Fall in at the back, and march', sk: 'stealth', dc: 13, go: 'step', nofight: 'column' }, { t: 'Shout their own names at them', sk: 'persuasion', dc: 14, go: 'names', no: 'nameless' }, { t: 'Get off the road, fast', go: 'ditch' }] },
        step: { in: c => { c.xp(.1); c.foil(1); c.gold(25 + c.lv * 12); }, t: c => `You march for an hour without a word. It is surprisingly restful. At a bend in the road ${c.who} opens the wardrobe, tips out a miller, a miller's wife and the parish silver, and closes it again.\n\nThe column goes on without missing a step. You wonder who will open it, and how they will put it on a card.` },
        names: { in: c => { c.xp(.12); c.foil(2); c.rumour(); }, t: c => `There is a name sewn into one collar, and another on a lunch tin. ${c.who} shouts them both, and then every name there is. Tom. Annie. Will. There is always a Will.\n\n"What?" says Will. The wardrobe comes down on the thing with legs, and it rings at last, once, a very low note. Eleven people look at it, and at each other, and all start talking. They cannot thank you enough, and they try for quite some time.` },
        nameless: { in: c => c.sore(c.J.road.on.who), t: c => `The man in front turns the card round. The other side says: "They do not use those any more. May we have yours?" And ${c.who} opens a mouth to answer, and nothing whatever comes out of it.\n\nYou drag ${c.who} into the trees by the belt. The voice is back by evening. It is a little hoarse, and it has clearly been handled.` },
        ditch: { in: c => c.stoke(1), t: c => `You lie in the ditch and look at boots going past, left, right, left, like boots in a dream. One pair has a small girl's shoes next to it. You find that you are holding your breath so as not to be rude.` },
        won: { in: c => { c.xp(.16); c.foil(2); c.gold(20 + c.lv * 12); }, t: c => `The bell runs in a circle, falls on its side and rings. All down the road people drop what they were holding, and it makes a glorious noise.\n\n"Whose wardrobe is this?" says one of them, and then says it again, to hear it.` },
        beaten: beat('When you come to, you are carrying one corner of a wardrobe, very quietly. It takes a mile to remember that you do not own one.', c => c.stoke(1))
      }, fights: { column: { goal: { type: 'all' }, foes: { pool: POOL, r: 1.1 }, place: 'ahead', won: 'won' } }
    },
    mind_town: {
      n: 'A village with nothing to say', at: 'camp', world: 1, battle: 1, cast: [['maid', 5, 4], ['mutebell', 4, 6]],
      s: {
        start: { t: c => `It is market day, and there is not a sound. People point at what they want. They pay what is written on the board. An old man is given the wrong change, and opens his mouth, and looks at it with no expression whatever.\n\nA girl of about sixteen pulls you behind a cart. She is humming. "It goes round at night and stands on them," she says, between two bars. "It cannot take a voice while you are using it. I have been humming since Tuesday. It is in the butcher's now."`, ch: [
          { t: 'Go into the butcher\'s', fight: 'shop' }, { t: 'Ask what it is that she is humming', sk: 'insight', dc: 12, go: 'tin', no: 'wood' }, { t: 'Leave a music box out, and wait with a sack', sk: 'survival', dc: 13, go: 'sack', nofight: 'shop' }, { t: 'Buy what you need while it is cheap', go: 'cheap' }] },
        tin: { in: c => { c.xp(.09); c.foil(2); c.bless(); }, t: c => `It is the one about the goose. It has forty verses. By dark ${c.who} has the whole village behind closed shutters, humming the one about the goose. It sounds like a very large and contented hive.\n\nIn the night something comes and stands at each door for a long time, and gives up. In the morning a man argues over the price of an egg, and people weep to hear it. She teaches each of you a verse, for the road.` },
        wood: { t: c => `"It is a song," she says, looking at ${c.who} with great pity. "You hum it." She goes back to humming. You have a feeling that you missed something.` },
        sack: { in: c => { c.xp(.12); c.foil(2); c.gold(30 + c.lv * 12); }, t: c => `It comes for the music box at midnight, on tiptoe. It is a bell. It has four small feet, and it has wiped them. ${c.who} gets the sack over it, and for as long as you hold it shut, you cannot hear yourselves swear.\n\nYou put the sack in the mill race with a stone. By breakfast the whole village is shouting at each other. It is wonderful.` },
        cheap: { in: c => { c.pot(2); c.stoke(1); }, t: c => `It says four coppers on the healing potions, and there is nobody to ask if that can be right. They wrap them for you. They wave. All along the street they stand and wave, and then they all put a finger to their lips.\n\nThe girl who hums watches you go.` },
        won: { in: c => { c.xp(.16); c.foil(2); c.pot(1); c.gold(20 + c.lv * 10); }, t: c => `It had been keeping them in the cold room, between the hams: four hundred small jars, each with a voice in it. The butcher drops the first one by accident and everybody else's on purpose. It takes most of the day until each has found the right one.\n\nThe butcher wants to know who is going to pay for the door. It is his own voice, so he asks it several times.`, ch: [{ t: 'Ask who can hold a cleaver', go: 'girl', do: c => c.ally(LV(c) ? 'knight' : 'guard', 'The girl who hums') }, { t: 'Pay for the door', go: 'door', do: c => { c.gold(-10); c.heal(); } }] },
        girl: { t: c => `It turns out to be the girl. She will come with you as far as the next fight. She does not stop humming.` }, door: { t: c => `He is so pleased that he feeds you until you cannot stand. It is all ham. You do not ask where it was hanging.` },
        beaten: beat('You wake up in a neat row with everybody else. The girl is singing the one about the goose into your ear, very loudly, and it is helping.', c => c.stoke(1))
      }, fights: { shop: { goal: { type: 'all' }, foes: { pool: ['mutebell', 'hushed', 'hushed'], r: 1.05 }, place: 'ahead', won: 'won' } }
    },
    mind_lair: {
      n: SHIP, at: 'hill', world: 1, cast: [['hushed', 4, 3], ['hushed', 4, 5], ['hushed', 4, 7], ['hushbow', 6, 9]],
      s: {
        start: { t: c => `It stands in the barley, tall and grey and a little crooked, like something that has never seen a belfry but has had one described. There is no bell in it. There is a stair up the outside, and a queue of people is going up. It is a very good queue. Nobody says a word.\n\nThe one who brought it is at the top. It has a finger where its mouth would be. There is still time to choose how you go in.`, ch: [
          { t: 'Join the queue, and do not say a word', sk: 'stealth', dc: 14, go: 'turnips', no: 'loud' }, { t: 'Turn the queue round first', sk: 'persuasion', dc: 14, go: 'queue', no: 'loud' }, { t: 'Find out what holds it up', sk: 'medicine', dc: 14, go: 'nerve', no: 'loud' }, { t: 'Straight up the stair', go: 'ramp' }] },
        turnips: { in: c => { c.xp(.08); c.calm(); }, t: c => `No talking. No coughing. No humming the one about the goose. ${c.who} leads, and you hold each other's buckles so that they do not clink, all the way up the stair, and nobody at the top turns round.\n\nThen you draw your swords, which is a very loud thing to do.` },
        queue: { in: c => { c.xp(.08); c.skip(2); }, t: c => `"This is the wrong queue," says ${c.who}, in the voice of somebody who works here. "You want the other one." It is astonishing. Two dozen people turn round and walk off across the field to look for it.\n\nAt the top something turns its head very slowly. It has fewer hands now than it had counted on.` },
        nerve: { in: c => { c.xp(.08); c.bless(); }, t: c => `There is a rope under the stair, as thick as your arm, pulled so tight that it hums. ${c.who} thinks for a moment about which way it goes, and then cuts it, and the whole tower says something that you feel in your teeth.\n\nIt was how it could hear you. It is quieter now, in a friendlier way.` },
        loud: { in: c => c.sore(c.J.road.on.who), t: c => `It puts one long finger to where its lips would be, and ${c.who} finds that there is no sound left anywhere, not even a heartbeat. When it comes back, everyone in the queue has stepped politely to one side, to let you through.` },
        ramp: { t: c => `They make way for you. The last one holds up a card that says: "Mind the step." It is good advice. There is a step.` }
      }
    },
    lie_mind: {
      n: 'A difference of opinion', at: 'hill', world: 1, cast: [['fisher', 5, 5]],
      s: { start: { t: c => `There is not a sound here, that much is so. It turns out that the two brothers who own all of it stopped speaking to each other at Easter, over a gate. Nobody else has dared to say a word since.\n\nThere is nothing wrong with anybody's voice here, or nothing new.`, ch: [{ t: 'Mend the gate', sk: 'athletics', dc: 11, go: 'gate', no: 'worse' }, { t: 'Leave them to it', go: 'leave' }] }, gate: { in: c => { c.xp(.05); c.gold(20 + c.lv * 8); }, t: c => `It was one hinge. They stand and look at it swing, and then they start shouting at each other, and somebody's wife bursts into happy tears. You are paid by both of them, separately.` }, worse: { in: c => c.xp(.02), t: c => `Now there is no gate. Both brothers look at ${c.who}, and for the first time since Easter they are entirely of one mind.` }, leave: { t: c => `As you go, a goat walks through the gap where the gate should be. It is the only one here on good terms with everybody.` } }
    },
    cold_mind: {
      n: 'After the quiet', at: 'track', world: 1, cast: [['maid', 5, 5]],
      s: { start: { in: c => { c.gold(15 + c.lv * 8); }, t: c => `It was true, but it is over. People are sitting on their doorsteps with honey in hot water, trying out words. Some have got the wrong voice back, and are waiting for the right person to come past.\n\n"It was like being a spoon," says one of them, in a deep bass, and she is about ten. "In a drawer." She has found some coins that nobody will own up to, and you had better have them.` } }
    }
  }, {
    driven: { ok: 1, t: ['It lets go', b => `When it falls, the belfry gives out every sound it has ever kept, all at once: dogs, church choirs, a great many people saying "What?" Then they come down the stair, and out of the barley, and along the road, each at a different speed, all talking. It is the most beautiful untidy noise you have ever heard.`], log: 'You killed the Hushkin, and those it had taken have their voices back.', then: ({ b, aid }) => aid({ few: .6, weak: .88 }, `Half of those who stood guard at ${b.place} have remembered how to say no, and gone home, and somebody left a gate open there. ${b.name} has not slept.`) },
    stayed: { t: ['They have settled in', b => `The queue at the belfry is longer today. People have brought chairs. The legs have little socks on.`], log: 'The Hushkin have come to stay.', then: ({ b, aid }) => aid({ few: 1.3 }, `They have lent some of their people to ${b.place}, to help with the guarding.`) }
  }, { mind_road: () => 'People are walking the roads here without a sound, with something on four legs to lead them.', mind_town: () => 'Nobody has heard anything from this village. Nobody has heard anything in it, either.', mind_lair: () => 'The Hushkin who brought the belfry is upstairs. Kill it, and those it has taken go free. After that the road still leads to the lair. You can also leave it, and face your foe with the hushed standing guard.' });
  V.BIG.push({
    id: 'elder', kind: 'hushmother', name: 'The Hushmother', title: 'What the Hushkin bring their jars to', lair: 'hive', at: [pool], place: 'the still hall', hosts: ['mind', 'crawl'], toll: 4, seat: 1.2, deep: 1.06, lock: 'elder', how1: 'A Hushkin has to die first. They come with the Hush, one of the world events.',
    t: 'She has every voice that ever went missing. She listens to them in the dark, one at a time, and puts them back in order.', how: 'The last stop is a whole dungeon, room after room, and the Hushmother sits in her pool at the end. She stuns everyone who stands together, and strikes from across the hall. Bring potions.', won: 'The pool ripples, for the first time in a thousand years. All over the world, people who lost their voice once, or a word, or the name of a tune, stop in the middle of what they are doing, and have it back.',
    names: { fight: { crypt: ['The stair that goes down', 'The bone gallery', 'The long dark'], warrens: ['The blind tunnels', 'Somebody\'s old mine', 'The low road'], marsh: ['The lightless mere', 'The mushroom wood'], forge: ['The hot crack', 'Under the mountain'] }, hard: { crypt: 'The hall of jars', warrens: 'The deep warrens', forge: 'The burning lake', marsh: 'The drowned cavern' }, raid: { dungeon: ['The listening room', 'The place of keeping', 'The waiting rooms'], ruin: ['A city nobody remembers', 'The sunken temple'], fort: ['The blind gate', 'Fort Lantern, unlit'] }, town: ['Lampless', 'Under Nettle', 'Last Candle'], camp: ['A dry ledge', 'Where the wind comes in', 'A crack with a door', 'The last dry floor'], event: ['Something in the dark'] }
  });
  const ODDS = { first: .08, again: .2 }, NEED = 5, HELLO = 'It moves over to make room for you, which is the most frightening thing that has happened all day. It takes out a small jar, opens it, and an elderly aunt\'s voice says: "Do not be alarmed, dear." It has a scarf on. It opens another. "I have resigned," says a sergeant. It gives you a moment with that. From here on it is mostly the aunt. ', ERRANDS = [
    { k: 'deliver', t: 'A jar with something in it', say: '"I need a jar carried to a shop, dear," says the aunt. "It is a baritone. He would like to go home. Please do not shake him, and if he starts on the opera, be firm."', ask: 'Carry the jar to the next merchant or town.' },
    { k: 'hunt', kinds: null, n: 6, t: 'Its former colleagues', say: '"I am followed," says the sergeant. "By whom? By most people. It is the lack of a face." It holds out its long hands to the fire. "If there were six fewer people on this road with weapons, I could sleep," says the aunt. "I do not mind which six. I am told that this is called trust."', ask: 'Beat 6 foes, of any sort.' },
    { k: 'sprung', n: 1, t: 'A particular sort of shout', say: '"I am a collector," says the aunt. "I gave most of it back. But there is one I never had. It is the sound a person makes who has just stepped on something, and heard it click, and knows." It holds up an empty jar and looks at you, as far as you can tell. "It would cheer me up."', ask: 'Make a foe set off a trap.' },
    { k: 'clean', t: 'It has grown fond of you', say: '"I have listened to you sleep," says the aunt, "and one of you snores. I find that I should like it to go on." All its small lights turn away. "Do not make a thing of it," says the sergeant.', ask: 'Win a battle without anyone falling.' },
    { k: 'relic', t: 'A book of songs', say: '"There is a book, dear, in one of those places people keep locking," says the aunt. "It has songs in it, and the notes are written down, so that anybody can have them, and nobody has to go without. We never thought of that." The lights go dim for a moment. "When you have found it, I will tell the others that you can be talked to. There are others. We have a choir. It is not good yet."', ask: 'Find the book in the next dungeon, ruin or fortress you clear.' }
  ];
  const done = () => root.VAULT && root.VAULT.list ? root.VAULT.list('q:') : []; 
  function caller(J, had = done(), odds) {
    const live = J.run.jobs.filter(j => !j.done && !j.lost), n = had.length; if (n >= NEED || live.length >= 3 || live.some(j => j.keep) || !chance(odds ?? (n ? ODDS.again : ODDS.first))) return null;
    const S = W.ahead(J), on = t => J.run.map.some(m => S.has(m.id) && t.includes(m.t)), old = i => had.some(k => k.startsWith(`q:${i}:`)) || J.run.jobs.some(j => j.keep && j.done && j.keep.startsWith(i + ':')), can = { deliver: () => on(['shop', 'town']), relic: () => on(['raid']), hunt: () => V.node(J).r < 8, sprung: () => on(['raid', 'hard']) && V.node(J).r < 9, clean: () => 1 };
    const all = ERRANDS.every((E, i) => old(i)), pick = f => ERRANDS.findIndex((E, i) => f(i) && can[E.k]()), i = all || pick(i => !old(i)) < 0 ? pick(() => 1) : pick(i => !old(i)); if (i < 0) return null; const E = ERRANDS[i];
    return { ...E, say: (n ? '' : HELLO) + E.say, who: 'hushkin', keep: i + ':' + Date.now().toString(36) + (Math.random() * 1e4 | 0), pay: V.jobPay(J, E.k) };
  }
  Object.assign(W, { caller, ERRANDS, NEED, CALL: ODDS });
})(typeof window === 'undefined' ? globalThis : window);
