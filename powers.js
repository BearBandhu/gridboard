// What the classes of classes.js can do in a battle, and the traits of each people. Works on the rules engine of either mode. No drawing here.
(function (root) {
  const { Game, def, roll, parse, avg } = root.RULES, P = Game.prototype, { BEASTS } = root.CLASSES, camp = !P.hold, die = n => 1 + Math.floor((root.RND || Math.random)() * n), big = s => s[0].toUpperCase() + s.slice(1);
  const inert = u => u.cond.para || u.cond.sleep || u.cond.hypno || u.cond.stun, wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { return f.call(this, (...b) => o.apply(this, b), ...a); }; };
  // What sort of creature something is. 
  const SORT = { nixie: 'fey', catfish: 'undead', lizard: 'man', bandit: 'man', banditbow: 'man', thug: 'man', guard: 'man', knight: 'man', trog: 'man', trogblade: 'man', trogbloat: 'man', mage2: 'man', mage3: 'man' };
  const sort = x => x.D ? 'man' : def(x).undead ? 'undead' : def(x).type || SORT[x.kind] || 'beast', unholy = x => /undead|fiend/.test(sort(x)), other = x => /undead|fiend|fey|elemental/.test(sort(x)), faithless = x => /fiend|fey|elemental/.test(sort(x));
  const NATIVE = camp ? ['ward', 'hex', 'self', 'rest', 'rays', 'bane'] : [], mine = a => a.k === 'pow' || NATIVE.includes(a.k) || camp && a.pool;
  const HARMFUL = ['whip', 'blast', 'entangle', 'glow', 'moon', 'storm', 'hexc', 'arms', 'dread', 'vamp', 'hypno', 'unholy', 'faithless', 'wrath', 'abjure', 'presence', 'mock', 'flurry', 'smack', 'quake', 'sick', 'bolt1', 'propel'];

  // ---------- pieces the campaign's engine does not have ----------
  if (camp) {
    P.hold = function (u, n, c, ids, zone) { this.dropConc(u); u.conc = { n, c, ids, ...(zone ? { zone: 1 } : {}) }; };
    P.zoneAt = function (k, t) { return (this.S.zones || []).find(z => z.k === k && z.tiles.includes(t)); };
    P.shove = function () { return push.apply(this, arguments); };
    P.dropConc = function (u) { const k = u.conc; if (!k) return; u.conc = null; u.mark = null; for (const i of k.ids || []) for (const c of k.c || ['bless']) this.S.units[i].cond[c] = 0; if (k.zone) { this.S.zones = (this.S.zones || []).filter(z => z.by !== u.id); for (const x of this.S.units) if (x.cond.web === u.id + 2) x.cond.web = 0; this.fx.zones(this.S.zones); } this.log(`${u.name} is no longer concentrating on ${k.n}.`); };
    P.fits = (x, a) => a.only === 'man' ? sort(x) === 'man' && !x.cond.para : a.only === 'living' ? !def(x).undead && !x.cond.daze : true;
    wrap('ac', function (o, u) { return Math.max(o(u), u.cond.bark ? 16 + (u.cond.shield ? 5 : 0) : 0) + (u.cond.faith ? 2 : 0); });
  }
  // Throws a unit back, or pulls it closer (dir -1), as far as there is room.
  async function push(t, from, n, dir = 1) {
    while (n-- > 0 && this.up(t)) { const F = this.tiles[t.tile], O = this.tiles[from], side = x => { const T = this.tiles[x]; return Math.abs((T.x - O.x) * (F.z - O.z) - (T.z - O.z) * (F.x - O.x)); }, to = this.near(t.tile).filter(x => { const T = this.tiles[x]; return !T.solid && !this.who(x) && T.h <= F.h + (dir < 0 ? 1 : 0) && (this.dist(x, from) - this.dist(t.tile, from)) * dir > 0; }).sort((x, y) => side(x) - side(y))[0]; if (to === undefined) return; const f = t.tile; t.tile = to; await this.fx.step(t, f, to); await this.trod(t, f); if (this.snare) await this.snare(t); if (this.tread && await this.tread(t)) return; }
  }

  // ---------- odds ----------
  // A weapon as it is right now: blessed, enchanted or swung with Wisdom.
  const armed = (a, w) => {
    if (!w.wpn || w.armed || !a.cond) return w; const c = a.cond; let hit = w.hit, dmg = w.dmg; const add = n => { const [k, s, b] = parse(dmg), t = b + n; dmg = `${k}d${s}${t > 0 ? '+' + t : t < 0 ? t : ''}`; };
    if (w.shil && c.shil) { const m = def(a).mod, n = Math.max(0, m.wis - m.str); hit += n; dmg = dmg.replace(/^1d6/, '1d8'); add(n); } if (c.sacred) hit += c.sacred; if (c.mweap) { hit++; add(1); } return { ...w, hit, dmg, armed: 1 };
  };
  wrap('atkInfo', function (o, a, t, w, ...r) { return o(a, t, armed(a, w), ...r); });
  P.lean = function (a, t, w, d, adv, dis) { if (t.cond.glow) adv.push('faerie fire'); if (a.vow === t.id) adv.push('vow of enmity'); if (t.cond.stun) adv.push('stunned'); if (a.cond.mocked) dis.push('mocked'); if (a.cond.fear || a.cond.rout) dis.push('frightened'); if (t.cond.pfe && other(a)) dis.push('protection from evil'); if (w.flank && this.S.units.some(x => x !== a && x.side === a.side && this.up(x) && this.dist(x.tile, t.tile) === 1)) adv.push('an ally beside the target'); if (a.cond.taunt && a.cond.taunt - 1 !== t.id) dis.push('ringing from the gauntlets'); };
  wrap('ac', function (o, u) { return o(u) + (u.cond.resil ? 1 : 0); });
  wrap('saveMod', function (o, u, ab) { let n = o(u, ab); if (this.S && u.side === 'hero') n += Math.max(0, ...this.S.units.filter(x => x.side === u.side && this.up(x) && def(x).aura && !inert(x) && this.dist(x.tile, u.tile) <= 2).map(x => def(x).aura)); return n; });
  // tilt: advantage or disadvantage that one particular save brings with it.
  wrap('saveLean', function (o, u, ab, why = '') { const D = def(u), t = this.tilt || 0; return u.cond.stun && /str|dex/.test(ab) ? -1 : Math.sign(o(u, ab) + ((D.cunning || u.cond.fort) && /int|wis|cha/.test(ab) ? 1 : 0) + (D.hardy && /venom|poison/i.test(why) ? 1 : 0) + t); });
  P.resist = async function (x, ab, dc, why, tilt = 0) { this.tilt = tilt; try { return await this.save(x, ab, dc, why); } finally { this.tilt = 0; } };
  wrap('d20', function (o, u, label, mod, m, dc, vs, x = {}) {
    const D = def(u); if (!D.ownluck || u.uses.ownluck || !/save$/.test(label) || x.raw) return o(u, label, mod, m, dc, vs, x);
    return o(u, label, mod, m, dc, vs, { ...x, before: async R => { if (x.before) await x.before(R); if (R.ok || R.total + 10 < dc) return; u.uses.ownluck = 1; const n = die(10); R.total += n; R.bless += n; R.aid = 'dark luck'; R.ok = R.total >= dc; this.log(`${u.name} calls on the Dark One's own luck.`); await this.fx.pop(u, "Dark One's luck"); } });
  });

  // Inspiration: a die for a roll that would have failed. Cutting words: a die off a foe's blow that would have landed.
  wrap('d20', function (o, u, label, mod, m, dc, vs, x = {}) {
    if (!this.S || x.raw || !dc) return o(u, label, mod, m, dc, vs, x); const hero = u.side === 'hero', b = !hero && this.S.units.find(b => b.side === 'hero' && b.D && def(b).cutting && this.up(b) && !inert(b) && b.res.react && (b.uses.insp || 0) < def(b).cutting && this.dist(b.tile, u.tile) <= 12);
    if (!(hero && u.cond.insp) && !b) return o(u, label, mod, m, dc, vs, x);
    return o(u, label, mod, m, dc, vs, { ...x, before: async R => {
      if (x.before) await x.before(R); if (hero && u.cond.insp && !R.ok && R.total + u.cond.insp >= dc && R.d !== 1) { const n = die(u.cond.insp); u.cond.insp = 0; R.total += n; R.bless += n; R.aid = 'inspiration'; R.ok = R.total >= dc; this.log(`${u.name} remembers the song: ${n} more.`); await this.fx.pop(u, `Inspired +${n}`); }
      else if (b && !/save$/.test(label) && R.ok && !R.crit && R.total - def(b).insp < dc && await this.fx.ask(b, `${u.name} is about to hit. Cutting Words?`, `Take 1d${def(b).insp} off the roll of ${R.total} against ${dc}. Uses your reaction and one inspiration, ${def(b).cutting - (b.uses.insp || 0)} left.`, words('Say it', 'Keep quiet'))) { const n = die(def(b).insp); b.res.react = 0; b.uses.insp = (b.uses.insp || 0) + 1; R.total -= n; R.bless -= n; R.aid = 'cutting words'; R.ok = R.total >= dc; this.log(`${b.name} says something unforgivable: ${n} less.`); await this.fx.pop(b, 'Cutting words'); }
    } });
  });

  // ---------- energy dice ----------
  // left: how many a mindwright still has. burn: spends n of them and gives the roll of one.
  const left = u => (def(u).psin || 0) - (u.uses.psi || 0), burn = (u, n = 1) => { u.uses.psi = (u.uses.psi || 0) + n; return die(def(u).psi); }, may = (u, d) => u.D && (def(u).disc || []).includes(d) && !u.t.disc && left(u) > 0;
  const MINDS = ['sliver', 'whis', 'lash', 'command', 'holdp', 'dread', 'hypno', 'bane', 'mock'];
  wrap('d20', function (o, u, label, mod, m, dc, vs, x = {}) {
    if (!this.S || x.raw || !dc) return o(u, label, mod, m, dc, vs, x); const D = def(u), c = u.cond, sv = /save$/.test(label), sp = this.spell, foe = sv && sp && sp.u.side !== u.side && sp.u; if (!(sv && c.sliver || u.D && D.psi && (c.dmode || !sv) || foe && foe.D && def(foe).disc)) return o(u, label, mod, m, dc, vs, x);
    const shift = (R, n, aid) => { R.total += n; R.bless += n; R.aid = aid; R.ok = R.total >= dc; };
    return o(u, label, mod, m, dc, vs, { ...x, before: async R => {
      if (x.before) await x.before(R); if (sv && c.sliver) { c.sliver = 0; shift(R, -die(4), 'splinter'); } if (sv && c.dmode && D.mind === 'listener' && D.lv >= 6) shift(R, die(4), 'closed door');
      if (sv && c.dmode && !R.ok && /(INT|WIS|CHA) save$/.test(label) && u.res.react && left(u) > 0 && R.total + D.psi >= dc && !inert(u)) { u.res.react = 0; const n = burn(u); shift(R, n, 'closed door'); this.log(`${u.name} closes the door on it: ${n} more.`); await this.fx.pop(u, `Defense +${n}`); }
      if (!sv && !R.ok && may(u, 'aim') && (R.pick ?? R.d) !== 1 && R.total + D.psi >= dc) { const n = die(D.psi); u.t.disc = 1; if (R.total + n >= dc) { u.uses.psi = (u.uses.psi || 0) + 1; shift(R, n, 'second look'); this.log(`${u.name} bends the blow back on course: ${n} more.`); await this.fx.pop(u, `Second look +${n}`); } }
      if (foe && R.ok && may(foe, 'id') && left(foe) > 1 && MINDS.includes(sp.a.id) && R.total - def(foe).psi < dc && await this.fx.ask(foe, `${u.name} is about to shake it off. A Little Doubt?`, `Take 1d${def(foe).psi} off the save of ${R.total} against ${dc}. Uses two energy dice, ${left(foe)} left.`, words('Insinuate', 'Let it go'))) { foe.t.disc = 1; const n = burn(foe, 2); shift(R, -n, 'a little doubt'); this.log(`${foe.name} whispers underneath it: ${n} less.`); await this.fx.pop(u, 'Doubt'); }
    } });
  });
  wrap('save', async function (o, u, ab, dc, why, ...r) {
    const ok = await o(u, ab, dc, why, ...r), sp = this.spell; if (!ok && u.D && def(u).sharp && /^losing /.test(why || '') && this.up(u) && (u.uses.sharp || 0) < def(u).sharp) { u.uses.sharp = (u.uses.sharp || 0) + 1; this.log(`${u.name}'s wake-up coil jolts them awake.`); await this.fx.pop(u, 'Wake-up coil'); return true; }
    if (ok && sp && sp.u.side !== u.side) { sp.saved.push(u.id); const p = sp.u; if (sp.cast && may(p, 'destr') && this.up(u) && !this.S.over && await this.fx.ask(p, `${u.name} resists. Lingering Ache?`, `1d${def(p).psi}+${def(p).mod.int} psychic to ${u.name}. Uses one energy die, ${left(p)} left.`, words('Hurt them', 'Let it go'))) { p.t.disc = 1; const n = burn(p) + def(p).mod.int; await this.fx.pop(u, 'Lingering ache'); sp.off = 1; await this.hurt(u, n, 'psychic', { by: p }); sp.off = 0; } } return ok;
  });
  // What a caster adds to the damage of a spell. One roll for everyone in an area, and once only for spells that roll for each bolt.
  async function amplify(sp, t, n, dt) {
    const { u, a } = sp, D = def(u), one = /atk|rays|missile/.test(a.k) || a.p === 'bolt1', half = sp.saved.includes(t.id); if (one && sp.add != null) return n;
    if (sp.add == null) { sp.add = (D.firearm && sp.cast ? die(8) : 0) + (D.savant && /acid|fire|necrotic|poison/.test(dt) ? D.savant : 0) + (u.cond.amode && D.mind === 'mover' && D.lv >= 6 ? D.mod.int : 0); if (u.cond.amode && a.dmg && left(u) > 0 && !half && n < avg(a.dmg) && await this.fx.ask(u, `${a.n} lands softly. Push harder?`, `Leaning In: roll the damage again and keep the better. It was ${n}. Uses one energy die, ${left(u)} left.`, words('Push', 'Leave it'))) { burn(u); const k = roll(a.dmg); sp.more = Math.max(0, k - n); this.log(`${u.name} pushes: ${k} instead of ${n}.`); await this.fx.pop(u, 'Pushed'); } sp.add += sp.more || 0; }
    return n + (half ? sp.add >> 1 : sp.add);
  }

  // ---------- hits and harm ----------
  // Damage that joins the blow itself: a half-orc's savage critical, and a goblin's fury.
  P.more = function (a, t, w, crit) { const D = def(a); let n = 0, note = ''; if (w.once && !a.t.once) { a.t.once = 1; n += roll(w.once, crit); } if (D.savage && crit && w.wpn && w.melee) n += roll(`1d${parse(w.dmg)[1]}`); if (D.fury && w.wpn && !a.uses.fury && def(t).big && t.hp > 0) { a.uses.fury = 1; n += D.fury; note = ' with the Fury of the Small'; } return { n, note }; };
  const words = (yes, no) => ({ yes, no });
  // What follows a hit: holy fire, curses, vines and ice.
  P.onHit = async function (a, t, w, crit) {
    const D = def(a), c = a.cond, o = { crit, by: a };
    if (w.cold && w.melee && this.up(a) && a.side !== t.side) { await this.fx.pop(a, 'Frost'); await this.hurt(a, w.cold, 'cold', { by: t, quiet: 1 }); }
    if (w.taunt && this.up(t)) { t.cond.taunt = a.id + 1; await this.fx.pop(t, 'Ringing'); }
    if (w.wpn && c.brand && !t.dead) { const n = c.brand; this.dropConc(a); await this.fx.pop(a, 'Burning mark'); await this.hurt(t, roll(n + 'd6', crit), 'radiant', o); }
    if (w.wpn && c.favor && !t.dead) await this.hurt(t, roll('1d4', crit), 'radiant', o);
    if (a.hexed === t.id && !t.dead) await this.hurt(t, roll('1d6', crit), 'necrotic', o);
    if (D.smite && !a.was && w.wpn && w.melee && !t.dead && t.hp > 0 && a.slots && a.slots.some(n => n) && !this.S.over) {
      const l = crit ? a.slots.reduce((k, n, i) => n ? i : k, 0) : a.slots.findIndex(n => n), n = Math.min(5, 2 + l) + (unholy(t) ? 1 : 0);
      if (await this.fx.ask(a, `${crit ? 'A critical hit on' : 'You hit'} ${t.name}. Smite?`, `Divine Smite adds ${crit ? n * 2 : n}d8 radiant damage${unholy(t) ? ', with one more die against the unholy' : ''}. Uses a level ${l + 1} slot, ${a.slots[l]} left. ${t.name} has ${t.hp} hit points.`, words('Smite', 'Save the slot'))) { a.slots[l]--; await this.fx.pop(a, 'Divine smite'); this.log(`${a.name} smites ${t.name}.`); await this.hurt(t, roll(`${n}d8`, crit), 'radiant', o); }
    }
    if (D.stun && w.wpn && w.melee && this.up(t) && !t.cond.stun && (a.uses.ki || 0) < D.stun && !this.S.over && await this.fx.ask(a, `You hit ${t.name}. Stunning Strike?`, `1 ki, ${D.stun - (a.uses.ki || 0)} left. ${t.name} must pass a DC ${D.dc} Constitution save or lose its next turn, and attacks against it have advantage.`, words('Stun', 'Save the ki'))) { a.uses.ki = (a.uses.ki || 0) + 1; if (await this.resist(t, 'con', D.dc, 'Stunning Strike')) await this.fx.pop(t, 'Resisted'); else { t.cond.stun = 1; t.cond.dodge = 0; t.res.react = 0; if (t.conc) this.dropConc(t); this.log(`${t.name} is stunned.`); await this.fx.pop(t, 'Stunned'); } }
    if (c.ensnare && w.wpn && this.up(t)) { const dc = c.ensnare; if (await this.resist(t, 'str', dc, 'the vines', def(t).big ? 1 : 0)) { this.dropConc(a); await this.fx.pop(t, 'Resisted'); } else { c.ensnare = 0; const k = { n: 'Ensnaring strike', c: ['ensn', 'web', 'vines'], ids: [t.id], pw: 'ensnare' }; a.conc = k; bindTo(t, a, dc); t.cond.ensn = 1; await this.fx.pop(t, 'Ensnared'); } }
  };
  const bindTo = (t, a, dc) => { Object.assign(t.cond, { web: a.id + 2, wdc: dc, vines: dc }); t.res.move = 0; };
  wrap(camp ? 'attack' : 'strike', async function (o, a, t, w) {
    if (camp) { a.cond.sanct = 0; if (t.cond.sanct && a.side !== t.side && !await this.save(a, 'wis', t.cond.sanct, 'Sanctuary')) { await this.fx.pop(a, 'Turned aside'); return false; } } const was = this.flying; this.flying = w.wpn && !w.melee ? a.id : null; try { return await o(a, t, { ...armed(a, w), cold: t.temp > 0 ? t.cold || 0 : 0 }); } finally { this.flying = was; if (w.k === 'atk' || w.wpn) a.cond.mocked = 0; }
  });
  wrap('hurt', async function (o, t, n, dt, x = {}) {
    if (t.dead) return; if (this.flying != null && x.by && x.by.id === this.flying && t.D && def(t).deflect && t.res.react && this.up(t) && !inert(t) && /slashing|piercing|bludgeoning/.test(dt)) { t.res.react = 0; const k = die(10) + def(t).deflect; n = Math.max(0, n - k); this.log(`${t.name} catches the shot: ${k} less damage.`); await this.fx.pop(t, n ? 'Deflected' : 'Caught it'); if (!n) return; }
    const sp = this.spell; if (sp && !sp.off && x.by === sp.u && t.side !== sp.u.side && n > 0) { n = await amplify.call(this, sp, t, n, dt); if (sp.u.cond.amode && dt === 'psychic' && (def(t).res || []).includes('psychic')) n *= 2; }
    if (dt === 'psychic' && (t.cond.dmode || t.cond.fort) && !(def(t).res || []).includes('psychic')) n >>= 1;
    if (t.D && x.by && x.by.side !== t.side && 'crit' in x && n > 0 && may(t, 'back') && t.res.react && this.up(t) && !inert(t) && !this.S.over && await this.fx.ask(t, `${x.by.name} hits you for ${n}. Hand It Back?`, `Two rolls of 1d${def(t).psi} come off the damage, and ${x.by.name} takes them on a failed DC ${def(t).dc} Wisdom save. Uses your reaction and one energy die, ${left(t)} left.`, words('Push back', 'Take the hit'))) { t.res.react = 0; t.t.disc = 1; const k = burn(t) + die(def(t).psi); n = Math.max(0, n - k); this.log(`${t.name} throws ${k} of it back.`); await this.fx.pop(t, 'Backlash'); const b = x.by; if (this.up(b) && !await this.save(b, 'wis', def(t).dc, 'the backlash')) await this.hurt(b, k, 'psychic', { by: t, quiet: 1 }); if (!n) return; }
    const was = t.hp + (t.temp || 0), shaped = t.was, by = x.by, D = def(t); await o(t, n, dt, x); const lost = t.was !== shaped || t.hp + (t.temp || 0) < was; if (!t.temp) t.cold = 0; if (!lost) return;
    if (t.cond.hypno) { t.cond.hypno = 0; await this.fx.pop(t, 'Awake'); } if (t.cond.rout && t.cond.rout.hurt) t.cond.rout = 0; if (t.cond.root) t.cond.root = t.cond.fear = 0;
    if (t.dead && by && by !== t && by.D && def(by).patron === 'fiend' && this.up(by) && by.side !== t.side) { const k = Math.max(1, def(by).mod.cha + def(by).lv); if (k > (by.temp || 0)) { by.temp = k; by.cold = 0; await this.fx.pop(by, `+${k} ward`); this.log(`The Fiend rewards ${by.name} with ${k} temporary hit points.`); } }
    if (!by || by.side === t.side || !t.D || t.was || x.quiet || !this.up(t) || inert(t) || !t.res.react || this.S.over) return;
    const sl = D.rebuke && t.slots ? t.slots.findIndex(k => k) : -1, one = D.rebuke1 && !t.uses.rebuke1; if ((one || sl >= 0) && this.up(by) && this.dist(by.tile, t.tile) <= 12 && this.cover(t.tile, by.tile) < 9 && await this.fx.ask(t, `${by.name} hurts you. Hellish Rebuke?`, `${one ? 3 : 2 + sl}d10 fire to ${by.name}, half on a DC ${D.rdc} Dexterity save. ${one ? 'From your infernal blood, once a battle.' : `Uses a level ${sl + 1} slot.`}`, words('Burn them', 'Let it go'))) {
      if (one) t.uses.rebuke1 = 1; else t.slots[sl]--; t.res.react = 0; this.log(`${t.name} answers with hellfire.`); await this.fx.pop(t, 'Hellish rebuke'); const d = roll(`${one ? 3 : 2 + sl}d10`), ok = await this.save(by, 'dex', D.rdc, 'Hellish Rebuke'); await this.hurt(by, ok ? d >> 1 : d, 'fire', { by: t, quiet: 1 }); return;
    }
    if (D.mist && !t.uses.mist && t.hp < t.max / 2) {
      const F = this.foesOf(t), L = this.tiles.filter(T => !T.solid && !this.who(T.id) && this.dist(t.tile, T.id) <= 12 && this.cover(t.tile, T.id) < 9), far = T => Math.min(...F.map(f => this.dist(f.tile, T.id))), to = L.sort((p, q) => far(q) - far(p))[0];
      if (to && await this.fx.ask(t, 'Vanish into the mist?', 'Misty Escape, once a battle: disappear and appear up to 60 ft away, unseen until you attack.', words('Vanish', 'Stand firm'))) { t.uses.mist = 1; t.res.react = 0; t.cond.web = 0; const f = t.tile; t.tile = to.id; t.cond.hidden = 1; await this.fx.tele(t, f, to.id); }
    }
  });
  wrap('dropConc', function (o, u) { const k = u.conc; if (!k) return; o(u); u.hexed = null; if (k.pw === 'ensnare') for (const i of k.ids || []) this.S.units[i].cond.web = 0; });

  // ---------- the turn ----------
  // Runs when a turn begins. True means the turn is lost.
  P.dawn = async function (u) {
    for (const x of this.S.units) if (x.cond.taunt === u.id + 1) x.cond.taunt = 0; if (u.cond.lash) { u.cond.lash = 0; u.res.move = 0; await this.fx.pop(u, 'Cannot move'); }
    const c = u.cond, foe = u.side === 'foe'; if (c.hero && this.up(u) && c.hero > (u.temp || 0)) { u.temp = c.hero; await this.fx.pop(u, `+${c.hero} ward`); }
    if (foe) await this.trod(u, null); if (c.ensn && this.up(u)) { this.log(`The vines cut into ${u.name}.`); await this.hurt(u, roll('1d6'), 'piercing'); } if (!this.up(u) || this.S.over) return false;
    if (c.stun) { c.stun = 0; this.log(`${u.name} is stunned.`); await this.fx.pop(u, 'Stunned'); u.res.react = 0; return true; }
    if (c.root) { u.res.move = c.root === 2 ? u.res.move >> 1 : 0; if (c.root === 2) c.root = 0; } if (c.hypno) { this.log(`${u.name} stands and stares.`); await this.fx.pop(u, c.hypno === 2 ? 'Asleep' : 'Entranced'); u.res.react = 0; return true; }
    if (c.rout && foe) { u.res.react = 0; if (c.web) u.res.move = 0; await run.call(this, u); return true; } return false;
  };
  // Away from everyone, as far as the legs carry.
  async function run(u) { const R = this.reach(u, u.res.move * 2), F = this.foesOf(u), gap = k => Math.min(...F.map(f => this.dist(+k, f.tile))), k = Object.keys(R).filter(k => R[k].stop).sort((a, b) => gap(b) - gap(a) || R[a].cost - R[b].cost)[0]; await this.fx.pop(u, 'Flees'); if (k != null && +k !== u.tile) await this.walk(u, this.path(R, +k)); }
  // Light burns the foes who step into it, once a turn.
  P.trod = async function (u, from) { if (u.side !== 'foe' || !this.up(u) || u.t.moon) return; const z = (this.S.zones || []).find(z => z.k === 'moon' && z.tiles.includes(u.tile)); if (!z || from != null && z.tiles.includes(from)) return; u.t.moon = 1; await beam.call(this, u, z); };
  async function beam(u, z) { const n = roll(z.dmg); await this.fx.pop(u, 'Moonbeam'); const ok = await this.save(u, 'con', z.dc, 'the moonlight'); await this.hurt(u, ok ? n >> 1 : n, 'radiant', { by: this.S.units[z.by] }); }
  wrap('finish', async function (o) {
    const u = this.cur; if (u && u.t) u.t.careful = 0; await o(); if (this.S.over || !u) return; u.cond.mocked = 0; for (const t of this.S.units) if (Array.isArray(t.cond.fear) && t.cond.fear[0] === u.id && this.S.round > t.cond.fear[1]) t.cond.fear = 0; if (!this.up(u)) return; const c = u.cond;
    if (c.rout && c.rout.again && await this.save(u, 'wis', c.rout.dc, 'the fear')) { c.rout = 0; await this.fx.pop(u, 'Steadied'); }
    if (c.vines && c.web && await this.save(u, 'str', c.vines, 'the vines')) { c.web = c.vines = c.ensn = 0; await this.fx.pop(u, 'Free'); }
  });
  // Beasts turn back before anyone counts the wounded.
  wrap('settle', async function (o, ...r) { for (const u of this.S.units) if (u.was) await this.unshape(u); return o(...r); });

  // ---------- what a hero may do ----------
  const LIVE = (g, u, a) => a.again && u.conc && u.conc.pw === a.p, gone = (g, u) => u.hexed != null && !g.up(g.S.units[u.hexed]);
  wrap('slotFor', function (o, u, a) { if (LIVE(this, u, a) || a.p === 'hexc' && gone(this, u) || a.p === 'cannon' && !u.uses.cannon) return 0; return o(u, a); });
  wrap('aims', function (o, a) { return a.k === 'pow' ? !!a.aim : mine(a) && !a.pool ? ['ward', 'hex', 'rays', 'rest'].includes(a.k) : o(a); });
  const near = (g, u, r) => g.spied(u).filter(x => g.dist(x.tile, u.tile) <= r && g.cover(u.tile, x.tile) < 9), spentTo = (u, top) => u.slots ? u.slots.findIndex((n, i) => i < top && n < def(u).slots[i]) : -1;
  const poor = (u, a) => a.max - (u.uses[a.key] || 0) < a.cost && 'Not enough sorcery points', pay = (u, a) => { u.uses[a.key] += a.cost - 1; };
  const WHY = {
    amode: (g, u) => u.cond.amode && 'Already on', dmode: (g, u) => u.cond.dmode && 'Already on', field: (g, u) => u.temp >= def(u).lv && 'Still protected', cannon: (g, u, a) => u.cond.cannon === a.form && 'Already built',
    sacred: (g, u) => u.cond.sacred && 'Your weapons already shine', unholy: (g, u, a) => !near(g, u, a.range).some(unholy) && 'No undead or fiends in range', faithless: (g, u, a) => !near(g, u, a.range).some(faithless) && 'Nothing of that kind in range', arms: (g, u, a) => !near(g, u, a.rad).length && 'No foe in range', presence: (g, u, a) => !near(g, u, a.rad).length && 'No foe in range',
    agath: (g, u) => u.temp > 0 && u.cold && 'Still protected', vigor: (g, u) => u.temp > 4 && 'Still protected', flurry: (g, u) => !u.t.ssw && 'Attack with your weapon first', font: (g, u, a) => poor(u, a) || (u.slots[a.give - 1] >= def(u).slots[a.give - 1] ? 'No spent slot of that level' : ''), quicken: (g, u, a) => poor(u, a) || u.t.quick && 'Already done', careful: (g, u, a) => poor(u, a) || u.t.careful && 'Already done', natrec: (g, u, a) => spentTo(u, a.top) < 0 && 'No spent slots', shil: (g, u) => u.cond.shil && 'Already glowing', moonheal: (g, u) => u.hp >= u.max && 'Already at full health', bane: (g, u, a) => !near(g, u, a.range).some(x => !x.cond.bane) && 'No foe in range'
  };
  wrap('options', function (o, u) {
    return o(u).filter(a => !(u.was && a.id === 'pot') && !(a.need && u.cond.cannon !== a.need)).map(a => {
      if (u.t.quick && !a.why && u.t.actSpell && this.slotFor(u, a) > 0) return { ...a, why: 'Only one spell a turn may use a slot' };
      if (a.pair && !a.why && u.t.pair === a.id) return { ...a, why: 'Now use the other one' }; if (!mine(a) || a.why && !/^Still concentrating|^Already concentrating/.test(a.why)) return a; let why = '';
      if (a.p === 'hexc' && u.hexed != null && !gone(this, u)) why = 'The cursed foe still stands'; else if (a.conc && u.conc && u.conc.n === a.n && !LIVE(this, u, a) && a.p !== 'hexc') why = 'Still concentrating on it';
      else { const f = WHY[a.p || a.k]; why = f && f(this, u, a) || (this.aims(a) && !this.targets(u, a).length ? a.aim === 'ally' || /ward|rest/.test(a.k) ? 'Nobody in range needs it' : 'No target in range' : ''); } return { ...a, why };
    });
  });
  wrap('targets', function (o, u, a) {
    if (!mine(a) || a.pool) return o(u, a); const S = this.S, r = a.far || a.range || 1, see = t => r === 1 || t === u.tile || this.cover(u.tile, t) < 9, foes = a.aim === 'foe' || /hex|rays/.test(a.k);
    if (foes) return this.spied(u).filter(x => (!a.only || this.fits(x, a)) && this.dist(x.tile, u.tile) <= r && see(x.tile) && !(a.p === 'vow' && u.vow === x.id) && !(a.p === 'hexc' && u.hexed === x.id)).map(x => x.tile);
    if (a.aim === 'ally' || /ward|rest/.test(a.k)) return S.units.filter(x => x.side === u.side && !x.dead && !x.bound && !x.safe && this.dist(x.tile, u.tile) <= r && see(x.tile) && (a.hurt ? x.hp < x.max : a.k === 'rest' ? this.up(x) && (x.cond.para || x.cond.blind) : this.up(x) && !x.cond[a.p === 'inspire' ? 'insp' : a.eff || a.p] && !(a.p === 'inspire' && x === u) && (a.p === 'elixir' ? x.D : x.D || /faith|sanct|pfe/.test(a.eff || a.p)))).map(x => x.tile);
    const L = this.spied(u); if (a.aim === 'burst') return this.tiles.filter(T => this.dist(u.tile, T.id) <= a.range && L.some(f => this.dist(f.tile, T.id) <= a.rad) && this.cover(u.tile, T.id) < 9 && this.areaSpied(u, this.burst(T.id, a.rad)).length).map(T => T.id);
    if (a.aim === 'cone') return this.tiles.filter(T => T.id !== u.tile && this.dist(u.tile, T.id) <= 3).map(T => T.id).filter(t => this.areaSpied(u, this.cone(u.tile, t, a.range)).length); return [];
  });
  P.zone = function (u, a, t) { return a.aim === 'cone' ? this.cone(u.tile, t, a.range) : this.burst(t, a.rad); };
  if (P.area) wrap('area', function (o, u, a, t) { return a.k === 'pow' ? this.zone(u, a, t) : o(u, a, t); });
  P.catches = function (u, a, A) { return this.areaFoes(u, A).concat(a.safe || a.p === 'moon' || u.t && u.t.careful ? [] : this.S.units.filter(x => x.side === u.side && x !== u && this.up(x) && A.includes(x.tile))); };
  if (P.areaAll) wrap('areaAll', function (o, u, a, A) { return a.k === 'pow' ? this.catches(u, a, A) : u.t && u.t.careful ? this.areaFoes(u, A) : o(u, a, A); });
  wrap('act', async function (o, u, id, t) { const a = this.options(u).find(x => x.id === id); if (!a || a.why) return false; if (a.p && HARMFUL.includes(a.p)) u.cond.sanct = 0; if (camp && a.pool) return sleep.call(this, u, a, t);
    const was = this.spell; let did; if (!a.wpn && u.side === 'hero') this.spell = { u, a, saved: [], cast: !!(a.slot || a.cantrip) }; const sp = this.spell; try { did = await o(u, id, t); } finally { this.spell = was; }
    if (did && a.id === 'warp' && !u.uses.warp) { u.uses.warp = 1; u.uses.psi--; } if (did && a.suck) for (const x of this.areaFoes(u, this.burst(t, a.rad))) if (!sp.saved.includes(x.id) && this.up(x)) await push.call(this, x, t, 4, -1);
    if (did && ['stride', 'haste', 'slow', 'inflict', 'crush'].includes(a.id) && may(u, 'bio') && this.up(u) && !this.S.over && !(u.temp > 0) && await this.fx.ask(u, 'The spell runs back through you. Warm Glow?', `Gain 1d${def(u).psi}+${def(u).mod.int} temporary hit points. Uses one energy die, ${left(u)} left.`, words('Take it in', 'Let it go'))) { u.t.disc = 1; u.temp = burn(u) + def(u).mod.int; u.cold = 0; await this.fx.pop(u, `+${u.temp} ward`); }
    if (did && a.pair && u.was) u.t.pair = a.id; return did; });

  // ---------- what each power does ----------
  const keep = (g, u, a, c, ids, zone) => { g.hold(u, a.n, c, ids, zone); u.conc.pw = a.p; };
  // Foes that must save or suffer a condition. Returns those who failed.
  async function test(g, u, a, L, ab, bad, tilt = () => 0) { const dc = a.dc || def(u).dc, F = []; for (const x of L) { if (g.S.over) break; g.wake(x); if (await g.resist(x, ab, dc, a.n, tilt(x))) await g.fx.pop(x, 'Resisted'); else { F.push(x); await g.fx.pop(x, bad); } } return F; }
  // What a failed save brings besides the damage.
  async function after(g, u, a, x) {
    if (!g.up(x) || g.S.over) return; if (a.then === 'sliver') x.cond.sliver = 1; if (a.then === 'lash') { x.res.react = 0; x.cond.lash = 1; await g.fx.pop(x, 'Lashed'); } if (a.then === 'numb') { x.res.react = 0; x.cond.mocked = 1; await g.fx.pop(x, 'Reeling'); }
    if (a.then === 'flat' && !x.cond.prone) { x.cond.prone = 1; await g.fx.pop(x, 'Prone'); } if (a.then === 'whis' && x.res.react && !x.cond.web && !inert(x)) { x.res.react = 0; const m = x.res.move; x.res.move = def(x).spd >> 1; await run.call(g, x); x.res.move = m; }
  }
  const dmgOf = (a, over) => { let n = roll(a.dmg); if (a.up) for (let i = 0; i < over; i++) n += roll(a.up); return n; };
  const afraid = x => (def(x).brave ? 1 : 0), POW = {
    async smack(u, a, t, T, lv, over) { await this.fx.cast(u, a, T, 1); this.wake(t); const n = dmgOf(a, over), ok = await this.save(t, a.save, a.dc || def(u).dc, a.n); if (ok && !a.half) return this.fx.pop(t, 'Resisted'); await this.hurt(t, ok ? n >> 1 : n, a.dt, { by: u }); if (!ok) await after(this, u, a, t); },
    async quake(u, a, t, T, lv, over) { const A = this.zone(u, a, T), L = this.catches(u, a, A), n = dmgOf(a, over); await this.fx.cast(u, a, T, L.length); await this.fx.area(A, a.dt === 'psychic' ? 'psychic' : a.dt, a.aim === 'cone' ? u.tile : T); this.log(`${u.name}: ${a.n}.`); for (const x of L) { if (this.S.over) break; this.wake(x); const ok = await this.save(x, a.save, a.dc || def(u).dc, a.n); await this.hurt(x, ok ? n >> 1 : n, a.dt, { by: u }); if (!ok) await after(this, u, a, x); } },
    async sick(u, a, t, T, lv, over) { if (await this.attack(u, t, over ? { ...a, dmg: 2 + over + 'd8' } : a) && this.up(t) && !await this.save(t, 'con', def(u).dc, a.n)) { t.cond.mocked = 1; await this.fx.pop(t, 'Sickened'); } },
    async bolt1(u, a, t) { if (await this.attack(u, t, a) && this.up(t) && !this.S.over) await push.call(this, t, u.tile, 1); },
    async brand(u, a, t, T, lv, over) { keep(this, u, a, ['brand'], [u.id]); u.cond.brand = 2 + over; await this.fx.cast(u, a, u.tile); await this.fx.pop(u, 'Brand ready'); },
    async fort(u, a, t, T) { keep(this, u, a, ['fort'], [t.id]); t.cond.fort = 1; await this.fx.cast(u, a, T); await this.fx.pop(t, a.n); },
    async field(u) { u.temp = def(u).lv; u.cold = 0; await this.fx.pop(u, `+${u.temp} ward`); },
    async cannon(u, a) { u.uses.cannon = 1; u.cond.cannon = a.form; await this.fx.cast(u, a, u.tile); this.log(`${u.name} unfolds a small cannon.`); await this.fx.pop(u, { cfire: 'Flamethrower', cbolt: 'Ballista', cward: 'Protector' }[a.form]); },
    async cward(u, a) { const n = roll('1d8') + def(u).mod.int; await this.fx.cast(u, a, u.tile); for (const x of this.S.units) if (x.side === u.side && this.up(x) && this.dist(x.tile, u.tile) <= a.rad && n > (x.temp || 0)) { x.temp = n; x.cold = 0; this.fx.pop(x, `+${n} ward`); } this.log(`The cannon wraps everyone near it in a ward of ${n}.`); },
    async elixir(u, a, t, T) { const k = die(4), c = t.cond; await this.fx.cast(u, a, T); if (k === 1) { this.log(`${t.name} drinks. It heals.`); await this.mend(t, roll('2d4') + def(u).mod.int, u); return; } if (k === 2) { c.stride = 1; if (t === u) u.res.move += 2; } if (k === 3) c.resil = 1; if (k === 4) c.bless = 1; const w = ['', '', 'Swiftness', 'Resilience', 'Boldness'][k]; this.log(`${t.name} drinks an elixir of ${w.toLowerCase()}.`); await this.fx.pop(t, w); },
    async amode(u, a) { u.cond.amode = 1; u.cond.dmode = 0; await this.fx.cast(u, a, u.tile); await this.fx.pop(u, a.n); }, async dmode(u, a) { u.cond.dmode = 1; u.cond.amode = 0; await this.fx.cast(u, a, u.tile); await this.fx.pop(u, a.n); },
    async propel(u, a, t, T) {
      const D = def(u); await this.fx.cast(u, a, T, 1); this.wake(t); if (await this.save(t, 'str', D.dc, a.n)) { u.uses.psi--; return this.fx.pop(t, 'Stands firm'); } const n = die(D.psi); this.log(`${u.name} ${a.warp ? 'folds the space around' : a.dir ? 'drags' : 'throws'} ${t.name}${a.warp ? '' : `, ${n * 5} ft`}.`);
      if (D.mind === 'mover') { t.res.react = 0; await this.hurt(t, n, 'force', { by: u }); if (!this.up(t) || this.S.over) return; }
      if (!a.warp) return push.call(this, t, u.tile, n, a.dir || 1); const H = this.foesOf(t), far = i => Math.min(...H.map(h => this.dist(h.tile, i))), L = this.tiles.filter(q => !q.solid && !this.who(q.id) && this.dist(u.tile, q.id) <= 6 && this.cover(u.tile, q.id) < 9), to = L.sort((p, q) => far(q.id) - far(p.id) || p.id - q.id)[0]; if (!to) return; const f = t.tile; t.tile = to.id; t.cond.web = 0; await this.fx.tele(t, f, to.id); await this.trod(t, f); if (this.snare) await this.snare(t); if (this.tread) await this.tread(t);
    },
    async flurry(u, a, t, T) { let x = t; for (let i = 0; i < 2 && !this.S.over && this.up(u); i++) { if (!this.up(x)) x = this.spied(u).find(y => this.targets(u, a).includes(y.tile)); if (!x) break; if (await this.attack(u, x, { ...a, k: 'atk', max: 0 }) && a.trip && this.up(x) && !x.cond.prone && !def(x).big && !await this.save(x, 'dex', def(u).dc, 'the sweep')) { x.cond.prone = 1; this.log(`${x.name} is swept off their feet.`); await this.fx.pop(x, 'Prone'); } } },
    async mock(u, a, t, T) { await this.fx.cast(u, a, T, 1); this.wake(t); if (await this.save(t, 'wis', def(u).dc, a.n)) return this.fx.pop(t, 'Unmoved'); t.cond.mocked = 1; this.log(`${u.name} says something about ${t.name}'s mother.`); await this.hurt(t, roll(a.dmg), 'psychic', { by: u }); },
    async inspire(u, a, t, T) { t.cond.insp = def(u).insp; await this.fx.cast(u, a, T); this.log(`${u.name} inspires ${t.name}.`); await this.fx.pop(t, 'Inspired'); },
    async font(u, a) { pay(u, a); u.slots[a.give - 1]++; await this.fx.cast(u, a, u.tile); await this.fx.pop(u, 'Slot made'); },
    async quicken(u, a) { pay(u, a); u.res.act++; u.t.quick = 1; await this.fx.cast(u, a, u.tile); await this.fx.pop(u, 'Quickened'); },
    async careful(u, a) { u.t.careful = 1; await this.fx.pop(u, 'Careful'); },
    async lay(u, a, t, T) { const left = a.left ?? a.max, n = Math.min(left, t.max - t.hp); u.uses.lay += n - 1; await this.fx.cast(u, a, T); await this.mend(t, n, u); },
    async sacred(u, a) { u.cond.sacred = Math.max(1, def(u).mod.cha); await this.fx.cast(u, a, u.tile); this.log(`${u.name}'s weapons shine.`); await this.fx.pop(u, 'Sacred weapon'); },
    async unholy(u, a) { const L = near(this, u, a.range).filter(a.p === 'unholy' ? unholy : faithless); await this.fx.cast(u, a, u.tile, L.length); this.log(`${u.name} raises a holy symbol.`); for (const x of await test(this, u, a, L, 'wis', 'Turned')) x.cond.rout = { dc: def(u).dc, hurt: 1 }; },
    faithless(...r) { return POW.unholy.apply(this, r); },
    async wrath(u, a, t, T) { await this.fx.cast(u, a, T, 1); this.wake(t); const ab = this.saveMod(t, 'str') >= this.saveMod(t, 'dex') ? 'str' : 'dex'; if (await this.save(t, ab, def(u).dc, a.n)) return this.fx.pop(t, 'Resisted'); bindTo(t, u, def(u).dc); this.log(`Vines hold ${t.name}.`); await this.fx.pop(t, 'Held by vines'); },
    async vow(u, a, t, T) { await this.fx.cast(u, a, T); u.vow = t.id; this.wake(t); this.log(`${u.name} swears enmity against ${t.name}.`); await this.fx.pop(t, 'Sworn enemy'); },
    async abjure(u, a, t, T) { await this.fx.cast(u, a, T, 1); const F = await test(this, u, a, [t], 'wis', 'Frightened', x => (unholy(x) ? -1 : 0) + afraid(x)); t.cond.root = F.length ? 1 : 2; if (F.length) { t.cond.fear = 1; this.log(`${t.name} cannot move for fear.`); } },
    async favor(u, a) { keep(this, u, a, ['favor'], [u.id]); u.cond.favor = 1; await this.fx.cast(u, a, u.tile); await this.fx.pop(u, a.n); }, async ensnare(u, a) { keep(this, u, a, ['ensnare'], [u.id]); u.cond.ensnare = def(u).dc; await this.fx.cast(u, a, u.tile); await this.fx.pop(u, 'Thorns ready'); },
    async hero(u, a, t, T) { keep(this, u, a, ['hero'], [t.id]); t.cond.hero = Math.max(1, def(u).mod.cha); t.temp = Math.max(t.temp || 0, t.cond.hero); t.cond.fear = 0; await this.fx.cast(u, a, T); await this.fx.pop(t, a.n); }, async pfe(u, a, t, T) { keep(this, u, a, ['pfe'], [t.id]); t.cond.pfe = 1; await this.fx.cast(u, a, T); await this.fx.pop(t, 'Protected'); }, async mweap(u, a, t, T) { keep(this, u, a, ['mweap'], [t.id]); t.cond.mweap = 1; await this.fx.cast(u, a, T); await this.fx.pop(t, a.n); },
    async shil(u, a) { u.cond.shil = 1; await this.fx.cast(u, { ...a, look: 'nature' }, u.tile); await this.fx.pop(u, a.n); },
    async whip(u, a, t) { if (await this.attack(u, t, a) && this.up(t) && !def(t).big && this.dist(u.tile, t.tile) > 1) await push.call(this, t, u.tile, 2, -1); },
    async blast(u, a, t) { let x = t; for (let i = 0; i < a.beams && !this.S.over && this.up(u); i++) { if (!this.up(x)) x = this.spied(u).filter(y => this.targets(u, a).includes(y.tile)).sort((y, z) => this.dist(y.tile, x.tile) - this.dist(z.tile, x.tile))[0]; if (!x) break; if (await this.attack(u, x, a) && a.push && this.up(x) && !this.S.over) await push.call(this, x, u.tile, a.push); } },
    async entangle(u, a, t, T) { const A = this.burst(T, a.rad), L = this.areaFoes(u, A); await this.fx.cast(u, a, T, L.length); keep(this, u, a, [], [], 1); (this.S.zones ||= []).push({ k: 'vine', tiles: A.filter(i => !this.tiles[i].solid), by: u.id, dc: def(u).dc }); this.fx.zones(this.S.zones); for (const x of await test(this, u, a, L, 'str', 'Held by vines')) { x.cond.web = u.id + 2; x.cond.wdc = def(u).dc; x.res.move = 0; } },
    async glow(u, a, t, T) { const L = this.areaFoes(u, this.burst(T, a.rad)); await this.fx.cast(u, a, T, L.length); const F = await test(this, u, a, L, 'dex', 'Outlined'); if (F.length) { keep(this, u, a, ['glow'], F.map(x => x.id)); for (const x of F) { x.cond.glow = 1; x.cond.hidden = 0; } } },
    async moon(u, a, t, T, lv) { const old = LIVE(this, u, a) && (this.S.zones || []).find(z => z.by === u.id && z.k === 'moon'), A = this.burst(T, a.rad).filter(i => !this.tiles[i].solid), n = lv > 2 ? lv : 2; await this.fx.cast(u, a, T, 0); await this.fx.area(A, 'radiant', T); if (old) old.tiles = A; else { keep(this, u, a, [], [], 1); (this.S.zones ||= []).push({ k: 'moon', light: 1, tiles: A, by: u.id, dc: def(u).dc, dmg: n + 'd10' }); } this.fx.zones(this.S.zones); this.log(`${old ? 'The moonbeam moves' : u.name + ' calls down moonlight'}.`); for (const x of this.areaFoes(u, A)) this.wake(x); },
    async storm(u, a, t, T, lv, over) { const A = this.burst(T, a.rad), L = this.catches(u, a, A), live = LIVE(this, u, a); if (!live) { keep(this, u, a, [], []); u.conc.dmg = 3 + over + 'd10'; } const n = roll(u.conc.dmg || '3d10'); await this.fx.cast(u, a, T, L.length); await this.fx.area(A, 'lightning', T); this.log(`${u.name} calls down lightning.`); for (const x of L) { const ok = await this.save(x, 'dex', def(u).dc, a.n); await this.hurt(x, ok ? n >> 1 : n, 'lightning', { by: u }); } },
    async hexc(u, a, t, T, lv) { if (lv > 0) keep(this, u, a, [], []); u.hexed = t.id; this.wake(t); await this.fx.cast(u, a, T); this.log(`${u.name} curses ${t.name}.`); await this.fx.pop(t, 'Hexed'); },
    async agath(u, a, t, T, lv) { u.temp = u.cold = 5 * lv; await this.fx.cast(u, a, u.tile); await this.fx.pop(u, `+${u.temp} frost`); }, async vigor(u, a) { u.temp = roll('1d4+4'); u.cold = 0; await this.fx.cast(u, a, u.tile); await this.fx.pop(u, `+${u.temp} ward`); },
    async arms(u, a, t, T, lv, over) { const A = this.burst(u.tile, a.rad).filter(i => i !== u.tile), L = this.catches(u, a, A), n = roll(`${2 + over}d6`); await this.fx.cast(u, a, u.tile, L.length); await this.fx.area(A, 'necrotic', u.tile); for (const x of L) { const ok = await this.save(x, 'str', def(u).dc, a.n); await this.hurt(x, ok ? n >> 1 : n, 'necrotic', { by: u }); if (!ok && this.up(x)) x.res.react = 0; } },
    async dread(u, a, t, T) { const L = this.areaFoes(u, this.cone(u.tile, T, a.range)); await this.fx.cast(u, a, T, L.length); await this.fx.area(this.cone(u.tile, T, a.range), 'necrotic', u.tile); const F = await test(this, u, a, L, 'wis', 'Terrified', afraid); if (F.length) { keep(this, u, a, ['rout'], F.map(x => x.id)); for (const x of F) { x.cond.rout = { dc: def(u).dc, again: 1 }; x.res.react = 0; } } },
    async vamp(u, a, t) { const was = t.hp; if (!LIVE(this, u, a)) keep(this, u, a, [], []); if (await this.attack(u, t, a) && this.up(u) && u.hp < u.max) await this.mend(u, Math.max(1, (was - Math.max(0, t.hp)) >> 1), u); },
    async hypno(u, a, t, T) { const L = this.areaFoes(u, this.burst(T, a.rad)); await this.fx.cast(u, a, T, L.length); const F = await test(this, u, a, L, 'wis', 'Entranced', x => def(x).elf ? 1 : 0); if (F.length) { keep(this, u, a, ['hypno'], F.map(x => x.id)); for (const x of F) { x.cond.hypno = 1; x.cond.dodge = 0; x.res.react = 0; this.dropConc(x); } } },
    async presence(u, a) { const L = near(this, u, a.rad); await this.fx.cast(u, a, u.tile, L.length); for (const x of await test(this, u, a, L, 'wis', 'Frightened', afraid)) x.cond.fear = [u.id, this.S.round]; },
    async natrec(u, a) { const i = spentTo(u, a.top), k = u.slots.reduce((b, n, j) => j < a.top && n < def(u).slots[j] ? j : b, i); u.slots[k]++; this.log(`${u.name} regains a level ${k + 1} spell slot.`); await this.fx.pop(u, 'Slot regained'); },
    async shape(u, a) {
      const B = BEASTS[a.form], D = def(u), [str, dex, con] = B.mod, moon = D.path === 'moon', mod = { ...D.mod, str, dex, con }, sv = { ...D.sv }; for (const k of ['str', 'dex', 'con']) sv[k] = Math.max(mod[k], (D.sv[k] ?? 0) + mod[k] - D.mod[k]); await this.fx.cast(u, a, u.tile);
      u.was = { D, hp: u.hp, max: u.max }; u.res.move = Math.max(0, u.res.move + B.spd - D.spd); u.hp = u.max = B.hp;
      u.D = { ...D, shape: a.form, mod, sv, ac: B.ac, spd: B.spd, pack: B.pack, climb: B.climb, swim: B.swim, big: B.big, hold: null, shield: 0, twice: B.multi ? 1 : 0, acts: [...B.acts.map(x => ({ ...x, ...(moon && D.lv >= 6 ? { magic: 1 } : {}) })), { id: 'unshape', n: 'Return to yourself', t: 'bon', k: 'pow', p: 'unshape', look: 'nature', d: `Take your own form again, with the ${u.was.hp} hit points you had.` }, ...(moon ? [{ id: 'moonheal', n: 'Mend the beast', t: 'bon', k: 'pow', p: 'moonheal', slot: 1, look: 'heal', d: 'Spend a spell slot to regain 1d8 hit points for each of its levels.' }] : [])] };
      this.log(`${u.name} becomes a ${B.n.toLowerCase()}.`); await this.fx.shape(u); await this.fx.pop(u, B.n);
    },
    async unshape(u) { await this.unshape(u); }, async moonheal(u, a, t, T, lv) { await this.fx.cast(u, a, u.tile); await this.mend(u, roll(lv + 'd8'), u); },
    // The campaign borrows these from the roguelike's list.
    async ward(u, a, t, T) { if (a.conc) this.hold(u, a.n, [a.eff], [t.id]); t.cond[a.eff] = a.eff === 'sanct' ? def(u).dc : 1; await this.fx.cast(u, a, T); this.log(`${u.name} casts ${a.n} on ${t.name}.`); await this.fx.pop(t, a.n); }, async rest(u, a, t, T) { await this.fx.cast(u, a, T); t.cond.para = t.cond.blind = 0; await this.fx.pop(t, 'Restored'); }, async rays(u, a, t, T, lv, over) { await POW.blast.call(this, u, { ...a, k: 'rays', beams: 3 + over }, t); },
    async self(u, a, t, T, lv, over) { await this.fx.cast(u, a, u.tile); u.temp = roll('1d4+4') + 5 * over; await this.fx.pop(u, `+${u.temp} ward`); },
    async hex(u, a, t, T, lv, over) { const L = [t, ...this.spied(u).filter(x => x !== t && this.targets(u, a).includes(x.tile)).slice(0, over)]; await this.fx.cast(u, a, T, 1); const F = await test(this, u, a, L, a.save, a.eff === 'para' ? 'Paralysed' : 'Commanded'); if (a.conc && F.length) this.hold(u, a.n, [a.eff], F.map(x => x.id)); for (const x of F) { x.cond[a.eff] = def(u).dc; if (a.eff === 'para') { x.cond.pab = a.save; x.cond.dodge = 0; } } },
    async bane(u, a, t, T, lv) { const L = near(this, u, a.range).filter(x => !x.cond.bane).slice(0, 2 + lv); await this.fx.cast(u, a, u.tile, L.length); const F = await test(this, u, a, L, 'cha', 'Baned'); if (F.length) { this.hold(u, a.n, ['bane'], F.map(x => x.id)); for (const x of F) x.cond.bane = 1; } }
  };
  // A houndmaker's hound joins every battle on its own legs.
  wrap('start', function (o, e, M) {
    const r = o(e, M), S = this.S; for (const h of S.units.filter(u => u.D && u.D.defender && u.side === 'hero' && !u.bound)) {
      const kind = h.D.lv >= 5 ? 'defender5' : 'defender', F = root.DATA.FOES[kind], R = this.reach({ tile: h.tile, side: 'hero', kind: 'guard', cond: {}, res: {} }, 8), at = Object.keys(R).filter(k => R[k].stop && +k !== h.tile && !S.units.some(u => u.tile === +k && !u.dead)).sort((a, b) => R[a].cost - R[b].cost)[0]; if (at == null) continue; const hp = 2 + h.D.mod.int + 5 * h.D.lv;
      const u = { id: S.units.length, kind, side: 'hero', npc: 1, of: h.id, name: F.name, hp, max: hp, tile: +at, slots: null, uses: {}, cond: h.cond.hidden ? { hidden: 1 } : {}, res: { act: 0, bon: 0, move: 0, react: 1 }, t: {}, fails: 0, wins: 0, dead: false, breath: false, ini: h.ini }; S.units.push(u); S.order.splice(S.order.indexOf(h.id) + 1, 0, u.id);
    } return r;
  });
  P.power = async function (u, a, T, t, lv, over = 0) { const f = POW[a.p || a.k]; if (!f) return; if (HARMFUL.includes(a.p)) u.cond.hidden = 0; await f.call(this, u, a, t, T, lv, over); };
  P.unshape = async function (u) { if (!u.was) return; const { D, hp, max } = u.was; u.res.move = Math.max(0, u.res.move - Math.max(0, def(u).spd - D.spd)); u.D = D; u.hp = hp; u.max = max; u.was = null; this.log(`${u.name} is themselves again.`); await this.fx.shape(u); };
  // Sleep, for the campaign: the weakest first, for as many hit points as the dice allow.
  async function sleep(u, a, T) { const lv = this.slotFor(u, a), A = this.burst(T, a.rad); if (!this.targets(u, a).includes(T)) return false; u.res.act--; u.slots[lv - 1]--; u.t.actSpell = 1; await this.fx.cast(u, a, T, 0); let n = roll(a.pool) + (lv > 1 ? roll(2 * (lv - 1) + 'd8') : 0); for (const x of this.areaFoes(u, A).filter(x => !def(x).undead && !x.cond.hypno).sort((x, y) => x.hp - y.hp)) { this.wake(x); if (x.hp > n) break; n -= x.hp; x.cond.hypno = 2; x.res.react = 0; await this.fx.pop(x, 'Asleep'); } return true; }

  // ---------- words for the screens ----------
  // The conditions of a unit that these powers add.
  function marks(u, S) { const c = u.cond || {}; return [u.was && `In the shape of a ${BEASTS[u.D.shape].n.toLowerCase()}, ${u.was.hp} hit points underneath`, c.glow && 'Outlined by faerie fire', c.hypno && (c.hypno === 2 ? 'Asleep' : 'Entranced'), c.rout && 'Fleeing in fear', c.fear && 'Frightened', c.root && 'Rooted to the spot', c.vines && c.web && 'Held by vines', c.sacred && 'Sacred Weapon', c.favor && 'Divine Favor', c.ensnare && 'Thorns ready', c.hero && 'Heroism', c.pfe && 'Protected from evil', c.mweap && 'Magic Weapon', c.shil && 'Shillelagh', c.stun && 'Stunned', c.insp && `Inspired, 1d${c.insp}`, c.mocked && 'Disadvantage on its next attack', c.sliver && 'Splinter: 1d4 off the next save', c.lash && 'Cannot walk next turn', c.taunt && 'Ringing: disadvantage against everyone else', c.brand && 'Burning Mark', c.fort && 'Quiet Room', c.resil && 'Elixir of resilience, +1 armour class', c.amode && 'Leaning In', c.dmode && 'Closed Door', c.cannon && `A small cannon: ${{ cfire: 'flamethrower', cbolt: 'ballista', cward: 'protector' }[c.cannon]}`, u.D && u.D.psin && `Energy dice: ${left(u)} of ${u.D.psin}, d${u.D.psi}`, u.temp > 0 && u.cold && 'Armor of Agathys', S && S.units.some(x => x.hexed === u.id && x.hp > 0) && 'Hexed', S && S.units.some(x => x.vow === u.id && x.hp > 0) && 'Sworn enemy']; }
  const FULL = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  // The note beside a target: {odds, text}. esc makes a name safe to show.
  function note(g, u, a, t, esc) {
    const w = g.who(t), D = def(u), dc = a.dc || D.dc, pct = (x, ab, lean = 0) => { g.tilt = lean; const n = Math.round((1 - g.savePct(x, ab, dc, 0)) * 100) + '%'; g.tilt = 0; return n; };
    if (['blast', 'whip', 'vamp', 'flurry', 'sick', 'bolt1'].includes(a.p) || a.k === 'rays') { const i = g.atkInfo(u, w, a); return { odds: Math.round(i.pct * 100) + '%', text: `<b>${esc(w.name)}</b>, armour class ${i.ac}${i.cover === 2 ? ' with cover' : ''}. ${a.p === 'flurry' ? '2 strikes of ' : a.beams > 1 ? a.beams + ' beams of ' : a.k === 'rays' ? '3 rays of ' : ''}${a.dmg}${u.hexed === w.id ? ' + 1d6 hex' : ''} ${a.dt}.` + (i.m > 0 ? ` <b style="color:var(--mint)">Advantage: ${i.adv.join(', ')}.</b>` : i.m < 0 ? ` <b style="color:var(--foe)">Disadvantage: ${i.dis.join(', ')}.</b>` : '') }; }
    if (a.p === 'lay') { const n = Math.min(a.left ?? a.max, w.max - w.hp); return { odds: '+' + n, text: `<b>${esc(w.name)}</b> is at ${w.hp} of ${w.max}. ${(a.left ?? a.max) - n} left in the pool afterwards.` }; }
    if (a.p === 'wrath' || a.p === 'abjure' || a.k === 'hex' || a.save && a.aim === 'foe') { const ab = a.k === 'hex' || a.save ? a.save : a.p === 'abjure' ? 'wis' : g.saveMod(w, 'str') >= g.saveMod(w, 'dex') ? 'str' : 'dex'; return { odds: pct(w, ab, a.p === 'abjure' && unholy(w) ? -1 : 0), text: `<b>${esc(w.name)}</b> must fail ${ab === 'int' ? 'an' : 'a'} ${FULL[ab]} save, DC ${dc}. ${a.d}` }; }
    if (a.aim === 'burst' || a.aim === 'cone' || a.pool) { const A = a.pool ? g.burst(t, a.rad) : g.zone(u, a, t), F = g.areaSpied(u, A), pals = (a.pool ? [] : g.catches(u, a, A)).filter(x => x.side === u.side); return { odds: F.length + '', text: `<b>${F.map(f => esc(f.name)).join(', ')}</b> in the area. ${a.d}${pals.length ? ` <b style="color:var(--foe)">${pals.map(p => esc(p.name.split(' ')[0])).join(', ')} will be caught too.</b>` : ''}` }; }
    return { odds: '', text: `<b>${esc(w.name)}.</b> ${a.d}` };
  }
  root.POWERS = { mine, marks, note, unholy, sort, armed };
})(typeof window === 'undefined' ? globalThis : window);
