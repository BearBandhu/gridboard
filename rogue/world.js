// What goes on in the world while the party travels: one great event to a run (a war, a plague or a summoning), the rumours about it, and chance meetings between two stops. Nothing is drawn here, so tests can play it in node.
// J.run.w: {ev: which event, st: how far it has come (1 stirring, 2 open, 3 at its height, 4 over), heat: how soon it moves on, foil: how far the player has set it back, fav: the player's name with each side, side: whom they joined,
// known, end: how it ended, by: 1 if the player ended it, place: the stop where it is decided, taker: who has the lair now, aid: what the end means there, R: rumours, seen: scenes played, log: what is known, tell: news not yet read out}.
// A stop that belongs to the event has n.w = {e: scene, who: which side, quest}; n.o keeps what it was before. n.rum: the rumour about it.
(function (root) {
  const { FOES } = root.DATA, R = root.ROADS, V = root.VENTURE, E = R.E, BIG = V.BIG;
  const rnd = a => a[Math.random() * a.length | 0], chance = p => Math.random() < p, cap = t => t[0].toUpperCase() + t.slice(1), the = t => t.replace(/^(The|A|An|Under|Old) /, m => m.toLowerCase());

  // ---------- who takes part ----------
  Object.assign(FOES, {
    crownbow: { ...FOES.banditbow, name: 'Harrow archer', ac: 13, trait: 'Shoots from behind the spears.' },
    vaelguard: { ...FOES.guard, name: 'Vael spearman', trait: 'Mail and a tall shield. They fight in step.' }, vaelbow: { ...FOES.banditbow, name: 'Vael crossbow', ac: 13, trait: 'Shoots from behind the spears.' }, vaelknight: { ...FOES.knight, name: 'Vael knight', trait: 'Black plate, and two greatsword attacks each turn.' },
    cultist: { ...FOES.bandit, name: 'Candle-bearer', hp: 9, xp: 25, atk: [{ n: 'Wax knife', melee: 1, hit: 4, dmg: '1d4+2', dt: 'piercing' }], trait: 'Not much of a fighter, but quite sure of being right.' },
    acolyte: { ...FOES.bandit, name: 'Acolyte', hp: 24, ac: 12, xp: 200, mod: { str: 0, dex: 1, con: 1, int: 1, wis: 2, cha: 3 }, sv: { wis: 4, cha: 5 }, atk: [{ n: 'Staff', melee: 1, hit: 4, dmg: '1d6+2', dt: 'bludgeoning' }, { n: 'Ninth word', range: 12, long: 24, hit: 5, dmg: '1d10+2', dt: 'necrotic', proj: 'grave' }], trait: 'Speaks a word that hurts to hear, from across the field.' },
    king: { name: 'King Osmund', hp: 44, ac: 16, spd: 5, init: 0, pp: 12, xp: 450, metal: 1, mod: { str: 2, dex: 0, con: 2, int: 1, wis: 1, cha: 3 }, atk: [{ n: 'Old sword', melee: 1, hit: 5, dmg: '1d8+3', dt: 'slashing', multi: 2 }], trait: 'Seventy-one, and out of practice.' },
    guest: { name: 'What was promised', hp: 45, ac: 14, spd: 7, init: 1, pp: 12, xp: 700, imm: ['fire', 'poison'], mod: { str: 4, dex: 1, con: 3, int: 0, wis: 1, cha: 1 }, atk: [{ n: 'Claws', melee: 1, hit: 6, dmg: '1d8+4', dt: 'slashing', multi: 2 }], trait: 'A small part of something. It is still larger than you.' },
    marshal: { name: 'Marshal Ysolt Kray', hp: 108, ac: 18, spd: 6, init: 2, pp: 14, xp: 2900, king: 1, metal: 1, mod: { str: 5, dex: 1, con: 3, int: 3, wis: 2, cha: 3 }, sv: { con: 6, wis: 5 }, atk: [{ n: 'War sword', melee: 1, hit: 7, dmg: '2d6+3', dt: 'slashing', multi: 2 }, { n: 'Crossbow', range: 16, long: 64, hit: 5, dmg: '1d10+3', dt: 'piercing', proj: 'arrow' }], call: { kinds: ['vaelguard', 'vaelguard', 'vaelbow'], every: 3, n: 2, max: 4, w: 'Second rank!', say: 'The Marshal raises a hand. More of the Vael step up, in time.' }, half: { n: 'No more manners', multi: 1, say: 'The Marshal takes off her helmet and drops it. She has stopped fighting by the book.' }, trait: 'Hard to hit and never alone: her ranks fill up again every third round. At half health she strikes three times a turn.' },
    fiend: { name: 'Azhurrak', hp: 118, ac: 16, spd: 7, init: 2, pp: 15, xp: 2900, king: 1, big: 1, imm: ['fire', 'poison'], mod: { str: 5, dex: 1, con: 4, int: 3, wis: 2, cha: 5 }, sv: { dex: 4, con: 7, wis: 5 }, atk: [{ n: 'Claws', melee: 1, hit: 7, dmg: '1d10+4', dt: 'slashing', extra: '1d6', xdt: 'fire', multi: 2 }, { n: 'Cinder', range: 12, long: 24, hit: 6, dmg: '2d8+2', dt: 'fire', proj: 'fire' }], breath: { dc: 14, dmg: '5d6', dt: 'fire' }, call: { kinds: ['cultist', 'cultist', 'magmin'], every: 3, n: 2, max: 4, w: 'Come and see', say: 'Those who called it come to look at what they called.' }, half: { n: 'The door widens', breath: 1, say: 'Azhurrak unfolds a little more. There was a good deal more to unfold.' }, trait: 'Fire and claws, and a cone of flame that recharges on a 5 or 6. Its worshippers keep arriving.' }
  });
  for (const k of ['crownbow', 'vaelguard', 'vaelbow', 'vaelknight', 'cultist', 'acolyte', 'king', 'marshal']) FOES[k].type = 'man'; for (const k of ['guest', 'fiend']) FOES[k].type = 'fiend'; for (const k of ['vaelguard', 'vaelknight']) FOES[k].metal = 1;
  // Each great foe as the plague would leave them. The Hollow King was dead already.
  for (const B of BIG) if (B.kind !== 'hollow') { const F = FOES[B.kind]; FOES['risen_' + B.kind] = { ...F, name: B.name + ', risen', ac: F.ac - 1, spd: F.spd - 1, undead: 1, type: 'undead', imm: [...new Set([...(F.imm || []), 'poison'])], call: { kinds: ['zombie', 'zombie', 'ghoul'], every: 3, n: 2, max: 4, w: 'The sick get up', say: 'Something shuffles in from behind you. It has come to stand with the others.' }, half: { ...F.half, say: `${B.name} should be dead by now, and was, and carries on.` }, trait: 'Dead of the grey sleep, and up again. A little slower and easier to hit, but the sick come when they are wanted. Radiant light and turning work.' }; }
  for (const k in FOES) R.FM[k] ??= R.might(FOES[k]);
  const CROWN = ['guard', 'guard', 'crownbow', 'thug', 'knight'], VAEL = ['vaelguard', 'vaelguard', 'vaelbow', 'thug', 'vaelknight'], SICK = ['zombie', 'zombie', 'skeleton', 'ghoul'], CULT = ['cultist', 'cultist', 'acolyte', 'cultist'], MEN = ['bandit', 'bandit', 'banditbow', 'thug'];
  Object.assign(V.HOSTS, {
    crown: { n: 'Soldiers of Harrow', world: 1, pool: CROWN, lead: ['guard', 'thug', 'knight'], face: ['guard', 'crownbow', 'knight'] }, vael: { n: 'Soldiers of the Vael', world: 1, pool: VAEL, lead: ['vaelguard', 'thug', 'vaelknight'], face: ['vaelguard', 'vaelbow', 'vaelknight'] },
    sick: { n: 'The grey dead', world: 1, pool: SICK, lead: ['zombie', 'ghoul', 'ghoul'], face: ['zombie', 'ghoul', 'zombie'] }, cult: { n: 'Candle-bearers', world: 1, pool: CULT, lead: ['cultist', 'acolyte'], face: ['cultist', 'acolyte', 'cultist'] }
  });
  const SIDE = { crown: { n: 'Harrow', of: 'the king of Harrow', man: 'guard', lord: 'knight', foe: 'vael' }, vael: { n: 'the Vael', of: 'Marshal Kray', man: 'vaelguard', lord: 'vaelknight', foe: 'crown' } };

  // ---------- the events ----------
  // sign: the scene that shows it is true. mid: scenes once it is in the open. quest: where it is decided. rise: what is said as it moves on.
  const EV = {
    war: {
      n: 'The war for Harrow', icon: 'war', face: 'vaelknight', sign: 'war_sign', mid: ['war_patrol', 'war_clash'], quest: 'war_siege', spot: 'Harrowgate', art: 'siege',
      st: ['', 'Soldiers of the Vael have been seen where they have no business to be.', 'Harrow and the Vael are at war. Patrols of both sides are on the roads.', 'The Vael have surrounded Harrowgate, with the king inside.'],
      rise: ['', '', ['War', 'All morning there has been a sound like furniture being moved, a long way off. It is drums. The Vael have crossed the border, King Osmund of Harrow has called up everyone with a spear, and both sides are on the roads you meant to use.\n\nTheir patrols are marked on your map.'], ['The siege of Harrowgate', 'A rider goes past without stopping and shouts it over a shoulder. The Vael have closed the roads round Harrowgate, and the king is still in his castle. Neither side can end this without that gate.\n\nHarrowgate is marked on your map. You can go there, or let them settle it without you.']],
      cold: ['The war that was not', 'Word comes down the road, and it is oddly quiet. The Vael have marched home. Somebody lost a map, or somebody lost their nerve. The border is where it was, and so is everyone who would have died on it.'],
      rum: [p => `The Vael are over the border. My cousin saw their scouts near ${p}, drawing pictures of the bridges.`, p => `There are soldiers camped by ${p} who are not our soldiers. They pay for their eggs, which is how you know they mean to stay.`, p => `There is going to be a war. They have started counting horses, and the first of it will come past ${p}.`]
    },
    plague: {
      n: 'The grey sleep', icon: 'plague', face: 'zombie', sign: 'pl_sign', mid: ['pl_road', 'pl_cart'], quest: 'pl_heart', spot: 'The abbey cellar', art: 'heart',
      st: ['', 'People have fallen asleep and got up wrong.', 'The grey sleep is spreading. The dead of three villages are walking the roads.', 'The sickness comes from one place, an abbey cellar, and somebody is still working there.'],
      rise: ['', '', ['The grey sleep', 'There is a cross in chalk on the milestone, and another on the next. People go to bed with a cough and get up three days later without their manners, or their pulse. Whole villages have come out to walk.\n\nWhere they have been seen is marked on your map.'], ['Where it comes from', 'A nun with a cart full of children stops long enough to tell you. It started under her abbey. One of the brothers is still down there with his kettles, and every night there is a light, and every morning there are more of them.\n\nThe abbey is marked on your map. You can put an end to it, or outrun it.']],
      cold: ['Only a cough after all', 'At the next milestone somebody has washed the chalk off. The sick have stayed in their beds, and then in their graves, as people should. Nobody can say why it stopped. Nobody wants to ask too loudly.'],
      rum: [p => `Nobody has come out of the mill by ${p} for nine days. But somebody is walking about in there.`, p => `They buried a man near ${p} on Monday. On Thursday he came home and would not wipe his feet.`, p => `Do not drink the water at ${p}. People drink it and lie down, and it is the getting up again I do not care for.`]
    },
    rite: {
      n: 'The ninth candle', icon: 'rite', face: 'acolyte', sign: 'rt_sign', mid: ['rt_march', 'rt_deal'], quest: 'rt_circle', spot: 'The ring on the hill', art: 'circle',
      st: ['', 'Somebody has been lighting candles in the wrong sort of circle.', 'The candle-bearers are walking the roads, and they are collecting for something.', 'The candle-bearers have gathered at a ring of stones to call up the thing they have been feeding.'],
      rise: ['', '', ['The candle-bearers', 'You begin to see wax on things. Gateposts, a dead tree, the nose of somebody\'s cow. People in grey hoods are walking from village to village in single file, asking politely for a lock of hair, or a name, or the dog.\n\nWhere they have been seen is marked on your map.'], ['The ninth candle', 'Tonight the sky is the wrong colour over one hill, and all the dogs in the valley are facing it. The candle-bearers have eight of their nine flames. Whatever they are calling has started to call back.\n\nThe ring is marked on your map. You can go and spoil it, or you can hope that they are bad at this.']],
      cold: ['Out like a candle', 'You find a row of grey hoods folded on a wall, with a note that says SORRY. The candle-bearers have gone home. Somebody spoiled the wax, or somebody\'s mother found out.'],
      rum: [p => `People in hoods have been carrying candles up to ${p}. In daylight. I ask you, who needs a candle in daylight?`, p => `They are calling something up at ${p}. The baker's boy heard them practising the name, and he has not been able to say anything else since.`, p => `Three goats have gone missing near ${p}, and somebody left payment for them. In teeth.`]
    }
  }, EVS = Object.keys(EV), pickEv = (J, not) => rnd(EVS.filter(e => e !== not && !(e === 'mind' && bigOf(J).deep))), bigOf = J => BIG.find(b => b.id === J.run.big); // on the way to the hive its own people are no news

  // event: the chance that an adventure has a world event at all. way: the chance of a meeting on each stretch between two stops; wild: what an open event adds to it.
  const ODDS = { event: .3, way: .07, wild: .04 };

  // ---------- the state ----------
  const seed = (w, ev) => Object.assign(w, { ev, st: 1, heat: Math.random() * .8, foil: 0, end: null, by: 0, place: null });
  function state(J) { const u = J.run; if (!u) return null; if (!u.w) u.w = seed({ v: 1, known: 0, fav: { crown: 0, vael: 0 }, side: null, words: 0, taker: null, aid: null, R: [], seen: [], log: [], tell: [] }, null); if (!u.w.ev && u.w.st) { if (chance(ODDS.event)) u.w.ev = pickEv(J); else u.w.st = 0; } return u.w; } // most runs have no event: ev null and st 0, a quiet world where every rumour is false
  const live = w => w.st > 0 && w.st < 4 && !w.end, node = (J, id) => J.run.map.find(n => n.id === id);
  const note = (J, t) => { const w = state(J); w.log.push({ d: J.run.path.length, t }); };
  const tell = (J, [h, t], k) => state(J).tell.push({ h, t: typeof t === 'function' ? t(BIG.find(b => b.id === J.run.big)) : t, k });
  // Every stop the party can still get to.
  function ahead(J) { const u = J.run, S = new Set(), L = u.at == null ? u.map.filter(n => n.r === 0).map(n => n.id) : [...node(J, u.at).to]; while (L.length) { const i = L.pop(); if (!S.has(i)) { S.add(i); L.push(...node(J, i).to); } } return S; }

  // ---------- what it does to the map ----------
  const NAMES = { crown: ['Harrow picket', 'The king\'s toll', 'A Harrow camp'], vael: ['Vael picket', 'The black tents', 'A Vael outpost'], war_clash: ['Smoke over the ford', 'Two flags'], pl_road: ['The barricade', 'A chalked gate'], pl_cart: ['The bell and the cart'], rt_march: ['Lights in single file'], rt_deal: ['The man with no shadow'] };
  function claim(n, e, who, host, name, o) { n.o ||= { host: n.host, name: n.name }; n.w = { e, who: who || null, ...o }; n.host = host; n.name = name; }
  function free(n) { if (!n.o) return; n.name = n.o.name; if (n.o.host) n.host = n.o.host; else delete n.host; delete n.o; delete n.w; }
  function spread(J) {
    const w = state(J), S = ahead(J), L = J.run.map.filter(n => S.has(n.id) && !n.w && n.r < 9 && n.rum == null && !n.last && ['fight', 'event'].includes(n.t)).map(n => [Math.random() + n.r * .06, n]).sort((a, b) => a[0] - b[0]).slice(0, 7).map(x => x[1]), M = EV[w.ev].marks || { war: [['war_patrol', 'vael'], ['war_patrol', 'crown'], ['war_clash', null]], plague: [['pl_road', null], ['pl_cart', null]], rite: [['rt_march', null], ['rt_deal', null]] }[w.ev]; let i = Math.random() * M.length | 0;
    for (const n of L) { const [e, who] = M[i++ % M.length]; claim(n, e, who, EV[w.ev].host || { war: who || rnd(['crown', 'vael']), plague: 'sick', rite: 'cult' }[w.ev], rnd(NAMES[who || e])); }
  }
  // The place where it is decided: a stop some way on that several roads lead to.
  function settleOn(J) {
    if (EV[state(J).ev].settle) { const id = EV[state(J).ev].settle(J); state(J).place = id; return id != null; } // some choose their own place
    const w = state(J), S = ahead(J), at = J.run.at == null ? -1 : node(J, J.run.at).r, L = J.run.map.filter(n => S.has(n.id) && n.r > at + 1 && n.r < 9 && ['fight', 'event', 'hard', 'raid'].includes(n.t)); if (!L.length) return false;
    const score = n => J.run.map.filter(m => S.has(m.id) && m.to.includes(n.id)).length * .5 - Math.abs(n.r - Math.max(7, at + 2)) * .7 - (n.t === 'raid' ? 1.5 : 0) + Math.random(), n = L.map(n => [score(n), n]).sort((a, b) => b[0] - a[0])[0][1];
    if (n.rum != null) { const r = w.R.find(r => r.id === n.rum); if (r) r.st = 'past'; delete n.rum; } claim(n, EV[w.ev].quest, null, { war: 'vael', plague: 'sick', rite: 'cult' }[w.ev], EV[w.ev].spot, { quest: 1, art: EV[w.ev].art }); w.place = n.id; return true;
  }

  // ---------- how it unfolds ----------
  // Called once as the party leaves each stop, whatever they did there.
  function tick(J) {
    const u = J.run, w = state(J); if (u.over || u.tick === u.path.length) return; u.tick = u.path.length; const S = ahead(J); for (const r of w.R) if (r.st === 'heard' && !S.has(r.at)) { r.st = 'past'; const n = node(J, r.at); if (n.rum === r.id) delete n.rum; } if (!live(w)) return;
    w.heat += .85 + Math.random() * .5;
    if (w.st === 1 && w.heat >= 2.2) { if (chance(.16 + .3 * Math.max(0, w.foil))) return cool(J); w.st = 2; w.known = 1; spread(J); note(J, EV[w.ev].st[2]); tell(J, EV[w.ev].rise[2], EV[w.ev].face); }
    else if (w.st === 2 && w.heat >= 4.4) { if (w.foil > 1 && chance(.2 * w.foil)) return cool(J); w.st = 3; if (!settleOn(J)) return fate(J); note(J, EV[w.ev].st[3]); tell(J, EV[w.ev].rise[3], EV[w.ev].face); }
    else if (w.st === 3 && !S.has(w.place)) fate(J);
  }
  const quiet = J => { for (const n of J.run.map) if (n.w && !J.run.path.includes(n.id)) free(n); };
  // It comes to nothing. If the road is still long, something else may stir.
  function cool(J) { const w = state(J); w.end = 'cold'; w.st = 4; quiet(J); if (w.known) { note(J, 'It came to nothing.'); tell(J, EV[w.ev].cold, null); } if (V.node(J) && V.node(J).r <= 3 && !w.again) { const ev = pickEv(J, w.ev); w.again = 1; w.known = 0; seed(w, ev); } }
  // Nobody came. The dice decide, leaning the way the player has pushed.
  function fate(J) { const w = state(J), F = EV[w.ev].fate; if (F) return finish(J, chance(F.p(w)) ? F.good : F.bad, 0); const p = { war: .5 + .13 * (w.fav.crown - w.fav.vael), plague: .3 + .14 * w.foil, rite: .3 + .14 * w.foil }[w.ev]; finish(J, chance(p) ? { war: 'crown', plague: 'cured', rite: 'stopped' }[w.ev] : { war: 'vael', plague: 'spread', rite: 'come' }[w.ev], 0); }
  const END = {
    crown: { ok: 1, t: ['The siege is broken', b => `Harrowgate has held. The Vael are going home by the long road, with a good deal less luggage. King Osmund has ridden round the walls twice, to show everybody that he can.`], log: 'Harrow held, and the Vael went home.' },
    vael: { t: ['Harrowgate has fallen', b => `There is a black flag over Harrowgate. It is very neat. By evening the Vael have mended the road, hung the tax collector and posted a list of rules.`], log: 'Harrowgate fell to the Vael.' },
    cured: { ok: 1, t: ['The sleepers lie down', b => `All along the road the dead have stopped where they were, and lain down, some of them quite tidily. The coughs are only coughs. People are washing the chalk off their doors.`], log: 'The grey sleep is over.' },
    spread: { t: ['The grey country', b => `The light under the abbey has gone out, because nobody is left to tend it. They have all come upstairs. There is not a chimney smoking between here and the hills.`], log: 'The grey sleep got loose.' },
    stopped: { ok: 1, t: ['Eight candles', b => `The sky over the hill has gone back to being sky. The dogs have lain down. Whatever was leaning on the other side of the door has gone to lean on somebody else's.`], log: 'The ninth candle was never lit.' },
    come: { t: ['It has arrived', b => `At midnight every flame in the valley stands up straight. Then something lets out a breath that it has been holding for nine hundred years. It thanks the candle-bearers for their trouble. There is not much of them left to thank.`], log: 'Something came through.' },
    bargain: { t: ['An understanding', b => `It has come through, but only some of it, and only as a favour. It walks behind you at a polite distance. The grass does not get up again where it has trodden.`], log: 'You made a bargain with it.' }
  };
  // How it ended, and what that means at the lair. by: 1 when the player had a hand in it.
  function finish(J, how, by) {
    const w = state(J), b = BIG.find(b => b.id === J.run.big), n = b.name, X = END[how]; w.st = 4; w.end = how; w.by = by; w.known = 1; if (how !== 'spread' && how !== 'come') quiet(J); let more = '';
    const aid = (o, t) => { w.aid = { ...o, t }; more = t; }, swap = (k, t) => b.deep ? aid({ few: .7 }, `Then it went looking for more, and found ${b.place}. Nothing that went in there came out again, but it took some of ${b.name.replace(/^The /, 'the ')}'s people with it.`) : (w.taker = k, more = t);
    if (X.then) X.then({ J, w, b, by, aid });
    if (how === 'crown') by ? aid({ ally: ['knight', 'Ser Maud'], few: .7 }, `Ser Maud of the king's guard has gone ahead to ${b.place}. She will fight beside you there.`) : aid({ few: .6 }, `The king's riders have been to ${b.place} since, and thinned out the guard there.`);
    if (how === 'vael') { if (w.side === 'vael' || by && w.fav.vael > 0) aid({ ally: ['vaelknight', 'Captain Roake'], few: .7 }, `The Marshal pays her debts. Captain Roake is waiting for you at ${b.place}, and will fight beside you.`); else if (chance(.8)) swap('marshal', `They did not stop there. The Vael have marched on ${b.place}, and ${n} is dead. Marshal Ysolt Kray holds it now. She is the one you will have to face.`); else aid({ weak: .75 }, `Then they marched on ${b.place}, and lost. But ${n} was badly hurt in the winning.`); }
    if (how === 'cured') by ? aid({ ally: ['guard', 'The miller\'s son'], bless: 1, few: .8 }, `The people you saved have not forgotten it. The miller's son is coming to ${b.place} with you, and every village on the way has lit a lamp for your luck.`) : aid({ few: .7 }, `Half of those who served ${n} caught it before it stopped.`);
    if (how === 'spread') { if (b.deep) swap(); else if (b.kind === 'hollow') { w.taker = 'host'; more = `${n} has always been fond of the dead, and now he has several thousand. ${cap(b.place)} will be well attended.`; } else swap('risen', `It has reached ${b.place} as well. ${n} went to bed with a cough. ${n} has got up.`); }
    if (how === 'stopped') by ? aid({ bless: 1, weak: .85 }, `${n} had been counting on that door. Something has gone out of ${n} since it shut, and something has come into you.`) : aid({ weak: .9 }, `${n} had been counting on that door, and has slept badly since.`);
    if (how === 'come') swap('fiend', `Then it goes to look for somewhere to live. ${n} was at home at ${b.place}, and is not any more. Azhurrak is. That is what you will have to face.`);
    if (how === 'bargain') aid({ ally: ['guest', 'What was promised'] }, `It has given its word to fight beside you at ${b.place}. It did not say what happens after.`);
    note(J, X.log); if (more) note(J, more); tell(J, [X.t[0], X.t[1](b) + (more ? '\n\n' + more : '')], w.taker === 'host' ? b.kind : kindOf(b, w.taker) || (w.aid && w.aid.ally ? w.aid.ally[0] : null)); return more;
  }

  // ---------- who waits at the end ----------
  const kindOf = (b, t) => t === 'marshal' || t === 'fiend' ? t : t === 'risen' ? 'risen_' + b.kind : null;
  // The great foe as things stand now. Everything about the lair itself stays as it was, and so does the prize.
  function boss(J, b) {
    const w = J.run.w, t = w && w.taker; if (!t) return w && w.ev && live(w) && w.st === 3 && EV[w.ev].guard ? EV[w.ev].guard(b) : b;
    if (t === 'marshal') return { ...b, was: b.name, kind: t, name: 'Marshal Ysolt Kray', title: 'Who came for Harrow, and stayed', hosts: ['vael', ...b.hosts], how: FOES.marshal.trait, t: `${b.name} held this place for years. The Marshal needed an afternoon.`, won: 'The Vael fold their black tents in an hour and go home in step. They leave the road better than they found it, which annoys everyone.' };
    if (t === 'fiend') return { ...b, was: b.name, kind: t, name: 'Azhurrak', title: 'The guest at the ninth door', hosts: ['cult', ...b.hosts], how: FOES.fiend.trait, t: 'It was invited. It would like you to remember that.', won: 'It folds up, smaller and smaller, until there is only a scorched place and one candle, still lit. Somebody has the sense to blow it out.' };
    if (t === 'host') return { ...b, title: 'King of the grey country', hosts: ['sick', ...b.hosts], how: b.how + ' The grey sleep has given him a much larger court.' };
    return { ...b, was: b.name, kind: 'risen_' + b.kind, name: FOES['risen_' + b.kind].name, title: 'Who went to bed with a cough', hosts: ['sick', ...b.hosts], how: FOES['risen_' + b.kind].trait, won: `${b.name} lies down, and this time stays down. One by one, along the road, the others do the same.` };
  }
  // What the event adds to the last battle.
  function arm(J, M) { const w = J.run.w, a = w && w.aid; if (w && w.taker === 'host') M.tough *= 1.1; if (!a) return; if (a.ally) M.allies = [...(M.allies || []), { kind: a.ally[0], name: a.ally[1], tough: a.ally[0] === 'guard' ? 2.4 : .8 }]; if (a.bless) M.bless = 1; if (a.weak) M.tough *= a.weak; }
  const few = J => { const w = J.run.w; return w && (w.aid && w.aid.few || w.ev && live(w) && w.st === 3 && EV[w.ev].few) || 1; };
  // The one at the event's own place has been beaten in battle.
  const fell = (J, how = EV[state(J).ev].fate.good) => { if (live(state(J))) finish(J, how, 1); };

  // ---------- rumours ----------
  // {id, ev, at: the stop it is about, t: the words, from: who said it, truth, st: heard, true, false, cold (it was true once) or past (never looked into)}
  const fresh = w => [...(w.st === 1 ? [EV[w.ev].sign] : [EV[w.ev].sign, ...EV[w.ev].mid])].filter(e => !w.seen.includes(e));
  const spots = J => { const S = ahead(J), at = J.run.at == null ? -1 : node(J, J.run.at).r; return J.run.map.filter(n => S.has(n.id) && n.r <= at + 4 && n.r > 0 && n.r < 9 && !n.w && n.rum == null && ['fight', 'event'].includes(n.t)); };
  const canHear = J => { const w = state(J); return w.R.filter(r => r.st === 'heard').length < 2 && spots(J).length > 0; };
  const SPOTS = ['The leaning milestone', 'The burnt oak', 'The old toll post', 'The empty chapel', 'The dry well', 'The hanging elm', 'The stone table', 'The lost gate'];
  function hear(J, from) {
    if (!canHear(J)) return null; const w = state(J), L = spots(J), said = w.R.map(r => r.ev + r.i), can = live(w) && w.st < 3 && fresh(w).length > 0 && !w.R.some(r => r.st === 'heard' && r.truth), truth = can && chance(.6), lies = EVS.filter(e => e !== w.ev && !w.R.some(r => r.ev === e && r.st === 'false')), ev = truth ? w.ev : rnd(lies); if (!ev) return null;
    const near = L.map(n => [n.r + Math.random() * 1.5, n]).sort((a, b) => a[0] - b[0])[0][1]; if (near.name === 'Something on the road') { const had = J.run.map.map(n => n.name); near.name = rnd(SPOTS.filter(x => !had.includes(x))) || near.name; } // people name a place, so it gets one
    const X = EV[ev].rum, I = X.map((_, i) => i).filter(i => !said.includes(ev + i)), i = I.length ? rnd(I) : 0, r = { id: w.R.length + 1, ev, i, at: near.id, from, t: X[i](the(near.name)), truth: truth ? 1 : 0, st: 'heard', d: J.run.path.length }; w.R.push(r); near.rum = r.id; return r;
  }
  // What they say when it is overheard from a foe. The dead and the beasts say nothing.
  const talks = h => ['war', 'men', 'order', 'brood', 'crown', 'vael', 'cult'].includes(h);

  // ---------- which scene plays at a stop ----------
  // Asked on arrival, before anything else there. then: what is left to do at the stop afterwards.
  function scene(J, n) {
    const w = state(J), once = e => { if (!w.seen.includes(e)) w.seen.push(e); return e; }, r = n.rum != null && w.R.find(r => r.id === n.rum); delete n.rum;
    if (r && r.st === 'heard') {
      if (!r.truth) { r.st = 'false'; return { e: 'lie_' + r.ev, then: n.t === 'fight' ? 'fight' : null }; }
      const e = live(w) && w.ev === r.ev && w.st < 3 && fresh(w)[0]; if (!e) { r.st = 'cold'; return { e: 'cold_' + r.ev, then: n.t === 'fight' && !n.w ? 'fight' : null }; }
      r.st = 'true'; if (!w.known) { w.known = 1; note(J, EV[w.ev].st[1]); } return { e: once(e), who: rnd(['crown', 'vael']) };
    }
    if (n.w) {
      const { e, who, quest } = n.w; if (quest) return { e: once(e), then: n.last ? n.t : null }; if (who && who === w.side) return { e: 'war_friends', who };
      const k = who ? e + '_' + who : e; if (w.seen.includes(k) || !live(w) && w.end !== 'spread' && w.end !== 'come') return null; once(k); return { e, who };
    }
    if (n.t === 'event' && live(w) && w.st < 3 && chance(.3)) { const e = fresh(w)[0]; if (e) { if (!w.known) { w.known = 1; note(J, EV[w.ev].st[1]); } return { e: once(e), who: rnd(['crown', 'vael']) }; } }
    return null;
  }
  function wayside(J, to) {
    const w = state(J), u = J.run, on = live(w) && w.st > 1 || w.end === 'spread'; if (u.at == null || !chance(ODDS.way + (on ? ODDS.wild : 0))) return false; const st = V.state(J), low = J.party.reduce((s, k) => s + st[k].hp / st[k].max, 0) / J.party.length < .45;
    let e = null, who = null; if (live(w) && w.st < 3 && chance(.4)) { e = fresh(w)[0] || null; if (!e && w.ev === 'war' && w.st > 1) { who = rnd(['crown', 'vael']); e = w.side === who ? 'war_friends' : 'war_patrol'; } }
    if (e && low && E[e].battle) e = null; if (!e) e = rnd(Object.keys(E).filter(k => E[k].way && !w.seen.includes(k) && !(low && E[k].battle))); if (!e) return false; if (e !== 'war_friends') w.seen.push(e); if (w.ev && (EV[w.ev].sign === e || E[e].world)) { if (!w.known) note(J, EV[w.ev].st[1]); w.known = 1; }
    u.bound = to; R.begin(J, e, { who, way: 1 }); return true;
  }

  // ---------- what a scene can ask and do ----------
  function lend(c, J, say) {
    const w = state(J), o = J.road.on || {}, b = V.big(J), xp = c.xp, full = o.e && E[o.e].world && !o.way ? 2.2 : 1; // a scene that takes the place of a battle at a stop pays about as much
    return Object.assign(c, {
      xp(k) { xp.call(c, k * full); },
      w, k: o.host || 'crown', o: SIDE[o.host || 'crown'].foe, boss: b.name, S: SIDE, open: live(w) && w.st > 1,
      fav(k, n) { w.fav[k] += n; say(n > 0 ? `${cap(SIDE[k].n)} will remember this kindly` : `${cap(SIDE[k].n)} will remember this`); }, join(k) { w.side = k; w.fav[k] += 2; w.fav[SIDE[k].foe]--; note(J, `You have taken the side of ${SIDE[k].n}.`); say(`You are with ${SIDE[k].n} now`); },
      foil(n) { w.foil += n; w.heat -= .7 * n; }, stoke(n = 1) { w.foil -= n; w.heat += .7 * n; }, words() { w.words = 1; note(J, 'You know the words the candle-bearers use.'); say('You know their words now'); }, done(how) { if (live(w)) { const t = finish(J, how, 1); if (t) say(t); } },
      rumour() { const r = hear(J, 'letter'); if (r) say('A rumour, marked on your map'); return r; }
    });
  }

  // ---------- the scenes ----------
  // As in road.js. world: belongs to an event. way: a chance meeting between stops. Neither is ever drawn from the common pot.
  const beat = (t, go) => ({ in: c => { if (go) go(c); }, t: c => `${t} It costs you your pride and a fifth of your purse.` }), LV = c => c.lv > 3;
  const S = {
    // ---- the war ----
    war_sign: {
      n: 'Three people drawing a bridge', at: 'ford', world: 1, battle: 1, cast: [['vaelbow', 5, 4], ['vaelguard', 4, 6], ['vaelguard', 6, 6]],
      s: {
        start: { t: c => `Three people in dark cloaks are sitting on the bank with a drawing board. They are drawing the crossing, and they are very good. One of them has written numbers beside it. How deep. How wide. How many abreast.\n\n"Landscape," says the one with the pencil, when she sees you looking.`, ch: [
          { t: 'Take the drawings off them', fight: 'maps' }, { t: '"What are the numbers for?"', sk: 'insight', dc: 12, go: 'truth', no: 'art' }, { t: 'Show them a better crossing', go: 'sold', do: c => { c.gold(30 + c.lv * 15); c.stoke(1); c.fav('vael', 1); } }] },
        truth: { in: c => { c.xp(.08); }, t: c => `She looks at ${c.who} for a while, and puts the pencil down.\n\n"There will be forty thousand of us," she says. "I am trying to make it quick. Quick is kinder." She does not sound as if she has quite convinced herself.`, ch: [{ t: '"Go home. Say that the river was too deep"', sk: 'persuasion', dc: 13, go: 'home', no: 'staff' }, { t: 'Send word to the king of Harrow', go: 'warned', do: c => { c.foil(1); c.fav('crown', 1); } }, { t: 'Leave her to her work', go: 'left' }] },
        home: { in: c => { c.xp(.08); c.foil(2); }, t: c => `She takes the sheet, wets her thumb, and smudges a four into a nine.\n\n"Too deep," she agrees. "What a pity." The three of them pack up, and she gives ${c.who} the pencil.` },
        staff: { t: c => `"Somebody will draw it," she says. "If it is not me it will be somebody who draws it badly, and then more people drown." She picks the pencil up again.` },
        warned: { t: c => `You find a boy with a fast pony and a slow understanding, and make him say it back three times. By nightfall somebody at Harrowgate will know. What they do with it is up to them.` },
        left: { t: c => `When you look back she has turned to a clean page. She is drawing you, from behind, walking away. It is an excellent likeness.` },
        art: { t: c => `"Perspective," she says, and explains perspective to ${c.who} for a quarter of an hour. It is very interesting. It is only much later that anybody wonders why a painter would bring a spear.` },
        sold: { t: c => `She walks it with you, up to the knees, and thanks you, and pays what it is worth. That turns out to be a great deal. You try not to do the sum: so much for each man who will walk across.` },
        won: { in: c => { c.xp(.15); c.foil(2); c.fav('crown', 1); c.gold(20 + c.lv * 10); }, t: c => `There are nineteen drawings in the case. Bridges, wells, a gate with an arrow pointing at the hinge. At the bottom of the last one is a stamp: a black tower, for the Vael.\n\nThey make a cheerful fire.` },
        beaten: beat('They tie you up with very good knots, and finish the drawing before they go.', c => c.stoke(1))
      }, fights: { maps: { goal: { type: 'all' }, foes: { pool: VAEL, r: .95 }, place: 'ahead', won: 'won' } }
    },
    war_patrol: {
      n: 'Somebody else\'s road', at: 'track', world: 1, battle: 1, cast: c => [[SIDE[c.k].man, 5, 4], [SIDE[c.k].man, 5, 6], [SIDE[c.k].lord, 4, 5]],
      s: {
        start: { t: c => c.w.side ? `${c.k === 'crown' ? 'Soldiers of Harrow' : 'Soldiers of the Vael'} have the road. The officer looks at your faces, and then at a sheet of paper, and then at your faces.\n\n"Well," she says. "There cannot be two lots who look like that."` : c.k === 'crown' ? `A dozen men of Harrow have the road. Half of them were farmers last week, and hold their spears like rakes. The officer has clearly slept in his armour.\n\n"King's road," he says. "King's war. So whose are you?"` : `The Vael have put a barrier across the road, painted it, and hung a lamp on it. Behind it stands a row of spears, all at the same angle.\n\n"Name, trade and allegiance," says the officer. "Take your time over the last one."`, ch: [
          { t: c => `"We are with ${SIDE[c.k].n}." Mean it`, if: c => !c.w.side, go: 'sworn', do: c => c.join(c.k) }, { t: '"Only travellers. We are nobody\'s"', if: c => !c.w.side, sk: 'persuasion', dc: 13, go: 'pass', nofight: 'fight' }, { t: 'Pay for a pass', if: c => !c.w.side, gold: c => c.fee, go: 'paid' },
          { t: 'Change sides, here and now', if: c => c.w.side && c.w.side !== c.k, sk: 'persuasion', dc: 15, go: 'turned', nofight: 'fight' }, { t: 'Back away, and go round in the dark', sk: 'stealth', dc: 13, go: 'round', nofight: 'fight' }, { t: 'Fight your way through', fight: 'fight' }] },
        sworn: { t: c => c.k === 'crown' ? `He makes you say it with a hand on his shield, because he has mislaid the book. Then he shares out what they have, which is one sausage.\n\n"If you see the Vael," he says, "you will know them. They will be the ones who had breakfast."` : `The officer writes it down, blots it, and gives you a strip of black cloth each. It is good cloth.\n\n"Wear it on the left," she says. "Our crossbows look at the left." The barrier goes up without a squeak.` },
        pass: { in: c => c.xp(.07), t: c => `${c.who} talks about the price of turnips until the officer's eyes go flat. It is hard to suspect somebody of being a spy when they so plainly want to go on about turnips.\n\n"Move along," says the officer. "Please."` },
        paid: { t: c => `You get a slip of paper with a stamp on it. It says that you are three barrels of herring. Nobody down the road will read it either.` },
        turned: { in: c => { c.join(c.k); c.xp(.06); }, t: c => `There is a long silence. Then the officer laughs, just once.\n\n"We were short of people with no principles," she says. "They get so much done." You put the old badge in a ditch and try not to look at it.` },
        round: { in: c => c.xp(.07), t: c => `You lie in a turnip field until the moon goes in. They are singing at the fire. It is the same song the other side sings, with different names in it.` },
        won: { in: c => { c.xp(.15); c.gold(25 + c.lv * 15); c.fav(c.o, 1); c.w.fav[c.k]--; }, t: c => `The ones who can still run have run. The road is yours, whoever's war it is. In the officer's pocket there is a letter that begins "Dear Mother, it is very quiet here."` },
        beaten: beat('They take your weapons, count them, and give them back a mile down the road with a warning.')
      }, fights: { fight: { goal: { type: 'all' }, foes: c => ({ pool: c.k === 'crown' ? CROWN : VAEL, r: 1.05 }), place: 'ahead', won: 'won' } }
    },
    war_clash: {
      n: 'Two flags and one ford', at: 'ford', world: 1, battle: 1, cast: [['vaelguard', 4, 4], ['vaelknight', 3, 5], ['guard', 7, 6], ['crownbow', 8, 4]],
      s: {
        start: { t: c => `There is a battle in your way. It is not a large one. Harrow has one bank and the Vael have the other, and the water between them is the wrong colour.\n\nBoth captains see you at the same moment. Both of them point at the other one, and look hopeful.`, ch: [
          { t: 'Fight for Harrow', if: c => c.w.side !== 'vael', fight: 'crown' }, { t: 'Fight for the Vael', if: c => c.w.side !== 'crown', fight: 'vael' }, { t: 'Make them talk to each other', sk: 'persuasion', dc: 15, go: 'truce', no: 'both' }, { t: 'Wait until it is over', go: 'after', do: c => c.gold(25 + c.lv * 12) }] },
        truce: { in: c => { c.xp(.14); c.foil(2); }, t: c => `${c.who} walks into the middle of the river and refuses to leave it. It is hard to go on fighting round somebody who is asking you your name. By evening they have swapped their wounded back, and somebody has produced cards.\n\nIt will not stop the war. But both of these captains will write home tonight.` },
        both: { in: c => c.sore(c.J.road.on.who), t: c => `${c.who} walks into the middle of the river with both hands up, and is hit by an arrow from each side. The two captains are briefly united in embarrassment. You limp round by the bridge.` },
        after: { t: c => `It takes until noon. Then both sides go away, each quite sure that it has won. You walk across what they were fighting for. It is ankle deep. There are coins in it.` },
        crown: { in: c => { c.xp(.17); c.fav('crown', 2); }, t: c => `The Vael go back up their bank in good order, which is how they do everything. Harrow's captain wrings out his hat.\n\n"I would knight you," he says, "but I am only a captain. I can give you a drink, or Dobbin. Dobbin is the big one."`, ch: [{ t: 'Take Dobbin along', go: 'man', do: c => c.ally(LV(c) ? 'knight' : 'guard', 'Dobbin') }, { t: 'Take the drink, and what is in the pay box', go: 'pay', do: c => { c.gold(40 + c.lv * 20); c.pot(1); } }, { t: 'Swear for Harrow', if: c => !c.w.side, go: 'sworn', do: c => c.join('crown') }] },
        vael: { in: c => { c.xp(.17); c.fav('vael', 2); }, t: c => `Harrow breaks, and runs, and nobody chases them. The captain of the Vael is already having the bank measured.\n\n"That was untidy," she says to you, "but it was quick. What do we owe you?"`, ch: [{ t: '"One of your people"', go: 'man', do: c => c.ally(LV(c) ? 'vaelknight' : 'vaelguard', 'Corporal Senn') }, { t: '"Money"', go: 'pay', do: c => c.gold(55 + c.lv * 25) }, { t: 'Swear for the Vael', if: c => !c.w.side, go: 'sworn', do: c => c.join('vael') }] },
        man: { t: c => `You have somebody large walking behind you now, humming. For a while it is comforting. Then it is the same four notes.` }, pay: { t: c => `It is counted out on a drum. All the coins have the same king on them, whichever side they come from.` }, sworn: { t: c => `They find you badges, and a tune to go with them. From now on half the soldiers on the road will be pleased to see you, and the other half will be very pleased.` },
        beaten: beat('You wake among the ones who were left behind. Somebody has put a coat over you, and it is not one of yours.')
      }, fights: { crown: { goal: { type: 'all' }, allies: c => [{ kind: 'guard', name: 'Harrow spearman', tough: 1.3 + c.lv * .3 }, ...(c.n > 1 ? [{ kind: 'crownbow', name: 'Harrow archer' }] : [])], foes: { pool: VAEL, r: 1.35 }, place: 'ahead', won: 'crown' }, vael: { goal: { type: 'all' }, allies: c => [{ kind: 'vaelguard', name: 'Vael spearman', tough: 1.3 + c.lv * .3 }, ...(c.n > 1 ? [{ kind: 'vaelbow', name: 'Vael crossbow' }] : [])], foes: { pool: CROWN, r: 1.35 }, place: 'ahead', won: 'vael' } }
    },
    war_friends: {
      n: 'Friendly faces', at: 'camp', world: 1, cast: c => [[SIDE[c.k].man, 5, 4], [SIDE[c.k].man, 5, 7], [SIDE[c.k].lord, 4, 5]],
      s: {
        start: { t: c => `${c.k === 'crown' ? 'Soldiers of Harrow have the road' : 'The Vael have the road'}, and this time that is good news. They see your badge, and somebody moves over to make room at the fire.\n\n"You look dreadful," says the officer, with real warmth. "What do you need?"`, ch: [{ t: '"Bandages, and an hour\'s sleep"', go: 'rest', do: c => c.heal() }, { t: '"Something for the road"', go: 'pots', do: c => c.pot(2) }, { t: '"Another pair of hands"', go: 'hand', do: c => c.ally(LV(c) ? SIDE[c.k].lord : SIDE[c.k].man, rnd(['Private Moll', 'Long Edric', 'Sergeant Pike'])) }] },
        rest: { t: c => `They post a guard so that all of you can sleep at once. It is the first time in a week that nobody has had to listen.` }, pots: { t: c => `The surgeon counts them out as if they were her own teeth. "Do not be brave," she says. "It uses them up."` }, hand: { t: c => `There is some pushing at the back of the ranks, and then somebody falls out of the front of them, and says that they were just about to volunteer.` }
      }
    },
    war_siege: {
      n: 'Harrowgate', at: 'castle', plan: 0, world: 1, battle: 1, cast: [['vaelguard', 15, 5], ['vaelguard', 15, 11], ['vaelknight', 14, 8]],
      s: {
        start: { t: c => `Harrowgate is smaller than it looks on the coins. The black tents go all the way round it. There is a hole in the gate and the Vael are going in through it, in turn, like people boarding a ferry.\n\nUp on the wall an old man in a dented crown is throwing roof tiles at them. He is a fairly good shot.${c.w.side === 'vael' ? '\n\n"There you are," says a captain of the Vael, seeing your badge. "He will not come down. Would you mind?"' : ''}`, ch: [
          { t: 'Get to the king and stand with him', fight: 'save' }, { t: 'Help the Vael take the castle', fight: 'take' }, { t: 'Get him out through the drains', sk: 'stealth', dc: 14, go: 'drain', nofight: 'save' }, { t: 'Stay out of it', go: 'out' }] },
        saved: { in: c => { c.xp(.45); c.gold(80 + c.lv * 40); c.item(); c.fav('crown', 3); c.done('crown'); }, t: c => `The last of them go back out through the hole, more quickly than they came in. It becomes quiet enough to hear a tile slide off the roof.\n\n"Seventy-one," says King Osmund, sitting down on the step. "I was going to spend this year on roses." He takes a ring off, and has to use some spit to do it. "Here. The big knight is Maud. She will go with you. She has been wanting to hit somebody important."` },
        drain: { in: c => { c.xp(.35); c.gold(50 + c.lv * 30); c.fav('crown', 2); c.done('crown'); }, t: c => `The king of Harrow leaves his castle on his hands and knees, saying "excuse me" to the rats. By midnight he is standing on a hill with every farmer in the county behind him. It turns out that they will fight for a man who smells like that.\n\nThe Vael are surrounded by breakfast.` },
        fell: { in: c => { c.xp(.12); c.done('vael'); }, t: c => `You hold the yard. It is no use. The king is lying against the well with his crown in his lap, turned upside down, as if he had been going to pick fruit into it.\n\nOutside, the drums stop. The Vael take off their helmets. They do it properly, and that makes it worse.` },
        taken: { in: c => { c.xp(.45); c.gold(110 + c.lv * 55); c.item(); c.fav('vael', 3); c.done('vael'); }, t: c => `Ser Maud goes down on the stairs, and after that nobody else wants to stand on them. King Osmund comes out by himself. He gives you the crown, because you are nearest.\n\nMarshal Ysolt Kray has him put in a carriage with a blanket. "He grows roses," she says. "There are roses in the south." Then she looks at you. "I pay well, and once."` },
        out: { t: c => `You take the road that goes behind the hill. You cannot see anything from there. You can hear all of it.` },
        beaten: { in: c => c.done('vael'), t: c => `You come round in a ditch full of roof tiles. It is evening, and there is a black flag on the tower. Somebody has gone through your purse, and left a receipt.` }
      },
      fights: {
        save: { goal: { type: 'guard', n: 'King Osmund' }, allies: c => [{ kind: 'king', name: 'King Osmund', key: 1, tough: .8 + c.lv * .1 }, { kind: 'guard', name: 'Gate guard', tough: 1 + c.lv * .3 }], foes: { lead: ['vaelguard', 'thug', 'vaelknight'], pool: VAEL, r: 1.6 }, start: [[9, 8], [9, 7], [8, 7], [8, 9]], zone: [13, 18], won: 'saved', fail: 'fell' },
        take: { goal: { type: 'leader', n: 'Ser Maud' }, lead: 'Ser Maud', allies: c => [{ kind: 'vaelguard', name: 'Vael spearman', tough: 1.2 + c.lv * .3 }, { kind: 'vaelbow', name: 'Vael crossbow', tough: 1.3 }], foes: { lead: ['guard', 'thug', 'knight'], pool: CROWN, r: 1.6 }, start: [[13, 8], [13, 7], [14, 7], [14, 8]], zone: [2, 9], won: 'taken' }
      }
    },
    // ---- the plague ----
    pl_sign: {
      n: 'The mill that would not open', at: 'camp', world: 1, battle: 1, cast: [['maid', 7, 4], ['zombie', 4, 6]],
      s: {
        start: { t: c => `The miller's wife is standing in the yard with a pitchfork. Every shutter of the mill is nailed up, and all the nails are on the outside.\n\n"He had a cough," she says. "Then he had a sleep. He was cold for two days, and on the third he got up and asked what was for dinner. Only he did not use words." Something inside walks into a wall, and thinks about it, and walks into it again.`, ch: [
          { t: 'Go in and give him his rest', fight: 'mill' }, { t: 'Find out what made him ill', sk: 'medicine', dc: 13, go: 'well', no: 'bitten' }, { t: 'Burn the mill', go: 'burnt', do: c => { c.foil(1); c.f.mill = 'burnt'; } }, { t: 'Tell her to keep the nails in', go: 'left', do: c => c.stoke(1) }] },
        well: { in: c => { c.xp(.1); c.foil(2); c.f.mill = 'well'; }, t: c => `${c.who} smells the flour, and the beer, and at last the well. There is a taste of pennies in it, and grey silt at the bottom of the bucket. It comes down the stream from the old abbey.\n\nYou stop the well with stones and chalk a cross on it. It is the first useful thing that anybody has done about this.` },
        bitten: { in: c => c.sore(c.J.road.on.who), t: c => `${c.who} puts an eye to the crack in the door. The miller has had the same idea. It is a shallow bite, and ${c.who} washes it eleven times, and nobody says anything about it, very loudly.` },
        burnt: { t: c => `It goes up like a haystack. She watches until the wheel falls in.\n\n"He built that," she says. She does not say it to you.` },
        left: { t: c => `She nods, as if it was what she had expected of you. A mile on, you find that all of you have been listening for the sound of nails.` },
        won: { in: c => { c.xp(.16); c.foil(1); c.gold(20 + c.lv * 10); c.f.mill = 'rest'; }, t: c => `The miller was not alone. His brother had come over, and the carter, and somebody who had only brought a letter. You lay them in a row in the flour, and she puts a name to each of them.\n\n"It is in the water," she says at last. "It must be. He never drank anything else, the fool."` },
        beaten: beat('She drags you out by the boots, one at a time, and nails the door up again.', c => c.stoke(1))
      }, fights: { mill: { goal: { type: 'all' }, foes: { pool: SICK, r: 1 }, place: 'ahead', won: 'won' } }
    },
    pl_road: {
      n: 'The barricade', at: 'track', world: 1, battle: 1, cast: [['keeper', 7, 4], ['maid', 8, 7], ['zombie', 3, 5], ['zombie', 2, 4]],
      s: {
        start: { t: c => `A village has moved into the road. They have made a wall out of carts, beds and a pulpit, and they are standing behind it with whatever they had in the kitchen. On the far side, their neighbours are coming. They are in no hurry.\n\n"Are you sick?" shouts the innkeeper. "Then get over here!"`, ch: [
          { t: 'Hold the wall with them', fight: 'hold' }, { t: 'Give them your potions', if: c => c.J.pots > 1, go: 'gave', do: c => { c.J.pots -= 2; c.foil(1); c.f.road = 'gave'; } }, { t: 'Slip by while the dead are busy', sk: 'stealth', dc: 12, go: 'past', nofight: 'hold', do: c => c.stoke(1) }] },
        gave: { in: c => { c.xp(.08); c.bless(); }, t: c => `They give them to the children first, by the spoonful. You stay until the coughing stops. The innkeeper tries to pay you with a bed, and she means the bed itself, which is part of the wall.` },
        past: { in: c => c.xp(.05), t: c => `You go through the orchard with your heads down. Behind you somebody has started to sing, to keep their spirits up. They stop in the middle of the second verse.` },
        won: { in: c => { c.xp(.17); c.foil(1); c.f.road = 'held'; }, t: c => `The dead stop coming when the sun does. The innkeeper looks over the wall and says each of their names, and what they used to drink.\n\n"We are going south," she says. "You had better have what we cannot carry."`, ch: [{ t: 'Take the physic', go: 'phys', do: c => c.pot(2) }, { t: 'Take the church silver', go: 'silver', do: c => c.gold(45 + c.lv * 20) }, { t: 'Tell them to keep it', go: 'keep', do: c => { c.bless(); c.heal(); } }] },
        phys: { t: c => `It is brown, and it smells of onions, and the whole village swears by it. That may be why there is still a village.` }, silver: { t: c => `There is a cup, a plate, and a small box that rattles. You decide not to find out what the saint is made of.` }, keep: { t: c => `She looks at you, and then she makes everyone who is left come past and shake your hands, down to the baby. It takes an hour. You are none of you quite the same afterwards.` },
        beaten: beat('The wall goes over with you under it. When you have dug yourselves out, the road is empty in both directions.', c => c.stoke(1))
      }, fights: { hold: { goal: { type: 'hold', by: 3 }, allies: c => c.n > 1 ? [{ kind: 'guard', name: 'The innkeeper', tough: 1.2 + c.lv * .3 }] : [{ kind: 'guard', name: 'The innkeeper', tough: 1.6 + c.lv * .3 }], foes: { pool: SICK, r: 1.25 }, place: 'ahead', won: 'won' } }
    },
    pl_cart: {
      n: 'The bell and the cart', at: 'hill', world: 1, battle: 1, cast: [['peddler', 7, 5]],
      s: {
        start: { t: c => `A man with a handbell is pulling a cart uphill. It is loaded, and covered with a sheet, and the sheet is not lying still.\n\n"They are quite dead," he says, sitting on the edge of it to hold it down. "It is only that some of them have not been told. Would you happen to know any of the words?"`, ch: [
          { t: 'Say the words over the cart', sk: 'religion', dc: 13, go: 'words', nofight: 'cart' }, { t: 'Pay for lamp oil and burn them', gold: c => c.fee, go: 'fire', do: c => c.foil(1) }, { t: 'Take the sheet off, and be ready', fight: 'cart' }, { t: 'Ask where he gets them', go: 'ask' }] },
        ask: { t: c => `"Downhill of the abbey," he says. "It is always downhill of the abbey." He rings his bell, out of habit. Under the sheet, several people turn to look.`, ch: [{ t: 'Say the words over the cart', sk: 'religion', dc: 11, go: 'words', nofight: 'cart' }, { t: 'Take the sheet off, and be ready', fight: 'cart' }, { t: 'Wish him luck', go: 'bye', do: c => c.stoke(1) }] },
        words: { in: c => { c.xp(.1); c.foil(1); c.bless(); }, t: c => `${c.who} says them slowly, because it seems rude to hurry. One after another the shapes under the sheet let go.\n\n"Well, I never," says the man with the bell. He has you write it down for him, on the back of the bill.` },
        fire: { in: c => c.xp(.06), t: c => `It burns green at the edges. The man takes his hat off, and then puts it on again and pulls the empty cart back down for more.` },
        bye: { t: c => `"I have had luck," he says. "It was all in one go, when I was nine." The bell goes on up the hill. After a while it stops, quite suddenly, in the middle of a ring.` },
        won: { in: c => { c.xp(.15); c.foil(1); c.gold(20 + c.lv * 12); }, t: c => `It is not a fight that anybody will make a song about. The man with the bell helps you to put them back, and tucks in the sheet.\n\n"They get a penny each," he says, "for the ferry." He thinks about it, and gives you the pennies.` },
        beaten: beat('You wake up on the cart, under the sheet. The man with the bell is as surprised as you are.')
      }, fights: { cart: { goal: { type: 'all' }, foes: { pool: SICK, r: .95 }, place: 'ring', won: 'won' } }
    },
    pl_heart: {
      n: 'Brother Morrow\'s kettles', at: 'crypt', plan: 0, world: 1, battle: 1, cast: [['oracle', 11, 8], ['zombie', 9, 6], ['zombie', 9, 10], ['ghoul', 8, 8]],
      s: {
        start: { t: c => `Under the abbey it is warm, and it smells of pennies. There are nine kettles, and grey stuff runs out of the last of them and down a drain. Somebody in white is stirring. On the bench there is a girl with her hands folded, who has been dead for about a year.\n\n"Nearly," says Brother Morrow. "It woke all the others. I only have to find out why it will not wake her."`, ch: [
          { t: 'Put a stop to him', fight: 'stop' }, { t: '"She would not want to wake to this"', sk: 'persuasion', dc: c => c.f.mill === 'rest' || c.f.road ? 12 : 14, go: 'mercy', nofight: 'stop' }, { t: 'Tip the kettles over and run', sk: 'athletics', dc: 14, go: 'tip', nofight: 'stop' }, { t: 'Let him try once more', go: 'try' }, { t: 'Go back up the stairs', go: 'left' }] },
        mercy: { in: c => { c.xp(.45); c.item(); c.done('cured'); }, t: c => `He goes on stirring for a while. Then he does not.\n\n"She hated a fuss," he says. He puts the fires out himself, one kettle at a time, and when the last is cold every shape in the cellar sits down where it is. You help him to carry her up into the air. He asks if you would mind staying for the first part.` },
        tip: { in: c => { c.xp(.35); c.gold(40 + c.lv * 25); c.done('cured'); }, t: c => `${c.who} gets a shoulder under the first one, and after that they go over like skittles. It is loud, and very hot. The grey stuff hisses, and turns to something like porridge, and is only porridge.\n\nBrother Morrow does not chase you. He has sat down on the bench beside her.` },
        try: { in: c => { if (c.w.luck == null) c.w.luck = Math.random() < .35 ? 1 : 0; if (c.w.luck) { c.xp(.3); c.done('cured'); } else c.done('spread'); }, t: c => c.w.luck ? `He changes one thing. You never find out what it was. The girl on the bench opens her eyes, and looks at the kettles, and at the dead, and at her brother.\n\n"Oh, Tobias," she says. "What have you done?" And she gets down, and puts out the fires. All through the cellar they lie down for her as if she had asked them nicely.` : `He changes one thing. The girl on the bench sits up.\n\nHe is so happy. He is still smiling when she reaches him. Then all nine of the kettles boil over at once, and you run, and you can hear them behind you on the stairs.` },
        left: { t: c => `Nobody stops you. On the way out you pass a drain, and beside it somebody has scratched a line for every day. The last forty are very close together.` },
        won: { in: c => { c.xp(.45); c.gold(60 + c.lv * 35); c.item(); c.done('cured'); }, t: c => `Brother Morrow goes down among his kettles, and the fires go out one after another. He gets a hand up onto the bench before he stops.\n\nYou bury the two of them side by side. There does not seem to be any reason not to.` },
        beaten: { in: c => c.done('spread'), t: c => `Somebody carries you up the stairs and puts you out on the grass. When you come to, there is nobody there but the marks of a great many feet, and all of them are going away from the abbey.` }
      }, fights: { stop: { goal: { type: 'leader', n: 'Brother Morrow' }, lead: 'Brother Morrow', foes: { lead: ['acolyte'], pool: SICK, r: 1.45 }, zone: [3, 11], won: 'won' } }
    },
    // ---- the summoning ----
    rt_sign: {
      n: 'Nine candles, eight lit', at: 'hill', world: 1, battle: 1, cast: [],
      s: {
        start: { t: c => `Somebody has mown a circle in the long grass, very neatly. Round the edge there are nine candles. Eight are burning, and the wind does not seem to trouble them. In the middle is a chair.\n\nIt is an ordinary chair, from a kitchen. It has been set for a guest.`, ch: [
          { t: 'Put them out in the right order', sk: 'religion', dc: 13, go: 'out', no: 'wrong' }, { t: 'Hide, and see who lights the ninth', fight: 'wait' }, { t: 'Light the ninth', go: 'lit', do: c => { c.stoke(2); c.item(); } }, { t: 'Walk round it, not through it', go: 'left' }] },
        out: { in: c => { c.xp(.1); c.foil(2); }, t: c => `${c.who} does them backwards, and says something polite to each of them. When the last one goes out, the chair creaks, as chairs do when somebody gets up.\n\nYou burn the chair as well, to be on the safe side.` },
        wrong: { in: c => { c.sore(c.J.road.on.who); c.stoke(1); }, t: c => `The third candle goes out, and the other seven get taller. ${c.who} says a word, loses an eyebrow, and has a nosebleed until Tuesday. When you leave, all nine of them are burning.` },
        lit: { t: c => `For a moment nothing happens. Then somebody says "Thank you", right behind you, in a voice like a very large dog that has learned to talk.\n\nThere is nobody there. There is something on the chair, though, and it is for you.` },
        left: { t: c => `It is only a circle in the grass. All the same, you find that you have joined hands.` },
        won: { in: c => { c.xp(.16); c.foil(2); c.gold(20 + c.lv * 12); c.words(); }, t: c => `Under the hoods they are a cooper, a cooper's wife, and a boy who sings in the church. In the cooper's sleeve there is a sheet of paper with one long word on it, spelt out in small pieces, so that nobody will say it by accident.\n\nYou keep the paper. You fold it up small.` },
        beaten: beat('You wake in the middle of the circle, sitting on the chair. Somebody has taken a lock of hair from each of you.', c => c.stoke(1))
      }, fights: { wait: { goal: { type: 'all' }, foes: { pool: CULT, r: 1.05 }, place: 'ahead', won: 'won' } }
    },
    rt_march: {
      n: 'A procession', at: 'track', world: 1, battle: 1, cast: [['acolyte', 4, 5], ['cultist', 5, 4], ['cultist', 5, 6], ['elder', 6, 5]],
      s: {
        start: { t: c => `They come down the road in single file, in grey hoods, each with a candle. In the middle of them is an old woman with a crown of candle stubs on her head. She has been tied up with good ribbon, and she is furious.\n\n"I am seventy-nine!" she shouts, when she sees you. "I told them that I am no use to anybody! I told them to try the vicar!"`, ch: [
          { t: 'Get her out of there', fight: 'save' }, { t: 'Put your hoods up and join the end', sk: 'stealth', dc: 13, go: 'line', nofight: 'save' }, { t: 'Offer them something better', gold: c => c.fee * 2, go: 'swap' }, { t: 'Take your hats off and let them pass', go: 'left', do: c => c.stoke(1) }] },
        line: { in: c => { c.xp(.12); c.words(); c.foil(1); }, t: c => `You walk behind them for three miles, humming when they hum. ${c.who} learns the tune, and then the words, and wishes that it could be unlearned. When they stop to trim the candles, you go home by a hedge, and take the old woman with you.\n\n"Took your time," says Widow Penn. She keeps the ribbon.` },
        swap: { in: c => { c.xp(.05); c.foil(1); }, t: c => `They put their hoods together. It appears that what they need is something that somebody will be sorry to lose. ${cap(c.lead)} looks at the purse, and is truly sorry.\n\n"That will do nicely," says the one in front. Widow Penn is insulted by the price, and tells you so for a mile.` },
        left: { t: c => `They pass, and every hood nods to you in thanks. She does not shout anything else. She just looks, for as long as she can turn her head.` },
        won: { in: c => { c.xp(.17); c.foil(1); c.pot(1); c.words(); }, t: c => `Widow Penn hits the last of them herself, with the crown.\n\n"I listened," she says, while you deal with the ribbon. "They think that you go deaf at seventy." And she tells you all of it: the hill, and the night, and the long word, in small pieces.` },
        lost: { in: c => { c.xp(.06); c.stoke(1); }, t: c => `It is over, and it was no use to her. You take the crown of stubs off her head. Somebody ought to say something. In the end ${c.a} says that she was seventy-nine, and that they should have tried the vicar.` },
        beaten: beat('When you wake there is wax on your eyelids, and the procession has gone by.', c => c.stoke(1))
      }, fights: { save: { goal: { type: 'guard', n: 'Widow Penn' }, allies: c => [{ kind: 'elder', name: 'Widow Penn', key: 1, tough: .9 + c.lv * .35 * Math.max(1, c.n * .55) }], foes: { pool: CULT, r: 1.05 }, place: 'ahead', won: 'won', fail: 'lost' } }
    },
    rt_deal: {
      n: 'The man with no shadow', at: 'camp', world: 1, cast: [['merchant', 6, 5]],
      s: {
        start: { t: c => `He has laid a table by the road, with a cloth on it, and there are exactly as many chairs as you need. The fire throws your shadows across the grass. It does not throw his.\n\n"I travel ahead of somebody," he says. "I see to the arrangements. May I offer you anything? It would cost you a year that you will not miss."`, ch: [
          { t: 'Take what he is offering', go: 'took', do: c => { c.item(); c.sore('all'); c.stoke(1); } }, { t: 'Get him to say who he works for', sk: 'insight', dc: 14, go: 'name', no: 'smile' }, { t: 'Bless the table and everything on it', sk: 'religion', dc: 13, go: 'bless', no: 'smile' }, { t: '"No, thank you"', go: 'no' }] },
        took: { t: c => `You sign. It does not hurt, or only a little, about the knees. The thing is real, and it is good, and it is yours. On the way down the hill each of you tries to think of a year that you would not miss, and finds that you want all of them.` },
        name: { in: c => { c.xp(.09); c.words(); c.foil(1); }, t: c => `${c.who} admires the tablecloth, and the spoons, and the monogram on the spoons. He says it aloud before he can stop himself.\n\nIt is a very long name. All the birds stop. "Oh dear," says the man with no shadow. "Now I shall have to write a letter."` },
        bless: { in: c => { c.xp(.09); c.bless(); c.foil(1); }, t: c => `The soup screams. ${c.who} has never had such a strong response. When the smoke has cleared there is only a tablecloth, and it is rather a nice one, and you are not going to touch it.` },
        smile: { t: c => `He smiles, and goes on smiling, and it goes on for longer than a face should be able to. You all remember that you have to be somewhere. When you look back there is nothing there but five flattened places in the grass.` },
        no: { in: c => c.xp(.04), t: c => `"How sensible," he says, and he sounds as if he means it. "You would be surprised how few people do say that." He writes something in a small book. You hope that it is something nice.` }
      }
    },
    rt_circle: {
      n: 'The ninth candle', at: 'hill', world: 1, battle: 1, cast: [['acolyte', 4, 5], ['cultist', 5, 3], ['cultist', 5, 7], ['cultist', 3, 4], ['cultist', 3, 6]],
      s: {
        start: { t: c => `Forty of them are standing round the ring, and they have all stopped blinking. In the middle Mother Tallow is holding up the ninth candle. Behind her there is a door. There is no wall. It is only a door, standing in the grass, and something on the other side is trying the handle.\n\n"You are just in time," she says kindly. "It was hoping to meet some people."`, ch: [
          { t: 'Break the ring', fight: 'ring' }, { t: 'Say the long word backwards', sk: 'religion', dc: c => c.w.words ? 10 : 16, go: 'shut', nofight: 'ring' }, { t: 'Go up to the door and talk terms', sk: 'persuasion', dc: c => c.w.words ? 12 : 15, go: 'terms', nofight: 'ring' }, { t: 'Leave, quickly', go: 'left' }] },
        shut: { in: c => { c.xp(.42); c.item(); c.done('stopped'); }, t: c => `${c.who} says it from the wrong end. It is like pulling a very long hair out of a drain. The handle stops. There is a pause, and then, from behind the door, the sound of somebody walking slowly away.\n\nMother Tallow looks at the candle in her hand. "I do not know why I am holding this," she says. All round the ring people are asking each other the way home.` },
        terms: { in: c => { c.xp(.3); c.gold(60 + c.lv * 40); c.done('bargain'); }, t: c => `It has a pleasant voice. It is quite reasonable. It would like a finger's width of the door, and one afternoon, and to be introduced to ${c.boss}. In return it will leave the rest of the country alone, for now.\n\nYou shake hands on it, more or less. Mother Tallow is very put out. Nobody ever offered terms to her.` },
        left: { t: c => `You are a mile away when all your shadows turn round to look. None of you says anything. You walk faster.` },
        won: { in: c => { c.xp(.45); c.gold(60 + c.lv * 35); c.item(); c.done('stopped'); }, t: c => `The ninth candle rolls down the hill and goes out in a puddle. The door is just a door now. ${c.a} opens it, before anyone can stop it happening, and there is grass on the other side.\n\nThe ones who are left take off their hoods and cannot look at each other. One of them is your innkeeper from three nights ago.` },
        beaten: { in: c => c.done('come'), t: c => `You are lying on your backs in the wet grass, and so you have a very good view of it. First there is a hand. The hand takes some time. "Lovely," something says. "You must be the people."` }
      }, fights: { ring: { goal: { type: 'leader', n: 'Mother Tallow' }, lead: 'Mother Tallow', foes: { lead: ['acolyte'], pool: CULT, r: 1.45 }, place: 'ahead', won: 'won' } }
    },
    // ---- rumours that were true once, and rumours that never were ----
    cold_war: { n: 'Cold ashes', at: 'camp', world: 1, cast: [], s: { start: { in: c => { c.pot(1); c.xp(.04); }, t: c => `Somebody did camp here. The fires are in straight lines, and so are the latrines. But the ashes are cold, and the tracks go back the way they came. The rumour was true. It is just not true any longer.\n\nThey have left a crate behind. There is still one bottle in it.` } } },
    cold_plague: { n: 'A row of small mounds', at: 'camp', world: 1, cast: [], s: { start: { in: c => { c.bless(); c.xp(.04); }, t: c => `There are nine graves, and they have all been dug from the outside and filled in from the outside, as they should be. Somebody has put stones on them, to be sure. The rumour was true. It has just finished.\n\n${c.a} straightens one of the markers. It seems the least that anyone could do.` } } },
    cold_rite: { n: 'Wax in the grass', at: 'hill', world: 1, cast: [], s: { start: { in: c => { c.gold(20 + c.lv * 10); c.xp(.04); }, t: c => `There was a circle here. Somebody has been over it with a harrow and a good deal of salt. The rumour was true, but someone got here before you, and they knew what they were doing.\n\nYou find a few coins trodden into the wax.` } } },
    lie_war: {
      n: 'An invasion of sorts', at: 'track', world: 1, cast: [['peddler', 6, 5], ['child', 7, 7]],
      s: {
        start: { t: c => `There is an army here. It has eleven soldiers, and the tallest of them comes up to ${c.a}'s belt. They have saucepans on their heads, and they have taken the hill from some geese.\n\nThe rumour was false. Or it was true, but nobody had asked how tall they were.`, ch: [{ t: 'Surrender', go: 'yield' }, { t: 'Show them how to hold a line', go: 'drill', do: c => c.xp(.06) }] },
        yield: { in: c => { c.heal(); }, t: c => `You are taken prisoner, and fed on blackberries, and guarded very closely by somebody with a wooden spoon. It is the best sleep that you have had in a week. In the morning you are exchanged for a biscuit.` }, drill: { t: c => `By the afternoon they can turn left. The general salutes you with a ladle. The geese, looking on from the pond, have started to seem worried.` }
      }
    },
    lie_plague: {
      n: 'The groaning house', at: 'camp', world: 1, cast: [['keeper', 6, 5]],
      s: {
        start: { t: c => `There is groaning from every window. There are grey faces at the door. ${c.b} has a weapon out before anybody has said a word.\n\n"It was the pie," says the man on the step, holding on to the doorpost. "It was my sister's wedding. It was a very large pie." The rumour was false. The plague is a pie.`, ch: [{ t: 'Look after them for the night', sk: 'medicine', dc: 10, go: 'nurse', no: 'nurse2' }, { t: 'Ask whether there is any pie left', go: 'pie' }] },
        nurse: { in: c => { c.xp(.07); c.pot(1); c.gold(15 + c.lv * 10); }, t: c => `${c.who} holds a great many heads over a great many buckets. By the morning everybody can sit up. The bride gives you a bottle that was meant for the toast, and asks you not to put this in a song.` }, nurse2: { in: c => c.xp(.03), t: c => `${c.who} prescribes fresh air, and then more fresh air, and finally goes to stand in some. They get better by themselves. They are very nice about it.` },
        pie: { in: c => c.sore(c.J.road.on.b), t: c => `There is. ${c.b} says that it cannot be as bad as all that.` }
      }
    },
    lie_rite: {
      n: 'The hooded choir', at: 'hill', world: 1, cast: [['oracle', 5, 5], ['maid', 5, 4], ['keeper', 5, 6]],
      s: {
        start: { t: c => `There are hoods. There are candles. There is chanting, and it is in a language that nobody ought to speak. You creep up through the bracken with your weapons ready.\n\n"No, no, no," says the woman in the middle, tapping on a music stand. "Altos! You are flat!" The rumour was false. It is a choir.`, ch: [{ t: 'Join in', sk: 'persuasion', dc: 12, go: 'sang', no: 'flat' }, { t: 'Sit in the bracken and listen', go: 'sat' }] },
        sang: { in: c => { c.xp(.06); c.bless(); }, t: c => `It turns out that ${c.who} is a tenor, and that they have been praying for a tenor since the spring. You sing until the candles are down to the grass. All the way down the hill, nobody feels like talking and spoiling it.` }, flat: { in: c => c.heal(), t: c => `There is a silence after ${c.who} has finished. "Thank you," says the choir mistress. "Would you like some soup instead?" It is good soup.` },
        sat: { in: c => c.bless(), t: c => `When you do not know the words you can suppose that they are about anything. ${c.a} thinks that it is about the sea. ${c.b} thinks that it is about supper. You feel better, though, all of you.` }
      }
    },
    // ---- chance meetings between two stops ----
    way_ambush: {
      n: 'A rope across the road', at: 'track', way: 1, battle: 1, cast: [],
      s: {
        start: { t: c => `It is a pleasant stretch of road, with bushes on both sides. A bird stops singing. ${c.b} stops walking.`, ch: [{ t: 'Look before you take another step', sk: 'perception', dc: 12, go: 'saw', nofight: 'jumped' }, { t: 'Shout that you can see them', sk: 'intimidation', dc: 13, go: 'ran', nofight: 'jumped' }, { t: 'Walk on, with your hand on your sword', fight: 'jumped' }] },
        saw: { t: c => `There is a rope, dyed green, at the height of an ankle. There is a hand on the end of it. ${c.who} follows the hand up to a sleeve, and the sleeve to a man who is holding his breath and starting to go purple.`, ch: [{ t: 'Jump them before they jump you', fight: 'turned' }, { t: 'Step over the rope and say good morning', go: 'nice', do: c => c.xp(.07) }] },
        nice: { t: c => `"Morning," says the bush, miserably. A different bush tells it to shut up.` }, ran: { in: c => { c.xp(.07); c.gold(15 + c.lv * 8); }, t: c => `You cannot see anybody. But seven people do not know that, and all of them leave at once. One has dropped his purse. Another has left a boot.` },
        won: { in: c => { c.xp(.13); c.gold(25 + c.lv * 15); }, t: c => `You coil up the rope and take it with you. It is good rope. The bird tries a note or two, to see if it is safe.` }, beaten: beat('It was the second rope that you did not see.')
      }, fights: { jumped: { goal: { type: 'all' }, foes: { pool: MEN, r: .95 }, place: 'ring', won: 'won' }, turned: { goal: { type: 'all' }, foes: { pool: MEN, r: .95 }, place: 'ahead', won: 'won' } }
    },
    way_stone: {
      n: 'The standing stone', at: 'hill', way: 1, cast: [],
      s: {
        start: { t: c => `There is a stone by the road, twice the height of ${c.a}, with a dip worn into one side of it. It is just the shape of somebody leaning. A great many people must have stood here and leaned.`, ch: [{ t: 'Read what is cut into it', sk: 'religion', dc: 12, go: 'read', no: 'moss' }, { t: 'Lean on it', go: 'lean', do: c => c.heal() }, { t: 'Dig at the foot of it', go: 'dig' }] },
        read: { in: c => { c.xp(.07); c.bless(); }, t: c => `It is the names of everyone who ever came by here and did not come back. ${c.who} reads all of them aloud. It takes a while. At the bottom there is a space, and somebody has cut into it: NOT YET.` }, moss: { in: c => c.xp(.03), t: c => `It is mostly moss. ${c.who} makes out the word HERE, and the word DO NOT, and a drawing of a sheep.` },
        lean: { t: c => `It is warm. It fits. You take it in turns, and when you set off again, everything that ached is aching a good deal less.` }, dig: { in: c => { c.gold(30 + c.lv * 15); c.sore(c.J.road.on.b); }, t: c => `There is a pot of old silver, and it comes up easily. Then the stone leans over to see who is there. It only gets ${c.b} on the shoulder, and goes back to standing.` }
      }
    },
    way_cart: {
      n: 'One wheel short', at: 'track', way: 1, cast: [['smith', 6, 5]],
      s: {
        start: { t: c => `A tinker's cart is lying on its side, with one wheel still going round. The tinker is sitting on top of it with her chin in her hands.\n\n"I am open," she says, "if anybody wants anything. It has been that sort of a day."`, ch: [{ t: 'Lift the cart', sk: 'athletics', dc: 12, go: 'up', no: 'down' }, { t: 'Buy a potion', gold: 30, go: 'sold', do: c => c.pot(1) }, { t: 'Buy the thing in the sack, unseen', gold: c => 50 + c.lv * 15, go: 'sack', do: c => c.item() }, { t: 'Wish her a better day', go: 'bye' }] },
        up: { in: c => { c.xp(.07); c.pot(1); c.rumour(); }, t: c => `${c.who} gets under it and stands up. The tinker looks at the cart, and at ${c.who}, and at the cart.\n\n"I had a horse that could not do that," she says. She throws in a bottle, and what she has heard on the road, for nothing.` }, down: { in: c => c.pot(1), t: c => `It goes up as far as ${c.who}'s knees, stays there for a time, and comes down again on a foot. But a bottle rolls out, and she says that you had better keep it.` },
        sold: { t: c => `"Shake it first," she says. "No. Do not shake it."` }, sack: { t: c => `She will not say where she got it. She only asks that you do not open it until you are round the corner. When you do, it is a great deal better than you had any right to hope.` }, bye: { t: c => `"I will hold you to that," she says. The wheel is still going round.` }
      }
    },
    way_wolf: {
      n: 'The grey one in the trap', at: 'camp', way: 1, beasts: 1, cast: [['wolf', 6, 5]],
      s: {
        start: { t: c => `There is a wolf by the road with one foot in an iron trap. It has been here for a day or more, and has dug a half circle as far as it could reach. It looks at you, and it does not growl. It is too tired for that.`, ch: [{ t: 'Talk to it, and get the trap open', sk: 'survival', dc: 13, go: 'open', no: 'bite' }, { t: 'Use a healing potion', if: c => c.J.pots > 0, go: 'open', do: c => { c.J.pots--; } }, { t: 'Make it quick', go: 'end', do: c => c.gold(15 + c.lv * 8) }, { t: 'Leave it', go: 'left' }] },
        open: { in: c => { c.xp(.08); c.ally('wolf', 'The grey one'); }, t: c => `The jaws come apart with a noise like a gate. The wolf gets up, falls over, and gets up. It goes about thirty paces. Then it sits down in the road and waits for you to catch up.` }, bite: { in: c => { c.sore(c.J.road.on.who); c.xp(.04); }, t: c => `The trap opens, and in the same moment so does the wolf. It has gone before ${c.who} has finished shouting. A hundred yards off it stops, and looks back, and seems almost sorry.` },
        end: { t: c => `It is quick. It is a good pelt, and somebody will give you a fair price for it. Nobody tells a story that evening.` }, left: { t: c => `It watches you go. When you are nearly out of sight, it starts to dig again.` }
      }
    },
    way_rider: {
      n: 'The rider in the ditch', at: 'ford', way: 1, cast: [['guard', 7, 5]],
      s: {
        start: { t: c => `There is a horse standing in the road, and its rider is lying in the ditch next to it. She has an arrow in her side, and a satchel, and she is holding on to the satchel harder than the side.\n\n"It has to go on," she says. "I do not, particularly."`, ch: [{ t: 'See to the wound', sk: 'medicine', dc: 12, go: 'mend', no: 'late' }, { t: 'Give her a healing potion', if: c => c.J.pots > 0, go: 'mend', do: c => { c.J.pots--; } }, { t: 'Take the satchel, and the horse', go: 'took', do: c => c.gold(40 + c.lv * 25) }] },
        mend: { in: c => { c.xp(.09); c.gold(20 + c.lv * 10); c.rumour(); }, t: c => `By dusk she is sitting up and complaining, which is a very good sign. She pays you out of the king's own postage. Then she reads you a piece of the letter, with her thumb over the name.\n\n"I should not have done that," she says. "But somebody ought to go and look."` }, late: { in: c => { c.xp(.04); c.rumour(); }, t: c => `${c.who} does all that can be done, and it is not enough. She is quite calm about it. She gets the letter out and makes you read it, so that it will have been delivered to somebody.` },
        took: { t: c => `It is not a bad price for a horse with the king's brand on it. The letter is in cipher, or in very bad handwriting. You put it back into the satchel, and the satchel into a hedge, and you do not mention it to each other.` }
      }
    },
    way_field: {
      n: 'An old battlefield', at: 'hill', way: 1, cast: [],
      s: {
        start: { t: c => `The barley grows in long bumps here, and every bump is about the length of a man. When you look down, the path is not made of pebbles. Some of it is buttons.`, ch: [{ t: 'Dig in one of the bumps', go: 'dig', do: c => { c.f.field = 'dug'; } }, { t: 'Look for anything left on top', sk: 'perception', dc: 13, go: 'top', no: 'none' }, { t: 'Put a stone on the cairn', go: 'cairn' }] },
        dig: { in: c => { c.item(); c.sore('all'); }, t: c => `He is wearing something worth having, and he has not needed it for a hundred years. You take it. It was a perfectly dry evening, but for the rest of the night none of you can get warm.` }, top: { in: c => { c.xp(.06); c.gold(30 + c.lv * 15); }, t: c => `${c.who} walks up and down with eyes on the ground, like somebody who has lost a ring. There is a silver buckle, and half a medal, and a coin that has been bitten by somebody with bad teeth.` }, none: { t: c => `There are more buttons. ${c.who} keeps one, and could not tell you why.` },
        cairn: { in: c => { c.bless(); c.xp(.03); }, t: c => `There must be a thousand stones on it already. You each find one. Going on afterwards feels different, as if the road had looked up and seen who you were.` }
      }
    }
  };
  const enter = S => { for (const k in S) { for (const s in S[k].s) if (S[k].s[s].ch) S[k].s[s].ch = S[k].s[s].ch.map((x, i) => ({ i, ...x })); E[k] = { apart: 1, ...S[k] }; } }; enter(S);

  // What is known, for the news sheet.
  function report(J) { const w = state(J), X = EV[w.ev]; if (!X) return { known: 0, side: null, log: [], R: w.R.map(r => ({ ...r, place: node(J, r.at).name })) }; return { known: w.known, n: X.n, icon: X.icon, now: w.end ? END[w.end] ? END[w.end].log : 'It came to nothing.' : X.st[w.st], side: w.side, fav: w.fav, end: w.end, log: w.log, R: w.R.map(r => ({ ...r, place: node(J, r.at).name })) }; }
  const about = { war_patrol: w => w.who === 'crown' ? 'Soldiers of Harrow hold the road here. They will want to know whose side you are on.' : 'The Vael hold the road here. They will want to know whose side you are on.', war_clash: () => 'Harrow and the Vael are fighting over this place. Both could use some help.', pl_road: () => 'People are holding out here against the grey dead.', pl_cart: () => 'Somebody is moving the dead, and the dead are moving.', rt_march: () => 'Candle-bearers have been seen here, on their way to somewhere.', rt_deal: () => 'They say that somebody waits here with a table laid for guests.',
    war_siege: () => 'The king of Harrow is trapped in his castle, and the Vael are at the gate. Save him, or help them take it. Whoever wins here will turn to the lair next.', pl_heart: () => 'The grey sleep comes from here. End it, or it will reach the lair before you do.', rt_circle: () => 'The candle-bearers are calling something through. If nobody stops them, it will want a lair of its own.' };
  const REST = { war_siege: 1, pl_heart: 1, rt_circle: 1 };
  function what(J, n) { const w = state(J), t = about[n.w.e](n.w); return n.w.who && n.w.who === w.side ? `${cap(SIDE[n.w.who].n)} hold the road here, and they are your friends.` : t; }

  // Another event, from a file of its own: what it is (as in EV), its scenes, its ends and what the map says of its stops.
  // settle: puts the place where it is decided on the map. marks, names, host: its stops. fate: how it ends by itself. guard, few: what it does to the lair while it is at its height.
  function add(k, X, scenes, ends, says) { EV[k] = X; EVS.push(k); Object.assign(NAMES, X.names); enter(scenes); Object.assign(END, ends); Object.assign(about, says); REST[X.quest] = 1; }

  root.WORLD = { add, fell, EV, SIDE, ODDS, REST, state, live, tick, hear, canHear, talks, scene, wayside, lend, boss, arm, few, finish, spread, settleOn, seed, ahead, report, what, tell, the };
})(typeof window === 'undefined' ? globalThis : window);
