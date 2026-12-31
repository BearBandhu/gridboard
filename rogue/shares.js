// Who owns what when several people play together (online.js): every hero has a purse, a bag, potions and rewards of their own.
// The rules go on speaking of J.gold, J.bag, J.pots and J.pick. At a table those four show the purse of whoever is acting (SHARES.as), and '*' stands for the whole party:
//  - what the party gains together is split evenly, what it pays is shared, and whoever is short pays what they have.
//  - a thing goes to the hero it does the most for, a potion to whoever has the fewest.
// A journey without J.own, which is every one played alone, is left exactly as it was.
(function (root) {
  const { HERO, QUEST, ROADS, VENTURE, OUTFIT } = root, { ITEMS, can } = HERO, whole = n => Math.max(0, Math.round(+n) || 0), ME = '*', sum = L => L.reduce((a, b) => a + b, 0);
  let who = null; // the hero who is acting; null: whoever sits at this screen
  const mine = J => { const k = root.ONLINE && root.ONLINE.own; return J.own[k] ? k : J.party[0]; }, at = J => who === null ? mine(J) : who, all = J => J.party.map(k => J.own[k]);
  function as(J, k, f) { if (!J || !J.own || k !== ME && !J.own[k]) return f(); const was = who; who = k; try { return f(); } finally { who = was; } }
  // The hero who gets the most out of a thing: nothing that good in that place yet, and the fewest things already.
  function best(J, i) { const I = ITEMS[i], L = J.party.filter(k => can(k, i)), score = k => { const g = J.heroes[k].gear[I.slot], t = g && ITEMS[g].tier || 0; return (OUTFIT.suits(k, J.heroes[k], i) ? 10 : 0) + (I.tier || 0) - t - J.own[k].bag.length * .1; }; return (L.length ? L : J.party).slice().sort((a, b) => score(b) - score(a))[0]; }
  // Everyone's gold or potions change by d.
  function gold(J, d) { const P = all(J); if (d > 0) { const n = Math.ceil(d / P.length); for (const p of P) p.gold += n; return; } let left = -d; P.slice().sort((a, b) => a.gold - b.gold).forEach((p, i) => { const n = Math.min(p.gold, Math.ceil(left / (P.length - i))); p.gold -= n; left -= n; }); }
  function pots(J, d) { const P = all(J); for (; d > 0; d--) P.reduce((a, b) => b.pots < a.pots ? b : a).pots++; for (; d < 0; d++) { const p = P.reduce((a, b) => b.pots > a.pots ? b : a); if (p.pots) p.pots--; } }
  // The bags of all in one. What is put in goes to whoever can use it best.
  function bags(J) { const L = all(J).flatMap(p => p.bag); L.push = (...X) => { for (const i of X) J.own[best(J, i)].bag.push(i); return 0; }; L.splice = () => { throw Error('Take things from a bag of one hero.'); }; return L; }
  const VIEW = {
    gold: { get() { const k = at(this); return k === ME ? sum(all(this).map(p => p.gold)) : this.own[k].gold; }, set(v) { const k = at(this); if (k === ME) gold(this, Math.round(v - this.gold)); else this.own[k].gold = whole(v); } },
    pots: { get() { const k = at(this); return k === ME ? sum(all(this).map(p => p.pots)) : this.own[k].pots; }, set(v) { const k = at(this); if (k === ME) pots(this, Math.round(v - this.pots)); else this.own[k].pots = whole(v); } },
    bag: { get() { const k = at(this); return k === ME ? bags(this) : this.own[k].bag; }, set(v) { const k = at(this); if (k !== ME) this.own[k].bag = v; } },
    // Whoever looks after the hero of somebody who is away chooses for them too, after their own.
    pick: { get() { const k = at(this), L = k === ME ? this.party : who === null ? [k, ...this.party.filter(x => x !== k && root.ONLINE && root.ONLINE.mine(x))] : [k], h = L.find(x => this.own[x].pick); return h ? this.own[h].pick : null; }, set(v) { const k = at(this); if (k !== ME) this.own[k].pick = v; } }
  };
  // Makes the four into windows on the purses. An older journey, with one purse for all, is divided up first.
  function wire(J) {
    if (!J || !Array.isArray(J.party)) return J; const was = { gold: whole(J.gold), pots: whole(J.pots), bag: (Array.isArray(J.bag) ? J.bag : []).slice(), pick: J.pick }, old = !J.own || typeof J.own !== 'object'; if (old) J.own = {};
    for (const k of J.party) { const p = J.own[k] && typeof J.own[k] === 'object' ? J.own[k] : {}; J.own[k] = { gold: whole(p.gold), pots: Math.min(99, whole(p.pots)), bag: (Array.isArray(p.bag) ? p.bag : []).filter(i => Object.hasOwn(ITEMS, i)), pick: Array.isArray(p.pick) && p.pick.length ? p.pick.filter(i => Object.hasOwn(ITEMS, i)) : null }; }
    for (const n in VIEW) Object.defineProperty(J, n, { ...VIEW[n], enumerable: true, configurable: true });
    if (old) { gold(J, was.gold); pots(J, was.pots); for (const i of was.bag) if (ITEMS[i]) J.own[best(J, i)].bag.push(i); if (Array.isArray(was.pick)) J.party.forEach(k => { const L = was.pick.filter(i => can(k, i)); J.own[k].pick = L.length ? L : null; }); } return J;
  }
  // Three rewards for each hero, all of them things that hero can use, and none of them twice.
  function rewards(J, tier) { const used = []; for (const k of J.party) { const L = QUEST.offers(J, tier, k, used); used.push(...L); if (L.length) J.own[k].pick = L; else J.own[k].pots += 2; } }
  // What one player hands another: {gold, pots, bag}. fine: do they have it?
  const fine = (J, k, g) => !!J.own[k] && [g.gold, g.pots].every(n => Number.isInteger(n) && n >= 0) && g.gold <= J.own[k].gold && g.pots <= J.own[k].pots && Array.isArray(g.bag) && g.bag.length <= 20 && (L => g.bag.every(i => { const n = L.indexOf(i); return n >= 0 && L.splice(n, 1).length; }))(J.own[k].bag.slice());
  function swap(J, a, b, give, want) { if (a === b || !fine(J, a, give) || !fine(J, b, want)) return false; for (const [x, y, g] of [[J.own[a], J.own[b], give], [J.own[b], J.own[a], want]]) { x.gold -= g.gold; y.gold += g.gold; x.pots -= g.pots; y.pots += g.pots; for (const i of g.bag) { x.bag.splice(x.bag.indexOf(i), 1); y.bag.push(i); } } return true; }
  // The rules of the world deal with the party as a whole.
  const party = (M, names) => { for (const n of names) { const f = M[n]; M[n] = (J, ...a) => as(J, ME, () => f(J, ...a)); } }; party(VENTURE, ['muster', 'carry', 'settle', 'go', 'leave', 'wayside', 'rumour']); party(ROADS, ['begin', 'scene', 'choose', 'finish', 'muster', 'settle']);
  // Potions are drunk from the drinker's own belt, so a battle has to know who carries how many.
  for (const M of [VENTURE, ROADS]) { const f = M.muster, s = M.settle; M.muster = (J, ...a) => { const R = f(J, ...a); if (J.own) R.M.belts = Object.fromEntries(J.party.map(k => [k, J.own[k].pots])); return R; }; M.settle = (J, S, ...a) => { if (J.own && S.belts) for (const k of J.party) J.own[k].pots = whole(S.belts[k]); return s(J, S, ...a); }; }
  root.SHARES = { chooser: J => { const k = at(J); return [k, ...J.party.filter(x => x !== k && root.ONLINE && root.ONLINE.mine(x))].find(x => J.own[x].pick) || k; }, as, wire, swap, fine, rewards, ALL: ME, of: (J, k) => J.own && J.own[k] || J, who: J => J.own ? at(J) : null, bag: (J, k) => J.own && J.own[k] ? J.own[k].bag : J.bag, holder: (J, i, last) => J.own ? J.party.find(k => J.own[k].bag.at(-1) === i) || J.party.find(k => J.own[k].bag.includes(i)) : null };
})(typeof window === 'undefined' ? globalThis : window);
