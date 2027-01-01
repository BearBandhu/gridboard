// What happens on the road between boards: the foe budget, the encounters and what they leave behind. No drawing here, so tests can play it in node.
(function (root) {
  const { FOES, BOARDS, ROAD } = root.DATA, { BASE, ITEMS, build, can } = root.HERO, { avg } = root.RULES, Q = root.QUEST;
  const SKILLS = { athletics: ['str', 'fighter', 'barbarian', 'rogue'], stealth: ['dex', 'rogue', 'ranger'], survival: ['wis', 'ranger', 'barbarian'], perception: ['wis', 'ranger', 'rogue'], medicine: ['wis', 'cleric'], religion: ['int', 'cleric', 'wizard'], insight: ['wis', 'cleric', 'rogue'], persuasion: ['cha', 'cleric', 'rogue'], intimidation: ['cha', 'fighter', 'barbarian'] }; root.CLASSES.train(SKILLS);
  const first = k => BASE[k].name.split(' ')[0], rnd = a => a[Math.random() * a.length | 0], board = id => BOARDS.findIndex(b => b.id === id);

  // ---------- the foe budget ----------
  // Strength is the square root of staying power times damage, so the strengths of a group simply add up.
  const chance = (hit, ac) => Math.min(.95, Math.max(.05, (21 + hit - ac) / 20));
  const blow = d => Math.max(...(d.acts ? d.acts.filter(a => a.t === 'act' && ['atk', 'save', 'missile'].includes(a.k)) : d.atk).map(a => { const n = avg(a.dmg) + (a.extra ? avg(a.extra) : 0); return a.k === 'missile' ? n * 3 : a.k === 'save' ? n * .6 : chance(a.hit, 14) * n * (a.multi || 1) * (d.twice && a.wpn ? 2 : 1); })) + (d.sneak ? avg(d.sneak) * .6 : 0);
  const might = d => Math.sqrt(d.hp / chance(5, d.ac) * (blow(d) + (d.breath ? 8 : 0))), FM = {}; for (const k in FOES) FM[k] = might(FOES[k]);
  const SHARE = [0, .5, .7, .75, 1, 1.5];
  // Measured without the player's own choices, so that a strong pick is a real advantage.
  const partyMight = J => J.party.reduce((s, k) => s + might(build(k, Q.lv(J), { ...J.heroes[k], picks: {} })), 0);
  // Buys foes from a pool until they reach a share of the party's strength. What cannot be bought makes them tougher instead.
  function buy(J, { pool, lead, r = 1, few, want: W }) {
    const n = J.party.length, V = J.run && root.VENTURE, want = W ?? (V ? V.want(J) : partyMight(J) * SHARE[Q.lv(J)] * (n === 1 ? .85 : 1)) * r, out = []; let left = want;
    if (lead) { const k = lead.filter(x => FM[x] <= want * .7).pop() || lead[0]; out.push(k); left -= FM[k]; }
    const max = few || Math.ceil(n * 1.5) + 1; while (out.length < max) { const P = pool.filter(k => FM[k] <= left * 1.15 && FM[k] <= Math.max(want * .5, FM.goblin)); if (!P.length) { if (!out.length) out.push(pool.slice().sort((a, b) => FM[a] - FM[b])[0]); break; } const k = rnd(P); out.push(k); left -= FM[k]; }
    const got = out.reduce((s, k) => s + FM[k], 0); return { foes: out, grit: Math.min(1.8, Math.max(.75, (want / got) ** 2)) };
  }

  // ---------- where everyone stands ----------
  // place: 'ahead' of the party in a loose group, or 'ring' all around it.
  // Big boards have no middle; there a battle may say where the party starts and between which rows the foes stand (at: {start, zone}).
  function lay(bi, foes, place, runner, at = {}) {
    const g = new root.RULES.Game(); g.load(bi); g.S = { units: [] }; const B = BOARDS[bi], from = at.start || (place === 'ring' ? B.mid : B.start || root.DATA.START), zone = at.zone, id = ([r, c]) => r * B.map[0].length + c, near0 = [], start = from.map(p => {
      // On some layouts a tree stands where someone should start: they take the nearest free place.
      const w = id(p), t = g.tiles.filter(t => !t.solid && !t.liq && !near0.includes(t.id)).sort((a, b) => g.dist(a.id, w) - g.dist(b.id, w))[0].id; near0.push(t); return [g.tiles[t].row, g.tiles[t].col]; }), home = start.map(id), R = g.reach({ tile: home[0], side: '', kind: 'goblin' }, 99);
    const near = t => Math.min(...home.map(h => g.dist(h, t))), open = Object.keys(R).map(Number).filter(t => R[t].stop && !home.includes(t)), T = t => g.tiles[t];
    let spots; if (place === 'ring') { spots = open.filter(t => near(t) >= 4); const by = [0, 1, 2, 3, 4, 5].map(() => []), h = T(home[0]); spots.sort(() => Math.random() - .5).forEach(t => by[Math.floor((Math.atan2(T(t).z - h.z, T(t).x - h.x) / Math.PI + 1) * 2.999)].push(t)); spots = []; for (let i = 0; by.some(b => b.length); i++) { const b = by[i % 6]; if (b.length) spots.push(b.pop()); } }
    else { const far = open.filter(t => zone ? near(t) >= 4 && T(t).row >= zone[0] && T(t).row <= zone[1] : near(t) >= 5 && near(t) <= 9 && T(t).row > 0 && T(t).row <= 7), c = rnd(far.filter(t => zone ? near(t) <= 8 : T(t).row >= 3)) ?? far[0]; spots = far.sort((a, b) => g.dist(a, c) - g.dist(b, c)).slice(0, foes.length + 4).sort(() => Math.random() - .5); }
    const out = foes.map((k, i) => [k, T(spots[i]).row, T(spots[i]).col, 0]);
    if (runner) { const t = open.filter(t => T(t).row === 7 && near(t) >= 3 && !spots.slice(0, foes.length).includes(t)).sort((a, b) => R[a].cost - R[b].cost)[0]; out[0][1] = T(t).row; out[0][2] = T(t).col; }
    return { foes: out, starts: start };
  }

  // ---------- the state of the road ----------
  // on: the encounter under way. done: boards already travelled to. seen: encounters met. f: what you did, remembered. fights: road battles so far.
  function state(J) {
    if (!J.road || !Array.isArray(J.road.done)) J.road = { on: null, done: [], seen: [], f: {}, fights: 0, last: 0, lost: 0 };
    if (!J.next) J.next = {}; const r = J.road; if (r.on && !(E[r.on.e] && E[r.on.e].s[r.on.s])) r.on = null; return r;
  }
  // Is there still a stretch of road before the next board?
  function leg(J) { const r = state(J), b = Q.next(J); return b != null && ROAD.indexOf(b) > 0 && !r.done.includes(BOARDS[b].id) ? BOARDS[b].id : null; }
  const MOSTFIGHTS = 4;
  function pick(J) {
    const r = state(J), c = view(J), fit = Object.keys(E).filter(k => !E[k].apart && !r.seen.includes(k) && (!E[k].if || E[k].if(c))), owed = fit.filter(k => E[k].owed), free = fit.filter(k => !E[k].owed);
    const calm = r.last || r.lost || !J.run && r.fights >= MOSTFIGHTS || (J.next.sore || []).length > J.party.length / 2, quiet = L => L.filter(k => !E[k].battle);
    if (calm) return rnd(quiet(owed)) || rnd(quiet(free)) || null; if (owed.length) return rnd(owed);
    // Lean towards whichever kind is running behind, so a journey is about half battles.
    const q = quiet(free), w = free.filter(k => E[k].battle); return rnd(q.length && (!w.length || Math.random() < .4) ? q : w) || null;
  }
  // Sets out. Returns false when nothing happens on this stretch. id: a certain encounter, with what it needs to know (who: whose soldiers, way: met between two stops).
  function begin(J, id, x = {}) {
    const r = state(J), to = J.run ? 'run' : leg(J); if (!to) return false; if (r.on) return true; const e = id || pick(J); if (!e) { r.done.push(to); return false; }
    r.seen.push(e); const P = J.party.slice().sort(() => Math.random() - .5); r.on = { e, s: 'start', to, a: P[0], b: P[1] || P[0], who: J.party[0], news: [], ...(x.who ? { host: x.who } : {}), ...(x.way ? { way: 1 } : {}) }; const bi = board(E[e].at); r.plans = r.plans || {}; r.on.plan = E[e].plan ?? (r.plans[bi] = root.DATA.draw(bi, r.plans[bi])); enter(J, 'start'); return true;
  }
  function view(J) {
    const r = J.road, o = r.on || {}, L = Q.lv(J), N = J.next, say = t => { if (r.on) r.on.news.push(t); }, V = J.run && root.VENTURE, to = V ? V.ahead(J) : BOARDS[board(o.to)] || BOARDS[Q.next(J) ?? 0], at = V ? 'in your next battle' : 'at ' + to.name;
    const c = {
      J, f: r.f, lv: L, n: J.party.length, to: to.name, a: first(o.a || J.party[0]), b: first(o.b || J.party[0]), who: first(o.who || J.party[0]), lead: first(J.party.includes(J.lead) ? J.lead : J.party[0]), fee: 10 + 10 * L,
      has: k => J.party.includes(k),
      xp(k) { const n = Math.round(to.xp * k / 5) * 5; J.xp += n; say(`${n} XP`); if (Q.lv(J) > L) say(`Level ${Q.lv(J)} reached`); }, gold(n) { n = Math.round(n); if (n < 0) n = -Math.min(J.gold, -n); J.gold += n; if (n) say(n < 0 ? `${-n} gold lost` : `${n} gold`); }, pot(n) { J.pots += n; say(n > 1 ? `${n} healing potions` : 'A healing potion'); },
      item() { const own = Q.owned(J), who = Object.keys(J.heroes), t = L > 3 ? 2 : 1, P = Object.keys(ITEMS).filter(i => ITEMS[i].tier && ITEMS[i].tier <= t && !own.includes(i) && who.some(k => can(k, i) && OUTFIT.suits(k, J.heroes[k], i))); if (!P.length) return this.gold(60 * L); const i = rnd(P); J.bag.push(i); say(ITEMS[i].n); },
      sore(who) { const L = who === 'all' ? J.party.slice() : [who]; if (V) { V.ache(J, L, .25); return say(who === 'all' ? 'Everyone loses a quarter of their health' : `${first(who)} loses a quarter of their health`); } N.sore = [...new Set([...(N.sore || []), ...L])]; say(who === 'all' ? 'Everyone starts the next battle at three quarters health' : `${first(who)} starts the next battle at three quarters health`); },
      heal() { if (V) { V.mend(J, .5); return say('Everyone recovers half their health'); } if ((N.sore || []).length) { N.sore = []; say('Everyone is rested'); } }, bless() { N.bless = 1; say('Blessed for the next battle: +1d4 to attacks and saves'); },
      calm() { N.calm = 1; say(`Foes ${at} will not see you coming`); }, skip(n) { N.skip = (N.skip || 0) + n; say(`${n > 1 ? n + ' fewer foes' : 'One foe fewer'} ${at}`); }, ally(kind, name) { N.ally = { kind, name }; say(`${name} will fight beside you ${at}`); }
    };
    return V && root.WORLD ? root.WORLD.lend(c, J, say) : c;
  }
  const val = (x, c) => typeof x === 'function' ? x(c) : x;
  function enter(J, s) { const o = J.road.on, S = E[o.e].s[s]; o.s = s; if (S.in) S.in(view(J)); }
  // Who is best at a skill, and how likely they are to manage it.
  function skill(J, sk, dc) { const [ab, ...prof0] = SKILLS[sk], L = Q.lv(J), P = L >= 5 ? 3 : 2, o = J.road.on, X = o && E[o.e] || {}, d4 = J.party.some(k => Q.sheet(J, k).guidance);
    // Expertise doubles a rogue's bonus. A ranger is twice as good in forests, and has advantage when tracking beasts. Guidance from a cleric or druid adds 1d4.
    const one = k => { const D = Q.sheet(J, k), prof = [...prof0, ...(D.knows === sk ? [k] : [])], twice = (D.expert || []).includes(sk) || k === 'ranger' && sk === 'survival' && X.at === 'track', mod = D.mod[ab] + (prof.includes(k) ? twice ? P * 2 : P : 0), adv = k === 'ranger' && sk === 'survival' && !!X.beasts;
      const need = b => Math.max(0, Math.min(1, (21 - dc + mod + b) / 20)), pct = (d4 ? [1, 2, 3, 4] : [0]).reduce((s, b, _, L) => s + (adv ? 1 - (1 - need(b)) ** 2 : need(b)) / L.length, 0); return { k, mod, adv, d4, dc, pct: Math.max(.05, pct) }; };
    return J.party.map(one).sort((a, b) => b.pct - a.pct || b.mod - a.mod)[0]; }
  // The scene to show: words, who is standing there, and the choices with their odds or price.
  function scene(J) {
    const o = state(J).on, X = E[o.e], S = X.s[o.s], c = view(J); root.DATA.use(board(X.at), o.plan);
    return { id: o.e, s: o.s, name: X.n, bi: board(X.at), cast: val(S.cast || X.cast || [], c), text: val(S.t, c), news: o.news, purse: J.gold, end: !S.ch, ch: (S.ch || []).filter(x => !x.if || x.if(c)).map(x => { const gold = val(x.gold, c) || 0, k = x.sk ? skill(J, x.sk, val(x.dc, c)) : null; return { x, t: val(x.t, c), gold, sk: x.sk, who: k, fight: !!x.fight, off: gold > J.gold }; }) };
  }
  // Takes a choice. ok: how its check went. Returns 'scene' or 'fight'.
  function choose(J, x, ok) {
    const o = J.road.on, c = view(J); o.news = []; if (x.sk) o.who = skill(J, x.sk, val(x.dc, c)).k; if (x.gold) c.gold(-val(x.gold, c)); if (x.do && ok !== false) x.do(c);
    const go = ok === false ? x.no : x.go, F = ok === false ? x.nofight : x.fight; if (F) { o.fight = { k: F, calm: ok && x.calm ? 1 : 0 }; return 'fight'; } enter(J, go); return 'scene';
  }
  // Closes the encounter and opens the way to the next board.
  function finish(J) { const r = J.road, o = r.on; r.done.push(o.to); r.last = o.fought ? 1 : 0; r.lost = o.beaten ? 1 : 0; r.on = null; }

  // ---------- road battles ----------
  function muster(J) {
    const o = J.road.on, X = E[o.e], F = X.fights[o.fight.k]; if (F.lvl != null) { const L = root.MODS.field(J, F.lvl, { road: 1 }); return { bi: L.bi, M: { ...L.M, road: o.e, calm: o.fight.calm } }; } const c = view(J), bi = board(X.at), g = (root.DATA.use(bi, o.plan), F.goal), buyIt = buy(J, val(F.foes, c)), L = lay(bi, buyIt.foes, F.place, g.type === 'runner', F);
    const allies = val(F.allies, c) || []; if (F.lead) L.foes[0][5] = F.lead; if (g.type === 'leader' || g.type === 'runner') L.foes[0][6] = 1;
    return { bi, M: { party: J.party.map(k => Q.sheet(J, k)), recruit: null, pots: J.pots, chest: false, ...Q.boons(J), ...(J.run ? { state: root.VENTURE.state(J) } : {}), foes: L.foes, starts: L.starts, grit: buyIt.grit, goal: { ...g }, allies, calm: o.fight.calm, slip: o.fight.calm, road: o.e } };
  }
  // What a finished road battle leads to.
  function settle(J, S) {
    const r = J.road, o = r.on, F = E[o.e].fights[o.fight.k], c = view(J); J.pots = Math.max(0, S.pots); r.fights++; o.fought = 1; o.fight = null; o.news = []; J.next.bless = 0; J.next.sore = []; const V = J.run && root.VENTURE; if (V) V.carry(J, S); if (F.lvl != null && S.over === 'win') root.MODS.loot(J, S);
    if (S.over !== 'win') { o.beaten = 1; if (!V) J.pots = Math.max(J.pots, 1); c.gold(-J.gold * .2); if (!V) c.sore('all'); return enter(J, 'beaten'); }
    if (V && E[o.e].world && !o.way) V.breath(J); if (!V) for (const u of S.units) if (u.D && u.side === 'hero' && (u.fell || u.dead) && J.party.includes(u.kind)) c.sore(u.kind); enter(J, S.g.state === 'fail' ? F.fail || F.won : F.won);
  }

  // ---------- the encounters ----------
  // t: the text. ch: choices {t, sk: skill, dc, gold: price, go: scene, no: scene when the check fails, fight / nofight: battle, do: what changes}. A scene without choices ends the encounter.
  const MEN = ['bandit', 'bandit', 'banditbow', 'thug', 'knight'], WAR = ['goblin', 'goblinbow', 'orc', 'orc', 'ogre'], WILD = ['wolf'], DEAD = ['skeleton', 'skelbow', 'zombie', 'ghoul'], SMALL = ['kobold', 'kobold', 'goblin', 'goblinbow', 'orc', 'ogre'];
  const lost = t => ({ t: c => `${t} It costs you your pride and a fifth of your purse. ${c.to} is still ahead, and nobody else is going.` });
  const E = {
    toll: {
      n: 'The felled tree', at: 'track', battle: 1, cast: [['thug', 5, 5], ['bandit', 4, 3], ['bandit', 4, 7]],
      s: {
        start: { t: c => `The tree across the road was cut this morning. The sap is still running. A man sits on the trunk eating an apple off a knife, and the bushes behind him are trying hard to be bushes.\n\n"Call it a repair fee," he says. "Somebody has to mend the tree."`, ch: [
          { t: 'Pay his fee', gold: c => c.fee, go: 'paid', do: c => { c.f.paid = 1; } }, { t: 'Creep round and strike first', sk: 'stealth', dc: 13, fight: 'jump', nofight: 'jump', calm: 1 }, { t: '"Mend it yourself." Fight', fight: 'jump' }] },
        paid: { in: c => c.xp(.06), t: c => `He counts it twice and whistles. Six people come out of the bushes, lift the tree aside, and lift it back once you are through.\n\n"Corrin," he calls after you. "In case anyone asks who was reasonable."` },
        won: { in: c => c.xp(.14), t: c => `The rest run when he goes down. He is not dead. He sits against his own tree with a hand pressed to his ribs, looking for his apple.\n\n"Well," says Corrin. "That was a poor investment."`, ch: [
          { t: 'Take his purse and leave him', go: 'robbed', do: c => { c.gold(35 + c.lv * 20); c.f.corrin = 'robbed'; } }, { t: c => `Bind the wound and let him go`, go: 'spared', do: c => { c.f.corrin = 'spared'; } }] },
        robbed: { t: c => `It is a good purse. He watches you count it with real interest, the way a man looks at a face he means to remember.` },
        spared: { t: c => `${c.a} ties the bandage. Corrin watches the road, not the knot.\n\n"I had a speech ready," he says. "About how I was going to get even. You have ruined it."` },
        beaten: lost('You wake in the ditch, laid out in a neat row with your boots beside you. Someone has left half an apple.')
      },
      fights: { jump: { goal: { type: 'leader', n: 'Corrin' }, lead: 'Corrin', foes: { lead: ['bandit', 'thug', 'knight'], pool: MEN }, place: 'ahead', won: 'won' } }
    },
    ford: {
      n: 'Two sides of a river', at: 'ford', battle: 1, cast: [['guard', 7, 5], ['guard', 8, 6], ['orc', 4, 4], ['orc', 4, 6]],
      s: {
        start: { t: c => `Two soldiers with lantern badges are holding the ford against raiders who want to cross it. There were five soldiers an hour ago. The one with sergeant's stripes sees you on the bank.\n\n"I am not going to beg," she shouts. "But I would think well of you!"`, ch: [
          { t: 'Wade in beside them', fight: 'help' }, { t: 'Slip past while they are busy', sk: 'stealth', dc: 12, go: 'past', nofight: 'alone', do: c => { c.f.ford = 'left'; } }, { t: 'Wait, and loot what is left', go: 'crows', do: c => { c.f.ford = 'left'; } }] },
        past: { in: c => c.xp(.05), t: c => `You go by in the reeds with your heads down. The shouting carries a long way over water. Then it stops, and that carries further.` },
        crows: { in: c => c.gold(25 + c.lv * 15), t: c => `It takes most of an hour. The raiders win, and carry off everything worth carrying. You find a few coins in the shallows, and five lantern badges, and one of the soldiers looking straight at you with nothing left to say.` },
        alone: { in: c => { c.xp(.12); c.f.ford = 'left'; }, t: c => `The raiders heard you and came for you instead. By the time they are finished, so is the fight at the ford. The soldiers have gone. They took their dead, and did not wait to thank you.` },
        won: { in: c => { c.xp(.16); c.f.ford = 'held'; }, t: c => `The sergeant sits down in the river, quite suddenly, and lets it run round her.\n\n"Oda," she says. "Lantern Watch. I owe you something and I have two things. There is the pay chest. Or there is me."`, ch: [{ t: c => `"Come to ${c.to} with us"`, go: 'oda', do: c => c.ally(c.lv > 3 ? 'knight' : 'guard', 'Sergeant Oda') }, { t: 'Take the pay chest', go: 'pay', do: c => c.gold(50 + c.lv * 25) }] },
        oda: { t: c => `She borrows a whetstone from ${c.a} and does not give it back. By evening she has reorganised how you make camp.` }, pay: { t: c => `She counts it out to the last coin, and has you sign for it.` },
        lostoda: { in: c => { c.xp(.1); c.f.ford = 'held'; c.gold(30 + c.lv * 15); }, t: c => `The ford is held. The sergeant is not there to see it. The last soldier closes her eyes, takes her stripes off with a knife, and gives you the pay chest because he cannot carry both.\n\n"Oda," he says. "In case you write it down."` },
        beaten: lost('The river carries you a mile and leaves you on a gravel bank.')
      },
      fights: { help: { goal: { type: 'guard', n: 'Sergeant Oda' }, allies: c => [{ kind: c.lv > 3 ? 'knight' : 'guard', name: 'Sergeant Oda', key: 1, tough: c.lv > 3 ? 1 : 1.3 + c.lv * .5 }, ...(c.n > 1 ? [{ kind: 'guard', name: 'Watchman' }] : [])], foes: c => ({ pool: WAR, r: 1.15 }), place: 'ahead', won: 'won', fail: 'lostoda' }, alone: { goal: { type: 'all' }, foes: { pool: WAR, r: .9 }, place: 'ahead', won: 'alone' } }
    },
    thief: {
      n: 'The bag with feet', at: 'hill', battle: 1, cast: [['kobold', 7, 5]], if: c => c.J.gold >= 40,
      s: {
        start: { t: c => `One of your bags is walking away. It has small red feet, and it is making a noise like somebody counting under their breath.\n\n${c.b} says a word that is not in any prayer book. That is the bag with the money in it.`, ch: [
          { t: 'After it!', fight: 'chase' }, { t: 'Follow the tracks to its den', sk: 'survival', dc: 13, go: 'den', no: 'gone' }, { t: 'Let it go. It looks hungry', go: 'let', do: c => { c.gold(-c.J.gold * .25); c.f.snib = 'fed'; } }] },
        den: { in: c => { c.xp(.08); c.item(); }, t: c => `It leads you home. Home is a hole behind a waterfall, tidy as a jeweller's shop, with everything sorted by how shiny it is. ${c.who} takes back your bag, and one other thing that was never its to begin with.` },
        gone: { in: c => c.gold(-c.J.gold * .25), t: c => `The tracks go into a stream and do not come out. ${c.who} walks both banks until dark, being very thorough and very quiet. It got into the bag before you noticed, and only some of it is still there.` },
        let: { t: c => `It stops at the top of the hill and looks back, unable to believe it. Then it puts down one coin, carefully, on a flat stone. It seems to think that is only fair.` },
        won: { in: c => { c.xp(.14); c.gold(30 + c.lv * 20); }, t: c => `The bag goes over, and everything it ever stole goes with it, bouncing down the hill. There is a good deal more than it took from you.` },
        fled: { in: c => { c.xp(.05); c.gold(-c.J.gold * .3); }, t: c => `It goes over the ridge with your bag on its head. The last you hear is the counting. It has reached forty, and sounds delighted.` },
        beaten: lost('It had friends. It had a great many friends.')
      },
      fights: { chase: { goal: { type: 'runner', n: 'the thief' }, lead: 'Thief', foes: { lead: ['kobold', 'goblin'], pool: SMALL, r: .85 }, place: 'ahead', won: 'won', fail: 'fled' } }
    },
    vigil: {
      n: 'The camp nobody left', at: 'camp', battle: 1, cast: [['skeleton', 3, 3], ['zombie', 4, 8]],
      s: {
        start: { t: c => `The fire is laid, the pots are clean, and the tents are full of dust. Whoever camped here lay down one night and did not get up.\n\nThe light is going. Out past the wagons, something starts to get up now.`, ch: [
          { t: 'Hold the fire until dawn', fight: 'hold' }, { t: 'Speak the last words over them', sk: 'religion', dc: 13, go: 'rest', nofight: 'hold' }, { t: 'March through the night instead', go: 'march', do: c => c.sore('all') }] },
        rest: { in: c => { c.xp(.1); c.bless(); }, t: c => `${c.who} does not know their names, so says all the names there are, which takes some time. One by one the shapes sit down. The last of them banks the fire first.` },
        march: { t: c => `Nobody talks. Nobody looks behind. By morning ${c.a} has fallen asleep walking, twice, and the milestones have started to look like people.` },
        won: { in: c => { c.xp(.16); c.gold(20 + c.lv * 15); c.pot(1); }, t: c => `The sun comes over the wagons and they stop where they stand, like people who have remembered something. Then there is only the camp, and the clean pots. You bury what you can before you go.` },
        beaten: lost('You wake at noon beside a cold fire. Someone has cleaned your pots.')
      },
      fights: { hold: { goal: { type: 'hold', by: 4 }, foes: { pool: DEAD, r: 1.1 }, place: 'ring', won: 'won' } }
    },
    ledge: {
      n: 'Stones from the ledge', at: 'hill', battle: 1, cast: [['goblinbow', 3, 1], ['goblinbow', 3, 9], ['orc', 2, 5]],
      s: {
        start: { t: c => `The first stone lands where ${c.a} was standing. The second is bigger. There are raiders on both ledges and the road runs straight between them, which is, you suppose, why they like it.`, ch: [
          { t: 'Run for the far side', fight: 'run' }, { t: 'Climb up and surprise them', sk: 'athletics', dc: 13, fight: 'top', nofight: 'top', calm: 1 }, { t: 'Take the long way round', go: 'round', do: c => { c.gold(-c.fee / 2); c.sore(c.J.road.on.b); } }] },
        round: { t: c => `Two days, a hired mule, and a bog. The mule was the only one who enjoyed it. ${c.b} has blisters in the shape of a complaint.` },
        ran: { in: c => { c.xp(.14); c.calm(); }, t: c => `You are through, and there is a bend between you and the stones. Better still, they are all behind you, throwing rocks at an empty road and arguing about whose turn it was to watch. Nobody is running ahead with the news.` },
        won: { in: c => { c.xp(.15); c.gold(30 + c.lv * 20); }, t: c => `The ledge is quiet. They had been here a while. There is a heap of small things from other people's carts, and a tally of stones scratched on the wall, with hits circled.` },
        beaten: lost('The stones stop when you stop moving. They come down, go through your bags, and climb back up for the next cart.')
      },
      fights: { run: { goal: { type: 'reach' }, foes: { pool: WAR, r: .8 }, place: 'ahead', won: 'ran' }, top: { goal: { type: 'all' }, foes: { pool: WAR, r: .95 }, place: 'ahead', won: 'won' } }
    },
    nan: {
      n: 'The woman with the hen', at: 'track', beasts: 1, battle: 1, cast: [['elder', 8, 5], ['wolf', 4, 3], ['wolf', 3, 6]],
      s: {
        start: { t: c => `An old woman is walking towards you faster than she would like to be. She has a hen in a basket. She does not stop when she reaches you, only turns round and stands behind ${c.a}.\n\n"There are wolves," she says. "They want Margery."`, ch: [
          { t: 'Stand in front of her', fight: 'wolves' }, { t: 'Face the wolves down', sk: 'survival', dc: 13, go: 'back', nofight: 'wolves' }, { t: 'Throw them the rations', go: 'food', do: c => c.sore(c.J.road.on.b) }] },
        back: { in: c => { c.xp(.1); c.f.nan = 'safe'; }, t: c => `${c.who} walks up to the biggest one and simply does not stop. It is a long moment. Then the wolf finds something very interesting in the other direction.\n\n"Nan Thistle," says the old woman, shaking hands all round. "And Margery."` },
        food: { in: c => { c.f.nan = 'safe'; }, t: c => `The wolves settle for the ham. ${c.b} goes to bed hungry and says so.\n\n"Nan Thistle," says the old woman. "I live over the hill. You come and eat something. I mean it. I will be cross if you do not."` },
        won: { in: c => { c.xp(.16); c.f.nan = 'safe'; }, t: c => `"Well," says the old woman, and takes the lid off the basket to check. The hen looks at each of you in turn, and lays an egg.\n\n"That is for you," she says. "She does not do that for everyone. Nan Thistle. I live over the hill. Come and eat."` },
        dead: { in: c => { c.xp(.08); c.f.nan = 'dead'; }, t: c => `You bury her by the road, under the only tree. Nobody knows what to say, so ${c.a} says she was brave, and that seems to be true.\n\nThe hen will not go. When you leave, it walks behind you for a mile, and after that somebody carries it.` },
        beaten: { in: c => { c.f.nan = 'dead'; }, t: c => `When you wake there is a basket in the road, on its side. The wolves have gone. There are a few brown feathers, and one shoe.` }
      },
      fights: { wolves: { goal: { type: 'guard', n: 'Nan Thistle' }, allies: c => [{ kind: 'elder', name: 'Nan Thistle', key: 1, tough: .8 + c.lv * .35 * Math.max(1, c.n * .55) }], foes: { pool: WILD, r: .85 }, place: 'ahead', won: 'won', fail: 'dead' } }
    },
    peddler: {
      n: 'A map with one lie in it', at: 'track', cast: [['peddler', 6, 5]],
      s: {
        start: { t: c => `The peddler's pack is taller than the peddler. Out of it comes a map of ${c.to}, beautifully drawn.\n\n"One mark on it is a lie," says the peddler. "The man who sold it to me would not say which. That is why it is cheap."`, ch: [
          { t: 'Buy the map', gold: c => c.fee, go: 'map' }, { t: 'Watch the peddler\'s face while you ask', sk: 'insight', dc: 13, go: 'read', no: 'blank' }, { t: 'Buy two healing potions', gold: 60, go: 'pots', do: c => c.pot(2) }, { t: 'Wish the peddler good day', go: 'bye' }] },
        map: { in: c => { c.xp(.05); c.calm(); }, t: c => `The lie turns out to be a well, drawn where there is only a dry hole. Everything else is right, down to where the sentries like to stand. You can come at them from the side they never look at.` },
        read: { in: c => { c.xp(.08); c.calm(); }, t: c => `"And this gate?" says ${c.who}. "And this wall? And the well?" The peddler blinks at the well.\n\n"You could have just bought it," says the peddler, sounding hurt. ${c.who} has already memorised the rest.` },
        blank: { t: c => `The peddler has been lied to by experts and has learned from all of them. ${c.who} comes away with nothing except a strong wish to buy a spoon.` },
        pots: { t: c => `"Drink the red one first," says the peddler. They are both red.` }, bye: { t: c => `"Everyone does," says the peddler, and shoulders the pack, and clinks away up the road like a kitchen falling slowly downstairs.` }
      }
    },
    shrine: {
      n: 'Footprints going in', at: 'camp', cast: [],
      s: {
        start: { t: c => `There is a shrine cut into the bank, with a stone door that has not been opened in a hundred years. There are fresh footprints going up to it. There are none coming back.`, ch: [
          { t: 'Put your shoulder to the door', sk: 'athletics', dc: 14, go: 'open', no: 'fall' }, { t: 'Sit down and wait', go: 'wait' }, { t: 'Leave a coin on the step', gold: 10, go: 'coin' }] },
        open: { in: c => { c.xp(.08); c.item(); }, t: c => `The door gives. Inside is a small dry room, a stone saint with no face, and one pair of boots, set neatly side by side. Whoever wore them went on without them. They left something in the saint's hands, and it has been waiting for someone who would push.` },
        fall: { in: c => { c.sore(c.J.road.on.who); c.gold(20); }, t: c => `The door does not give. The lintel does. ${c.who} is dug out with a split eyebrow and a handful of old coins that fell with the stones, and would like nobody to mention it.` },
        wait: { t: c => `At dusk the door opens from inside. A thin man backs out dragging a sack, sees you, and thinks about it.\n\n"Halves?" he says.`, ch: [{ t: 'Halves', go: 'halves', do: c => { c.gold(35 + c.lv * 20); c.f.shrine = 'robbed'; } }, { t: '"Put it back"', sk: 'intimidation', dc: 11, go: 'back', no: 'ran' }] },
        halves: { t: c => `He is scrupulous about it, and even splits the odd coin with a chisel. When you look back, the door is shut again. You are fairly sure that neither of you shut it.` },
        back: { in: c => { c.xp(.08); c.bless(); c.f.shrine = 'kept'; }, t: c => `He puts it back, piece by piece, while ${c.who} watches. When he comes out the last time he is not frightened any more, only puzzled.\n\n"It said thank you," he says.` },
        ran: { in: c => c.xp(.04), t: c => `He looks at ${c.who}, and at the dark, and picks the dark. The sack bangs against his legs all the way down the hill.` },
        coin: { in: c => { c.bless(); c.f.shrine = 'kept'; }, t: c => `It is only a coin on a step. But the wind drops, and the road looks shorter, and nobody has a bad dream that night.` }
      }
    },
    well: {
      n: 'The well is talking', at: 'camp', cast: [],
      s: {
        start: { t: c => `"Hello?" says the well.\n\nThere is a goblin at the bottom, up to its chin. It has been there for two days and has had time to think. It says its name is Snib, that it is sorry in a general way, and that it used to stand guard at ${c.to}.`, ch: [
          { t: 'Climb down and carry it out', sk: 'athletics', dc: 12, go: 'out', no: 'both' }, { t: '"Talk first. Then the rope"', sk: 'persuasion', dc: 12, go: 'talk', no: 'sulk' }, { t: 'Wish it luck', go: 'leave', do: c => { c.f.snib = 'left'; } }] },
        out: { in: c => { c.xp(.08); c.skip(1); c.f.snib = 'saved'; }, t: c => `It weighs nothing, and holds on to ${c.who} rather longer than it needs to.\n\n"I will go and tell my cousin you are nice," says Snib. "He is on the gate. He will want to go home anyway."` },
        both: { in: c => { c.sore(c.J.road.on.who); c.skip(1); c.f.snib = 'saved'; }, t: c => `Now there are two people in the well. It takes the rest of the day and most of the rope. ${c.who} comes up blue and shivering, with a goblin asleep on one shoulder.\n\nSnib goes on ahead, to have a word with a cousin.` },
        talk: { in: c => { c.xp(.08); c.calm(); c.f.snib = 'saved'; }, t: c => `It tells you who sleeps on watch, which is everyone, and when. ${c.who} lets down the rope. Snib comes up it like a squirrel, bows, falls over, and is gone.` },
        sulk: { in: c => { c.f.snib = 'saved'; }, t: c => `"No," says the well. "That is not how you ask." You throw down the rope in the end. It is hard to walk away from a voice in a well, even a rude one. Snib climbs out and leaves without a word.` },
        leave: { t: c => `"That is fair," says the well, after a while. You can hear it for longer than you would have thought. First it shouts. Then it sings.` }
      }
    },
    knight: {
      n: 'The man at the milestone', at: 'hill', cast: [['knight', 6, 5]],
      s: {
        start: { t: c => `A man in very good armour is sitting against a milestone. He has been there for some time. There is a leaf on his helmet. Under the visor his eyes are open, and much too bright.\n\n"I am only resting," he says.`, ch: [
          { t: 'Treat the fever', sk: 'medicine', dc: 13, go: 'well', no: 'night' }, { t: 'Give him a healing potion', if: c => c.J.pots > 0, go: 'well', do: c => { c.J.pots--; } }, { t: 'Take the armour. He is nearly gone', go: 'took', do: c => { c.gold(50 + c.lv * 30); c.f.knight = 'robbed'; } }] },
        well: { in: c => { c.xp(.09); c.f.knight = 'saved'; }, t: c => `By morning he is asleep instead of dying, and by noon he is embarrassed.\n\n"Ser Aubrey Vane," he says. "I was going to ${c.to}, to be useful. I seem to have stopped short."`, ch: [{ t: '"Then come and be useful"', go: 'come', do: c => c.ally(c.lv > 3 ? 'knight' : 'guard', 'Ser Aubrey') }, { t: '"Go home, Ser Aubrey"', go: 'home', do: c => c.gold(40 + c.lv * 20) }] },
        come: { t: c => `He is not back to his full strength, and says so every hour, in case anyone thinks he is making excuses.` }, home: { t: c => `He presses his purse on you and will not take it back. He walks away the way he came. At the bend he stops, takes the leaf off his helmet, and keeps it.` },
        night: { in: c => { c.f.knight = 'dead'; c.item(); }, t: c => `${c.who} does everything there is to do, and it is not enough. Towards dawn he gives you what he was carrying.\n\n"I was going to be useful," he says. You sit with him until he is not resting any more.` },
        took: { t: c => `It takes three of you to get the breastplate off. He helps with one of the buckles. Nobody says anything about that, then or later.` }
      }
    },
    quarrel: {
      n: 'Words over the fire', at: 'camp', cast: [], if: c => c.n > 1 && c.J.road.seen.length > 0,
      s: {
        start: { t: c => { const f = c.f, w = f.corrin === 'robbed' ? `robbing a wounded man` : f.ford === 'left' ? `leaving those soldiers at the ford` : f.knight === 'robbed' ? `the armour you took off that knight` : f.nan === 'dead' ? `whether Nan Thistle had to die` : f.corrin === 'spared' ? `letting Corrin walk away` : f.snib === 'left' ? `the goblin in the well` : f.paid ? `paying that toll` : `who was meant to be on watch`; c.J.road.on.w = w; return `It starts over the washing up, and it is about ${w}. ${c.a} thinks it was wrong. ${c.b} thinks it was the only thing to do. They have both stopped pretending to be quiet about it.\n\nThey both look round at you.`; }, ch: [
          { t: c => `"${c.a} is right"`, go: 'a', do: c => { c.J.next.sore = (c.J.next.sore || []).filter(k => k !== c.J.road.on.b); c.bless(); c.sore(c.J.road.on.b); } }, { t: c => `"${c.b} is right"`, go: 'b', do: c => { c.gold(20 + c.lv * 10); } }, { t: 'Find the thing they agree on', sk: 'persuasion', dc: 14, go: 'both', no: 'none' }] },
        a: { t: c => `${c.b} goes to sleep on the far side of the fire, or does not sleep. But something has been said out loud that needed saying, and in the morning the rest of you stand a little straighter.` },
        b: { t: c => `"Then we had better make it worth it," says ${c.a}, and drops a ring into the common purse, and will not say where it came from.` },
        both: { in: c => { c.xp(.06); c.heal(); c.bless(); }, t: c => `It turns out they are both frightened of the same thing. It takes ${c.who} until midnight to get them to notice. After that there is a good deal of laughing, and somebody finds the last of the brandy.` },
        none: { t: c => `They agree that it is none of your business. It is not what you hoped for, but at least they said it together.` }
      }
    },
    // ---- scenes you are owed for something you did ----
    applefriend: {
      n: 'A reasonable man', at: 'track', owed: 1, cast: [['thug', 7, 5]], if: c => c.f.corrin === 'spared',
      s: {
        start: { t: c => `There is a man on a tree trunk by the road, eating an apple off a knife. This time the tree fell by itself.\n\n"I have given up tolls," says Corrin. "It turns out I know a great many people who are bored. Some of them work at ${c.to}. Shall I have a word?"`, ch: [{ t: '"Get them to stay home"', go: 'home', do: c => c.skip(2) }, { t: '"Bring them round to our side"', go: 'side', do: c => c.ally('thug', 'Corrin') }] },
        home: { in: c => { c.xp(.06); }, t: c => `"Consider them ill," he says. He gives ${c.a} an apple, and goes off down the road with his hands in his pockets, whistling the same tune as before.` },
        side: { in: c => { c.xp(.06); }, t: c => `"Ah," says Corrin. "No. They are not that bored." He folds the knife. He looks at the scar where the bandage was.\n\n"I could come, though," he says, and seems as surprised as you are.` }
      }
    },
    applefoe: {
      n: 'A face he remembered', at: 'track', owed: 1, battle: 1, cast: [['thug', 5, 5], ['bandit', 5, 3], ['bandit', 5, 7], ['banditbow', 3, 5]], if: c => c.f.corrin === 'robbed',
      s: {
        start: { t: c => `The tree across the road is bigger this time. So is the crowd. Corrin has one arm in a sling, and is not eating anything.\n\n"You took my purse and left me in the road," he says. "I have thought about it every day. I would like you to think about it too."`, ch: [{ t: 'Give the purse back, and more', gold: c => 70 + c.lv * 25, go: 'square' }, { t: '"I am sorry. You did not deserve it"', sk: 'persuasion', dc: 14, go: 'sorry', nofight: 'again' }, { t: 'Finish it', fight: 'again' }] },
        square: { in: c => c.xp(.05), t: c => `He weighs it in his good hand for a long time.\n\n"It was never about the money," says Corrin. He puts it in his pocket. "But it helps."` },
        sorry: { in: c => { c.xp(.1); }, t: c => `Nobody has ever said that to him before. You can see him looking for the trick in it. In the end he just nods, and somebody drags the tree away, and nobody whistles.` },
        won: { in: c => { c.xp(.16); c.gold(40 + c.lv * 20); }, t: c => `He does not sit up this time. In his pocket there is a list, in careful handwriting, of what he was going to say to you. There are eleven things on it. You read as far as the third.` },
        beaten: lost('They do not kill you. Corrin takes back his purse, counts it, and leaves you exactly where you left him.')
      },
      fights: { again: { goal: { type: 'leader', n: 'Corrin' }, lead: 'Corrin', foes: { lead: ['bandit', 'thug', 'knight'], pool: MEN }, place: 'ahead', won: 'won' } }
    },
    badges: {
      n: 'Five lantern badges', at: 'ford', owed: 1, cast: [['guard', 7, 5]], if: c => c.f.ford === 'left',
      s: {
        start: { t: c => `Five lantern badges are nailed to a post by the water, in a row. A young soldier is oiling the fifth. He looks up, and goes still.\n\n"You were on the bank," he says. "I saw you. She saw you too."`, ch: [{ t: '"Yes. We were"', go: 'yes', do: c => { c.f.ford = 'owned'; } }, { t: 'Leave money for the families', gold: c => c.fee * 2, go: 'money', do: c => { c.f.ford = 'owned'; } }, { t: '"You must be thinking of someone else"', go: 'no' }] },
        yes: { in: c => { c.xp(.06); c.bless(); }, t: c => `He waits for the rest of it, and there is no rest of it. After a time he holds out the rag.\n\n"You can do Oda's," he says. So ${c.lead} does Oda's.` },
        money: { in: c => c.xp(.06), t: c => `He writes down the amount, and who it is for, and asks for a name to put beside it. You think about giving a false one. You give the real one.` },
        no: { in: c => c.sore('all'), t: c => `"No," says the soldier. He goes back to his badge. He does not say anything else, and he does not have to. None of you sleeps well after that, for several nights.` }
      }
    },
    supper: {
      n: 'Nan Thistle\'s table', at: 'camp', owed: 1, cast: [['elder', 6, 5]], if: c => c.f.nan === 'safe',
      s: {
        start: { t: c => `"You took your time," says Nan Thistle.\n\nThere is stew. There is bread. There is a chair for each of you and none of them match. Margery has the good one. When the bowls are empty, Nan goes to a chest under the window, and stands there with her hand on the lid.\n\n"My husband was an adventurer," she says. "For a bit."`, ch: [{ t: 'Ask what happened to him', go: 'ask' }, { t: '"We cannot take his things"', go: 'keep' }] },
        ask: { in: c => { c.heal(); c.item(); }, t: c => `"He stopped to help somebody," says Nan. "Same as you." She gives you what is in the chest, and she is quite firm about it. Then she makes you do the dishes.` },
        keep: { in: c => { c.heal(); c.pot(2); c.bless(); }, t: c => `She looks at you for a while, and shuts the lid.\n\n"That is what he would have said," says Nan Thistle. "The idiot." She fills your packs with everything else in the house instead, and kisses ${c.a} on the forehead.` }
      }
    }
  };
  for (const k in E) for (const s in E[k].s) if (E[k].s[s].ch) E[k].s[s].ch = E[k].s[s].ch.map((x, i) => ({ i, ...x }));

  root.ROADS = { FM, SHARE, lay, E, SKILLS, state, leg, begin, scene, choose, skill, muster, settle, finish, buy, partyMight, might, first };
})(typeof window === 'undefined' ? globalThis : window);
