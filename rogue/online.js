// Playing together: tables, the tavern, and a run that every player sees at once.
// The table lives in the browser of whoever opened it (the host). It keeps the journey, puts everything in order and saves it. Everyone else sends wishes and shows what comes back.
//  - Battles run in every browser from the same orders and the same dice (RND), so that each one draws its own picture. Every order carries a fingerprint of the battle before it; whoever differs asks for a fresh copy.
//  - Between battles the host's journey (J) is sent whole after each change, and the screens are drawn again from it.
//  - Choices for the whole party are votes: they count once everybody has chosen, and the host's own choice breaks a tie.
// Everything that comes in is checked or cleaned before it is used: the other end may not be this game.
window.ONLINE = (() => {
  const $ = id => document.getElementById(id), store = { get(k) { try { return JSON.parse(localStorage.getItem('gridboard.' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('gridboard.' + k) : localStorage.setItem('gridboard.' + k, JSON.stringify(v)); return true; } catch { return false; } } }, tab = { get(k) { try { return sessionStorage.getItem('gridboard.' + k); } catch { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem('gridboard.' + k) : sessionStorage.setItem('gridboard.' + k, v); } catch { } } };
  const rid = n => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => A[x % A.length]).join(''); }, copy = o => JSON.parse(JSON.stringify(o)), SEATS = 3, KEPT = 8;
  const clean = v => typeof v === 'string' ? v.replace(/[<>]/g, '').replace(/"/g, '”') : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__').map(([k, x]) => [k.replace(/[<>"]/g, ''), clean(x)])) : v;
  const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const print = S => { const s = JSON.stringify(S, (k, v) => k === 'log' ? undefined : typeof v === 'number' ? Math.round(v * 1000) / 1000 + 0 : v) || ''; let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
  const NAME = /^[\p{L}\p{N}][\p{L}\p{N}' .-]{0,17}$/u, tidy = s => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 18);
  const SAY = ['Hello!', 'Ready when you are.', 'One moment.', 'Another round!', 'Who brought the rope?', 'I will go first.', 'Let us be quiet about it.', 'To the lair!'];
  // code: the table, while there is one. T: what everybody knows about it. me: the number of one's own seat. ids: whose device sits where, known to the host alone.
  const O = { can: NET.can, on: false, host: false, code: null, T: null, me: null, quiet: 0 }; let g = null, link = null, net = null, ids = {}, state = 'door', note = '', told = new Set();
  const seat = n => O.T && O.T.seats.find(s => s.n === n), mineS = () => seat(O.me), of = k => O.T && O.T.seats.find(s => s.hero && s.hero.kind === k), nm = s => s ? s.name : 'Somebody', heroOf = s => s && s.hero && s.hero.me.name;
  const mine = k => { if (!O.on) return true; const s = of(k); return !!s && (s.n === O.me || O.host && !s.on); }, whose = k => { const s = of(k); return s && s.on ? s.name : s ? nm(O.T.seats.find(x => x.host)) : 'Somebody'; };
  const cap1 = t => t[0].toUpperCase() + t.slice(1);

  // ---------- the host's side ----------
  const lines = new Map(); // line number: {l, n: seat, sync: has had a fresh copy}
  const all = o => { const s = JSON.stringify(o); for (const c of lines.values()) if (c.n != null) c.l.send(s); }, synced = o => { const s = JSON.stringify(o); for (const c of lines.values()) if (c.sync) c.l.send(s); };
  const saveT = () => { if (!O.code || !O.T) return; const L = (store.get('tables') || []).filter(x => x.code !== O.code); L.unshift({ code: O.code, host: O.host ? 1 : 0, t: Date.now(), me: O.me, play: O.T.phase === 'play' ? 1 : 0, foe: O.T.foe, names: O.T.seats.map(s => [s.name, heroOf(s) || '']) }); for (const x of L.splice(KEPT)) for (const k of ['run', 'save', 'seats']) store.set(`table.${x.code}.${k}`, null); store.set('tables', L); store.set(`table.${O.code}.seats`, { T: O.T, ids: O.host ? ids : {} }); };
  function spread() { if (!O.host) return; saveT(); all({ k: 'T', T: O.T }); seen(); }
  // The table has changed: draw what shows it, and settle what was waiting for somebody.
  function seen() { document.body.classList.toggle('intavern', O.lobby); if (!O.lobby && drawn) { drawn = ''; looks = ''; folk = {}; names.innerHTML = ''; } bar(); if (O.lobby) show(); else if (O.host) { tally(); for (const q in asks) if (!(of(asks[q].u.kind) || {}).on && of(asks[q].u.kind)) reply(q, false); } if (!running && O.T.phase === 'play') { if (['idle', 'watch', 'aim', 'list'].includes(g.mode) && g.G.S && g.G.S.i >= 0 && g.G.cur.side === 'hero' && mine(g.G.cur.kind) === (g.mode === 'watch')) g.idle(); else if (g.mode === 'plan') g.ambush.again(); } }
  const HOST = {
    hi(c, o) {
      if (typeof o.id !== 'string' || o.id.length < 8 || o.id.length > 40) return c.l.close(); const T = O.T, name = NAME.test(tidy(o.name)) ? tidy(o.name) : 'A stranger', was = T.seats.find(s => ids[s.n] === o.id); c.id = o.id; c.tab = o.tab; c.name = name;
      if (was) { const old = [...lines.values()].find(x => x !== c && x.n === was.n); if (old && old.tab !== o.tab && old.l.late < 9000) return c.l.send({ k: 'twice' }); if (old) { old.n = null; old.sync = 0; old.l.close(); } was.name = name; return admit(c, was); }
      if (T.phase === 'tavern' && T.seats.length < SEATS) { const n = 1 + Math.max(...T.seats.map(s => s.n)); T.seats.push({ n, name, on: 1, hero: null, ready: 0, at: spot() }); return admit(c, seat(n)); }
      claims(c);
    },
    // Someone on a new device says which hero is theirs, and the host decides.
    claim(c, o) { const s = seat(o.n); if (c.n != null || !c.name || !s || s.on || s.host || c.ask) return; c.ask = 1; doubt.push({ c, n: s.n }); c.l.send({ k: 'hold' }); knock(); },
    hero(c, o) {
      const s = seat(c.n), me = o.me && clean(o.me), k = me && me.kind; if (O.T.phase !== 'tavern' || !HERO.BASE[k] || !QUEST.mine(me, k)) return c.l.send({ k: 'no', t: 'That hero could not be read.' }); if (O.T.seats.some(x => x !== s && x.hero && x.hero.kind === k)) return c.l.send({ k: 'no', t: `Somebody else has just picked the ${HERO.BASE[k].cls.toLowerCase()}. Choose another class.` });
      const h = QUEST.fresh1(k, me); if (o.mog && typeof o.mog === 'object') { h.mog = clean(o.mog); if (!OUTFIT.fine(h)) delete h.mog; } s.hero = { kind: k, me, ...(h.mog ? { mog: h.mog } : {}) }; s.ready = 0; spread();
    },
    ready(c, o) { const s = seat(c.n); if (O.T.phase === 'tavern' && s.hero) { s.ready = o.v ? 1 : 0; spread(); } },
    at(c, o) { const s = seat(c.n); if (O.T.phase === 'tavern' && free(o.t)) { s.at = o.t; spread(); } },
    say(c, o) { if (SAY[o.i] && Date.now() - (c.said || 0) > 700) { c.said = Date.now(); all({ k: 'say', n: c.n, i: o.i }); bubble(c.n, o.i); } },
    vote(c, o) { const T = O.T; if (T.phase !== 'play' || o.vn !== T.vn || !Object.hasOwn(VOTES, o.f)) return; if (!VOTES[o.f].ok(o.v)) return; T.picks[c.n] = { f: o.f, v: o.v ?? null }; spread(); },
    do(c, o) { let r = 0; try { r = Object.hasOwn(DO, o.f) && O.T.phase === 'play' ? DO[o.f](c.n, ...(Array.isArray(o.a) ? clean(o.a) : [])) : 0; } catch (e) { console.warn('A wish was refused.', e.message); } if (!r) c.l.send({ k: 'J', J: g.J }); c.l.send({ k: 'did', i: o.i, ok: r ? 1 : 0 }); if (r) redraw(); },
    op(c, o) { wishes.push([c.n, o.n, o.f, Array.isArray(o.a) ? o.a : []]); next(); },
    ans(c, o) { const a = asks[o.q]; if (!a && typeof o.q === 'string' && running && o.q.startsWith(opn + ':')) soon[o.q] = { n: c.n, v: !!o.v }; if (a && (of(a.u.kind) || {}).n === c.n) reply(o.q, !!o.v); },
    lost(c) { c.sync = 0; c.want = 1; fresh(); }
  };
  const admit = (c, s) => { c.n = s.n; s.on = 1; ids[s.n] = c.id; c.ask = 0; c.l.send({ k: 'you', n: s.n }); spread(); c.want = 1; fresh(); };
  const claims = c => c.l.send({ k: 'claims', L: O.T.seats.filter(s => !s.on && !s.host && s.hero).map(s => ({ n: s.n, name: s.name, hero: heroOf(s), cls: HERO.BASE[s.hero.kind].cls })), play: O.T.phase === 'play' ? 1 : 0 });
  const doubt = []; function knock() { while (doubt.length && !lines.has(doubt[0].c.i)) doubt.shift(); const d = doubt[0]; if (!d || O.asking || !$('sheet').hidden && g.card.dataset.lock) return; const s = seat(d.n); if (!s || s.on) { doubt.shift(); claims(d.c); d.c.ask = 0; return knock(); } O.asking = 1; g.sheet(`<h2>${g.esc(d.c.name)} is at the door</h2><p>They say that ${g.esc(heroOf(s))} is theirs, but this device has not played at the table before. ${g.esc(s.name)} played ${g.esc(heroOf(s))} last.</p><div class="two"><button class="btn" data-do="oturn">Turn them away</button><button class="btn go" data-do="olet">Let them in</button></div>`, () => { if (O.asking) verdict(0); }); }
  function verdict(ok) { O.asking = 0; const d = doubt.shift(); if (!d) return; if (!$('sheet').hidden) g.close(); d.c.ask = 0; const s = seat(d.n); if (ok && lines.has(d.c.i) && s && !s.on) { s.name = d.c.name; admit(d.c, s); } else if (lines.has(d.c.i)) d.c.l.send({ k: 'away' }); knock(); }
  // A fresh copy of everything for whoever needs it, between two orders.
  function fresh() { if (running || !O.host) return; const S = g.G.S && ['idle', 'watch', 'aim', 'list', 'plan'].includes(g.mode) ? g.G.S : null; if (O.T.phase === 'play' && g.mode === 'busy' && !S) { clearTimeout(fresh.t); fresh.t = setTimeout(fresh, 400); return; } for (const c of lines.values()) if (c.want && c.n != null) { c.want = 0; c.sync = 1; c.l.send({ k: 'snap', n: opn, J: O.T.phase === 'play' ? g.J : null, S }); } }
  const onHost = {
    open(i, l) { lines.set(i, { i, l, n: null }); setTimeout(() => { const c = lines.get(i); if (c && !c.id) l.close(); }, 8000); },
    data(i, o) { const c = lines.get(i); if (!c || typeof o.k !== 'string' || !Object.hasOwn(HOST, o.k) || c.n == null && !['hi', 'claim'].includes(o.k)) return; try { HOST[o.k](c, o); } catch (e) { console.warn('A message was dropped.', e); } },
    close(i) { const c = lines.get(i); lines.delete(i); if (!c || c.n == null) return; const s = seat(c.n); if (!s) return; s.on = 0; s.ready = 0; delete O.T.picks[s.n]; if (O.T.phase === 'tavern' && !s.hero) { O.T.seats = O.T.seats.filter(x => x !== s); delete ids[s.n]; } spread(); }
  };

  // ---------- a guest's side ----------
  const queue = []; let pumping = false, wish = 0; const wait1 = {};
  const GUEST = {
    you(o) { O.me = o.n; O.on = true; state = 'in'; note = ''; tries = 0; tab.set('table', JSON.stringify({ code: O.code })); }, twice() { if (++twice > 5) tab.set('pid', rid(16)); setTimeout(() => link && link.send(hello()), 2500); note = 'You are at this table in another tab already.'; show(); },
    T(o) { const T = clean(o.T); if (!T || !Array.isArray(T.seats)) return; const was = O.T; O.T = T; if (was && was.phase === 'play' && T.phase === 'tavern') { stopAll(); g.J = null; } saveT(); seen(); },
    claims(o) { state = 'claim'; O.claims = clean(o.L) || []; O.full = o.play; show(); }, hold() { state = 'hold'; show(); }, away() { gone('The host did not let you in.'); }, no(o) { note = clean(o.t || ''); show(); }, say(o) { bubble(o.n, o.i); }, bye() { gone('The host has closed the table. The run is saved, and you can come back when they open it again.', 1); },
    ans(o) { got(o.q, !!o.v); }
  };
  let twice = 0, tries = 0;
  const LATER = {
    async snap(o) { stopAll(); opn = o.n; if (!o.J) return; g.J = clean(o.J); g.J.t ||= 1; keepG(); g.embody(); g.saved = o.S ? { ...clean(o.S), map: 5 } : null; if (o.S) { shutSheet(); resumed(); } else g.title(); },
    async J(o) { g.J = clean(o.J); keepG(); g.embody(); if (g.saved && !fighting()) g.saved = null; if (!fighting()) screen(); },
    async did(o) { const f = wait1[o.i]; delete wait1[o.i]; if (f) f(o.ok); },
    async op(o) { if (lost) return; if (o.n !== opn + 1 || o.f !== 'open' && o.h !== print(g.G.S)) { console.warn('Out of step at', o.n, o.f); lost = true; link.send({ k: 'lost' }); return; } if (o.f === 'open') { O.over = 0; shutSheet(); } await exec(o); },
    async walk(o) { shutSheet(); await g.tour.walkIn(o.id, o.a, o.b); }, async roll(o) { shutSheet(); g.mode = 'busy'; g.put(`<p>${g.esc(o.t)}</p>`); await g.S3.fx.roll(clean(o.R)); },
    async ended(o) { g.J = clean(o.J); keepG(); g.embody(); O.over = 1; g.saved = null; g.tour.won(clean(o.r)); }, async took(o) { if (HERO.ITEMS[o.i]) g.took(o.i); }
  }; let lost = false;
  const fighting = () => !!(g.G.S && g.saved && !g.G.S.over), keepG = () => { store.set(`table.${O.code}.run`, g.J); };
  const onGuest = o => { if (typeof o.k !== 'string') return; if (o.k === 'snap') { queue.length = 0; lost = false; cut(); } if (Object.hasOwn(LATER, o.k)) { queue.push(o); pump(); } else if (Object.hasOwn(GUEST, o.k)) try { GUEST[o.k](o); } catch (e) { console.warn('A message was dropped.', e); } };
  async function pump() { if (pumping) return; pumping = true; while (queue.length) { const o = queue.shift(); try { await LATER[o.k](o); } catch (e) { console.error('Could not follow', o.k, e); if (link) { lost = true; link.send({ k: 'lost' }); } } } pumping = false; }
  const stopAll = () => { shutSheet(); g.next(); O.over = 0; };
  // The journey has changed under the screen that is showing.
  function screen() { const m = g.mode; if (O.lobby) return; if (O.over && m === 'over' && !g.J.run?.seen) return; if (['chart', 'stop', 'road'].includes(m) && !g.G.S?.order) { if (m === 'road' && g.J.road && g.J.road.on) g.roadScene(); else g.tour.show(); } else g.title(); sheets(); }
  // Sheets that list what may just have changed are drawn again.
  function sheets() { if ($('sheet').hidden) return; const at = g.card.dataset.at; if (at === 'shop') { const w = g.J.run && g.J.run.now; if (w && w.shops) g.tour.shop(); else g.close(); } }
  function redraw() { if (g.mode === 'busy' || g.saved || g.mode === 'over') return; if (['chart', 'stop', 'road'].includes(g.mode)) { if (g.mode === 'road') g.roadScene(); else g.tour.show(); } sheets(); }
  function shutSheet() { if (!$('sheet').hidden) $('sheet').hidden = true; delete g.card.dataset.lock; if (O.asking) verdict(0); }

  // ---------- battles: the same orders, in the same order, with the same dice ----------
  let opn = 0, running = false, asked = 0; const wishes = [], asks = {}, early = {}; let soon = {}; // soon: answers that came in before the host's own picture had got to the question
  const OPS = {
    open: (S) => { const c = { ...copy(S), map: 5 }; g.tour.reset(); g.S3.home(false); g.G.resume(c); if (!O.host) g.saved = c; return g.opening(g.next()); }, sneak: () => g.ambush.roll(), settle: (u, t) => g.ambush.settled(u, t), ready: () => g.ambush.ready(), move: t => g.doMove(t), act: (id, t) => g.doAct(g.G.options(g.G.cur).find(a => a.id === id), t ?? undefined), end: () => g.endTurn(), face: t => { SIGHT.face(g.G.cur, t); g.hero(); }
  };
  // Is this order allowed? Asked by the host alone, of everyone, itself included.
  const RIGHT = {
    sneak: () => g.mode === 'plan' && g.G.S.app.st === 'roll', settle: (n, u, t) => { const w = g.G.S.app && g.G.S.app.st === 'place' && g.G.S.units[u]; return !!w && w.snuck && holds(n, w.kind) && g.G.berths(w).includes(t); }, ready: n => n === 'host' && g.mode === 'plan' && g.G.S.app.st === 'place',
    turn: n => !g.G.S.app && !g.G.S.over && g.G.S.i >= 0 && g.G.cur.side === 'hero' && !g.G.cur.npc && holds(n, g.G.cur.kind),
    move: (n, t) => { const R = RIGHT.turn(n) && g.G.reach(g.G.cur, g.G.cur.res.move)[t]; return !!R && !!R.stop && t !== g.G.cur.tile; }, act: (n, id, t) => { if (!RIGHT.turn(n)) return false; const u = g.G.cur, a = g.G.options(u).find(a => a.id === id); return !!a && !a.why && (!g.G.aims(a) || g.G.targets(u, a).includes(t)); }, end: n => RIGHT.turn(n), face: (n, t) => RIGHT.turn(n) && Number.isInteger(t) && !!g.G.tiles[t]
  };
  const holds = (n, k) => { const s = of(k); return !!s && (s.n === n || !s.on && (seat(n) || {}).host); };
  function issue(f, a) { const o = { k: 'op', n: ++opn, f, a, s: crypto.getRandomValues(new Uint32Array(1))[0] | 0, h: f === 'open' ? 0 : print(g.G.S) }; synced(o); return exec(o); }
  async function exec(o) { running = true; opn = o.n; asked = 0; root.RND = dice(o.s); soon = {}; if (g.G) g.G.fresh = 0; /* a first sight left over from before (sight.js) is not in the fingerprint */ try { await OPS[o.f](...o.a); } catch (e) { console.error('An order failed.', o.f, e); if (!O.host) throw e; g.hero(); } finally { root.RND = null; running = false; for (const q in early) if (+q.split(':')[0] < opn) delete early[q]; if (O.host) { fresh(); setTimeout(next, 0); } } }
  const root = window;
  function next() { if (!O.host || running) return; while (wishes.length) { const [n, at, f, a] = wishes.shift(); let ok = false; try { ok = at === opn + 1 && f !== 'ready' && f !== 'turn' && Object.hasOwn(RIGHT, f) && !!g.G.S && RIGHT[f](n, ...a); } catch { } if (ok) return void issue(f, a); if (n === O.me) g.mode === 'busy' && g.idle(); else { const c = [...lines.values()].find(c => c.n === n); if (c) { c.want = 1; fresh(); } } } if (g.mode === 'plan') tally(); }
  O.op = (f, a = []) => { if (running) return; if (O.host) { wishes.push([O.me, opn + 1, f, a]); next(); } else link && link.send({ k: 'op', n: opn + 1, f, a }); };
  O.fight = () => { O.T.vn++; O.T.picks = {}; spread(); return issue('open', [copy(g.G.S)]); };
  // A question in the middle of a blow goes to whoever plays that hero. Everyone waits for the same answer.
  O.answer = (u, show, hold) => { const q = opn + ':' + ++asked; return new Promise(res => { if (q in early) return res(early[q]); asks[q] = { u, done: res }; if (O.host && soon[q] && (of(u.kind) || {}).n === soon[q].n) return reply(q, soon[q].v); if (mine(u.kind)) show().then(v => { if (!asks[q]) return; if (O.host) reply(q, v); else link && link.send({ k: 'ans', q, v }); }); else { hold(); if (O.host && !(of(u.kind) || {}).on) reply(q, false); } }); };
  const got = (q, v) => { const a = asks[q]; early[q] = v; if (!a) return; delete asks[q]; TABLE.answer(v); g.cap(''); a.done(v); }, reply = (q, v) => { all({ k: 'ans', q, v }); got(q, v); }, cut = () => { for (const q in asks) { const a = asks[q]; delete asks[q]; a.done(false); } };
  // Back into a battle that was under way.
  function resumed() { opn = opn || 0; g.resume(); }

  // ---------- between battles ----------
  // What one player may do for their own hero, or with the party's purse. Gives true when it was done.
  const own = (n, k) => holds(n, k) && !g.saved, now = () => g.J.run && g.J.run.now;
  const DO = {
    wear: (n, k, i) => own(n, k) && g.J.bag.includes(i) && HERO.can(k, i) && (QUEST.equip(g.J, k, HERO.ITEMS[i].slot, i), done()), strip: (n, k, s) => own(n, k) && HERO.SLOTS.includes(s) && (QUEST.equip(g.J, k, s, null), done()),
    mog: (n, k, m) => { if (!own(n, k) || !m || typeof m !== 'object') return 0; const h = g.J.heroes[k], was = h.mog; h.mog = m; if (!OUTFIT.fine(h)) { h.mog = was; return 0; } return done(); }, edit: (n, k, me) => { if (!own(n, k) || !QUEST.mine(me, k)) return 0; if (k === g.J.lead) g.J.me = me; else (g.J.made ||= {})[k] = me; of(k).hero.me = me; done(); g.S3.redress(k); spread(); return 1; },
    learn: (n, k, id, L) => { if (!own(n, k) || !Array.isArray(L)) return 0; const p = HERO.PICKS[k].find(x => x.id === id), l = QUEST.lv(g.J), h = g.J.heroes[k]; if (!p || !(QUEST.todo(g.J, k).includes(p) || p.free) || L.length > p.n(l, h) || new Set(L).size !== L.length || !L.every(i => p.o(l, h).includes(i) || HERO.chosen(p, l, h).includes(i))) return 0; QUEST.choose(g.J, k, id, L); return done(); },
    buy: (n, s, i) => { const w = now(); return w && w.shops && w.shops[s] && typeof i === 'string' && VENTURE.buy(g.J, w.shops[s], i) && done(); }, sell: (n, i) => now() && now().shops && g.J.bag.includes(i) && (QUEST.sell(g.J, i), VENTURE.state(g.J), done()), job: (n, i) => { const f = now() && now().folk && now().folk[i]; return f && !f.taken && VENTURE.take(g.J, f) && done(); },
    drink: (n, k) => !g.saved && g.J.party.includes(k) && VENTURE.drink(g.J, k) && done(), cure: (n, k) => !g.saved && g.J.party.includes(k) && VENTURE.healer(g.J) && VENTURE.cure(g.J, k) && done(), word: () => now() && now().word && ((now().word !== 'ask' || VENTURE.rumour(g.J)), done()),
    go: () => { const w = now(); if (g.mode !== 'chart' || !w || !['fight', 'hard', 'raid', 'boss'].includes(w.t) || g.saved) return 0; setTimeout(g.tour.fight, 0); return 1; }
  };
  const done = () => { g.embody(); g.keepJ(); return 1; };
  // A guest's wish. then: what to show once the host has done it.
  O.ask = (f, a, then) => { const i = ++wish; wait1[i] = () => then && then(); link && link.send({ k: 'do', i, f, a }); };
  // Choices for everyone. ok: is it a choice at all? go: what the host does with the answer. n: how it is called in the bar.
  const road = () => ROADS.scene(g.J), VOTES = {
    tmove: { ok: v => g.mode !== 'busy' && !g.saved && VENTURE.open(g.J).includes(v), n: v => VENTURE.node(g.J, v)?.name, go: v => { home('chart'); CHART.sel = v; g.tour.act.tmove(); } }, choose: { ok: v => g.J.road && g.J.road.on && !road().end && road().ch[v] && !road().ch[v].off, n: v => road().ch?.[v]?.t, go: v => { home('road'); g.choose(v); } }, arrive: { ok: () => g.J.road && g.J.road.on && road().end, n: () => 'Go on', go: () => { home('road'); g.arrive(); } },
    tcamp: { ok: v => now() && now().t === 'camp' && !now().did && Object.hasOwn(VENTURE.FIRE, v) && !(VENTURE.FIRE[v].off && VENTURE.FIRE[v].off(g.J)), n: v => VENTURE.FIRE[v]?.n, go: v => { home('stop'); g.tour.act.tcamp({ dataset: { k: v } }); } }, tleave: { ok: () => now() && !['fight', 'hard', 'raid', 'boss'].includes(now().t), n: () => 'Move on', go: () => { home('stop'); g.tour.act.tleave(); } },
    take: { ok: v => g.J.pick && g.J.pick.includes(v), n: v => HERO.ITEMS[v]?.n, go: v => { g.take(v); } }, ready: { ok: () => g.G.S && g.G.S.app && g.G.S.app.st === 'place', n: () => 'In place', who: s => s.hero && g.G.S && g.G.S.units.some(u => u.snuck && u.kind === s.hero.kind), go: () => issue('ready', []) }, tnew: { ok: () => g.J.run && g.J.run.over, n: () => 'Back to the tavern', go: () => again() }
  };
  const home = m => { shutSheet(); if (g.mode !== m) g.title(); };
  const voters = f => O.T.seats.filter(s => s.on && s.hero && (!VOTES[f].who || VOTES[f].who(s)));
  O.vote = (f, v = null) => { if (O.host) HOST.vote({ n: O.me }, { vn: O.T.vn, f, v }); else link && link.send({ k: 'vote', vn: O.T.vn, f, v }); };
  function tally(force) {
    if (!O.host || running || O.T.phase !== 'play') return; const P = Object.entries(O.T.picks).filter(([, p]) => { try { return VOTES[p.f].ok(p.v); } catch { return false; } }); if (P.length !== Object.keys(O.T.picks).length) { O.T.picks = Object.fromEntries(P); return spread(); } if (!P.length) return; const f = P[0][1].f; if (!force && voters(f).some(s => !O.T.picks[s.n])) return;
    const n = {}, key = JSON.stringify; for (const [, p] of P) if (p.f === f) n[key(p.v)] = (n[key(p.v)] || 0) + 1; const top = Math.max(...Object.values(n)), T = Object.keys(n).filter(k => n[k] === top), me = O.T.picks[O.me], v = JSON.parse(me && me.f === f && T.includes(key(me.v)) ? key(me.v) : T[0]); O.T.vn++; O.T.picks = {}; spread(); VOTES[f].go(v);
  }
  // game.js and tour.js call these on the way. Only the host's words go out.
  O.sent = () => { if (O.host && !O.quiet) synced({ k: 'J', J: g.J }); }; O.rolled = (t, R) => { if (O.on && O.host) synced({ k: 'roll', t, R }); }; O.walked = (id, a, b) => { if (O.on && O.host) synced({ k: 'walk', id, a, b }); }; O.took = i => { if (O.on && O.host) synced({ k: 'took', i }); }; O.ended = r => { if (O.on && O.host) synced({ k: 'ended', r, J: g.J }); };
  O.told = t => { if (O.on && t) told.add(t.h + t.t); }; O.knows = t => O.on && told.has(t.h + t.t);
  // The buttons that mean something else at a table. Gives true when it has been dealt with.
  const tapped = {
    oopen: () => open(), ojoin: () => join($('ocode').value), oback: () => leave(), oagain: b => reopen(b.dataset.k), orejoin: b => join(b.dataset.k), otake: b => reopen(b.dataset.k, 1), oforget: b => { const k = b.dataset.k; store.set('tables', (store.get('tables') || []).filter(x => x.code !== k)); for (const x of ['run', 'save', 'seats']) store.set(`table.${k}.${x}`, null); show(); },
    omake: () => make(), oready: () => to({ k: 'ready', v: mineS().ready ? 0 : 1 }), osay: b => to({ k: 'say', i: +b.dataset.i }), ofoe: b => { if (!O.host) return; const n = VENTURE.BIG.length; do O.T.foe = (O.T.foe + +b.dataset.d + n) % n; while (VENTURE.BIG[O.T.foe].lock && !VAULT.marked(VENTURE.BIG[O.T.foe].lock)); spread(); }, ogo: () => setOut(), ocopy: b => share(b), oclaim: b => link && link.send({ k: 'claim', n: +b.dataset.n }), olet: () => verdict(1), oturn: () => verdict(0), oskip: () => tally(1), otable: () => table(), oleave: () => leave(1), ostay: () => g.close(), online: () => { tab.set('door', 1); location.reload(); }, oretry: () => join(O.code)
  };
  O.takes = (k, b) => {
    if (k in tapped) { tapped[k](b); return true; } if (O.code && k === 'modes') { table(1); return true; } if (!O.on || O.lobby) return false; const d = b && b.dataset;
    if (k === 'tmove') { if (g.growth()) return true; O.vote(k, CHART.sel); return true; } if (k === 'choose') { O.vote(k, +d.i); return true; } if (k === 'tcamp') { O.vote(k, d.k); return true; } if (k === 'take') { O.vote(k, d.i); return true; } if (['arrive', 'tleave', 'ready', 'tnew'].includes(k)) { O.vote(k); return true; }
    if (k === 'sneak' || k === 'end') { if (k === 'end') { g.mode = 'busy'; g.ring([]); g.cap(''); } O.op(k); return true; } if (['remake', 'quit', 'kind', 'abandon', 'start', 'wipe', 'travel'].includes(k)) return true;
    if (O.host) return false; const again = f => () => { if (!$('sheet').hidden) f(); };
    if (k === 'wear') { O.ask('wear', [d.k, d.i], () => { if (d.back === 'onward') { O.over = 0; return g.act('onward'); } if (d.back) { g.lockEnd(); return g.title(); } g.heroSheet(d.k); }); return true; } if (k === 'strip') { O.ask('strip', [d.k, d.s], again(() => g.heroSheet(d.k))); return true; }
    if (k === 'tbuy') { O.ask('buy', [g.tour.at, d.i], () => g.SFX.play('heal')); return true; } if (k === 'tsell') { O.ask('sell', [d.i]); return true; } if (k === 'ttake') { O.ask('job', [+d.i], () => g.close()); return true; } if (k === 'tdrink' || k === 'tcure') { O.ask(k.slice(1), [d.k], again(() => g.tour.party())); return true; } if (k === 'tword') { O.ask('word', [], () => g.tour.heard()); return true; }
    if (k === 'tfight' || k === 'resume') { O.ask('go', []); return true; } if (k === 'onward') O.over = 0; return ['tquit', 'over'].includes(k);
  };

  // ---------- the tavern ----------
  const spot = () => { const L = TAVERN.start.map(([r, c]) => r * TAVERN.W + c), used = O.T ? O.T.seats.map(s => s.at) : []; return L.find(t => !used.includes(t)) ?? L[0]; }, tiles = () => { if (!tiles.g) { tiles.g = new RULES.Game(); tiles.g.load(TAVERN.at); } return tiles.g; }, free = t => { const G = tiles(), T = G.tiles[t]; return Number.isInteger(t) && !!T && !T.solid && t !== TAVERN.KEEP[0] * TAVERN.W + TAVERN.KEEP[1] && !O.T.seats.some(s => s.at === t); };
  const to = o => { if (O.host) HOST[o.k]({ n: O.me, l: { send(x) { if (x.k === 'no') { note = x.t; show(); } } } }, o); else link && link.send(o); };
  // The party as it is so far: a journey that has not begun.
  function party() { const L = O.T.seats.filter(s => s.hero), D = { ...QUEST.fresh('fighter'), lead: '', made: {}, heroes: {}, party: [], draft: 1 }; for (const s of L) { const { kind: k, me, mog } = s.hero; D.made[k] = me; D.heroes[k] = QUEST.fresh1(k, me); if (mog) D.heroes[k].mog = mog; D.party.push(k); } return D; }
  let drawn = '', folk = {}, looks = '';
  const names = document.createElement('div'); names.id = 'names'; names.setAttribute('aria-hidden', 'true'); $('app').before(names); const strip = document.createElement('div'); strip.id = 'votes'; strip.hidden = true; strip.setAttribute('role', 'status'); document.body.append(strip);
  function room() {
    const S3 = g.S3, G = g.G; if (drawn !== 'tavern') { CHART.hide(); g.panel.classList.remove('paper'); drawn = 'tavern'; g.tour.reset(); DATA.use(TAVERN.at, 0); G.S = null; G.load(TAVERN.at); S3.setBoard(TAVERN.at); S3.home(false); S3.active(null); folk = {}; names.innerHTML = ''; S3.add({ id: 99, kind: FOES1(), side: 'other', tile: TAVERN.KEEP[0] * TAVERN.W + TAVERN.KEEP[1], hp: 1, max: 1, cond: {}, face: .5 }); S3.minis.get(99).tag.hidden = true; const w = TAVERN.W; S3.frame([2 * w + 2, 2 * w + 7, 6 * w + 2, 5 * w + 7], 1.25); aside(); }
    if (!O.T) return; const D = party(), key = JSON.stringify([D.made, Object.keys(D.heroes).map(k => D.heroes[k].mog)]); if (key !== looks) { looks = key; g.J = D; g.embody(); for (const n in folk) { folk[n].d.remove(); S3.unput(+n); } folk = {}; }
    for (const n in folk) if (!seat(+n) || !seat(+n).hero) { S3.unput(+n); folk[n].d.remove(); delete folk[n]; }
    for (const s of O.T.seats) if (s.hero) { let f = folk[s.n]; if (!f) { const u = { id: s.n, kind: s.hero.kind, side: 'hero', tile: s.at, hp: 1, max: 1, cond: {}, face: [.8, 0, 1.4][s.n % 3], D: QUEST.sheet(D, s.hero.kind) }; S3.add(u); S3.minis.get(s.n).tag.hidden = true; const d = document.createElement('div'); names.append(d); f = folk[s.n] = { u, d, at: s.at }; S3.puff(s.at); } else if (f.at !== s.at) { const from = S3.minis.get(s.n).u.tile, R = G.reach({ tile: from, side: 'hero', kind: 'fighter' }, 99), p = G.path(R, s.at); f.at = s.at; S3.stroll(f.u, p.length ? p : [s.at], 3.4, { sound: s.n === O.me }); } f.d.className = `${s.on ? '' : 'off'} ${s.ready ? 'set' : ''}`; const h = `<b>${g.esc(s.name)}</b>${s.ready ? g.svg(g.I.ok) : ''}`; if (f.h !== h) { f.h = h; f.d.innerHTML = h + (f.b || ''); } }
  }
  // In a wide window the panel stands at the right, and the room moves over for it.
  const aside = () => { if (innerWidth < 900 || !O.lobby) return; const S3 = g.S3, d = 190 * 19.5 / Math.min(innerWidth, 520); S3.pads(0, 0); Object.assign(S3.goal, { x: 1.2 + d * .7071, z: 1.2 - d * .7071, zoom: 1.05 }); };
  const FOES1 = () => ['keeper', 'maid', 'elder', 'guard'].find(k => DATA.FOES[k]) || 'guard';
  O.tap = (x, y) => { const s = mineS(); if (!s || !s.hero) return; const t = g.S3.hit(x, y); if (t != null && free(t)) { g.SFX.play('tap'); to({ k: 'at', t }); } };
  function bubble(n, i) { const f = folk[n], s = seat(n); if (!s || !SAY[i]) return; if (!f) return tell(`${s.name}: ${SAY[i]}`); f.b = `<p>${SAY[i]}</p>`; f.d.innerHTML = f.h + f.b; clearTimeout(f.t); f.t = setTimeout(() => { f.b = ''; f.d.innerHTML = f.h; }, 4200); g.SFX.play('tap'); $('live').textContent = `${s.name}: ${SAY[i]}`; }
  O.draw = () => { if (!g || !O.lobby) return; for (const n in folk) { const e = g.S3.minis.get(+n); if (!e) continue; const p = g.S3.proj(e.m.position.clone().setY(e.m.position.y + e.h + .25)); folk[n].d.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; } };
  const tell = t => { const l = document.createElement('li'); l.textContent = t; l.style.animationDelay = '0s,5s'; $('news').append(l); setTimeout(() => l.remove(), 5600); };

  // ---------- what the panel says in the tavern and at its door ----------
  const link1 = () => location.origin + location.pathname + '#table=' + O.code, ago = t => { const m = (Date.now() - t) / 60000; return m < 60 ? 'just now' : m < 1440 ? `${Math.round(m / 60)} hours ago` : m < 2880 ? 'yesterday' : `${Math.round(m / 1440)} days ago`; };
  const rows = () => O.T.seats.map(s => { const h = s.hero, b = h && HERO.BASE[h.kind]; return `<li class="${s.on ? '' : 'off'}">${h ? `<img src="${g.PIC[h.kind]}" alt="">` : `<i>${g.svg(g.I.party)}</i>`}<span class="grow"><b>${g.esc(s.name)}${s.n === O.me ? ' (you)' : ''}</b><small>${h ? `${g.esc(h.me.name)}, ${b.cls.toLowerCase()}` : 'Making a character'}</small></span><em class="${s.ready ? 'in' : ''}">${!s.on ? 'Away' : s.ready ? 'Ready' : h ? 'Not ready' : ''}</em></li>`; }).join('');
  function show() { if (!g || !O.lobby) return; paint(); aside(); }
  function paint() {
    g.mode = 'tavern'; document.body.classList.add('intavern'); $('home').hidden = false; $('order').hidden = $('goal').hidden = $('turns').hidden = true; $('dice').className = ''; document.querySelector('#top h1').hidden = false; $('name').textContent = 'The tavern'; room(); bar(); const typing = document.activeElement && document.activeElement.tagName === 'INPUT' && g.panel.contains(document.activeElement); if (typing && state === 'door' && !note) return;
    const say = note ? `<p class="why" role="status"><span>${g.esc(note)}</span></p>` : '';
    if (state === 'door') {
      const L = (store.get('tables') || []).filter(x => /^\w{4,8}$/.test(x.code)), hint = O.hint || '';
      g.put(`<h2>Play together</h2><p class="soft">Two or three players, each with a hero of their own. One of you opens a table and gives the code to the others.</p>${say}
      <label class="oin"><span>Your name</span><input id="oname" maxlength="18" autocomplete="nickname" spellcheck="false" value="${g.esc(g.opt.who || '')}" placeholder="What should they call you?"></label>
      ${hint ? '' : '<button class="btn go" data-do="oopen">Open a table</button>'}<div class="ojoin"><label class="oin"><span>Table code</span><input id="ocode" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${g.esc(hint)}" placeholder="From the host"></label><button class="btn ${hint ? 'go' : ''}" data-do="ojoin">Sit down</button></div>
      ${L.length && !hint ? `<h3>Your runs</h3><ul class="oruns">${L.map(x => `<li><span class="grow"><b>${clean(x.names.map(n => n[1] || n[0]).join(', '))}</b><small>${x.play ? 'Against ' + (VENTURE.BIG[x.foe] || VENTURE.BIG[0]).name.replace(/^The /, 'the ') : 'Still in the tavern'}, ${ago(x.t)}. ${x.host ? 'You are the host.' : 'Hosted by a friend.'}</small></span><button class="btn slim go" data-do="${x.host ? 'oagain' : 'orejoin'}" data-k="${x.code}">${x.host ? 'Open' : 'Rejoin'}</button>${!x.host && x.play ? `<button class="btn slim" data-do="otake" data-k="${x.code}">Host it</button>` : ''}<button class="ico" data-do="oforget" data-k="${x.code}" aria-label="Forget this run">${g.svg(g.I.x)}</button></li>`).join('')}</ul>` : ''}<button class="soft" style="min-height:36px" data-do="oback">Back</button>`);
      for (const i of g.panel.querySelectorAll('input')) { i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { i.blur(); if (i.id === 'ocode') join(i.value); } }); i.addEventListener('input', () => { if (i.id === 'oname') { g.opt.who = tidy(i.value); g.keep(); } }); } return;
    }
    if (state === 'wait') return g.put(`<h2>${O.host ? 'Opening the table' : 'Finding the table'}</h2><p>${g.esc(O.why || 'This takes a few seconds.')}</p><button class="btn" data-do="oleave">Stop</button>`);
    if (state === 'lost') return g.put(`<h2>The table is out of reach</h2>${say}<p class="soft">The run is saved with the host, and a copy is kept here.</p><div class="two"><button class="btn" data-do="oleave">Leave</button><button class="btn go" data-do="oretry">Try again</button></div>`);
    if (state === 'hold') return g.put(`<h2>Waiting for the host</h2><p>They have been asked to let you in.</p><button class="btn" data-do="oleave">Leave</button>`);
    if (state === 'claim') return g.put(`<h2>${O.claims.length ? 'Which hero is yours?' : 'The table is full'}</h2><p>${O.claims.length ? `This device has not been at the table before. Pick your hero, and the host will confirm it.` : O.full ? 'The party has set out, and nobody\'s place is free.' : 'Three players is as many as fit.'}</p>${O.claims.length ? `<div class="who3">${O.claims.map(c => `<button data-do="oclaim" data-n="${+c.n}"><span class="grow"><b>${g.esc(c.hero)}</b><small>${g.esc(c.cls)}, played by ${g.esc(c.name)}</small></span></button>`).join('')}</div>` : ''}<button class="btn" data-do="oleave">Leave</button>`);
    const T = O.T, me = mineS(), B = VENTURE.BIG[T.foe] || VENTURE.BIG[0], H = T.seats.filter(s => s.on), rdy = H.every(s => s.hero && s.ready), slow = H.filter(s => !s.hero || !s.ready);
    g.put(`<div class="ocode"><span>Table code<b>${O.code}</b></span><button class="btn slim" data-do="ocopy">Copy the link</button></div>${say}<ul class="oseats">${rows()}${T.seats.length < SEATS ? `<li class="off"><i>${g.svg('M12 5v14M5 12h14')}</i><span class="grow"><b>Free seat</b><small>Send someone the link or the code</small></span></li>` : ''}</ul>
    <div class="ofoe">${O.host ? `<button class="ico" data-do="ofoe" data-d="-1" aria-label="The foe before">${g.svg(g.I.l)}</button>` : ''}<img src="${g.PIC[B.kind] || ''}" alt=""><p class="grow"><b>${B.name}</b><small>${B.title}. ${O.host ? 'You choose who you are up against.' : 'The host chooses who you are up against.'}</small></p>${O.host ? `<button class="ico" data-do="ofoe" data-d="1" aria-label="The next foe">${g.svg(g.I.r)}</button>` : ''}</div>
    <div class="osay">${SAY.map((t, i) => `<button data-do="osay" data-i="${i}">${t}</button>`).join('')}</div>
    <div class="two"><button class="btn ${me && !me.hero ? 'go' : ''}" data-do="omake">${me && me.hero ? 'Change my hero' : 'Make my hero'}</button>${me && me.hero ? `<button class="btn ${me.ready ? '' : 'go'}" data-do="oready">${me.ready ? 'Not ready after all' : 'I am ready'}</button>` : ''}</div>${O.host ? `<button class="btn go" data-do="ogo" ${rdy ? '' : 'disabled'}>${rdy ? 'Set out' : `Waiting for ${slow.map(s => s.n === O.me ? 'you' : g.esc(s.name)).join(' and ')}`}</button>` : me && me.ready ? `<p class="soft">${rdy ? 'Everyone is ready. The host leads the way.' : `Waiting for ${slow.map(s => g.esc(s.name)).join(' and ')}.`}</p>` : ''}`);
  }
  O.show = show; Object.defineProperty(O, 'lobby', { get: () => !!O.door || !!O.code && !(O.on && O.T && O.T.phase === 'play' && state === 'in') }); Object.defineProperty(O, 'guest', { get: () => O.on && !O.host }); Object.defineProperty(O, 'own', { get: () => O.on && mineS() && mineS().hero ? mineS().hero.kind : null });
  Object.defineProperty(O, 'kept', { get: () => O.host ? 'This run is saved in your browser. Open the table again to carry on.' : 'This run is saved in the host\'s browser, with a copy here.' });
  function make() {
    const s = mineS(); if (!s) return; const taken = k => { const x = O.T.seats.find(x => x.n !== O.me && x.hero && x.hero.kind === k); return x && x.name; }, last = s.hero ? s.hero.me : g.opt.coop || g.opt.maker, fine = k => HERO.BASE[k] && VAULT.open('cls', k) && !taken(k), kind = last && fine(last.kind) ? last.kind : Object.keys(HERO.BASE).find(fine); note = '';
    MAKER.open({ kind, last: last && last.kind === kind ? last : null, go: 'Take a seat', about: () => 'Your class decides what you can do. Every player at the table needs a different one.', taken, back() { }, done(me) { if (taken(me.kind)) { note = `${taken(me.kind)} has just picked that class. Choose another.`; return show(); } g.opt.coop = me; g.keep(); to({ k: 'hero', me, mog: VAULT.V.mog[me.kind] }); } });
  }
  async function share(b) { const u = link1(); try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'Join my table', url: u }); else { await navigator.clipboard.writeText(u); b.textContent = 'Copied'; } } catch (e) { if (e.name !== 'AbortError') g.sheet(`<h2>Invite a friend</h2><p>Send them this link:</p><p class="olink">${g.esc(u)}</p><button class="btn go" data-do="close">Done</button>`); } }
  // Who is here, and what they have chosen, over any screen of a run.
  function bar() {
    const T = O.T; if (!O.on || O.lobby || !T) { strip.hidden = true; return; } const P = Object.entries(T.picks || {}), f = P.length && VOTES[P[0][1].f] ? P[0][1].f : null, L = f ? voters(f) : [], wait = L.filter(s => !T.picks[s.n]); strip.hidden = false; document.body.classList.toggle('voting', !!f); const what = p => { try { return VOTES[p.f] && VOTES[p.f].n(p.v) || ''; } catch { return ''; } };
    strip.innerHTML = `${T.seats.map(s => { const p = T.picks[s.n]; return `<div class="${s.on ? '' : 'off'} ${p ? 'in' : ''}"><img src="${s.hero && g.PIC[s.hero.kind] || ''}" alt=""><span><b>${g.esc(s.name)}</b>${!s.on ? '<small>Away</small>' : f ? `<small>${p ? g.esc(what(p)) : L.includes(s) ? 'Choosing' : ''}</small>` : ''}</span></div>`; }).join('')}${f && O.host && wait.length ? '<button class="btn slim" data-do="oskip">Do not wait</button>' : ''}`;
  }
  strip.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) g.act(b.dataset.do, b); });
  function table(out) { g.sheet(out ? `<h2>Leave the table?</h2><p>${O.host ? 'The table closes for everyone. The run is saved here, and you can open it again under the same code.' : 'The host plays your hero while you are away. Come back with the same code, and your hero is yours again.'}</p><div class="two"><button class="btn" data-do="oleave">Leave</button><button class="btn go" data-do="close">Stay</button></div>` : `<h2>The table</h2><div class="ocode"><span>Table code<b>${O.code}</b></span><button class="btn slim" data-do="ocopy">Copy the link</button></div><ul class="oseats">${O.T ? rows() : ''}</ul><p class="soft">Whoever leaves can come back with the same code. Until then the host plays their hero.</p><button class="btn go" data-do="close">Done</button>`); }

  // ---------- opening, joining, leaving ----------
  const pid = () => tab.get('pid') || (() => { let p = store.get('pid'); if (typeof p !== 'string' || p.length < 8) store.set('pid', p = rid(16)); return p; })(), tabId = () => { let t = tab.get('tab'); if (!t) tab.set('tab', t = rid(8)); return t; }, hello = () => ({ k: 'hi', id: pid(), tab: tabId(), name: g.opt.who || '' });
  const named = () => { const n = tidy(g.opt.who); if (NAME.test(n)) return n; note = 'Tell the others your name first, in letters and numbers.'; show(); note = ''; const i = $('oname'); if (i) i.focus(); return ''; };
  const WHY = { lib: 'Part of the game did not load. Check your connection.', server: 'The service that introduces players could not be reached. Check your connection and try again.', taken: 'This table is still open somewhere else. Close it there first.', nobody: 'There is no open table with that code. Check the code, and that the host has the game open.', blocked: 'The table is there, but this network does not let the two of you connect. Try another network, or switch between Wi-Fi and mobile data.' };
  const fail = e => { note = WHY[e.message] || WHY.server; console.warn('Table:', e.message); };
  async function open() { const n = named(); if (!n) return; O.T = { v: 1, phase: 'tavern', foe: 0, vn: 1, picks: {}, seats: [{ n: 1, name: n, host: 1, on: 1, hero: null, ready: 0, at: spot() }] }; ids = { 1: pid() }; await start(rid(5)); }
  async function start(code, again) { O.door = 0; O.code = code; O.host = true; O.me = O.T.seats.find(s => s.host).n; state = 'wait'; O.why = again ? 'If it was closed a moment ago, this can take up to a minute.' : ''; show(); try { net = await NET.host(code, onHost, again); } catch (e) { fail(e); Object.assign(O, { code: null, host: false, T: null, door: 1 }); state = 'door'; tab.set('table', null); looks = ''; return show(); } O.on = true; state = 'in'; note = ''; tab.set('table', JSON.stringify({ code, host: 1 })); saveT(); if (O.T.phase === 'play') { shutSheet(); drawn = ''; $('name').textContent = 'Roguelike'; g.read(); if (!g.J) { O.T.phase = 'tavern'; return show(); } bar(); if (g.saved) { g.G.S = null; resumed(); } else g.title(); } else show(); }
  // The same run, another evening. over: a guest's copy, carried on by the guest.
  async function reopen(code, over) { const D = store.get(`table.${code}.seats`); if (!D || !D.T || !Array.isArray(D.T.seats)) { note = 'This run could not be read any more.'; return show(); } O.T = D.T; ids = D.ids || {}; if (over) { const x = (store.get('tables') || []).find(x => x.code === code), me = O.T.seats.find(s => s.n === (x && x.me)); if (!me) { note = 'This run could not be read any more.'; O.T = null; return show(); } for (const s of O.T.seats) delete s.host; me.host = 1; ids = { [me.n]: pid() }; } O.T.picks = {}; O.T.vn = (O.T.vn || 0) + 1; for (const s of O.T.seats) { s.on = s.host ? 1 : 0; s.ready = 0; } O.T.seats = O.T.seats.filter(s => s.hero || s.host); if (g.opt.who) O.T.seats.find(s => s.host).name = tidy(g.opt.who); await start(code, 1); }
  async function join(code) {
    code = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); const n = named(); if (!n) return; if (code.length < 4) { note = 'Type the code that the host sees in the tavern.'; show(); note = ''; return; } O.door = 0; O.code = code; O.host = false; state = 'wait'; O.why = ''; note = ''; show();
    try { link = await NET.join(code, { data: onGuest, close: dropped }); link.send(hello()); O.hint = ''; if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch (e) { fail(e); link = null; if (O.T && tries < 12 && e.message !== 'lib') return dropped(); O.on = false; state = O.T ? 'lost' : 'door'; if (state === 'door') { O.code = null; O.door = 1; } show(); }
  }
  // The line broke: try again by itself a few times before asking.
  function dropped() { link = null; cut(); queue.length = 0; if (state === 'gone') return; O.on = false; state = 'wait'; O.why = 'The connection to the host broke off. Trying again.'; stopAll(); drawn = ''; looks = ''; g.saved = null; show(); clearTimeout(dropped.t); if (tries++ < 12) dropped.t = setTimeout(() => join(O.code), Math.min(8000, 1000 + tries * 1000)); else { state = 'lost'; show(); } }
  function gone(t, keepIt) { state = 'gone'; if (link) link.close(); link = null; O.on = false; cut(); queue.length = 0; stopAll(); drawn = ''; looks = ''; g.J = null; g.saved = null; Object.assign(O, { code: null, T: null, door: 1 }); tab.set('table', null); tab.set('door', 1); state = 'door'; note = t; show(); }
  function leave() { tab.set('table', null); tab.set('door', null); if (O.host) { all({ k: 'bye' }); } setTimeout(() => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); if (O.code || O.door) { try { if (!O.code) sessionStorage.setItem('gridboard.mode', 'roguelike'); } catch { } location.reload(); } }, O.host ? 250 : 0); }
  // Everyone is ready: the party becomes a journey.
  function setOut() {
    const T = O.T; if (!O.host || T.phase !== 'tavern' || !T.seats.filter(s => s.on).every(s => s.hero && s.ready)) return; T.seats = T.seats.filter(s => s.on); const D = party(); D.lead = mineS().hero.kind; D.me = D.made[D.lead]; delete D.made[D.lead]; delete D.draft; VENTURE.begin(D, VENTURE.BIG[T.foe].id); T.phase = 'play'; T.vn++; T.picks = {}; for (const s of T.seats) s.ready = 0; drawn = ''; looks = ''; told.clear(); names.innerHTML = ''; folk = {}; $('name').textContent = 'Roguelike'; g.J = D; g.saved = null; g.embody(); g.SFX.play('win'); opn = 0; spread(); for (const c of lines.values()) c.sync = c.n != null; g.keepJ(); g.title();
  }
  function again() { shutSheet(); O.T.phase = 'tavern'; O.T.vn++; O.T.picks = {}; g.J = null; g.saved = null; store.set(`table.${O.code}.run`, null); for (const s of O.T.seats) { s.ready = 0; s.at = -1; } for (const s of O.T.seats) s.at = spot(); drawn = ''; looks = ''; g.next(); spread(); show(); }
  O.look = () => ({ opn, running, asked, asks: Object.keys(asks), early: { ...early }, queue: queue.map(o => o.k), wishes: wishes.length, lost, state });
  Object.assign(O, { mine, whose, join(x) { g = x; }, start() {
    // A page in the background is not drawn. The game must still go on for the others.
    let t0 = 0; setInterval(() => { const n = performance.now(); if (document.hidden && O.on) g.S3.tickOnly(Math.min(1.2, (n - t0) / 1000)); t0 = n; }, 250);
    if (!O.can) return false; const T = (() => { try { return JSON.parse(tab.get('table')); } catch { return null; } })(), h = /^#table=(\w{4,8})/.exec(location.hash); if (!T && !h && !tab.get('door')) return false; O.door = 1; g.J = null; g.embody(); MODE.out = MODE.leave; MODE.leave = () => { if (O.code) table(1); else leave(); };
    if (h && !(T && T.code === h[1].toUpperCase())) { O.hint = h[1].toUpperCase(); show(); if (NAME.test(tidy(g.opt.who))) join(O.hint); return true; } if (T) { show(); if (T.host) reopen(T.code); else join(T.code); return true; } show(); return true; } });
  return O;
})();
